/**
 * 化学服务（内置分子工作台后端）：LOTUS 检索 + Morgan 相似度（任意 SMILES）+ 子结构检索 + 论文元数据。
 *
 * - 指纹：Node 侧加载 vendor/rdkit/RDKit_minimal.js（BSD），Morgan 默认 2048 位；
 *   库内 morgan1024.bin（Python r=2,1024）按位折叠比对（1024 位交错折叠），
 *   任意绘制 SMILES 均可计算，不限库内 InChIKey。
 * - 分子库：复用 data/molecules 分片（227,298 条，名/式/类/科/DOI 齐全）。
 *   searchLibrary 支持名称（相关性排序）/分子式/类群/来源科/质量/XLogP 筛选与分页；
 *   substructureSearch 用 RDKit 子结构匹配（SMILES 片段或 SMARTS），扫描上限内未穷尽时
 *   以 complete=false 如实标记，不谎报总数。
 * - 分子式与 InChIKey：RDKit.js minimal 无 calcMolFormula，由 get_json 原子计数按 Hill 系
 *   统计算分子式；InChIKey 经 get_inchi + get_inchikey_for_inchi 生成。
 * - 论文：DOI → OpenAlex 优先、Crossref 兜底；内存缓存 + 超时 + 失败降级（只给 DOI 链接）。
 * 本服务与 workspace 解耦：不读写任何项目目录。
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";

const MAX_RESULTS = 50;
const PAPER_CACHE_TTL_MS = 24 * 3600 * 1000;
const PAPER_TIMEOUT_MS = 8000;

// 元素符号（原子序 1–118），按 get_json 的原子序 z 索引计数分子式。
const ELEMENT_SYMBOLS = [
  "H", "He", "Li", "Be", "B", "C", "N", "O", "F", "Ne", "Na", "Mg", "Al", "Si", "P", "S",
  "Cl", "Ar", "K", "Ca", "Sc", "Ti", "V", "Cr", "Mn", "Fe", "Co", "Ni", "Cu", "Zn", "Ga", "Ge",
  "As", "Se", "Br", "Kr", "Rb", "Sr", "Y", "Zr", "Nb", "Mo", "Tc", "Ru", "Rh", "Pd", "Ag", "Cd",
  "In", "Sn", "Sb", "Te", "I", "Xe", "Cs", "Ba", "La", "Ce", "Pr", "Nd", "Pm", "Sm", "Eu", "Gd",
  "Tb", "Dy", "Ho", "Er", "Tm", "Yb", "Lu", "Hf", "Ta", "W", "Re", "Os", "Ir", "Pt", "Au", "Hg",
  "Tl", "Pb", "Bi", "Po", "At", "Rn", "Fr", "Ra", "Ac", "Th", "Pa", "U", "Np", "Pu", "Am", "Cm",
  "Bk", "Cf", "Es", "Fm", "Md", "No", "Lr", "Rf", "Db", "Sg", "Bh", "Hs", "Mt", "Ds", "Rg", "Cn",
  "Nh", "Fl", "Mc", "Lv", "Ts", "Og",
];

/** Hill 分子式：含 C 时 C 首、H 次之，其余元素字母升序；不含 C 时全部元素字母升序。计数为 1 时省略数字。 */
export function hillFormula(counts) {
  const els = Object.keys(counts).filter((el) => counts[el] > 0);
  let order;
  if (counts.C) {
    order = ["C"];
    if (counts.H) order.push("H");
    for (const el of els.sort()) {
      if (el === "C" || el === "H") continue;
      order.push(el);
    }
  } else {
    order = els.sort();
  }
  return order.map((el) => (counts[el] > 1 ? `${el}${counts[el]}` : el)).join("");
}

/**
 * 解析分子式为元素计数 {El: n}（大小写/元素序敏感的常规写法）；无法完整解析
 * （如片段「15H10」或未知元素）返回 null，由调用方回退子串匹配。
 */
export function parseFormulaCounts(formula) {
  const s = String(formula || "").replace(/\s+/g, "");
  if (!s) return null;
  const counts = {};
  let consumed = "";
  for (const m of s.matchAll(/([A-Z][a-z]?)(\d*)/g)) {
    consumed += m[0];
    if (!ELEMENT_SYMBOLS.includes(m[1])) return null;
    counts[m[1]] = (counts[m[1]] || 0) + (m[2] ? Number.parseInt(m[2], 10) : 1);
  }
  return consumed === s && Object.keys(counts).length ? counts : null;
}

/** 把任意元素序的分子式归一为 Hill 式；不可解析返回 null。 */
export function normalizeFormula(formula) {
  const counts = parseFormulaCounts(formula);
  return counts ? hillFormula(counts) : null;
}

function formulaCountsEqual(a, b) {
  if (!a || !b) return false;
  const ka = Object.keys(a);
  if (ka.length !== Object.keys(b).length) return false;
  return ka.every((k) => a[k] === b[k]);
}

