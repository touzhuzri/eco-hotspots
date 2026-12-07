/**
 * 聊天 SSE 客户端：POST /api/ai/chat 并逐行解析 data: 事件。
 * 事件字段与旧协议完全一致（status/think/delta/replace/tool_start/tool/chart/scene/source/error/done）。
 */

export function parseSseLine(line) {
  const text = String(line || "").trim();
  if (!text.startsWith("data:")) return null;
  const raw = text.slice(5).trim();
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (_) {
    return null;
  }
}

export async function streamChat(payload, { signal, onEvent } = {}) {
  const res = await fetch("/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });
  if (!res.ok || !res.body) {
    let detail = "";
    try {
      const j = await res.json();
      detail = j?.error ? String(j.error) : "";
    } catch (_) {}
    throw new Error(detail ? `HTTP ${res.status}: ${detail}` : `HTTP ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nl;
    while ((nl = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, nl);
      buffer = buffer.slice(nl + 1);
      const event = parseSseLine(line);
      if (event) await onEvent?.(event);
    }
  }
  // 尾行无换行时也尝试解析一次
  const tail = parseSseLine(buffer);
  if (tail) await onEvent?.(tail);
}
