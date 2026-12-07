/** 聊天失败文案：先探健康检查，避免把上游 5xx 误报成“服务未启动”。 */
import { friendlyError } from "../core/format.js";

export { friendlyError };

export async function friendlyChatError(err) {
  const raw = String(err?.message || err);
  if (/请求体过大|payload too large|entity too large|HTTP 413/i.test(raw)) {
    return "图片或附件太大，单次请求上限约 24MB。请压缩图片或减少数量后重试。";
  }
  if (
    /50[234]|ECONNREFUSED|Failed to fetch|NetworkError|fetch failed|Load failed|网络/i.test(raw)
  ) {
    try {
      const res = await fetch("/api/ai/health", {
        cache: "no-store",
        signal: typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(2500) : undefined,
      });
      if (res.ok) {
        return "AI 代理正在运行，但本轮聊天连接失败（可能是上游 5xx 或网络抖动）。请等 10–30 秒后点“重试”。";
      }
    } catch (_) {
      // 健康检查也失败，说明本地代理确实不可用
    }
    return "连接 AI 服务失败，请确认 node ai/server.mjs 正在运行。";
  }
  return friendlyError(raw);
}