/**
 * 由 RDKit get_json() 输出计算分子式：原子序取 atom.z（缺省取 defaults.atom.z，
 * RDKit 约定为 6 碳），每个原子的隐含氢 impHs 计入 H 计数。解析失败返回 null。
 */
export function formulaFromMolJson(jsonText) {
  try {
    const j = typeof jsonText === "string" ? JSON.parse(jsonText) : jsonText;
    const mol = j?.molecules?.[0];
    if (!mol || !Array.isArray(mol.atoms)) return null;
    const defaultZ = Number(j?.defaults?.atom?.z) || 6;
    const defaultHs = Number(j?.defaults?.atom?.impHs) || 0;
    const counts = {};
    for (const atom of mol.atoms) {
      const z = Number(atom?.z ?? defaultZ);
      const symbol = ELEMENT_SYMBOLS[z - 1];
      if (!symbol) continue;
      counts[symbol] = (counts[symbol] || 0) + 1;
      const hs = Number(atom?.impHs ?? defaultHs) || 0;
      if (hs > 0) counts.H = (counts.H || 0) + hs;
    }
    if (!Object.keys(counts).length) return null;
    return hillFormula(counts);
  } catch (_) {
    return null;
  }
}

/**
 * 名称检索相关性打分（nameQ 已小写）：精确全名 100 > 前缀 80 > 词界包含 60 > 子串包含 40
 * > 仅 InChIKey 命中 10，未命中 0。
 */
export function scoreNameMatch(molName, inchikey, nameQ) {
  const q = String(nameQ || "").toLowerCase();
  if (!q) return 0;
  const name = String(molName || "").toLowerCase();
  if (name === q) return 100;
  if (name.startsWith(q)) return 80;
  const idx = name.indexOf(q);
  if (idx > 0) {
    const before = name[idx - 1];
    if (!/[a-z0-9]/.test(before)) return 60;
    return 40;
  }
  if (String(inchikey || "").toLowerCase().includes(q)) return 10;
  return 0;
}

