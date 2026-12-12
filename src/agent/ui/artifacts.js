/** 聊天内文件交付卡：图片/视频/音频直接预览，同时提供下载。 */
function safeFileUrl(value) {
  const url = String(value || "");
  return url.startsWith("/api/ai/workspace/download?") ? url : "#";
}

function playbackUrl(value) {
  const url = safeFileUrl(value);
  if (url === "#") return url;
  return `${url}${url.includes("?") ? "&" : "?"}playback=${Date.now()}`;
}

function sizeText(bytes) {
  const n = Number(bytes || 0);
  if (n >= 1024 * 1024 * 1024) return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
  if (n >= 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  if (n >= 1024) return `${Math.round(n / 1024)} KB`;
  return n ? `${n} B` : "";
}

function fileIcon(kind) {
  if (kind === "video") return "🎬";
  if (kind === "image") return "🖼️";
  if (kind === "audio") return "🎧";
  if (kind === "pdf") return "📕";
  if (kind === "archive") return "🗜️";
  return "📄";
}

export function fileCardEl(file) {
  const card = document.createElement("article");
  card.className = `agent-file-card is-${file?.kind || "file"}`;
  const head = document.createElement("div");
  head.className = "agent-file-head";
  const icon = document.createElement("span");
  icon.className = "agent-file-icon";
  icon.textContent = fileIcon(file?.kind);
  const meta = document.createElement("div");
  meta.className = "agent-file-meta";
  const title = document.createElement("strong");
  title.className = "agent-file-name";
  title.textContent = file?.title || file?.name || "工作区文件";
  const sub = document.createElement("span");
  sub.className = "agent-file-sub";
const renderSub = (size = file?.size) => {
    sub.textContent = [file?.name, file?.kind, sizeText(size)].filter(Boolean).join(" · ");
  };
  renderSub();
  fetch(safeFileUrl(file?.url), { method: "HEAD", cache: "no-store" })
    .then((response) => {
      const length = Number(response.headers.get("content-length"));
      if (Number.isFinite(length) && length > 0) renderSub(length);
    })
    .catch(() => {});
  meta.append(title, sub);
  const download = document.createElement("a");
  download.className = "agent-file-download";
  download.href = safeFileUrl(file?.downloadUrl || file?.url);
  download.download = file?.name || "";
  download.textContent = "下载";
  head.append(icon, meta, download);
  card.appendChild(head);

  const url = safeFileUrl(file?.url);
  if (file?.kind === "image") {
    const img = document.createElement("img");
    img.className = "agent-file-image";
    img.src = playbackUrl(file?.url);
    img.alt = file?.name || "图片文件";
    img.loading = "lazy";
    card.appendChild(img);
  } else if (file?.kind === "video") {
    const video = document.createElement("video");
    video.className = "agent-file-video";
    video.src = playbackUrl(file?.url);
    video.controls = true;
    video.preload = "metadata";
    video.playsInline = true;
    card.appendChild(video);
  } else if (file?.kind === "audio") {
    const audio = document.createElement("audio");
    audio.className = "agent-file-audio";
    audio.src = playbackUrl(file?.url);
    audio.controls = true;
    audio.preload = "metadata";
    card.appendChild(audio);
  }

  if (file?.caption) {
    const caption = document.createElement("div");
    caption.className = "agent-file-caption";
    caption.textContent = file.caption;
    card.appendChild(caption);
  }
  return card;
}

function extKind(path) {
  const ext = String(path || "").toLowerCase().match(/\.([a-z0-9]+)(?:\?|$)/)?.[1] || "";
  if (["mp4", "webm", "mov", "m4v"].includes(ext)) return "video";
  if (["jpg", "jpeg", "png", "webp", "gif", "svg"].includes(ext)) return "image";
  if (["mp3", "wav", "m4a", "ogg", "flac"].includes(ext)) return "audio";
  if (ext === "pdf") return "pdf";
  if (["zip", "7z", "rar"].includes(ext)) return "archive";
  return "file";
}

function inferredFile(tool, result) {
  if (result?.file?.url) return result.file;
  if (tool?.name !== "mv_render" || !result?.ok || !result?.project || !result?.output) return null;
  const path = `${result.project}/${result.output}`.replace(/\\/g, "/").replace(/\/+/g, "/");
  const name = path.split("/").pop() || "文件";
  const query = new URLSearchParams({ path, workspaceId: "default" });
  const downloadQuery = new URLSearchParams(query);
  downloadQuery.set("download", "1");
  return {
    id: `inferred_${path}`,
    kind: extKind(name),
    name,
    title: result.mode === "preview" ? "MV 预览图" : "Claude MV 视频",
    path,
    size: 0,
    workspaceId: "default",
    url: `/api/ai/workspace/download?${query.toString()}`,
    downloadUrl: `/api/ai/workspace/download?${downloadQuery.toString()}`,
  };
}

export function filesFromTools(tools = []) {
  const files = [];
  const seen = new Set();
  for (const tool of Array.isArray(tools) ? tools : []) {
    const file = inferredFile(tool, tool?.result);
    if (!file) continue;
    const key = file.id || `${file.path}:${file.size}`;
    if (seen.has(key)) continue;
    seen.add(key);
    files.push(file);
  }
  return files;
}

export function messageFiles(msg) {
  const files = [...(Array.isArray(msg?.files) ? msg.files : []), ...filesFromTools(msg?.tools || [])];
  const seen = new Set();
  return files.filter((file) => {
    if (!file) return false;
    const key = file.id || `${file.path}:${file.size}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
export function renderFileCards(host, files = []) {
  if (!host) return;
  host.innerHTML = "";
  const list = Array.isArray(files) ? files.filter(Boolean) : [];
  for (const file of list) host.appendChild(fileCardEl(file));
}
