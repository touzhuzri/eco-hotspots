/**
 * Token 预算与上下文分层（P0-3）。
 *
 * 分层（优先级从高到低，压缩只动低层）：
 *   L0 任务权威：任务状态机全量（goal/state/plan/currentStep/doneCriteria/evidence/blockedReason）
 *   L1 工作集：最近文件引用、最近工具轨迹、会话记忆键、附件名（短投影）
 *   L2 历史尾窗：最近 N 条 user/assistant 原文
 *   L3 摘要：更早历史折叠为结构化摘要（只保留要点/文件/结论，不保留全文）
 *
 * 估算口径：字符数 / 4 ≈ tokens（中文偏保守估算；只用于预算决策与指标展示，不冒充真实 tokenizer）。
 * 预算 env：AI_CONTEXT_TOKEN_BUDGET（默认 32000）、AI_CONTEXT_RECENT_MESSAGES（默认 12）。
 * 本模块纯函数：不发事件、不改入参；治理由 AgentLoop 调用并投影 context_budget 事件。
 */
import { normalizeTask } from "./task-state.mjs";

export const DEFAULT_TOKEN_BUDGET = 32000;
export const DEFAULT_RECENT_MESSAGES = 12;

export function clampTokenBudget(value) {
  const n = Number(value ?? DEFAULT_TOKEN_BUDGET);
  return Number.isFinite(n) ? Math.max(4000, Math.min(200000, Math.round(n))) : DEFAULT_TOKEN_BUDGET;
}

export function clampRecentMessages(value) {
  const n = Number(value ?? DEFAULT_RECENT_MESSAGES);
  return Number.isFinite(n) ? Math.max(2, Math.min(60, Math.round(n))) : DEFAULT_RECENT_MESSAGES;
}

/** 粗估 token：CJK 每字约 1，ASCII 每 4 字约 1；取混合估算避免中文严重低估。 */
export function estimateTokens(text) {
  const s = String(text ?? "");
  if (!s) return 0;
  let cjk = 0;
  let other = 0;
  for (const ch of s) {
    const code = ch.codePointAt(0) || 0;
    if (
      (code >= 0x4e00 && code <= 0x9fff) ||
      (code >= 0x3400 && code <= 0x4dbf) ||
      (code >= 0xf900 && code <= 0xfaff) ||
      (code >= 0x3040 && code <= 0x30ff) ||
      (code >= 0xac00 && code <= 0xd7af)
    ) {
      cjk += 1;
    } else {
      other += 1;
    }
  }
  return Math.ceil(cjk + other / 4);
}

export function estimateMessagesTokens(messages) {
  if (!Array.isArray(messages)) return 0;
  let total = 0;
  for (const m of messages) {
    total += estimateTokens(messageText(m)) + 4;
    if (Array.isArray(m?.tool_calls)) {
      total += estimateTokens(JSON.stringify(m.tool_calls));
    }
  }
  return total;
}

function messageText(m) {
  if (!m) return "";
  if (typeof m.content === "string") return m.content;
  if (Array.isArray(m.content)) {
    return m.content.map((c) => (typeof c === "string" ? c : c?.text || "")).join("\n");
  }
  return "";
}

/** 历史投影（兼容旧 projectHistory 签名）：只留 user/assistant，取最近 limit 条。 */
export function projectHistory(history, { limit = DEFAULT_RECENT_MESSAGES } = {}) {
  if (!Array.isArray(history)) return [];
  return history
    .filter((m) => m && (m.role === "user" || m.role === "assistant"))
    .slice(-Math.max(0, limit))
    .map((m) => ({ role: m.role, content: String(m.content || "") }));
}

const ARRAY_KEYS = ["entries", "items", "results", "hits", "lines"];

/** 工具结果压缩（供模型回填/前端投影共用逻辑）：超限保留结构化骨架与预览。 */
export function compactToolResult(name, result, { maxChars = 8000 } = {}) {
  void name;
  let serialized;
  try {
    serialized = JSON.stringify(result);
  } catch (_) {
    return { ok: false, error: "工具结果无法序列化" };
  }
  if (!serialized || serialized.length <= maxChars) return result;

  const out = { ok: result?.ok };
  if (result?.code) out.code = result.code;
  for (const key of ["count", "path", "tool", "attempts", "application"]) {
    if (result?.[key] != null) out[key] = result[key];
  }
  for (const key of ARRAY_KEYS) {
    if (Array.isArray(result?.[key])) out[key] = result[key].slice(0, 8);
  }
  if (typeof result?.content === "string") out.contentPreview = result.content.slice(0, 2000);
  if (typeof result?.stdout === "string") out.stdout = result.stdout.slice(0, 2000);
  if (result?.stderr) out.stderr = String(result.stderr).slice(0, 1000);
  if (result?.task && typeof result.task === "object") out.task = slimTask(result.task);
  if (result?.error) out.error = result.error;
  if (result?.truncated != null) out.truncated = result.truncated;
  out.note = "结果已截断，仅保留前几项";
  return out;
}

