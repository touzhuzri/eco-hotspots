/**
 * 工具结果归一化（P0-2 工具协议硬化）：所有工具出口收敛为同一契约
 *   { ok: boolean, error?: string, code?: string, data?: any }
 * 执行层额外产出 TraceRecord：{toolName, callId, startedAt, endedAt, durationMs, ok, error?, code?, attempts?, argsSummary}
 * 校验失败 / 超时 / 权限拒绝 / 执行异常都在此归一为 ok=false，绝不抛给 Loop。
 * 错误码分类见 tool-errors.mjs；code 在归一/分类层补齐，不覆盖工具显式声明。
 */

// 模型可见错误上限（与 tool-contract 既有 300 字口径对齐，错误全文只进服务端日志）
const MAX_ERROR_CHARS = 300;

function errText(err) {
  return String(err?.message || err || "未知错误").slice(0, MAX_ERROR_CHARS);
}

/**
 * 把任意工具返回值归一为 { ok, error?, data? }。
 * - 已归一形状（ok 为布尔）原样透传业务字段，并把其余字段收进 data 供投影；
 *   但前端/模型仍能看到顶层业务字段（entries/content/stdout...），此处只保证契约字段齐全。
 * - 非对象返回值包进 data。
 * - 抛错由调用方转成 { ok:false, error }。
 */
export function normalizeToolResult(raw) {
  if (raw && typeof raw === "object" && !Array.isArray(raw) && typeof raw.ok === "boolean") {
    const out = { ...raw };
    if (!out.ok && !out.error) out.error = "工具执行失败";
    if (out.ok && out.error) delete out.error;
    out.data = raw.data !== undefined ? raw.data : pickData(raw);
    return out;
  }
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    // 无 ok 字段的老式返回：有 error 视为失败，否则成功
    const failed = !!raw.error;
    return {
      ...raw,
      ok: !failed,
      ...(failed ? { error: errText(raw.error) } : {}),
      data: pickData(raw),
    };
  }
  return { ok: true, data: raw === undefined ? null : raw };
}

function pickData(raw) {
  const { ok: _ok, error: _e, ...rest } = raw || {};
  return Object.keys(rest).length ? rest : null;
}

/** 异常 → 归一失败结果。 */
export function toolErrorResult(err) {
  return { ok: false, error: errText(err) };
}

/** 参数摘要（供 TraceRecord 与前端小字）：短、可序列化。 */
export function summarizeArgs(args) {
  if (!args || typeof args !== "object") return "";
  const parts = [];
  for (const [k, v] of Object.entries(args)) {
    if (v === undefined || v === null || v === "") continue;
    let s;
    if (typeof v === "string") s = v.length > 48 ? `${v.slice(0, 48)}…` : v;
    else if (typeof v === "number" || typeof v === "boolean") s = String(v);
    else if (Array.isArray(v)) s = `[${v.length} 项]`;
    else s = "{…}";
    parts.push(`${k}=${s}`);
    if (parts.length >= 4) break;
  }
  return parts.join(" ");
}

/** 构造一条工具轨迹记录（时间戳走 ISO，便于前端与日志统一展示）。 */
export function makeTrace({ toolName, callId, startedAtMs, endedAtMs, result, args, attempts }) {
  const ok = result?.ok === true;
  const code = ok ? null : result?.code || null;
  const att = attempts ?? result?.attempts;
  return {
    toolName: String(toolName || ""),
    callId: callId ? String(callId) : "",
    startedAt: new Date(startedAtMs).toISOString(),
    endedAt: new Date(endedAtMs).toISOString(),
    durationMs: Math.max(0, Math.round(endedAtMs - startedAtMs)),
    ok,
    ...(ok ? {} : { error: errText(result?.error || "工具执行失败") }),
    ...(code ? { code } : {}),
    ...(att != null ? { attempts: att } : {}),
    argsSummary: summarizeArgs(args),
  };
}
