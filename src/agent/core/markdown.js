/** 轻量 Markdown 子集：先转义再变换，禁止注入 HTML。 */
import { esc } from "./format.js";

export function inlineMd(s) {
  return esc(s)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

/** 段落、标题、列表、链接、加粗、行内代码 */
export function mdToHtml(text) {
  const lines = String(text || "").replace(/\r\n?/g, "\n").split("\n");
  let html = "";
  let para = [];
  const flush = () => {
    if (para.length) {
      html += `<p>${para.map(inlineMd).join("<br>")}</p>`;
      para = [];
    }
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    const h = line.match(/^#{1,4}\s+(.*)$/);
    if (h) {
      flush();
      html += `<span class="agent-md-h">${inlineMd(h[1])}</span>`;
      continue;
    }
    const li = line.match(/^[-*•]\s+(.*)$/);
    if (li) {
      flush();
      html += `<p>• ${inlineMd(li[1])}</p>`;
      continue;
    }
    para.push(line);
  }
  flush();
  return html || "<p></p>";
}
