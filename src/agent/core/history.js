/**
 * 会话 → 线上消息投影：把本地存储的消息整理成 /api/ai/chat 的 messages[]。
 * 「继续生成」在被停止的助手消息后插入无缝续写指令（保持旧行为）。
 */

export function createAssistantMessage() {
  return {
    role: "assistant",
    ts: Date.now(),
    text: "",
    think: "",
    tools: [],
    todo: null,
    task: null,
    contextBudget: null,
    chartSpec: null,
    files: [],
    error: null,
    stopped: false,
    statusText: "正在连接模型…",
  };
}

export function buildHistory(session, opts = {}) {
  const out = [];
  for (const m of session.messages) {
    if (m.role === "user") {
      const files = userFiles(m);
      const fileNote = files.length
        ? `\n[本轮附件：${files.map((f) => `${f.name || "附件"}${f.path ? `（工作区路径：${f.path}）` : ""}`).join("、")}]`
        : "";
      out.push({ role: "user", content: `${m.text || ""}${fileNote}`.trim() });
    } else if (m.role === "assistant" && m.text?.trim()) {
      if (m === opts.continueMsg) {
        // 「继续生成」：显式带上被停止的部分正文 + 无缝续写指令
        out.push({ role: "assistant", content: m.text.trim() });
        out.push({
          role: "user",
          content:
            "【系统提示】上面这条回答被用户中途停止了。请从中断处无缝继续写完：不要重复已写过的内容，不要重新开头，也不要再调用工具，除非确实需要补充数据。",
        });
      } else if (!m.error) {
        out.push({ role: "assistant", content: m.text.trim() });
      }
    }
  }
  return out;
}

/** 重试/继续时找到当前助手消息之前最近的一条用户消息。 */
export function previousUserMessage(session, msg) {
  const idx = session.messages.indexOf(msg);
  if (idx < 0) return null;
  return [...session.messages.slice(0, idx)].reverse().find((m) => m.role === "user") || null;
}

/** 用户消息中的附件列表，兼容旧版单文件字段。 */
export function userFiles(userMsg) {
  if (Array.isArray(userMsg?.files)) return userMsg.files.filter(Boolean);
  return userMsg?.file ? [userMsg.file] : [];
}

/** 重试/继续时复用上一条用户消息的图片附件。 */
export function audioAttachmentsFromUser(userMsg) {
  return userFiles(userMsg)
    .filter((file) => file?.kind === "audio" && file.path)
    .map((file) => ({
      ok: true,
      kind: "audio",
      name: file.name,
      type: file.type,
      path: file.path,
      bytes: file.bytes,
    }));
}

export function imageAttachmentsFromUser(userMsg) {
  return userFiles(userMsg)
    .filter((file) => file?.kind === "image" && file.dataUrl)
    .map((file) => ({
      ok: true,
      kind: "image",
      dataUrl: file.dataUrl,
      name: file.name,
      type: file.type,
    }));
}

/** 解析后的附件数组 → 聊天载荷片段（图片走 images，文档走 attachments）。 */
export function attachmentPayload(parsedList) {
  const list = (Array.isArray(parsedList) ? parsedList : parsedList ? [parsedList] : []).filter(
    (parsed) => parsed?.ok
  );
  const images = list
    .filter((parsed) => parsed.kind === "image" && parsed.dataUrl)
    .map((parsed) => ({
      name: parsed.name || "图片",
      type: parsed.type || "",
      dataUrl: parsed.dataUrl,
    }));
  const audioFiles = list
    .filter((parsed) => parsed.kind === "audio" && parsed.path)
    .map((parsed) => ({
      name: parsed.name || "语音",
      kind: "audio",
      type: parsed.type || "audio/*",
      path: parsed.path,
      bytes: parsed.bytes,
    }));
  const attachments = list
    .filter((parsed) => parsed.kind !== "image" && parsed.kind !== "audio" && parsed.text)
    .map((parsed) => ({
      name: parsed.name || "附件",
      kind: parsed.kind,
      text: parsed.text,
      truncated: !!parsed.truncated,
    }));
  return {
    ...(images.length ? { images } : {}),
    ...(attachments.length ? { attachments } : {}),
    ...(audioFiles.length ? { audioFiles } : {}),
  };
}
