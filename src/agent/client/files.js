/**
 * 附件处理：图片前端压缩后走聊天 images；文档转 base64 交服务端解析文本。
 */

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ""));
    r.onerror = () => reject(new Error("读取文件失败"));
    r.readAsDataURL(file);
  });
}

export async function fileToBase64(file) {
  const url = await fileToDataUrl(file);
  const comma = url.indexOf(",");
  return comma >= 0 ? url.slice(comma + 1) : url;
}

/** 大图前端压缩：长边压到 ≤1568、JPEG 0.82；小图/透明图原样保留 */
export async function compressImage(file) {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml" || file.size < 300 * 1024) {
    return fileToDataUrl(file);
  }
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1568 / Math.max(bmp.width, bmp.height));
    if (scale >= 1 && file.size <= 2 * 1024 * 1024) {
      bmp.close?.();
      return fileToDataUrl(file);
    }
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(bmp.width * scale));
    c.height = Math.max(1, Math.round(bmp.height * scale));
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close?.();
    const out = c.toDataURL("image/jpeg", 0.82);
    // 压过之后仍大于原图 dataUrl 就回退原图
    const orig = file.size < 4 * 1024 * 1024 ? await fileToDataUrl(file) : "";
    return orig && out.length >= orig.length ? orig : out;
  } catch (_) {
    return fileToDataUrl(file);
  }
}

async function parseFileRemoteFallback({ name, type, data }) {
  const res = await fetch("/api/ai/file", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, type, data }),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j.ok === false) {
    throw new Error(j.error || `HTTP ${res.status}`);
  }
  return j;
}

/** 图片先前端压缩再读 dataUrl；其他文档交服务端解析为文本 */
export async function parseFile(file, remoteParser = parseFileRemoteFallback) {
  const base = { name: file.name, type: file.type || "" };
  if (file.type.startsWith("image/")) {
    try {
      const dataUrl = await compressImage(file);
      return { ...base, ok: true, kind: "image", dataUrl, compressed: dataUrl.length < file.size * 1.4 };
    } catch (e) {
      return { ...base, ok: false, kind: "image", error: String(e.message || e) };
    }
  }
  try {
    const data = await fileToBase64(file);
    const j = await remoteParser({ name: file.name, type: file.type, data });
    return {
      ...base,
      ok: true,
      kind: j.kind || "doc",
      text: j.text || "",
      truncated: !!j.truncated,
      chars: j.chars,
    };
  } catch (e) {
    return { ...base, ok: false, kind: "doc", error: String(e.message || e) };
  }
}
