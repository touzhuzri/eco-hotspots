/** 工作区产物描述：只传相对路径与元数据，不把服务器绝对路径暴露给前端。 */
import { existsSync, realpathSync, statSync } from "node:fs";
import { basename, extname, isAbsolute, relative, resolve } from "node:path";

const MIME_BY_EXT = new Map(Object.entries({
  ".mp4": "video/mp4",
  ".m4v": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
  ".flac": "audio/flac",
  ".pdf": "application/pdf",
  ".zip": "application/zip",
  ".json": "application/json; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
}));

export function mimeForFile(name = "") {
  return MIME_BY_EXT.get(extname(String(name).toLowerCase())) || "application/octet-stream";
}

export function artifactKind(name = "", mime = "") {
  const type = String(mime).toLowerCase();
  if (type.startsWith("video/")) return "video";
  if (type.startsWith("image/")) return "image";
  if (type.startsWith("audio/")) return "audio";
  if (type === "application/pdf") return "pdf";
  if (type.includes("zip")) return "archive";
  return "file";
}

function insideRelative(root, abs) {
  const rel = relative(root, abs);
  return rel && !rel.startsWith("..") && !isAbsolute(rel) ? rel.replace(/\\/g, "/") : "";
}

/** 生成聊天内可直接预览/下载的文件描述；路径必须位于当前工作区。 */
export function workspaceArtifact({ workspaceRoot, workspaceId = null, path, title = "", caption = "" } = {}) {
  const root = String(workspaceRoot || "").trim();
  if (!root) throw new Error("当前会话没有可用工作区");
  const raw = String(path || "").replace(/\\/g, "/").trim();
  if (!raw || isAbsolute(raw) || /^[a-zA-Z]:/.test(raw)) throw new Error("文件路径必须是工作区内的相对路径");
  const abs = resolve(root, raw);
  const logicalRel = insideRelative(resolve(root), abs);
  if (!logicalRel) throw new Error("文件路径越出工作区");
  if (!existsSync(abs)) throw new Error(`文件不存在：${logicalRel}`);
  const st = statSync(abs);
  if (!st.isFile()) throw new Error(`不是文件：${logicalRel}`);

  // 额外检查真实路径，避免工作区内符号链接指向工作区外部。
  const rootReal = realpathSync(resolve(root));
  const fileReal = realpathSync(abs);
  if (!insideRelative(rootReal, fileReal)) throw new Error("文件真实路径越出工作区");

  const name = basename(abs);
  const mime = mimeForFile(name);
  const kind = artifactKind(name, mime);
  const query = new URLSearchParams({ path: logicalRel, v: String(Math.round(st.mtimeMs)) });
  if (workspaceId) query.set("workspaceId", String(workspaceId));
  const downloadQuery = new URLSearchParams(query);
  downloadQuery.set("download", "1");
  const idSeed = `${logicalRel}:${st.size}:${Math.round(st.mtimeMs)}`;
  const id = `file_${Buffer.from(idSeed, "utf8").toString("base64url").slice(0, 28)}`;

  return {
    id,
    kind,
    name,
    title: String(title || name).slice(0, 200),
    caption: String(caption || "").slice(0, 500),
    path: logicalRel,
    size: st.size,
    mime,
    workspaceId: workspaceId ? String(workspaceId) : null,
    modifiedAt: new Date(st.mtimeMs).toISOString(),
    url: `/api/ai/workspace/download?${query.toString()}`,
    downloadUrl: `/api/ai/workspace/download?${downloadQuery.toString()}`,
  };
}