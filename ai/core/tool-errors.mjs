/**
 * 工具错误分类（P0-2 工具协议硬化）：把自由文本错误收敛为稳定错误码。
 * 模型与前端只认 code；error 文本仅供人阅读（≤300 字）。
 * retryable 默认随 code 而定，工具可声明 retry 覆盖。
 */

export const TOOL_ERROR_CODES = Object.freeze({
  UNKNOWN_TOOL: "unknown_tool",
  INVALID_ARGS: "invalid_args",
  PERMISSION_DENIED: "permission_denied",
  TASK_GUARD: "task_guard",
  TIMEOUT: "timeout",
  WORKSPACE_PATH: "workspace_path",
  WORKSPACE_NOT_FOUND: "workspace_not_found",
  WORKSPACE_TOO_LARGE: "workspace_too_large",
  PLUGIN_CONFLICT: "plugin_conflict",
  PLUGIN_NOT_FOUND: "plugin_not_found",
  PLUGIN_FAILED: "plugin_failed",
  EXECUTION_FAILED: "execution_failed",
});

const RETRYABLE_BY_CODE = new Set([TOOL_ERROR_CODES.TIMEOUT]);

/** 由错误文本/来源推断 code（顺序敏感：先具体后兜底）。 */
export function classifyToolError({ name = "", result = null, error = null } = {}) {
  const text = String(error?.message || result?.error || "");
  if (/未知工具/.test(text)) return TOOL_ERROR_CODES.UNKNOWN_TOOL;
  if (/参数校验失败/.test(text) || Array.isArray(result?.errors)) return TOOL_ERROR_CODES.INVALID_ARGS;
  if (/权限预设|不允许执行/.test(text)) return TOOL_ERROR_CODES.PERMISSION_DENIED;
  if (/尚未开始|被阻塞|处于验证中/.test(text)) return TOOL_ERROR_CODES.TASK_GUARD;
  if (/执行超时|timeout/i.test(text)) return TOOL_ERROR_CODES.TIMEOUT;
  if (/文件过大|内容过大|总大小过大|过长|上限/.test(text) && !/yet|不存在/.test(text)) {
    return /工作区|文件|内容/.test(text) ? TOOL_ERROR_CODES.WORKSPACE_TOO_LARGE : TOOL_ERROR_CODES.EXECUTION_FAILED;
  }
  if (/工具名与已注册工具冲突|工具重名|不可覆盖|不可删除|拒绝删除/.test(text)) return TOOL_ERROR_CODES.PLUGIN_CONFLICT;
  if (/插件不存在|未找到.*插件|工作区目录中没有 harness\.plugin\.json/.test(text)) return TOOL_ERROR_CODES.PLUGIN_NOT_FOUND;
  if (/插件.*失败|插件.*未激活|激活失败/.test(text)) return TOOL_ERROR_CODES.PLUGIN_FAILED;
  if (/路径不存在|文件不存在|不是目录|不存在：|没有/.test(text) && /路径|文件|目录/.test(text)) {
    return TOOL_ERROR_CODES.WORKSPACE_NOT_FOUND;
  }
  if (/路径越界|只允许.*相对路径|不能把|拒绝/.test(text)) return TOOL_ERROR_CODES.WORKSPACE_PATH;
  void name;
  return TOOL_ERROR_CODES.EXECUTION_FAILED;
}

/** 判定是否可重试：本次结果的 code 若在可重试集合，或工具显式声明 retry。 */
export function isRetryableCode(code, tool) {
  if (tool?.retry && typeof tool.retry === "object") {
    if (Array.isArray(tool.retry.retryableCodes) && tool.retry.retryableCodes.length) {
      return tool.retry.retryableCodes.includes(code);
    }
    if (tool.retry.retryable === true) return true;
    if (tool.retry.retryable === false) return false;
  }
  return RETRYABLE_BY_CODE.has(code);
}

/** 工具声明式重试上限：retry.maxAttempts（总尝试次数，含首试）夹在 1..3；未声明默认 1（不重试）。 */
export function retryLimitOf(tool) {
  const n = Number(tool?.retry?.maxAttempts ?? 1);
  return Number.isFinite(n) ? Math.max(1, Math.min(3, Math.round(n))) : 1;
}
