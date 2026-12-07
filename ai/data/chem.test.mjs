/**
 * 化学服务测试（node:test，无网络）。
 * 用临时夹具库（少量手工行）覆盖：分子式/InChIKey、库检索排序与筛选/分页、
 * 精确查询、Morgan 相似（含阈值与 SMILES 回填）、子结构检索（SMILES/SMARTS/不完整标记）、
 * 化学工具包（chem_search/chem_lookup/chem_substructure/chem_similar/chem_analyze/chem_papers）。
 * 运行：node --test ai/data/chem.test.mjs
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ChemService, formulaFromMolJson, scoreNameMatch, isInchiKey,
  parseFormulaCounts, normalizeFormula,
} from "./chem.mjs";
import { createChemTools } from "../tools/chem.mjs";
import { ToolRegistry } from "../core/tool-contract.mjs";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

// 行结构与 data/molecules 分片一致：[smiles,formula,mass,xlogp,classes,classyfire,family,doi,cid,wikidata,...,name@18]
function row({ smiles, formula, mass, xlogp, classes, family = "", doi = "", name }) {
  const r = new Array(19).fill("");
  r[0] = smiles; r[1] = formula; r[2] = mass; r[3] = xlogp;
  r[4] = classes; r[6] = family; r[7] = doi; r[18] = name;
  return r;
}

const FIXTURES = [
  { key: "BSYNQJUTDPRFVA-UHFFFAOYSA-N", data: row({ smiles: "O=c1c(O)c(-c2ccc(O)c(O)c2)oc2cc(O)c(O)cc12", formula: "C15H10O7", mass: 302.04, xlogp: 1.8, classes: ["Shikimates and Phenylpropanoids", "Flavonoids", "Flavonols"], family: "Fabaceae", doi: "10.1000/QUERCETIN.1", name: "Quercetin" }) },
  { key: "QJMYHPRFVBSDTA-UHFFFAOYSA-N", data: row({ smiles: "O=c1c(O)c(-c2ccc(O)c(O)c2)oc2cc(OC)c(O)cc12", formula: "C16H12O7", mass: 316.06, xlogp: 2.1, classes: ["Flavonoids", "Flavonols"], family: "Malvaceae", doi: "10.1000/QUERMETHYL.1", name: "Quercetin 3-methyl ether" }) },
  { key: "VZQKPRFBSYDHMA-UHFFFAOYSA-N", data: row({ smiles: "O=c1c(O)c(-c2ccc(O)cc2)oc2cc(O)cc(O)c12", formula: "C15H10O6", mass: 286.05, xlogp: 2.3, classes: ["Flavonoids", "Flavonols"], family: "Fabaceae", doi: "10.1000/KAEMP.1", name: "Kaempferol" }) },
  { key: "PKQVBSYDHMARFZ-UHFFFAOYSA-N", data: row({ smiles: "OC1Cc2c(O)cc(O)cc2OC1c1ccc(O)c(O)c1", formula: "C15H14O6", mass: 290.08, xlogp: 1.2, classes: ["Flavonoids", "Flavan-3-ols"], family: "Theaceae", doi: "10.1000/CATECHIN.1", name: "Catechin" }) },
  { key: "RPHQFGKVMYSDTA-UHFFFAOYSA-N", data: row({ smiles: "Cn1cnc2c1c(=O)n(C)c(=O)n2C", formula: "C8H10N4O2", mass: 194.08, xlogp: -0.1, classes: ["Alkaloids", "Purine alkaloids"], family: "Rubiaceae", doi: "10.1000/CAFFEINE.1", name: "Caffeine" }) },
  { key: "LFQSCWFLJHTTHZ-UHFFFAOYSA-N", data: row({ smiles: "CCO", formula: "C2H6O", mass: 46.04, xlogp: -0.3, classes: ["Fatty acids", "Fatty alcohols"], family: "Cannabaceae", doi: "10.1000/ETHANOL.1", name: "Ethanol" }) },
  { key: "ISWSIDIOOBJBQZ-UHFFFAOYSA-N", data: row({ smiles: "c1ccccc1O", formula: "C6H6O", mass: 94.04, xlogp: 1.5, classes: ["Phenols"], doi: "10.1000/PHENOL.1", name: "Phenol" }) },
  { key: "MPRFBSYDHQKVAZ-UHFFFAOYSA-N", data: row({ smiles: "Cc1ccc(O)cc1", formula: "C7H8O", mass: 108.06, xlogp: 1.9, classes: ["Phenols"], doi: "10.1000/PCRESOL.1", name: "4-Methylphenol" }) },
  { key: "UHOVQNZJYNORNB-UHFFFAOYSA-N", data: row({ smiles: "c1ccccc1", formula: "C6H6", mass: 78.05, xlogp: 2.1, classes: ["Hydrocarbons"], doi: "10.1000/BENZENE.1", name: "Benzene" }) },
  // 分子式以 C15H10O6 为子串但不精确相等，用于验证精确匹配优先于子串匹配
  { key: "ZZQKPRFBSYDHMA-UHFFFAOYSA-N", data: row({ smiles: "Cc1ccccc1", formula: "C15H10O6S", mass: 318.03, xlogp: 1.1, classes: ["Flavonoids", "Flavonoid sulfates"], family: "Asteraceae", doi: "10.1000/SULFO.1", name: "Sulfoflavonoid X" }) },
];

let svcPromise = null;
let tmpRoot = null;

async function getSvc() {
  if (svcPromise) return svcPromise;
  svcPromise = (async () => {
    tmpRoot = mkdtempSync(join(tmpdir(), "chem-fixture-"));
    const dataDir = join(tmpRoot, "molecules");
    const simDir = join(tmpRoot, "similarity");
    mkdirSync(dataDir, { recursive: true });
    mkdirSync(simDir, { recursive: true });
    const shards = new Map();
    for (const { key, data } of FIXTURES) {
      const prefix = key.slice(0, 2);
      if (!shards.has(prefix)) shards.set(prefix, {});
      shards.get(prefix)[key] = data;
    }
    for (const [prefix, obj] of shards) {
      writeFileSync(join(dataDir, `${prefix}.json.gz`), gzipSync(JSON.stringify(obj)));
    }
    const svc = new ChemService({ root: REPO_ROOT, dataDir, simDir });
    // 用被测服务自身计算夹具指纹，构建迷你相似索引（与生产折叠口径一致）
    const keys = [];
    const fps = [];
    for (const { key, data } of FIXTURES) {
      const analyzed = await svc.analyzeSmiles(data[0]);
      assert.ok(analyzed, `夹具 SMILES 应可解析：${data[18]} ${data[0]}`);
      keys.push(key);
      fps.push(Buffer.from(svc.fold2048to1024(analyzed.fp2048)));
    }
    writeFileSync(join(simDir, "keys.json.gz"), gzipSync(JSON.stringify(keys)));
    writeFileSync(join(simDir, "morgan1024.bin"), Buffer.concat(fps));
    writeFileSync(join(simDir, "manifest.json"), JSON.stringify({ bits: 1024 }));
    return svc;
  })();
  return svcPromise;
}

after(() => {
  if (tmpRoot) rmSync(tmpRoot, { recursive: true, force: true });
});

// ── 纯函数 ────────────────────────────────────────────────

test("formulaFromMolJson: Hill 分子式（默认原子序与隐含氢）", () => {
  const water = JSON.stringify({ defaults: { atom: { z: 6, impHs: 0 } }, molecules: [{ atoms: [{ z: 8, impHs: 2 }] }] });
  assert.equal(formulaFromMolJson(water), "H2O");
  const co2 = JSON.stringify({ defaults: { atom: { z: 6, impHs: 0 } }, molecules: [{ atoms: [{}, { z: 8 }, { z: 8 }] }] });
  assert.equal(formulaFromMolJson(co2), "CO2");
  const ethanol = JSON.stringify({ defaults: { atom: { z: 6, impHs: 0 } }, molecules: [{ atoms: [{ impHs: 3 }, { impHs: 2 }, { z: 8, impHs: 1 }] }] });
  assert.equal(formulaFromMolJson(ethanol), "C2H6O");
  assert.equal(formulaFromMolJson("not json"), null);
});

test("scoreNameMatch: 相关性梯度", () => {
  assert.equal(scoreNameMatch("Quercetin", "XXXX", "quercetin"), 100);
  assert.equal(scoreNameMatch("Quercetin 3-methyl ether", "XXXX", "quercetin"), 80);
  assert.equal(scoreNameMatch("Methyl quercetin", "XXXX", "quercetin"), 60);
  assert.equal(scoreNameMatch("Pentamethylquercetin", "XXXX", "quercetin"), 40);
  assert.equal(scoreNameMatch("Caffeine", "LFQSCWFLJHTTHZ-UHFFFAOYSA-N", "lfqscwfl"), 10);
  assert.equal(scoreNameMatch("Caffeine", "XXXX", "quercetin"), 0);
});

test("parseFormulaCounts/normalizeFormula: 元素计数与归一", () => {
  assert.deepEqual(parseFormulaCounts("C15H10O6"), { C: 15, H: 10, O: 6 });
  assert.equal(normalizeFormula("O6C15H10"), "C15H10O6");
  assert.equal(normalizeFormula("H2O"), "H2O");
  assert.equal(normalizeFormula("SO2"), "O2S"); // 无碳时全元素字母升序
  assert.equal(parseFormulaCounts("15H10"), null);
  assert.equal(parseFormulaCounts("Xx2"), null);
  assert.equal(normalizeFormula(""), null);
});

test("searchLibrary: 分子式元素序不敏感、不可解析片段回退子串", async () => {
  const svc = await getSvc();
  const scrambled = svc.searchLibrary({ formula: "O6H10C15" });
  assert.equal(scrambled.results[0].name, "Kaempferol");
  assert.equal(scrambled.results[0].formulaExact, true);

  const fragment = svc.searchLibrary({ formula: "15H10" });
  assert.equal(fragment.total, 3); // Quercetin/Kaempferol/Sulfoflavonoid X
});

test("isInchiKey: 标准格式校验", () => {
  assert.equal(isInchiKey("LFQSCWFLJHTTHZ-UHFFFAOYSA-N"), true);
  assert.equal(isInchiKey("lfqscwfljhtthz-uhfffaoysa-n"), true);
  assert.equal(isInchiKey("ABC"), false);
  assert.equal(isInchiKey(""), false);
});

// ── analyzeSmiles ─────────────────────────────────────────

test("analyzeSmiles: 分子式与 InChIKey", async () => {
  const svc = await getSvc();
  const phenol = await svc.analyzeSmiles("c1ccccc1O");
  assert.equal(phenol.formula, "C6H6O");
  assert.equal(phenol.inchikey, "ISWSIDIOOBJBQZ-UHFFFAOYSA-N");
  const caffeine = await svc.analyzeSmiles("Cn1cnc2c1c(=O)n(C)c(=O)n2C");
  assert.equal(caffeine.formula, "C8H10N4O2");
  assert.equal(await svc.analyzeSmiles("(((((("), null);
});

// ── searchLibrary ─────────────────────────────────────────

test("searchLibrary: 名称精确命中排序在前，total 为命中总数", async () => {
  const svc = await getSvc();
  const r = svc.searchLibrary({ name: "quercetin" });
  assert.equal(r.ok, true);
  assert.equal(r.total, 2);
  assert.equal(r.results[0].name, "Quercetin");
  assert.equal(r.results[0].score, 100);
  assert.equal(r.results[1].name, "Quercetin 3-methyl ether");
});

test("searchLibrary: 分子式/类群/来源科筛选取交集", async () => {
  const svc = await getSvc();
  const byFormula = svc.searchLibrary({ formula: "C15H10O6" });
  // 子串命中含精确与非精确两条，精确匹配必须排最前
  assert.equal(byFormula.total, 2);
  assert.equal(byFormula.results[0].name, "Kaempferol");
  assert.equal(byFormula.results[0].formulaExact, true);
  assert.equal(byFormula.results[1].name, "Sulfoflavonoid X");
  assert.equal(byFormula.results[1].formulaExact, false);

  const byClassString = svc.searchLibrary({ classes: "Phenols" });
  assert.deepEqual(byClassString.results.map((x) => x.name).sort(), ["4-Methylphenol", "Phenol"]);

  const byFamily = svc.searchLibrary({ family: "Fabaceae" });
  assert.deepEqual(byFamily.results.map((x) => x.name).sort(), ["Kaempferol", "Quercetin"]);

  const both = svc.searchLibrary({ name: "quercetin", classes: ["Flavonols"], family: "Malvaceae" });
  assert.equal(both.total, 1);
  assert.equal(both.results[0].name, "Quercetin 3-methyl ether");
});

test("searchLibrary: 质量/XLogP 范围与分页", async () => {
  const svc = await getSvc();
  const heavy = svc.searchLibrary({ name: "quercetin", mass_min: 310 });
  assert.deepEqual(heavy.results.map((x) => x.name), ["Quercetin 3-methyl ether"]);
  const lowLogp = svc.searchLibrary({ name: "quercetin", xlogp_max: 2.0 });
  assert.deepEqual(lowLogp.results.map((x) => x.name), ["Quercetin"]);

  const page2 = svc.searchLibrary({ name: "quercetin", limit: 1, offset: 1 });
  assert.equal(page2.total, 2);
  assert.equal(page2.count, 1);
  assert.equal(page2.offset, 1);
  assert.equal(page2.results[0].name, "Quercetin 3-methyl ether");
});

test("searchLibrary: 无条件返回空页提示；InChIKey 片段可命中", async () => {
  const svc = await getSvc();
  const empty = svc.searchLibrary({});
  assert.equal(empty.total, 0);
  assert.deepEqual(empty.results, []);
  assert.match(empty.note, /至少给出/);

  const byKey = svc.searchLibrary({ name: "lfqscwfl" });
  assert.equal(byKey.total, 1);
  assert.equal(byKey.results[0].name, "Ethanol");
  assert.equal(byKey.results[0].score, 10);
});

// ── lookupMolecule ────────────────────────────────────────

test("lookupMolecule: 精确查询与错误路径", async () => {
  const svc = await getSvc();
  const hit = svc.lookupMolecule("ISWSIDIOOBJBQZ-UHFFFAOYSA-N");
  assert.equal(hit.ok, true, hit.error);
  assert.equal(hit.molecule.name, "Phenol");
  assert.equal(hit.molecule.formula, "C6H6O");
  assert.equal(hit.molecule.smiles, "c1ccccc1O");
  assert.equal(hit.molecule.doi, "10.1000/PHENOL.1");

  const badFormat = svc.lookupMolecule("ABC");
  assert.equal(badFormat.ok, false);
  assert.match(badFormat.error, /格式不正确/);

  const missing = svc.lookupMolecule("AAAAAAAAAAAAAA-AAAAAAAAAA-N");
  assert.equal(missing.ok, false);
  assert.match(missing.error, /库中没有/);
});

// ── 相似检索 ──────────────────────────────────────────────

test("similarBySmiles: 自身命中相似度 1、回填 SMILES 与分子式，阈值生效", async () => {
  const svc = await getSvc();
  const r = await svc.similarBySmiles("CCO", { limit: 5 });
  assert.equal(r.ok, true, r.error);
  assert.equal(r.results[0].name, "Ethanol");
  assert.equal(r.results[0].similarity, 1);
  assert.equal(r.results[0].smiles, "CCO");
  assert.equal(r.query.formula, "C2H6O");
  assert.equal(r.query.inchikey, "LFQSCWFLJHTTHZ-UHFFFAOYSA-N");

  const strict = await svc.similarBySmiles("CCO", { limit: 5, minSimilarity: 0.99 });
  assert.equal(strict.ok, true);
  assert.ok(strict.results.every((x) => x.similarity >= 0.99));
  assert.ok(strict.results.some((x) => x.name === "Ethanol"));
  assert.ok(!strict.results.some((x) => x.name === "Phenol"));
});

test("similarByInchiKey: 排除自身", async () => {
  const svc = await getSvc();
  const r = await svc.similarByInchiKey("LFQSCWFLJHTTHZ-UHFFFAOYSA-N", { limit: 5 });
  assert.equal(r.ok, true, r.error);
  assert.ok(!r.results.some((x) => x.inchikey === "LFQSCWFLJHTTHZ-UHFFFAOYSA-N"));
});

test("expandedBySmiles: 种子扩展产生 analog 标记且保留 SMILES", async () => {
  const svc = await getSvc();
  const r = await svc.expandedBySmiles(
    "O=c1c(O)c(-c2ccc(O)c(O)c2)oc2cc(O)c(O)cc12",
    { limit: 8, expandSeeds: 3 }
  );
  assert.equal(r.ok, true, r.error);
  assert.equal(r.mode, "expanded");
  assert.ok(r.seeds.length >= 1);
  assert.ok(r.results.length > 0);
  assert.ok(r.results.every((x) => x.smiles));
  assert.ok(r.results.some((x) => x.matchType === "analog"));
  assert.ok(r.results.filter((x) => x.matchType === "analog").every((x) => x.seedInchikey));
});

test("papersForMolecules: 论文保留关联分子结构（无网络桩）", async () => {
  const svc = await getSvc();
  svc.paperFor = async (doi) => ({ ok: true, paper: { doi, title: `Paper ${doi}` } });
  const r = await svc.papersForMolecules([
    { doi: "10.1000/A", name: "Quercetin", smiles: "O=c1c(O)c(-c2ccc(O)c(O)c2)oc2cc(O)c(O)cc12", inchikey: "A", similarity: 0.91, matchType: "direct" },
    { doi: "10.1000/A", name: "Fisetin", smiles: "O=c1c(O)c(-c2ccc(O)c(O)c2)oc2cc(O)cc(O)c12", inchikey: "B", similarity: 0.84, matchType: "analog" },
  ]);
  assert.equal(r.ok, true);
  assert.equal(r.papers.length, 1);
  assert.equal(r.papers[0].molecules.length, 2);
  assert.ok(r.papers[0].molecules.every((m) => m.smiles));
});

// ── 子结构检索 ────────────────────────────────────────────

test("substructureSearch: SMILES 片段命中含酚环分子、不命中苯与乙醇", async () => {
  const svc = await getSvc();
  const r = await svc.substructureSearch({ smiles: "c1ccccc1O", limit: 20 });
  assert.equal(r.ok, true, r.error);
  const names = r.results.map((x) => x.name);
  assert.ok(names.includes("Phenol"), names.join(","));
  assert.ok(names.includes("4-Methylphenol"), names.join(","));
  assert.ok(!names.includes("Benzene"), names.join(","));
  assert.ok(!names.includes("Ethanol"), names.join(","));
  assert.equal(r.complete, true);
  assert.equal(r.total, r.matched);
  assert.ok(r.matched >= 2);
});

test("substructureSearch: SMARTS 模式与非法模式、扫描上限不complete", async () => {
  const svc = await getSvc();
  const bySmarts = await svc.substructureSearch({ smarts: "c1ccccc1[OH]", limit: 20 });
  assert.equal(bySmarts.ok, true, bySmarts.error);
  assert.ok(bySmarts.results.some((x) => x.name === "Phenol"));

  const bad = await svc.substructureSearch({ smiles: "(((((( " });
  assert.equal(bad.ok, false);

  const capped = await svc.substructureSearch({ smiles: "c1ccccc1", limit: 20, maxScan: 2 });
  assert.equal(capped.ok, true);
  assert.equal(capped.complete, false);
  assert.equal(capped.total, null);
  assert.equal(capped.scanned, 2);
  assert.match(capped.note, /不完整/);

  const noPattern = await svc.substructureSearch({});
  assert.equal(noPattern.ok, false);
});

test("substructureSearch exactTotal: 全量计数给出精确总数", async () => {
  const svc = await getSvc();
  const r = await svc.substructureSearch({ smiles: "c1ccccc1O", limit: 1, exactTotal: true });
  assert.equal(r.ok, true, r.error);
  assert.equal(r.complete, true);
  assert.equal(r.results.length, 1);
  assert.equal(r.total, r.matched);
  assert.ok(r.matched >= 3, `matched=${r.matched}`);

  const capped = await svc.substructureSearch({ smiles: "c1ccccc1", limit: 5, maxScan: 2, exactTotal: true });
  assert.equal(capped.complete, false);
  assert.equal(capped.total, null);
});

// ── 工具包 ────────────────────────────────────────────────

test("chem 工具: execute 与 presentResult 投影", async () => {
  const svc = await getSvc();
  const tools = Object.fromEntries(createChemTools({ chem: svc }).map((t) => [t.name, t]));
  for (const n of ["chem_analyze", "chem_search", "chem_lookup", "chem_similar", "chem_substructure", "chem_papers"]) {
    assert.ok(tools[n], `缺少工具 ${n}`);
  }

  const analyze = await tools.chem_analyze.execute({ smiles: "c1ccccc1O" });
  assert.equal(analyze.ok, true);
  assert.equal(analyze.card.formula, "C6H6O");
  assert.equal(analyze.card.inchikey, "ISWSIDIOOBJBQZ-UHFFFAOYSA-N");

  const search = await tools.chem_search.execute({ name: "quercetin" });
  assert.equal(search.ok, true);
  assert.equal(search.results[0].name, "Quercetin");
  const searchPresent = tools.chem_search.presentResult({ name: "quercetin" }, search);
  assert.equal(searchPresent.events[0].type, "chem_search");

  const searchEmpty = await tools.chem_search.execute({});
  assert.equal(searchEmpty.ok, false);
  assert.equal(searchEmpty.code, "invalid_args");

  const lookup = await tools.chem_lookup.execute({ inchikey: "ISWSIDIOOBJBQZ-UHFFFAOYSA-N" });
  assert.equal(lookup.ok, true);
  assert.equal(lookup.molecule.name, "Phenol");
  const lookupPresent = tools.chem_lookup.presentResult({}, lookup);
  assert.equal(lookupPresent.events[0].type, "chem_card");
  assert.equal(lookupPresent.events[0].card.formula, "C6H6O");

  const sub = await tools.chem_substructure.execute({ smiles: "c1ccccc1O" });
  assert.equal(sub.ok, true, sub.error);
  assert.ok(sub.results.some((x) => x.name === "Phenol"));

  const subExact = await tools.chem_substructure.execute({ smiles: "c1ccccc1O", limit: 1, exact_total: true });
  assert.equal(subExact.ok, true, subExact.error);
  assert.equal(subExact.complete, true);
  assert.equal(subExact.total, subExact.matched);
  assert.equal(subExact.results.length, 1);
  const subPresent = tools.chem_substructure.presentResult({}, sub);
  assert.equal(subPresent.events[0].type, "chem_substructure");

  const similar = await tools.chem_similar.execute({ smiles: "CCO", include_papers: false });
  assert.equal(similar.ok, true, similar.error);
  assert.equal(similar.results[0].name, "Ethanol");
  assert.deepEqual(similar.papers, []);
});

test("chem_papers 工具: DOI 并行补全（桩 paperFor，无网络）", async () => {
  const svc = await getSvc();
  const tools = Object.fromEntries(createChemTools({ chem: svc }).map((t) => [t.name, t]));
  svc.paperFor = async (doi) => ({ ok: true, paper: { doi, title: "Fixture Paper", authors: ["A One"], year: 2024, journal: "J. Fixture" } });
  try {
    const r = await tools.chem_papers.execute({ doi: "10.1000/PHENOL.1" });
    assert.equal(r.ok, true);
    assert.equal(r.papers.length, 1);
    assert.equal(r.papers[0].title, "Fixture Paper");
  } finally {
    delete svc.paperFor;
  }
});

test("工具注册表端到端执行 chem_search", async () => {
  const svc = await getSvc();
  const registry = new ToolRegistry();
  registry.include(createChemTools({ chem: svc }));
  const { result } = await registry.execute("chem_search", { name: "caffeine", classes: "Alkaloids" });
  assert.equal(result.ok, true, result.error);
  assert.equal(result.results[0].name, "Caffeine");
  assert.equal(result.total, 1);
});
