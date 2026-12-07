/**
 * 右侧卡片「结构相似分子」的纯逻辑层（无 DOM 依赖，供 DetailPanel 与单测共用）。
 *
 * 数据通路：POST /api/ai/chem/similar { inchikey, limit, min_similarity, include_papers:false }
 * —— 与智能体化学工作台走同一后端接口（ChemService.similarByInchiKey，Morgan + Tanimoto 对
 * LOTUS 全库扫描并排除自身）；include_papers=false 避免卡片里为等论文元数据拖慢首屏。
 * 解析结果在世界树已有分子点中定位：优先精选分子（mol:…），其次结构云点（ls:<InChIKey>）；
 * 两者都没有则返回 null，由卡片把该条置为不可点并说明原因。
 */

export const SIMILAR_ENDPOINT = "/api/ai/chem/similar";

/** 相似度 0–1 → 百分比文案，如 0.872 → "87.2%"；非法值返回 "—"。 */
export function formatSimilarity(value) {
  if (value == null || value === "") return "—";
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  return `${(Math.max(0, Math.min(1, n)) * 100).toFixed(1)}%`;
}

/**
 * 按相似度阈值过滤并按相似度降序返回新数组（不改入参）。
 * threshold 会被夹到 0–1；相似度须为有限数且 > 0（后端已保证 >0，这里再兜底）。
 */
export function filterBySimilarity(results, threshold = 0) {
  const t = Math.min(1, Math.max(0, Number(threshold) || 0));
  return (Array.isArray(results) ? results : [])
    .filter((r) => {
      const n = Number(r?.similarity);
      return Number.isFinite(n) && n > 0 && n >= t;
    })
    .slice()
    .sort((a, b) => Number(b.similarity) - Number(a.similarity));
}

/**
 * 在分子点数组中按 InChIKey 定位可跳转的点。
 * points 顺序即 buildMoleculePoints 的输出（精选分子在前、结构云在后），find 天然优先精选卡。
 * 还覆盖点上丢了 inchikey 字段、但 id 为 ls:<InChIKey> 的兜底情形。
 */
export function resolveSimilarPoint(inchikey, points) {
  const key = String(inchikey || "").trim().toUpperCase();
  if (!key || !Array.isArray(points)) return null;
  return (
    points.find(
      (p) => p && String(p.inchikey || "").trim().toUpperCase() === key
    ) ||
    points.find((p) => p && p.id === `ls:${key}`) ||
    null
  );
}

/**
 * 按 InChIKey 请求相似分子。成功返回完整响应体（含 results、metric、query）；
 * 网络失败、HTTP 非 2xx 或服务端 ok=false 时抛 Error，message 为可读文案（卡片直接展示）。
 */
export async function fetchSimilarByInchiKey(
  inchikey,
  {
    limit = 20,
    minSimilarity = 0,
    endpoint = SIMILAR_ENDPOINT,
    fetchImpl = null,
  } = {}
) {
  const key = String(inchikey || "").trim().toUpperCase();
  if (!key) throw new Error("缺少 InChIKey，无法检索相似分子");
  const doFetch =
    fetchImpl ||
    (typeof fetch === "function" ? fetch.bind(globalThis) : null);
  if (!doFetch) throw new Error("当前环境不支持 fetch，无法检索相似分子");

  const lim = Math.min(20, Math.max(1, Number(limit) || 20));
  const min = Math.min(1, Math.max(0, Number(minSimilarity) || 0));
  let res;
  try {
    res = await doFetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        inchikey: key,
        limit: lim,
        min_similarity: min,
        include_papers: false,
      }),
    });
  } catch (err) {
    throw new Error(`相似检索服务不可达：${err?.message || err}`);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.ok === false) {
    throw new Error(data?.error || `相似检索失败（HTTP ${res.status}）`);
  }
  return data;
}
