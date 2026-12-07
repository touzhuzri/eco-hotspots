import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";

const POP = new Uint8Array(256);
for (let i = 0; i < 256; i++) POP[i] = (i & 1) + POP[i >> 1];

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (_) {
    return null;
  }
}

/** Morgan 指纹相似分子服务（Tanimoto）。 */
export class SimilarityService {
  constructor({ simDir } = {}) {
    if (!simDir) throw new Error("SimilarityService requires simDir");
    this.simDir = simDir;
    this._index = null;
    this._loaded = false;
  }

  load() {
    if (this._loaded) return this._index;
    this._loaded = true;
    const keysPath = join(this.simDir, "keys.json.gz");
    const metaPath = join(this.simDir, "meta.json.gz");
    const fpPath = join(this.simDir, "morgan1024.bin");
    const manifestPath = join(this.simDir, "manifest.json");
    if (!existsSync(keysPath) || !existsSync(fpPath)) return null;
    try {
      const keys = JSON.parse(gunzipSync(readFileSync(keysPath)).toString("utf8"));
      const meta = existsSync(metaPath)
        ? JSON.parse(gunzipSync(readFileSync(metaPath)).toString("utf8"))
        : keys.map((key) => ({ key }));
      const manifest = readJson(manifestPath) || {};
      const bits = Number(manifest.bits) || 1024;
      const bytes = bits / 8;
      const fp = readFileSync(fpPath);
      if (fp.length !== keys.length * bytes) {
        console.error("[ai] similarity index size mismatch");
        return null;
      }
      const index = new Map();
      keys.forEach((k, i) => index.set(k, i));
      this._index = { keys, meta, fp, bits, bytes, index };
      console.log(`[ai] loaded similarity index: ${keys.length} × ${bits} bits`);
      return this._index;
    } catch (err) {
      console.error("[ai] similarity load failed:", err.message);
      return null;
    }
  }

  ready() {
    return !!this.load();
  }

  tanimoto(a, b, bytes) {
    let inter = 0;
    let union = 0;
    for (let i = 0; i < bytes; i++) {
      const x = a[i];
      const y = b[i];
      inter += POP[x & y];
      union += POP[x | y];
    }
    return union ? inter / union : 0;
  }

  findSimilar(args = {}) {
    const sim = this.load();
    if (!sim) {
      return {
        ok: false,
        error:
          "相似分子索引尚未构建。请先运行 pipeline/build-molecule-similarity.py 生成 data/similarity/。",
      };
    }
    const key = String(args.inchikey || "").trim();
    const idx = sim.index.get(key);
    if (idx == null) return { ok: false, error: `索引中没有 ${key}。` };
    const limit = Math.min(20, Math.max(1, Number(args.limit) || 8));
    const q = sim.fp.subarray(idx * sim.bytes, (idx + 1) * sim.bytes);
    const top = [];
    for (let i = 0; i < sim.keys.length; i++) {
      if (i === idx) continue;
      const score = this.tanimoto(q, sim.fp.subarray(i * sim.bytes, (i + 1) * sim.bytes), sim.bytes);
      if (top.length < limit) {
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
        const m = sim.meta[i] || { key: sim.keys[i] };
        return {
          inchikey: sim.keys[i],
          name: m.name || sim.keys[i],
          family: m.family || "",
          classes: m.classes || [],
          formula: m.formula || "",
          mass: m.mass || 0,
          similarity: Number(score.toFixed(4)),
        };
      });
    return {
      ok: true,
      query: { inchikey: key, name: sim.meta[idx]?.name || key },
      metric: `Morgan r=2, ${sim.bits} bit, Tanimoto`,
      results,
      source: "LOTUS frozen 260413",
    };
  }
}