function compactToolContent(content, maxChars) {
  if (typeof content !== "string" || content.length <= maxChars) return content;
  try {
    const parsed = JSON.parse(content);
    if (parsed && typeof parsed === "object") {
      const slim = slimToolValue(parsed);
      const text = JSON.stringify(slim);
      if (text.length <= maxChars) return text;
      return `${text.slice(0, maxChars)}\n…（工具结果已压缩）`;
    }
  } catch (_) {
    // 非 JSON 工具结果按文本截断
  }
  return `${content.slice(0, maxChars)}\n…（工具结果已压缩）`;
}

/** 保留契约字段与关键证据，压掉大数组与长文本。 */
function slimToolValue(value) {
  if (!value || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.slice(0, 8);
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (k === "data" && v && typeof v === "object") {
      out[k] = slimToolValue(v);
    } else if (ARRAY_KEYS.includes(k) && Array.isArray(v)) {
      out[k] = v.slice(0, 8);
    } else if (k === "task" && v && typeof v === "object") {
      out[k] = slimTask(v);
    } else if (typeof v === "string" && v.length > 4000) {
      out[k] = `${v.slice(0, 2000)}\n…（已压缩，原文 ${v.length} 字）`;
    } else {
      out[k] = v;
    }
  }
  return out;
}

/** 任务压缩：保留权威字段全量（goal/state/plan/doneCriteria/evidence/blockedReason），不丢判据与证据。 */
export function slimTask(task) {
  const t = normalizeTask(task);
  if (!t) return null;
  return t;
}

/** 原地压缩历史 tool 消息；system/user/assistant 正文不动（L2/L3 由 governContext 处理）。 */
export function compactMessages(messages, { maxToolChars = 8000 } = {}) {
  if (!Array.isArray(messages)) return messages;
  for (const message of messages) {
    if (message?.role === "tool") {
      message.content = compactToolContent(message.content, maxToolChars);
    }
  }
  return messages;
}

/** 从一条消息抽取文件引用（path/file 等字段或正文中的相对路径片段）。 */
function fileRefsOf(message) {
  const refs = new Set();
  const text = messageText(message);
  // 工具回填 JSON 里的 path 字段最可靠
  if (message?.role === "tool" && typeof message.content === "string") {
    try {
      const parsed = JSON.parse(message.content);
      const walk = (v) => {
        if (!v || typeof v !== "object") return;
        if (typeof v.path === "string" && v.path && v.path !== ".") refs.add(v.path);
        for (const val of Object.values(v)) walk(val);
      };
      walk(parsed);
    } catch (_) {}
  }
  for (const m of text.matchAll(/[A-Za-z0-9_.\-]+\/[A-Za-z0-9_.\-/]+|[A-Za-z0-9_.\-]+\.(?:md|txt|js|mjs|json|csv|html|css|py)\b/g)) {
    if (m[0].length >= 3 && m[0].length <= 120) refs.add(m[0]);
  }
  if (message?.tool_calls) {
    for (const call of message.tool_calls) {
      try {
        const args = JSON.parse(call?.function?.arguments || "{}");
        if (typeof args.path === "string" && args.path) refs.add(args.path);
        if (typeof args.target === "string" && args.target) refs.add(args.target);
      } catch (_) {}
    }
  }
  return [...refs];
}

function toolNameOf(message) {
  return String(message?.name || "");
}

/**
 * 工作集投影：最近文件引用（去重保序，≤12）、最近工具名（≤8）、记忆键（≤20）。
 * 返回纯数据，供 system 注入与指标共用。
 */
export function buildWorkingSet({ messages = [], state = null, maxFiles = 12 } = {}) {
  const files = [];
  const seen = new Set();
  const toolNames = [];
  const seenTools = new Set();
  const list = Array.isArray(messages) ? messages : [];
  for (let i = list.length - 1; i >= 0 && files.length < maxFiles; i--) {
    for (const ref of fileRefsOf(list[i])) {
      if (!seen.has(ref)) {
        seen.add(ref);
        files.push(ref);
        if (files.length >= maxFiles) break;
      }
    }
  }
  for (let i = list.length - 1; i >= 0 && toolNames.length < 8; i--) {
    const n = toolNameOf(list[i]) || (list[i]?.tool_calls || []).map((c) => c?.function?.name).find(Boolean) || "";
    if (n && !seenTools.has(n)) {
      seenTools.add(n);
      toolNames.push(n);
    }
  }
  const memoryKeys = state?.memory && typeof state.memory === "object" ? Object.keys(state.memory).slice(0, 20) : [];
  return { files, toolNames, memoryKeys };
}

