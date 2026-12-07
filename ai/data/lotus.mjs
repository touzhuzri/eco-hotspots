import { existsSync, readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";

/** LOTUS 精简索引服务：按 class/family/formula/质量/XLogP/名称筛选与聚合。 */
export class LotusService {
  constructor({ dataDir } = {}) {
    if (!dataDir) throw new Error("LotusService requires dataDir");
    this.dataDir = dataDir;
    this._molecules = null;
  }

  load() {
    if (this._molecules) return this._molecules;
    const files = existsSync(this.dataDir)
      ? readdirSync(this.dataDir).filter((f) => f.endsWith(".json.gz"))
      : [];
    const out = [];
    for (const f of files) {
      let obj;
      try {
        obj = JSON.parse(gunzipSync(readFileSync(join(this.dataDir, f))).toString("utf8"));
      } catch (_) {
        continue;
      }
      for (const [key, v] of Object.entries(obj)) {
        if (!Array.isArray(v)) continue;
        const str = (x) => (typeof x === "string" ? x : "");
        out.push({
          key,
          smiles: str(v[0]),
          formula: str(v[1]),
          mass: Number(v[2]) || 0,
          xlogp: Number(v[3]) || 0,
          classes: Array.isArray(v[4]) ? v[4].filter((c) => typeof c === "string") : [],
          family: str(v[6]),
          name: str(v[18]),
        });
      }
    }
    this._molecules = out;
    console.log(`[ai] loaded ${out.length} LOTUS molecules`);
    return out;
  }

  count() {
    return this.load().length;
  }

  match(m, f) {
    if (f.mass_min != null && m.mass < f.mass_min) return false;
    if (f.mass_max != null && m.mass > f.mass_max) return false;
    if (f.xlogp_min != null && m.xlogp < f.xlogp_min) return false;
    if (f.xlogp_max != null && m.xlogp > f.xlogp_max) return false;
    if (f.family && !m.family.toLowerCase().includes(String(f.family).toLowerCase())) return false;
    if (f.formula && !m.formula.toLowerCase().includes(String(f.formula).toLowerCase())) return false;
    if (f.name_contains) {
      const q = String(f.name_contains).toLowerCase();
      if (!m.name.toLowerCase().includes(q)) return false;
    }
    const classes = (f.classes || []).map((x) => String(x).toLowerCase());
    if (
      classes.length &&
      !classes.some((c) => m.classes.some((mc) => mc.toLowerCase().includes(c)))
    ) {
      return false;
    }
    if (f.class_contains) {
      const c = String(f.class_contains).toLowerCase();
      if (!m.classes.some((mc) => mc.toLowerCase().includes(c))) return false;
    }
    return true;
  }

  query(args = {}) {
    const all = this.load();
    const f = { ...(args.filters || {}), ...args };
    const matched = all.filter((m) => this.match(m, f));
    const groupBy = args.group_by === "class" ? "class" : "family";
    const counts = new Map();
    for (const m of matched) {
      const key = groupBy === "class" ? m.classes[0] || "未分类" : m.family || "未标注";
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    const groups = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, Math.min(12, Number(args.group_limit) || 8))
      .map(([label, value]) => ({ label, value }));
    const limit = Math.min(20, Math.max(1, Number(args.limit) || 5));
    const samples = matched.slice(0, limit).map((m) => ({
      inchikey: m.key,
      name: m.name || m.key,
      formula: m.formula,
      mass: m.mass,
      xlogp: m.xlogp,
      family: m.family,
      classes: m.classes,
    }));
    return {
      ok: true,
      count: matched.length,
      total: all.length,
      group_by: groupBy,
      groups,
      samples,
      source: "LOTUS frozen 260413",
      note: "类群/层位字段未纳入 slim index；当前支持 classes/family/formula/mass/xlogp/name。",
    };
  }

  explain(args = {}) {
    const keys = Array.isArray(args.inchikeys) ? args.inchikeys : [];
    const map = new Map(this.load().map((m) => [m.key, m]));
    const molecules = keys
      .map((k) => map.get(k))
      .filter(Boolean)
      .map((m) => ({
        inchikey: m.key,
        name: m.name || m.key,
        formula: m.formula,
        mass: m.mass,
        xlogp: m.xlogp,
        family: m.family,
        classes: m.classes,
        source: "LOTUS frozen 260413",
      }));
    return {
      ok: true,
      molecules,
      note: "解释必须基于这些字段，不得补充未给出的药效/安全性结论。",
    };
  }
}
