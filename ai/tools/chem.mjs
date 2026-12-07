/**
 * 化学工具包（内置分子工作台）：chem_analyze / chem_search / chem_lookup /
 * chem_similar / chem_substructure / chem_papers。
 * 与 workspace 解耦：不读项目目录；结果经 presentResult 投影结构卡/检索列表/论文卡。
 * 普通聊天同样可用（permission=read，locked 预设下仍可调用）。
 */
import { defineTool } from "../core/tool-contract.mjs";

function molCardFrom(result) {
  if (!result || result.ok === false) return null;
  const d = result.descriptors || {};
  return {
    smiles: result.canonical || result.smiles || "",
    formula: result.formula || "",
    inchikey: result.inchikey || "",
    exactmw: d.exactmw ?? null,
    molWt: d.molWt ?? null,
    logp: d.logp ?? null,
    tpsa: d.tpsa ?? null,
    hbd: d.hbd ?? null,
    hba: d.hba ?? null,
    rotatableBonds: d.rotatableBonds ?? null,
  };
}

export function createChemTools({ chem } = {}) {
  if (!chem) return [];
  return [
    defineTool({
      name: "chem_analyze",
      kind: "chem",
      description:
        "分析任意 SMILES（用户手绘或从分子工作台复制）：规范化 SMILES、精确质量、LogP、TPSA、HBD/HBA、可旋转键。用 RDKit.js 计算。用户问分子性质/结构是否合法时用。",
      parameters: {
        type: "object",
        properties: {
          smiles: { type: "string", description: "任意 SMILES，如 CCO、c1ccccc1O" },
        },
        required: ["smiles"],
      },
      permission: "read",
      timeoutMs: 30000,
      isConcurrencySafe: () => true,
      execute: async (args) => {
        const r = await chem.analyzeSmiles(args?.smiles);
        if (!r) return { ok: false, error: `SMILES 解析失败：${String(args?.smiles || "").slice(0, 80)}`, code: "invalid_args" };
        return { ok: true, ...r, card: molCardFrom(r) };
      },
      presentResult: (_args, result) =>
        result.ok ? { events: [{ type: "chem_card", card: molCardFrom(result) }] } : { events: [] },
    }),
    defineTool({
      name: "chem_similar",
      kind: "chem",
      description:
        "在 LOTUS 227k 中做结构检索。mode=similar 用 Morgan/Tanimoto 找整体相似；mode=substructure 把 smiles/smarts 当片段找包含它的分子；mode=expanded 先找直接相似种子，再扩展类比邻居，适合一次获得更多候选和论文。结果含 SMILES、相似度、DOI 和关联论文。",
      parameters: {
        type: "object",
        properties: {
          smiles: { type: "string", description: "任意 SMILES；substructure 模式可传片段" },
          smarts: { type: "string", description: "substructure 模式可选的 SMARTS 模式，优先级高于 smiles" },
          inchikey: { type: "string", description: "LOTUS 库内 InChIKey（与 smiles 二选一）" },
          mode: { type: "string", enum: ["similar", "substructure", "expanded"], description: "默认 similar" },
          limit: { type: "number", description: "返回条数 1–50，默认 20" },
          min_similarity: { type: "number", description: "最低相似度 0–1" },
          expand_seeds: { type: "number", description: "expanded 模式使用的种子数 1–5，默认 4" },
          include_papers: { type: "boolean", description: "是否补论文元数据，默认 true" },
        },
      },
      permission: "read",
      timeoutMs: 120000,
      isConcurrencySafe: () => true,
      execute: async (args) => {
        const mode = ["similar", "substructure", "expanded"].includes(args?.mode) ? args.mode : "similar";
        const limit = Math.min(50, Math.max(1, Number(args?.limit) || 20));
        const minSimilarity = Math.min(1, Math.max(0, Number(args?.min_similarity) || 0));
        const expandSeeds = Math.min(5, Math.max(1, Number(args?.expand_seeds) || 4));
        let r;
        if (mode === "substructure") {
          if (!args?.smarts && !args?.smiles) return { ok: false, error: "substructure 模式需要 smiles 或 smarts。", code: "invalid_args" };
          r = await chem.substructureSearch({ smarts: args?.smarts || null, smiles: args?.smiles || null, limit });
        } else if (args?.inchikey) {
          r = await chem.similarByInchiKey(args.inchikey, { limit, minSimilarity, mode, expandSeeds });
        } else if (args?.smiles) {
          r = mode === "expanded"
            ? await chem.expandedBySmiles(args.smiles, { limit, minSimilarity, expandSeeds })
            : await chem.similarBySmiles(args.smiles, { limit, minSimilarity });
        } else {
          return { ok: false, error: "请提供 smiles 或 inchikey。", code: "invalid_args" };
        }
        if (!r.ok) return r;
        const dois = [...new Set((r.results || []).map((x) => x.doi).filter(Boolean))].slice(0, 24);
        let papers = [];
        if (args?.include_papers !== false) {
          try {
            const pr = await chem.papersForMolecules(r.results || []);
            papers = pr.papers || [];
          } catch (_) { papers = []; }
        }
        return { ...r, mode, papers, dois };
      },
      presentResult: (_args, result) => {
        if (!result.ok) return { events: [] };
        const eventType = result.mode === "substructure" ? "chem_substructure" : "chem_similar";
        const events = [{ type: eventType, query: result.query, metric: result.metric, results: result.results }];
        if (Array.isArray(result.papers) && result.papers.length) {
          events.push({ type: "chem_papers", papers: result.papers });
        }
        return { events };
      },
    }),
    defineTool({
      name: "chem_papers",
      kind: "chem",
      description:
        "按 DOI 补论文信息（标题/作者/年份/期刊，OpenAlex→Crossref，带缓存与降级）。可传单个 doi 或多个 inchikeys（自动取其 LOTUS DOI）。用户问文献出处时用。",
      parameters: {
        type: "object",
        properties: {
          doi: { type: "string", description: "单个 DOI，如 10.1021/np50055a006" },
          inchikeys: { type: "array", items: { type: "string" }, description: "LOTUS InChIKey 数组，取其 DOI 对应论文" },
        },
      },
      permission: "read",
      timeoutMs: 60000,
      isConcurrencySafe: () => true,
      execute: async (args) => {
        let dois = [];
        if (args?.doi) dois = [args.doi];
        else if (Array.isArray(args?.inchikeys) && args.inchikeys.length) {
          dois = args.inchikeys
            .map((k) => chem.getMetaSync(String(k).trim().toUpperCase())?.doi)
            .filter(Boolean)
            .slice(0, 12);
        } else {
          return { ok: false, error: "请提供 doi 或 inchikeys。", code: "invalid_args" };
        }
        const uniq = [...new Set(dois)].slice(0, 12);
        const settled = await Promise.all(uniq.map((d) => chem.paperFor(d).catch(() => null)));
        const papers = settled.map((r) => r?.paper).filter(Boolean);
        if (!papers.length) return { ok: false, error: "未能取得论文元数据（已降级为空）。" };
        return { ok: true, papers, count: papers.length };
      },
      presentResult: (_args, result) =>
        result.ok && result.papers ? { events: [{ type: "chem_papers", papers: result.papers }] } : { events: [] },
    }),
    defineTool({
      name: "chem_search",
      kind: "chem",
      description:
        "在 LOTUS 分子库中按名称/分子式/类群/来源科/质量范围/XLogP 筛选分子。name 为子串匹配且按相关性排序（精确名优先）；classes 用拉丁分类名（如 Flavonoids、Alkaloids），可传数组或逗号分隔字符串；family 是来源科拉丁名（如 Fabaceae）。至少给出一个筛选条件。返回 total（命中总数）与本页结果，可用 offset 翻页。用户问「库里有哪些某类/某式/某个名称的分子」时用，不要凭记忆回答。",
      parameters: {
        type: "object",
        properties: {
          name: { type: "string", description: "名称子串，如 quercetin、caffeine" },
          formula: { type: "string", description: "分子式子串，如 C15H10O6" },
          classes: { type: "string", description: "类群，逗号分隔，如 Flavonoids,Flavonols" },
          family: { type: "string", description: "来源科拉丁名，如 Fabaceae、Asteraceae" },
          mass_min: { type: "number", description: "质量下限（精确质量）" },
          mass_max: { type: "number", description: "质量上限" },
          xlogp_min: { type: "number", description: "XLogP 下限" },
          xlogp_max: { type: "number", description: "XLogP 上限" },
          limit: { type: "number", description: "每页条数，1–50，默认 20" },
          offset: { type: "number", description: "分页偏移，默认 0" },
        },
      },
      permission: "read",
      timeoutMs: 60000,
      isConcurrencySafe: () => true,
      execute: async (args) => {
        const hasCriteria = Boolean(
          String(args?.name || "").trim() || String(args?.formula || "").trim() ||
          (Array.isArray(args?.classes) ? args.classes.length : String(args?.classes || "").trim()) ||
          String(args?.family || "").trim() ||
          args?.mass_min != null || args?.mass_max != null || args?.xlogp_min != null || args?.xlogp_max != null,
        );
        if (!hasCriteria) {
          return { ok: false, error: "chem_search 至少需要一个筛选条件：name / formula / classes / family / mass_min / mass_max / xlogp_min / xlogp_max。", code: "invalid_args" };
        }
        return chem.searchLibrary({
          name: args?.name || "",
          formula: args?.formula || "",
          classes: args?.classes || [],
          family: args?.family || "",
          mass_min: args?.mass_min ?? null,
          mass_max: args?.mass_max ?? null,
          xlogp_min: args?.xlogp_min ?? null,
          xlogp_max: args?.xlogp_max ?? null,
          limit: args?.limit,
          offset: args?.offset,
        });
      },
      presentResult: (args, result) =>
        result.ok
          ? { events: [{ type: "chem_search", query: args || {}, metric: "LOTUS 库检索（名称/分子式/类群/来源科/质量/XLogP）", total: result.total, results: result.results }] }
          : { events: [] },
    }),
    defineTool({
      name: "chem_lookup",
      kind: "chem",
      description:
        "按 InChIKey 精确查询单个 LOTUS 分子的完整元数据（名称/分子式/质量/XLogP/类群/来源科/DOI/SMILES）。用户已给出 InChIKey、需要核对这个分子是否存在及其出处时用。",
      parameters: {
        type: "object",
        properties: {
          inchikey: { type: "string", description: "27 位标准 InChIKey，如 LFQSCWFLJHTTHZ-UHFFFAOYSA-N" },
        },
        required: ["inchikey"],
      },
      permission: "read",
      timeoutMs: 30000,
      isConcurrencySafe: () => true,
      execute: async (args) => chem.lookupMolecule(args?.inchikey || ""),
      presentResult: (_args, result) => {
        if (!result.ok || !result.molecule) return { events: [] };
        const m = result.molecule;
        return {
          events: [{
            type: "chem_card",
            card: {
              smiles: m.smiles || "",
              formula: m.formula || "",
              inchikey: m.inchikey || "",
              exactmw: m.mass ?? null,
              molWt: null,
              logp: m.xlogp ?? null,
              tpsa: null,
              hbd: null,
              hba: null,
              rotatableBonds: null,
            },
          }],
        };
      },
    }),
    defineTool({
      name: "chem_substructure",
      kind: "chem",
      description:
        "子结构检索：在 LOTUS 库中找含指定结构片段的分子。传 smiles（如 c1ccccc1O 表示酚环片段）或更精确的 smarts 模式（如 c1ccccc1[OH]、CC(=O)[O,N]）。默认收集满 limit 即停（complete=false、total=null，matched 非总数）；exact_total=true 时扫完全库计数，complete=true 时 total 为全部匹配数。用户问「含某片段/官能团的分子」时用；要整体相似而非片段包含时用 chem_similar。",
      parameters: {
        type: "object",
        properties: {
          smiles: { type: "string", description: "结构片段 SMILES，如 c1ccccc1O（与 smarts 二选一）" },
          smarts: { type: "string", description: "SMARTS 模式，如 c1ccccc1[OH]（与 smiles 二选一，优先）" },
          limit: { type: "number", description: "返回条数，1–50，默认 8" },
          offset: { type: "number", description: "分页偏移，默认 0" },
          max_scan: { type: "number", description: "最多扫描的库条目数，默认 300000（全库）" },
          exact_total: { type: "boolean", description: "是否全量计数：true 时扫完全库给出精确总数 total（较慢）；默认 false（收集满 limit 即停）" },
        },
      },
      permission: "read",
      timeoutMs: 120000,
      isConcurrencySafe: () => true,
      execute: async (args) => {
        if (!args?.smarts && !args?.smiles) {
          return { ok: false, error: "请提供 smarts 或 smiles（二选一）。", code: "invalid_args" };
        }
        return chem.substructureSearch({
          smarts: args?.smarts || null,
          smiles: args?.smiles || null,
          limit: args?.limit,
          offset: args?.offset,
          maxScan: args?.max_scan,
          exactTotal: args?.exact_total === true,
        });
      },
      presentResult: (args, result) =>
        result.ok
          ? { events: [{ type: "chem_substructure", query: result.query || args || {}, metric: result.metric || "子结构检索", results: result.results }] }
          : { events: [] },
    }),
  ];
}
