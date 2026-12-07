/**
 * 工作台纯格式化工具：转义、时间、数字、标题与错误文案。
 * 无 DOM、无网络依赖，可独立单测。
 */

export function esc(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function fmtTime(ts) {
  const d = new Date(ts);
  const today = new Date();
  const sameDay =
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate();
  if (sameDay) {
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

/** 会话列表相对时间：1分钟内/刚刚、X分钟前、X小时前、昨天、X天前，再往前回退日期 */
export function fmtRelativeTime(ts) {
  const t = Number(ts) || Date.now();
  const diff = Date.now() - t;
  if (diff < 60 * 1000) return "刚刚";
  if (diff < 60 * 60 * 1000) return `${Math.floor(diff / 60000)} 分钟前`;
  const d = new Date(t);
  const today = new Date();
  const isToday =
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate();
  if (isToday) return `${Math.floor(diff / 3600000)} 小时前`;
  const yest = new Date(today);
  yest.setDate(yest.getDate() - 1);
  const isYesterday =
    d.getFullYear() === yest.getFullYear() &&
    d.getMonth() === yest.getMonth() &&
    d.getDate() === yest.getDate();
  if (isYesterday) return "昨天";
  const days = Math.floor(diff / 86400000);
  if (days < 30) return `${days} 天前`;
  return fmtTime(t);
}

export function fmtNum(v) {
  const n = Number(v) || 0;
  if (Number.isInteger(n)) return String(n);
  return n.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

export function fmtDuration(ms) {
  const n = Number(ms) || 0;
  if (n < 1000) return `${Math.round(n)}ms`;
  return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}s`;
}

/** 思维链摘要标题：首行、去 markdown 前缀、截断 */
export function thinkTitleText(text) {
  for (const raw of String(text || "").split("\n")) {
    const line = raw
      .replace(/^\s*(#{1,6}\s*|[-*•]\s*|\d+[.)、]\s*)/, "")
      .replace(/\*\*/g, "")
      .replace(/`/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (line) return line.length > 36 ? `${line.slice(0, 36)}…` : line;
  }
  return "";
}

/** 会话标题：取首句、去 markdown 符号、限制 24 字 */
export function sessionTitleFrom(text, fallback) {
  let t = String(text || "").replace(/\s+/g, " ").trim();
  if (!t) return fallback;
  const m = t.match(/^[^。！？!?]{2,}/);
  if (m) t = m[0];
  t = t
    .replace(/^[#>*\-\s•·]+/, "")
    .replace(/\*\*/g, "")
    .replace(/`/g, "")
    .replace(/[。！？.!?]+$/, "")
    .trim();
  if (!t) return fallback;
  return t.length > 24 ? `${t.slice(0, 24)}…` : t;
}

export function friendlyError(message) {
  const s = String(message || "").trim();
  if (/429|1305|访问量过大|繁忙|overload|rate.?limit/i.test(s)) {
    return "模型服务当前比较繁忙（429），已自动重试仍未成功。请等 10–30 秒后点“重试”。";
  }
  if (/abort|timeout|超时/i.test(s)) {
    return "模型响应超时。问题较大或网络较慢时可以点“重试”；也可以把问题分成两步。";
  }
  if (/请求体过大|payload too large|entity too large|HTTP 413/i.test(s)) {
    return "图片或附件太大，单次请求上限约 24MB。请压缩图片或减少数量后重试。";
  }
  if (/50[234]|Bad Gateway|Service Unavailable|Gateway Timeout/i.test(s)) {
    return "AI 上游模型服务暂时不可用（5xx），请等 10–30 秒后点“重试”。";
  }
  if (/ECONNREFUSED|Failed to fetch|NetworkError|fetch failed|Load failed|网络/i.test(s)) {
    return "连接本地 AI 代理失败，请确认服务正在运行（node ai/server.mjs）。";
  }
  return s.slice(0, 240) || "未知错误";
}