/** 把筛选值归一为有限数字或 null（非法/缺失均视为该项未过滤）。 */
function numOrNull(v) {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** 类群参数归一：字符串按逗号切分，数组取字符串项，均转小写去空。 */
function normalizeClasses(classes) {
  const raw = Array.isArray(classes)
    ? classes
    : String(classes || "").split(",");
  return raw.map((c) => String(c).trim().toLowerCase()).filter(Boolean);
}

/** 标准 InChIKey（27 位）校验。 */
export function isInchiKey(key) {
  return /^[A-Z]{14}-[A-Z]{10}-[A-Z]$/.test(String(key || "").trim().toUpperCase());
}

function popcountByte(b) {
  let n = b;
  n = n - ((n >> 1) & 0x55);
  n = (n & 0x33) + ((n >> 2) & 0x33);
  return (((n + (n >> 4)) & 0x0f) * 0x01010101) >> 24;
}

export class ChemService {
  constructor({ root, simDir = null, dataDir = null } = {}) {
    if (!root) throw new Error("ChemService requires root");
    this.root = root;
    this.simDir = simDir || join(root, "data", "similarity");
    this.dataDir = dataDir || join(root, "data", "molecules");
    this._rdkit = null;
    this._rdkitPromise = null;
    this._sim = null;
    this._papers = new Map();
    this._shards = new Map();
  }

  // ── RDKit.js（Node vm 加载，与浏览器共用同一 vendor 文件）──
  async rdkit() {
    if (this._rdkit) return this._rdkit;
    if (!this._rdkitPromise) {
      this._rdkitPromise = (async () => {
        const vendorDir = join(this.root, "vendor", "rdkit");
        const src = readFileSync(join(vendorDir, "RDKit_minimal.js"), "utf8");
        const require2 = createRequire(import.meta.url);
        const sandbox = {
          console, require: require2,
          __dirname: vendorDir,
          __filename: join(vendorDir, "RDKit_minimal.js"),
          process, setTimeout, clearTimeout, setInterval, clearInterval,
          URL, TextEncoder, TextDecoder,
          // RDKit.js 的 InChI 生成路径依赖 performance（Node vm 沙箱默认没有）
          performance: typeof performance !== "undefined" ? performance : { now: () => Date.now() },
        };
        sandbox.globalThis = sandbox;
        sandbox.self = sandbox;
        vm.createContext(sandbox);
        vm.runInContext(src, sandbox, { filename: "RDKit_minimal.js" });
        const mod = await sandbox.initRDKitModule({
          locateFile: (f) => join(vendorDir, f),
        });
        this._rdkit = mod;
        return mod;
      })();
    }
    return this._rdkitPromise;
  }

  /** SMILES → { mol, canonical, descriptors, fp2048 }；非法返回 null（调用方转错误）。 */
  async analyzeSmiles(smiles) {
    const smi = String(smiles || "").trim();
    if (!smi) return null;
    const RDKit = await this.rdkit();
    let mol = null;
    try {
      mol = RDKit.get_mol(smi);
      if (!mol) return null;
      let descriptors = {};
      try {
        const d = mol.get_descriptors();
        descriptors = typeof d === "string" ? JSON.parse(d) : d || {};
      } catch (_) {}
      const num = (v) => (typeof v === "number" && Number.isFinite(v) ? Number(v.toFixed(4)) : (typeof v === "string" && Number.isFinite(Number(v)) ? Number(Number(v).toFixed(4)) : null));
      const fp = String(mol.get_morgan_fp() || "");
      // 分子式：minimal 版无 calcMolFormula，由 get_json 原子计数按 Hill 系统计算
      let formula = null;
      try { formula = formulaFromMolJson(mol.get_json()); } catch (_) {}
      // InChIKey：经标准 InChI 生成（失败降级为 null，不阻断属性计算）
      let inchikey = null;
      try {
        const inchi = mol.get_inchi?.();
        if (inchi) inchikey = RDKit.get_inchikey_for_inchi(inchi) || null;
      } catch (_) {}
      return {
        smiles: smi,
        canonical: mol.get_smiles() || smi,
        descriptors: {
          exactmw: num(descriptors.exactmw),
          molWt: num(descriptors.amw),
          hba: num(descriptors.lipinskiHBA),
          hbd: num(descriptors.lipinskiHBD),
          rotatableBonds: num(descriptors.NumRotatableBonds),
          tpsa: num(descriptors.TPSA),
          logp: num(descriptors.MolLogP),
          numAtoms: num(descriptors.NumHeavyAtoms),
        },
        formula,
        inchikey,
        fp2048: fp,
        numAtoms: mol.get_num_atoms?.() ?? null,
        numBonds: mol.get_num_bonds?.() ?? null,
      };
    } finally {
      try { mol?.delete(); } catch (_) {}
    }
  }

  // ── 相似度索引（库内 1024 位）──
  loadSim() {
    if (this._sim) return this._sim;
    const keysPath = join(this.simDir, "keys.json.gz");
    const fpPath = join(this.simDir, "morgan1024.bin");
    const manifestPath = join(this.simDir, "manifest.json");
    if (!existsSync(keysPath) || !existsSync(fpPath)) return null;
    try {
      const keys = JSON.parse(gunzipSync(readFileSync(keysPath)).toString("utf8"));
      const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
      const bits = Number(manifest.bits) || 1024;
      const bytes = bits / 8;
      const fp = readFileSync(fpPath);
      if (fp.length !== keys.length * bytes) return null;
      this._sim = { keys, fp, bits, bytes };
      return this._sim;
    } catch (_) {
      return null;
    }
  }

  /** 2048 位字符串按位折叠为 1024 位字节图（位 i 与 i+1024 异或合并），与库内口径对齐到同一空间比对。 */
  fold2048to1024(fp2048) {
    const out = new Uint8Array(128);
    const s = String(fp2048 || "");
    for (let i = 0; i < s.length; i++) {
      if (s[i] !== "1") continue;
      const folded = i % 1024;
      out[folded >> 3] |= 1 << (7 - (folded & 7));
    }
    return out;
  }

  tanimoto(a, b, bytes) {
    let inter = 0;
    let union = 0;
    for (let i = 0; i < bytes; i++) {
      inter += popcountByte(a[i] & b[i]);
      union += popcountByte(a[i] | b[i]);
    }
    return union ? inter / union : 0;
  }

  async similarBySmiles(smiles, { limit = 8, minSimilarity = 0 } = {}) {
    const analyzed = await this.analyzeSmiles(smiles);
    if (!analyzed) return { ok: false, error: `SMILES 解析失败：无法从 "${String(smiles || "").slice(0, 80)}" 生成分子，请检查绘制是否完整。` };
    const sim = this.loadSim();
    if (!sim) return { ok: false, error: "相似度索引未构建（data/similarity 缺失）。" };
    const threshold = Math.min(1, Math.max(0, Number(minSimilarity) || 0));
    const q = this.fold2048to1024(analyzed.fp2048);
    const lim = Math.min(MAX_RESULTS, Math.max(1, Number(limit) || 8));
    const top = [];
    for (let i = 0; i < sim.keys.length; i++) {
      const off = i * sim.bytes;
      let inter = 0;
      let union = 0;
      for (let b = 0; b < sim.bytes; b++) {
        const x = q[b];
        const y = sim.fp[off + b];
        inter += popcountByte(x & y);
        union += popcountByte(x | y);
      }
      const score = union ? inter / union : 0;
      if (top.length < lim) {
        top.push({ i, score });
        top.sort((a, b) => a.score - b.score);
      } else if (score > top[0].score) {
        top[0] = { i, score };
        top.sort((a, b) => a.score - b.score);
      }
    }
    const results = top
      .sort((a, b) => b.score - a.score)
      .map(({ i, score }) => {
        const key = sim.keys[i];
        const meta = this.getMetaSync(key);
        return {
          inchikey: key,
          name: meta?.name || key,
          formula: meta?.formula || "",
          mass: meta?.mass ?? null,
          family: meta?.family || "",
          classes: meta?.classes || [],
          doi: meta?.doi || "",
          smiles: meta?.smiles || "",
          similarity: Number(score.toFixed(4)),
          matchType: "direct",
        };
      })
      .filter((r) => r.similarity > 0 && r.similarity >= threshold);
    return {
      ok: true,
      query: {
        smiles: analyzed.canonical,
        formula: analyzed.formula,
        inchikey: analyzed.inchikey,
        exactmw: analyzed.descriptors.exactmw,
      },
      metric: "Morgan (RDKit.js 2048 → 1024 折叠) vs 库内 Morgan r=2/1024, Tanimoto",
      results,
      source: "LOTUS frozen 260413",
    };
  }

  _resultFromIndex(sim, i, score, extra = {}) {
    const key = sim.keys[i];
    const meta = this.getMetaSync(key);
    if (!meta) return null;
    return {
      inchikey: key,
      name: meta.name || key,
      formula: meta.formula || "",
      mass: meta.mass ?? null,
      family: meta.family || "",
      classes: meta.classes || [],
      doi: meta.doi || "",
      smiles: meta.smiles || "",
      similarity: Number(Number(score).toFixed(4)),
      ...extra,
    };
  }

  async expandedBySmiles(smiles, { limit = 20, minSimilarity = 0, expandSeeds = 4 } = {}) {
    const analyzed = await this.analyzeSmiles(smiles);
    if (!analyzed) return { ok: false, error: `SMILES 解析失败：无法从 "${String(smiles || "").slice(0, 80)}" 生成分子，请检查绘制是否完整。` };
    const sim = this.loadSim();
    if (!sim) return { ok: false, error: "相似度索引未构建（data/similarity 缺失）。" };
    const lim = Math.min(MAX_RESULTS, Math.max(1, Number(limit) || 20));
    const threshold = Math.min(1, Math.max(0, Number(minSimilarity) || 0));
    const seedCount = Math.min(5, Math.max(1, Number(expandSeeds) || 4));
    const q = this.fold2048to1024(analyzed.fp2048);
    const directScores = new Float32Array(sim.keys.length);
    const seedTop = [];
    const queryKey = String(analyzed.inchikey || "").toUpperCase();

    for (let i = 0; i < sim.keys.length; i++) {
      if (queryKey && sim.keys[i] === queryKey) continue;
      const off = i * sim.bytes;
      let inter = 0;
      let union = 0;
      for (let b = 0; b < sim.bytes; b++) {
        inter += popcountByte(q[b] & sim.fp[off + b]);
        union += popcountByte(q[b] | sim.fp[off + b]);
      }
      const score = union ? inter / union : 0;
      directScores[i] = score;
      if (seedTop.length < seedCount) {
        seedTop.push({ i, score });
        seedTop.sort((a, b) => a.score - b.score);
      } else if (score > seedTop[0].score) {
        seedTop[0] = { i, score };
        seedTop.sort((a, b) => a.score - b.score);
      }
    }

    const seeds = seedTop.sort((a, b) => b.score - a.score);
    const seedData = seeds.map((s, rank) => ({
      i: s.i,
      score: s.score,
      weight: [0.86, 0.74, 0.63, 0.54, 0.46][rank] || 0.42,
      inchikey: sim.keys[s.i],
      name: this.getMetaSync(sim.keys[s.i])?.name || sim.keys[s.i],
    }));
    const finalTop = [];
    for (let i = 0; i < sim.keys.length; i++) {
      if (queryKey && sim.keys[i] === queryKey) continue;
      const direct = directScores[i];
      let finalScore = direct;
      let bestSeed = null;
      let bestSeedScore = 0;
      const candOff = i * sim.bytes;
      for (const seed of seedData) {
        const off = seed.i * sim.bytes;
        let inter = 0;
        let union = 0;
        for (let b = 0; b < sim.bytes; b++) {
          const x = sim.fp[off + b];
          const y = sim.fp[candOff + b];
          inter += popcountByte(x & y);
          union += popcountByte(x | y);
        }
        const raw = union ? inter / union : 0;
        const weighted = raw * seed.weight;
        if (weighted > bestSeedScore) {
          bestSeedScore = weighted;
          bestSeed = seed;
        }
        if (weighted > finalScore) finalScore = weighted;
      }
      if (finalScore <= 0 || finalScore < threshold) continue;
      const row = { i, score: finalScore, direct, analog: finalScore > direct, seed: bestSeed, bestSeedScore };
      if (finalTop.length < lim) {
        finalTop.push(row);
        finalTop.sort((a, b) => a.score - b.score);
      } else if (finalScore > finalTop[0].score) {
        finalTop[0] = row;
        finalTop.sort((a, b) => a.score - b.score);
      }
    }

    const results = finalTop
      .sort((a, b) => b.score - a.score)
      .map((row) => this._resultFromIndex(sim, row.i, row.score, {
        matchType: row.analog ? "analog" : "direct",
        directSimilarity: Number(row.direct.toFixed(4)),
        ...(row.analog && row.seed ? {
          seedInchikey: row.seed.inchikey,
          seedName: row.seed.name,
          seedSimilarity: Number(row.bestSeedScore.toFixed(4)),
        } : {}),
      }))
      .filter(Boolean);

    return {
      ok: true,
      mode: "expanded",
      query: {
        smiles: analyzed.canonical,
        formula: analyzed.formula,
        inchikey: analyzed.inchikey,
        exactmw: analyzed.descriptors.exactmw,
      },
      metric: "Morgan + Tanimoto 扩展检索（直接相似 + 种子邻居聚合）",
      seeds: seedData.map(({ inchikey, name, score }) => ({ inchikey, name, similarity: Number(score.toFixed(4)) })),
      results,
      source: "LOTUS frozen 260413",
    };
  }

  async similarByInchiKey(inchikey, { limit = 8, minSimilarity = 0, mode = "similar", expandSeeds = 4 } = {}) {
    const key = String(inchikey || "").trim().toUpperCase();
    const meta = this.getMetaSync(key);
    if (!meta?.smiles) return { ok: false, error: `库中没有 ${key} 的结构，无法做相似检索。` };
    const want = Math.min(MAX_RESULTS, Math.max(1, Number(limit) || 8));
    const r = mode === "expanded"
      ? await this.expandedBySmiles(meta.smiles, { limit: want + 1, minSimilarity, expandSeeds })
      : await this.similarBySmiles(meta.smiles, { limit: want + 1, minSimilarity });
    if (!r.ok) return r;
    r.results = r.results.filter((x) => x.inchikey !== key).slice(0, want);
    r.query = { inchikey: key, name: meta.name || key, smiles: meta.smiles, formula: meta.formula || "" };
    return r;
  }

  // ── LOTUS 分片（Node 同步读，与浏览器读同一份 .gz）──
  shard(prefix) {
    const p = String(prefix || "").toUpperCase();
    if (this._shards.has(p)) return this._shards.get(p);
    let data = {};
    const file = join(this.dataDir, `${p}.json.gz`);
    if (existsSync(file)) {
      try { data = JSON.parse(gunzipSync(readFileSync(file)).toString("utf8")); } catch (_) { data = {}; }
    }
    this._shards.set(p, data);
    return data;
  }

  getMetaSync(inchikey) {
    const key = String(inchikey || "").trim().toUpperCase();
    if (!/^[A-Z]{2}/.test(key)) return null;
    const row = this.shard(key.slice(0, 2))[key];
    if (!Array.isArray(row)) return null;
    return {
      smiles: row[0] || "",
      formula: row[1] || "",
      mass: row[2] ?? null,
      xlogp: row[3] ?? null,
      classes: Array.isArray(row[4]) ? row[4].filter(Boolean) : [],
      classyfire: row[5] || "",
      family: row[6] || "",
      doi: row[7] || "",
      cid: row[8] ?? null,
      wikidata: row[9] || "",
      name: row[18] || "",
    };
  }

  /**
   * 库检索：名称/分子式/类群/来源科/质量/XLogP 筛选（全部条件取交集，类群多值取并集），
   * 支持 offset 分页。排序：分子式精确命中（元素计数相等，元素序不敏感）优先，其次名称
   * 相关性（精确名优先，见 scoreNameMatch），其余保持分片扫描序。不可解析的分子式片段
   * 回退子串匹配。返回 count=本页条数（沿用旧口径）、total=全部命中数（分页前）。
   * 无任何筛选条件时返回空页并给出提示，避免返回任意分子。
   */
  searchLibrary({
    name = "", formula = "", classes = [], family = "",
    massMin = null, massMax = null, xlogpMin = null, xlogpMax = null,
    mass_min = null, mass_max = null, xlogp_min = null, xlogp_max = null,
    limit = 20, offset = 0,
  } = {}) {
    const lim = Math.min(50, Math.max(1, Number(limit) || 20));
    const off = Math.max(0, Math.floor(Number(offset) || 0));
    const nameQ = String(name || "").trim().toLowerCase();
    const formulaRaw = String(formula || "").replace(/\s+/g, "");
    const formulaQ = formulaRaw.toLowerCase();
    // 分子式可解析时按元素计数精确比较（归一元素序），精确命中排最前；
    // 解析不了的片段（如「15H10」）回退旧子串口径。
    const formulaCountsQ = parseFormulaCounts(formulaRaw);
    const formulaHillQ = formulaCountsQ ? hillFormula(formulaCountsQ).toLowerCase() : null;
    const classQs = normalizeClasses(classes);
    const familyQ = String(family || "").trim().toLowerCase();
    const massLo = numOrNull(massMin ?? mass_min);
    const massHi = numOrNull(massMax ?? mass_max);
    const xlogpLo = numOrNull(xlogpMin ?? xlogp_min);
    const xlogpHi = numOrNull(xlogpMax ?? xlogp_max);
    const hasFilter = Boolean(nameQ || formulaQ || classQs.length || familyQ ||
      massLo != null || massHi != null || xlogpLo != null || xlogpHi != null);
    if (!hasFilter) {
      return {
        ok: true, count: 0, total: 0, offset: off, limit: lim, results: [],
        source: "LOTUS frozen 260413",
        note: "请至少给出名称、分子式、类群、来源科或质量/XLogP 条件之一。",
      };
    }
    const matched = [];
    for (const p of this.allPrefixes()) {
      const data = this.shard(p);
      for (const [key, row] of Object.entries(data)) {
        if (!Array.isArray(row)) continue;
        const molName = String(row[18] || "");
        const molFormula = String(row[1] || "");
        const molClasses = Array.isArray(row[4]) ? row[4].filter(Boolean) : [];
        const score = nameQ ? scoreNameMatch(molName, key, nameQ) : 0;
        if (nameQ && score === 0) continue;
        let formulaExact = false;
        if (formulaQ) {
          if (formulaCountsQ) {
            formulaExact = formulaCountsEqual(formulaCountsQ, parseFormulaCounts(molFormula));
            if (!formulaExact) {
              const molHill = (normalizeFormula(molFormula) || molFormula).toLowerCase();
              if (!molHill.includes(formulaHillQ)) continue;
            }
          } else if (!molFormula.replace(/\s+/g, "").toLowerCase().includes(formulaQ)) continue;
        }
        if (classQs.length && !classQs.some((c) => molClasses.some((mc) => String(mc).toLowerCase().includes(c)))) continue;
        if (familyQ && !String(row[6] || "").toLowerCase().includes(familyQ)) continue;
        const mass = numOrNull(row[2]);
        if (massLo != null && (mass == null || mass < massLo)) continue;
        if (massHi != null && (mass == null || mass > massHi)) continue;
        const xlogp = numOrNull(row[3]);
        if (xlogpLo != null && (xlogp == null || xlogp < xlogpLo)) continue;
        if (xlogpHi != null && (xlogp == null || xlogp > xlogpHi)) continue;
        const hit = {
          inchikey: key,
          name: molName || key,
          formula: molFormula,
          mass: row[2] ?? null,
          xlogp: row[3] ?? null,
          family: row[6] || "",
          classes: molClasses,
          doi: row[7] || "",
          smiles: String(row[0] || ""),
        };
        if (nameQ) hit.score = score;
        if (formulaQ && formulaCountsQ) hit.formulaExact = formulaExact;
        matched.push({ hit, formulaExact });
      }
    }
    if (nameQ || formulaQ) {
      // 分子式精确命中优先，其次名称相关性；仅分子式查询时保持扫描序（Array.sort 稳定）
      matched.sort((a, b) => {
        if (formulaQ && a.formulaExact !== b.formulaExact) return a.formulaExact ? -1 : 1;
        const byScore = (b.hit.score || 0) - (a.hit.score || 0);
        if (byScore) return byScore;
        if (nameQ) {
          return String(a.hit.name).localeCompare(String(b.hit.name), "en") ||
            a.hit.inchikey.localeCompare(b.hit.inchikey);
        }
        return 0;
      });
    }
    return {
      ok: true,
      count: Math.max(0, Math.min(lim, matched.length - off)),
      total: matched.length,
      offset: off,
      limit: lim,
      results: matched.slice(off, off + lim).map((x) => x.hit),
      source: "LOTUS frozen 260413",
    };
  }

  /** 按 InChIKey 精确查询单个库内分子（全字段）。格式或库命中校验失败时 ok=false。 */
  lookupMolecule(inchikey) {
    const key = String(inchikey || "").trim().toUpperCase();
    if (!isInchiKey(key)) {
      return { ok: false, code: "invalid_args", error: `InChIKey 格式不正确：${key.slice(0, 40)}（应为 27 位标准形式，如 LFQSCWFLJHTTHZ-UHFFFAOYSA-N）。` };
    }
    const meta = this.getMetaSync(key);
    if (!meta) return { ok: false, error: `LOTUS 库中没有 ${key}。` };
    return {
      ok: true,
      molecule: {
        inchikey: key,
        name: meta.name || key,
        formula: meta.formula || "",
        mass: meta.mass ?? null,
        xlogp: meta.xlogp ?? null,
        classes: meta.classes || [],
        classyfire: meta.classyfire || "",
        family: meta.family || "",
        doi: meta.doi || "",
        cid: meta.cid ?? null,
        wikidata: meta.wikidata || "",
        smiles: meta.smiles || "",
      },
      source: "LOTUS frozen 260413",
    };
  }

  /** lookupMolecule 别名（按 InChIKey 取分子）。 */
  getMolecule(inchikey) {
    return this.lookupMolecule(inchikey);
  }

  /**
   * 子结构检索：以 SMILES 片段或 SMARTS 为模式，在库 SMILES 上做 RDKit 子结构匹配。
   * 先用模式所含元素做 SMILES 字符串预筛（必要条件，不会漏检），再逐个解析匹配。
   * 默认（exactTotal=false）：收集满 offset+limit 即停止，complete=false、total=null，
   * matched 只表示已收集到的匹配数，不得当作总数（响应快，适合翻页取样）。
   * exactTotal=true：继续扫完全库只计数不留存（窗口外的命中不保留），穷尽后
   * complete=true、total=matched=全部匹配数（代价是扫满全库，慎用）。
   * 达到 maxScan 上限同样 complete=false。
   */
  async substructureSearch({ smarts = null, smiles = null, limit = 8, offset = 0, maxScan = 300000, exactTotal = false } = {}) {
    const pattern = String(smarts || smiles || "").trim();
    if (!pattern) return { ok: false, code: "invalid_args", error: "请提供 smarts（子结构模式）或 smiles（结构片段）。" };
    const lim = Math.min(50, Math.max(1, Number(limit) || 8));
    const off = Math.max(0, Math.floor(Number(offset) || 0));
    const scanCap = Math.max(1, Math.floor(Number(maxScan) || 300000));
    const RDKit = await this.rdkit();
    let query = null;
    const retained = [];
    let matchedCount = 0;
    let scanned = 0;
    let complete = true;
    try {
      query = RDKit.get_qmol(pattern);
      if (!query) return { ok: false, code: "invalid_args", error: `子结构模式无法解析：${pattern.slice(0, 80)}` };
      const queryAtoms = Number(query.get_num_atoms?.() || 0);
      if (!queryAtoms) return { ok: false, code: "invalid_args", error: "子结构模式不含原子，请检查给出的片段。" };

      // 元素预筛：模式中确定存在的元素集合；候选 SMILES 缺任一元素字符组则必不匹配。
      // 仅当原子元素可确定时才预筛（smiles 模式用默认原子序，smarts 模式只认显式 z），
      // 拿不准就全量解析，宁慢勿漏。
      const requiredTokens = [];
      try {
        const qj = JSON.parse(query.get_json());
        const qmol = qj?.molecules?.[0];
        const qDefaultZ = Number(qj?.defaults?.atom?.z) || 6;
        const elements = new Set();
        for (const atom of qmol?.atoms || []) {
          const z = atom && "z" in atom ? Number(atom.z) : (smarts ? null : qDefaultZ);
          const symbol = z ? ELEMENT_SYMBOLS[z - 1] : null;
          if (symbol) elements.add(symbol);
        }
        for (const symbol of elements) {
          if (symbol === "H") continue; // 氢在 SMILES 中通常不显式出现，不能预筛
          requiredTokens.push([symbol, symbol.toLowerCase()]);
        }
      } catch (_) {}

      outer:
      for (const p of this.allPrefixes()) {
        const data = this.shard(p);
        for (const [key, row] of Object.entries(data)) {
          if (!Array.isArray(row)) continue;
          if (scanned >= scanCap) { complete = false; break outer; }
          scanned += 1;
          const candSmiles = String(row[0] || "");
          if (!candSmiles) continue;
          if (requiredTokens.length && !requiredTokens.every((ts) => ts.some((t) => candSmiles.includes(t)))) continue;
          let mol = null;
          try {
            mol = RDKit.get_mol(candSmiles);
            if (!mol) continue;
            const r = mol.get_substruct_matches(query);
            const hit = Array.isArray(r) ? r.length > 0 : (typeof r === "string" && r.length > 2);
            if (!hit) continue;
          } catch (_) {
            continue;
          } finally {
            try { mol?.delete(); } catch (_) {}
          }
          matchedCount += 1;
          if (matchedCount > off && retained.length < lim) {
            retained.push({
              inchikey: key,
              name: String(row[18] || "") || key,
              formula: String(row[1] || ""),
              mass: row[2] ?? null,
              xlogp: row[3] ?? null,
              family: row[6] || "",
              classes: Array.isArray(row[4]) ? row[4].filter(Boolean) : [],
              doi: row[7] || "",
              smiles: candSmiles,
            });
          }
          if (!exactTotal && matchedCount >= off + lim) { complete = false; break outer; }
        }
      }
      return {
        ok: true,
        query: { smarts: pattern, source: smarts ? "smarts" : "smiles", atoms: queryAtoms },
        metric: "RDKit 子结构匹配（SubstructureSearch）",
        results: retained,
        count: retained.length,
        matched: matchedCount,
        total: complete ? matchedCount : null,
        scanned,
        complete,
        exactTotal: Boolean(exactTotal),
        ...(complete ? {} : { note: "结果不完整：已收集到的匹配可能不是全部（命中数达上限或扫描达 maxScan 上限；matched 为已计数到的匹配数）。可增大 limit/max_scan，或用 exact_total=true 全量计数后重试。" }),
        source: "LOTUS frozen 260413",
      };
    } finally {
      try { query?.delete(); } catch (_) {}
    }
  }

  _prefixesCache = null;
  allPrefixes() {
    if (this._prefixesCache) return this._prefixesCache;
    try {
      const names = readdirSync(this.dataDir);
      this._prefixesCache = names
        .filter((n) => /^[A-Z]{2}\.json\.gz$/.test(n))
        .map((n) => n.slice(0, 2))
        .sort();
    } catch (_) {
      this._prefixesCache = [];
    }
    return this._prefixesCache;
  }

  // ── 论文元数据（OpenAlex → Crossref，缓存+超时+降级）──
  normalizeDoi(doi) {
    return String(doi || "")
      .trim()
      .replace(/^https?:\/\/(dx\.)?doi\.org\//i, "")
      .replace(/^doi:\s*/i, "")
      .toUpperCase();
  }

  async paperFor(doi) {
    const key = this.normalizeDoi(doi);
    if (!key) return { ok: false, error: "缺少 DOI" };
    const cached = this._papers.get(key);
    if (cached && Date.now() - cached.at < PAPER_CACHE_TTL_MS) {
      return { ok: true, paper: cached.paper, cached: true };
    }
    const fallback = {
      doi: key,
      title: "",
      authors: [],
      year: null,
      journal: "",
      url: `https://doi.org/${key}`,
      source: "doi-link",
      note: "公开接口暂不可用，仅提供 DOI 链接",
    };
    try {
      const paper = await this.fetchPaper(key);
      if (paper) {
        this._papers.set(key, { at: Date.now(), paper });
        return { ok: true, paper };
      }
    } catch (_) {}
    this._papers.set(key, { at: Date.now(), paper: fallback });
    return { ok: true, paper: fallback, degraded: true };
  }

  async fetchPaper(doiUpper) {
    const doi = doiUpper.toLowerCase();
    const headers = { "User-Agent": "tinsel-alpha-chem/1.0 (mailto:chem@tinsel.local)", Accept: "application/json" };
    // OpenAlex 优先
    try {
      const res = await fetch(`https://api.openalex.org/works/https://doi.org/${encodeURIComponent(doi)}`, {
        headers,
        signal: AbortSignal.timeout(PAPER_TIMEOUT_MS),
      });
      if (res.ok) {
        const j = await res.json();
        return {
          doi: doiUpper,
          title: j.title || j.display_name || "",
          authors: (j.authorships || []).slice(0, 12).map((a) => a.author?.display_name || "").filter(Boolean),
          year: j.publication_year || null,
          journal: j.primary_location?.source?.display_name || "",
          url: j.doi || `https://doi.org/${doi}`,
          source: "openalex",
        };
      }
    } catch (_) {}
    // Crossref 兜底
    const res2 = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`, {
      headers,
      signal: AbortSignal.timeout(PAPER_TIMEOUT_MS),
    });
    if (!res2.ok) return null;
    const j2 = await res2.json();
    const m = j2.message || {};
    const strip = (s) => String(s || "").replace(/<[^>]+>/g, "").trim();
    return {
      doi: doiUpper,
      title: strip((m.title || [])[0] || ""),
      authors: (m.author || []).slice(0, 12).map((a) => [a.family, a.given].filter(Boolean).join(" ")).filter(Boolean),
      year: m.published?.["date-parts"]?.[0]?.[0] || m["published-print"]?.["date-parts"]?.[0]?.[0] || m.issued?.["date-parts"]?.[0]?.[0] || null,
      journal: strip((m["container-title"] || [])[0] || (m["short-container-title"] || [])[0] || ""),
      url: `https://doi.org/${doi}`,
      source: "crossref",
    };
  }

  async papersForMolecules(items = []) {
    const byDoi = new Map();
    for (const item of items || []) {
      const doi = this.normalizeDoi(item?.doi || item?.paper?.doi);
      if (!doi) continue;
      if (!byDoi.has(doi)) byDoi.set(doi, []);
      const list = byDoi.get(doi);
      if (list.length >= 4) continue;
      const molecule = {
        name: String(item?.name || item?.inchikey || "未命名分子").slice(0, 160),
        smiles: String(item?.smiles || ""),
        inchikey: String(item?.inchikey || ""),
        similarity: Number.isFinite(Number(item?.similarity)) ? Number(item.similarity) : null,
        matchType: item?.matchType || "direct",
      };
      if (molecule.smiles || molecule.inchikey) list.push(molecule);
    }
    const dois = [...byDoi.keys()].slice(0, 24);
    // 并行拉取（Promise.all 保序）：逐个串行时离线/弱网下最坏要等满每个 DOI 的超时
    const settled = await Promise.all(dois.map((d) => this.paperFor(d).catch(() => null)));
    const papers = settled
      .map((r, idx) => r?.paper ? { ...r.paper, molecules: byDoi.get(dois[idx]) || [] } : null)
      .filter(Boolean);
    return { ok: true, papers, count: papers.length };
  }
}