/** 摘要文本：更早历史折叠要点（用户目标、文件、工具、最近结论片段）。 */
export function summarizeHistory(older, { maxChars = 4000 } = {}) {
  if (!Array.isArray(older) || !older.length) return "";
  const userGoals = [];
  const fileSet = new Set();
  const toolSet = new Set();
  let lastAssistant = "";
  for (const m of older) {
    const text = messageText(m).trim();
    if (m.role === "user" && text) userGoals.push(text.replace(/\s+/g, " ").slice(0, 120));
    if (m.role === "assistant" && text) lastAssistant = text.replace(/\s+/g, " ").slice(0, 300);
    for (const f of fileRefsOf(m)) fileSet.add(f);
    const tn = toolNameOf(m);
    if (tn) toolSet.add(tn);
    for (const c of m?.tool_calls || []) {
      if (c?.function?.name) toolSet.add(c.function.name);
    }
  }
  const lines = [];
  if (userGoals.length) lines.push(`早期目标：${userGoals.slice(-3).join("；")}`);
  if (fileSet.size) lines.push(`涉及文件：${[...fileSet].slice(0, 12).join("、")}`);
  if (toolSet.size) lines.push(`用过的工具：${[...toolSet].slice(0, 12).join("、")}`);
  if (lastAssistant) lines.push(`最近结论片段：${lastAssistant}`);
  const text = lines.join("\n");
  return text.length <= maxChars ? text : `${text.slice(0, maxChars)}\n…（摘要已截断）`;
}

/**
 * 分层治理：按 token 预算裁剪 messages（原地返回新数组，不改原数组消息对象除 tool 压缩外）。
 * 结构：[system(保留), ...(summary? 以 user 角色注入摘要), ...recentTail]
 * 任务权威（L0）不在 messages 里（由 state + system taskLine 承担），此处只保证不丢最近尾窗与摘要。
 * 返回 { messages, metrics }。
 */
export function governContext(messages, { budgetTokens = DEFAULT_TOKEN_BUDGET, recentLimit = DEFAULT_RECENT_MESSAGES, state = null } = {}) {
  const budget = clampTokenBudget(budgetTokens);
  const recentN = clampRecentMessages(recentLimit);
  const input = Array.isArray(messages) ? messages : [];
  const compacted = input.map((m) => (m?.role === "tool" ? { ...m, content: compactToolContent(String(m.content || ""), 8000) } : m));

  const systemMsg = compacted.find((m) => m.role === "system") || null;
  const body = compacted.filter((m) => m.role !== "system");
  let tailStart = Math.max(0, body.length - recentN);
  // tool 消息必须跟随带 tool_calls 的 assistant；窗口不能从工具回填中间切开。
  while (tailStart > 0 && body[tailStart]?.role === "tool") tailStart -= 1;
  const tail = body.slice(tailStart);
  const older = body.slice(0, tailStart);
  const summaryText = older.length ? summarizeHistory(older) : "";
  const summaryMsg = summaryText
    ? { role: "user", content: `【早期历史摘要（已压缩，更早原文不再带入）】\n${summaryText}` }
    : null;

  let assembled = [...(systemMsg ? [systemMsg] : []), ...(summaryMsg ? [summaryMsg] : []), ...tail];
  let tokens = estimateMessagesTokens(assembled);
  let dropped = 0;

  // 仍超预算：按完整 user turn 丢弃，避免留下孤立 tool 消息破坏模型协议。
  while (tokens > budget && assembled.length > 2) {
    const turnStarts = [];
    for (let i = 0; i < assembled.length; i++) {
      const m = assembled[i];
      if (m !== summaryMsg && m?.role === "user") turnStarts.push(i);
    }
    if (turnStarts.length < 2) break;
    const start = turnStarts[0];
    const end = turnStarts[1];
    dropped += end - start;
    assembled.splice(start, end - start);
    tokens = estimateMessagesTokens(assembled);
  }

  const workingSet = buildWorkingSet({ messages: assembled, state });
  const task = normalizeTask(state?.task);
  const metrics = {
    budgetTokens: budget,
    estimatedTokens: tokens,
    systemTokens: systemMsg ? estimateMessagesTokens([systemMsg]) : 0,
    summaryTokens: summaryMsg ? estimateMessagesTokens([summaryMsg]) : 0,
    recentTokens: estimateMessagesTokens(tail),
    messageCount: assembled.length,
    droppedMessages: dropped,
    compactedToolResults: compacted.filter((m, i) => m?.role === "tool" && m.content !== input[i]?.content).length,
    recentLimit: recentN,
    hasSummary: !!summaryMsg,
    workingSetFiles: workingSet.files.length,
    taskState: task?.state || null,
  };
  return { messages: assembled, metrics, workingSet };
}
