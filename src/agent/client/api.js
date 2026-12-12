/**
 * /api/ai/* 客户端：健康检查、配置、测试、文件解析与聊天流。
 * 密钥只在服务端，本层不接触任何 Key。
 */
import { streamChat, streamJobEvents } from "./sse.js";

async function requestJson(url, options = {}) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

function jsonPost(body) {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body || {}),
  };
}

export function createAgentApi() {
  return {
    streamChat,
    streamJobEvents,

    listJobs(sessionId = "", all = false) {
      const query = new URLSearchParams();
      if (sessionId) query.set("sessionId", sessionId);
      if (all) query.set("all", "1");
      return requestJson(`/api/ai/jobs?${query.toString()}`, { cache: "no-store" });
    },

    cancelJob(jobId) {
      return requestJson(`/api/ai/jobs/${encodeURIComponent(jobId)}/cancel`, jsonPost({}));
    },

    resumeJob(jobId, input = "") {
      return requestJson(`/api/ai/jobs/${encodeURIComponent(jobId)}/resume`, jsonPost({ input }));
    },

    health() {
      return requestJson("/api/ai/health", { cache: "no-store" });
    },

    getConfig() {
      return requestJson("/api/ai/config", { cache: "no-store" });
    },

    saveConfig(body) {
      return requestJson("/api/ai/config", jsonPost(body));
    },

    testConnection() {
      return requestJson("/api/ai/test", jsonPost({}));
    },

    testVision(dataUrl) {
      return requestJson("/api/ai/vision-test", jsonPost({ dataUrl }));
    },

    parseFileRemote({ name, type, data, workspaceId }) {
      return requestJson("/api/ai/file", jsonPost({ name, type, data, workspaceId }));
    },

    // ── 插件管理 ──────────────────────────────────────────
    listPlugins() {
      return requestJson("/api/ai/plugins", { cache: "no-store" });
    },

    enablePlugin(id) {
      return requestJson("/api/ai/plugins/enable", jsonPost({ id }));
    },

    disablePlugin(id) {
      return requestJson("/api/ai/plugins/disable", jsonPost({ id }));
    },

    installPlugin(bundle) {
      return requestJson("/api/ai/plugins/install", jsonPost(bundle || {}));
    },

    installPluginFromWorkspace(path, enable = true) {
      return requestJson("/api/ai/plugins/install-from-workspace", jsonPost({ path, enable }));
    },

    installPluginFromZip(dataBase64, { enable = true, id = null } = {}) {
      return requestJson("/api/ai/plugins/install-zip", jsonPost({ data: dataBase64, enable, id }));
    },

    deletePlugin(id) {
      return requestJson(`/api/ai/plugins/${encodeURIComponent(id)}`, { method: "DELETE" });
    },

    // ── 工作区文件（可选 workspaceId：按会话绑定或指定项目根解析；缺省走服务端活动项目）──
    workspaceList(path = "", workspaceId = "") {
      const wid = workspaceId ? `&workspaceId=${encodeURIComponent(workspaceId)}` : "";
      return requestJson(`/api/ai/workspace?path=${encodeURIComponent(path)}${wid}`, { cache: "no-store" });
    },

    workspaceTree(path = "", workspaceId = "") {
      const wid = workspaceId ? `&workspaceId=${encodeURIComponent(workspaceId)}` : "";
      return requestJson(`/api/ai/workspace/tree?path=${encodeURIComponent(path)}${wid}`, { cache: "no-store" });
    },

    workspaceStat(path = "", workspaceId = "") {
      const wid = workspaceId ? `&workspaceId=${encodeURIComponent(workspaceId)}` : "";
      return requestJson(`/api/ai/workspace/stat?path=${encodeURIComponent(path)}${wid}`, { cache: "no-store" });
    },

    workspaceRead(path = "", workspaceId = "") {
      const wid = workspaceId ? `&workspaceId=${encodeURIComponent(workspaceId)}` : "";
      return requestJson(`/api/ai/workspace/read?path=${encodeURIComponent(path)}${wid}`, { cache: "no-store" });
    },

    workspaceWrite(path, content, workspaceId = "") {
      return requestJson("/api/ai/workspace/write", jsonPost({ path, content, workspaceId: workspaceId || undefined }));
    },

    workspaceRemove(path, workspaceId = "") {
      const wid = workspaceId ? `&workspaceId=${encodeURIComponent(workspaceId)}` : "";
      return requestJson(`/api/ai/workspace?path=${encodeURIComponent(path)}${wid}`, { method: "DELETE" });
    },

    workspaceUpload(path, files, workspaceId = "") {
      return requestJson("/api/ai/workspace/upload", jsonPost({ path, files, workspaceId: workspaceId || undefined }));
    },

    listWorkspaceProjects() {
      return requestJson("/api/ai/workspace/projects", { cache: "no-store" });
    },

    addWorkspaceProject(root, name) {
      return requestJson("/api/ai/workspace/projects", jsonPost({ root, name }));
    },

    switchWorkspaceProject(id) {
      return requestJson("/api/ai/workspace/projects/switch", jsonPost({ id }));
    },

    removeWorkspaceProject(id) {
      return requestJson(`/api/ai/workspace/projects/${encodeURIComponent(id)}`, { method: "DELETE" });
    },

    // ── P1 会话事件 ──────────────────────────────────────
    listSessionEvents(sessionId, { afterSeq = 0, limit = 500 } = {}) {
      const qs = new URLSearchParams({ sessionId: String(sessionId || ""), afterSeq: String(afterSeq), limit: String(limit) });
      return requestJson(`/api/ai/session-events?${qs.toString()}`, { cache: "no-store" });
    },

    rebuildSession(sessionId) {
      const qs = new URLSearchParams({ sessionId: String(sessionId || "") });
      return requestJson(`/api/ai/session-events/rebuild?${qs.toString()}`, { cache: "no-store" });
    },

    deleteSessionEvents(sessionId, { workspaceId = "" } = {}) {
      const qs = new URLSearchParams({ sessionId: String(sessionId || "") });
      if (workspaceId) qs.set("workspaceId", String(workspaceId));
      return requestJson(`/api/ai/session-events?${qs.toString()}`, { method: "DELETE" });
    },

    // ── 化学工作台 ───────────────────────────────────────
    chemAnalyze(smiles) {
      return requestJson("/api/ai/chem/analyze", jsonPost({ smiles }));
    },

    chemSimilar({ smiles = "", smarts = "", inchikey = "", mode = "similar", limit = 20, minSimilarity = null, expandSeeds = 4, includePapers = null } = {}) {
      const body = { smiles, smarts: smarts || undefined, inchikey, mode, limit, expand_seeds: expandSeeds };
      if (minSimilarity != null) body.min_similarity = minSimilarity;
      if (includePapers != null) body.include_papers = includePapers;
      return requestJson("/api/ai/chem/similar", jsonPost(body));
    },

    chemSearch({ name = "", formula = "", classes = "", family = "", limit = 20, offset = 0 } = {}) {
      const qs = new URLSearchParams({ name, formula, classes, family, limit: String(limit), offset: String(offset) });
      return requestJson(`/api/ai/chem/search?${qs.toString()}`, { cache: "no-store" });
    },

    chemLookup(inchikey) {
      const qs = new URLSearchParams({ inchikey: String(inchikey || "") });
      return requestJson(`/api/ai/chem/lookup?${qs.toString()}`, { cache: "no-store" });
    },

    chemSubstructure({ smarts = "", smiles = "", limit = 20, offset = 0, exactTotal = false } = {}) {
      return requestJson("/api/ai/chem/substructure", jsonPost({ smarts: smarts || null, smiles: smiles || null, limit, offset, exact_total: !!exactTotal }));
    },

    chemPapers({ doi = "", inchikeys = [] } = {}) {
      return requestJson("/api/ai/chem/papers", jsonPost({ doi, inchikeys }));
    },

    chemSpectrumAnalyze(body = {}) {
      return requestJson("/api/ai/chem/spectrum/analyze", jsonPost(body));
    },
  };
}
