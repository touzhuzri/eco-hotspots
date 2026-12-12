/**
 * 输入区：文本自适应、多附件队列、发送按钮态与拖放/粘贴。
 * 提交与流式执行由装配层负责，本模块只管输入侧状态与呈现。
 */
import { parseFile } from "../client/files.js";

const MAX_ATTACHMENTS = 4;

export class Composer {
  constructor({
    host,
    inputEl,
    sendBtnEl,
    fileInputEl,
    attachBtnEl,
    attachBarEl,
    dropOverlayEl,
    composerEl,
    api,
    isStreaming,
    onSubmit,
    onInput,
    onNotice,
    getWorkspaceId,
  }) {
    this.host = host;
    this.inputEl = inputEl;
    this.sendBtnEl = sendBtnEl;
    this.fileInputEl = fileInputEl;
    this.attachBarEl = attachBarEl;
    this.dropOverlayEl = dropOverlayEl;
    this.composerEl = composerEl;
    this.api = api;
    this.isStreaming = isStreaming;
    this.onSubmit = onSubmit;
    this.onInput = onInput;
    this.onNotice = onNotice;
    this.getWorkspaceId = getWorkspaceId || (() => "");
    this.items = [];
    this.seq = 0;
    this.bind(attachBtnEl);
  }

  /** 兼容旧调用：pending 现在表示“附件队列”，不再表示单个文件。 */
  get pending() {
    return this.items;
  }

  get readyItems() {
    return this.items.filter((item) => item.state === "ready" && item.parsed?.ok);
  }

  get hasParsing() {
    return this.items.some((item) => item.state === "parsing");
  }

  autosize() {
    const el = this.inputEl;
    el.style.height = "auto";
    el.style.overflowY = "auto";
    const nativeFieldSizing = typeof CSS !== "undefined" && CSS.supports?.("field-sizing", "content");
    if (nativeFieldSizing) {
      el.style.height = "";
      return;
    }
    if (!el.getClientRects().length || !el.scrollHeight) return;
    el.style.height = `${Math.min(el.scrollHeight, 150)}px`;
    el.style.overflowY = el.scrollHeight > 150 ? "auto" : "hidden";
  }

  updateSendBtn() {
    if (this.isStreaming()) {
      this.sendBtnEl.textContent = "停止";
      this.sendBtnEl.classList.add("is-stop");
      this.sendBtnEl.disabled = false;
      return;
    }
    this.sendBtnEl.textContent = "发送";
    this.sendBtnEl.classList.remove("is-stop");
    const hasText = !!this.inputEl.value.trim();
    const ready = this.readyItems.length;
    const blocked = this.hasParsing || this.items.some((item) => item.state === "error");
    this.sendBtnEl.disabled = (!hasText && !ready) || blocked;
  }

  itemKey(file) {
    return `${file.name || ""}\u0000${file.size || 0}\u0000${file.lastModified || 0}`;
  }

  renderAttach() {
    if (!this.attachBarEl) return;
    this.attachBarEl.replaceChildren();
    this.attachBarEl.hidden = !this.items.length;
    if (!this.items.length) return;

    for (const item of this.items) {
      const card = document.createElement("div");
      card.className = `agent-attach-item is-${item.state}`;
      card.dataset.attachId = item.id;

      const thumb = document.createElement("img");
      thumb.className = "agent-attach-thumb";
      thumb.alt = item.file.name || "附件图片";
      thumb.hidden = true;

      const body = document.createElement("div");
      body.className = "agent-attach-body";
      const name = document.createElement("span");
      name.className = "agent-attach-name";
      name.textContent = item.file.name || "附件";
      name.title = item.file.name || "附件";
      const status = document.createElement("em");
      status.className = "agent-attach-status";
      body.append(name, status);

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "agent-attach-remove";
      remove.textContent = "×";
      remove.title = "移除附件";
      remove.setAttribute("aria-label", `移除附件 ${item.file.name || ""}`);
      remove.addEventListener("click", () => this.removePending(item.id));

      const parsed = item.parsed;
      if (item.state === "parsing") {
        status.textContent = "解析中…";
      } else if (item.state === "error" || !parsed?.ok) {
        status.textContent = "解析失败";
        status.classList.add("is-error");
        status.title = parsed?.error || "解析失败";
      } else if (parsed.kind === "audio") {
        const audioBytes = Number(parsed.bytes || item.file.size || 0);
        status.textContent = `语音就绪 · ${audioBytes ? `${(audioBytes / 1024 / 1024).toFixed(1)} MB` : parsed.mime || "audio"}`;
        status.classList.add("is-ok");
        status.title = parsed.path ? `工作区路径：${parsed.path}` : "语音/音频已就绪";
      } else if (parsed.kind === "image" && parsed.dataUrl) {
        status.textContent = parsed.compressed ? "图片就绪 · 已压缩" : "图片就绪";
        status.classList.add("is-ok");
        thumb.src = parsed.dataUrl;
        thumb.hidden = false;
        thumb.title = `${item.file.name} · 点击放大`;
        thumb.addEventListener("click", () => this.openImageViewer(item));
      } else {
        const chars = parsed.chars ?? parsed.text?.length ?? 0;
        status.textContent = `已解析 · ${Number(chars).toLocaleString("zh-CN")} 字${parsed.truncated ? " · 已截断" : ""}`;
        status.classList.add("is-ok");
        status.title = String(parsed.text || "").slice(0, 2000);
        if (parsed.text) {
          status.style.cursor = "pointer";
          status.addEventListener("click", () => this.openTextViewer(item));
        }
      }

      card.append(thumb, body, remove);
      this.attachBarEl.appendChild(card);
    }
  }

  openTextViewer(item) {
    const text = String(item.parsed?.text || "");
    if (!text) return;
    const viewer = document.createElement("div");
    viewer.className = "agent-text-viewer";
    const card = document.createElement("div");
    card.className = "agent-text-viewer-card";
    const head = document.createElement("div");
    head.className = "agent-text-viewer-head";
    const title = document.createElement("b");
    title.textContent = item.file.name || "附件";
    const close = document.createElement("button");
    close.type = "button";
    close.setAttribute("aria-label", "关闭");
    close.textContent = "✕";
    head.append(title, close);
    const pre = document.createElement("pre");
    pre.textContent = text;
    card.append(head, pre);
    viewer.appendChild(card);
    viewer.addEventListener("click", () => viewer.remove());
    close.addEventListener("click", () => viewer.remove());
    this.host.appendChild(viewer);
  }

  openImageViewer(item) {
    const src = item.parsed?.dataUrl;
    if (!src) return;
    const viewer = document.createElement("div");
    viewer.className = "agent-img-viewer";
    const img = document.createElement("img");
    img.alt = item.file.name || "附件图片";
    img.src = src;
    viewer.appendChild(img);
    viewer.addEventListener("click", () => viewer.remove());
    this.host.appendChild(viewer);
  }

  setDraft(text) {
    this.inputEl.value = String(text || "");
    this.autosize();
    this.updateSendBtn();
    this.inputEl.focus();
  }

  clearPending() {
    this.items = [];
    if (this.fileInputEl) this.fileInputEl.value = "";
    this.renderAttach();
    this.updateSendBtn();
  }

  removePending(id) {
    this.items = this.items.filter((item) => item.id !== id);
    this.renderAttach();
    this.updateSendBtn();
  }

  async parseItem(item) {
    try {
      const parsed = await parseFile(item.file, (body) => this.api.parseFileRemote({ ...body, workspaceId: this.getWorkspaceId() }));
      if (!this.items.includes(item)) return;
      item.parsed = parsed;
      item.state = parsed.ok ? "ready" : "error";
    } catch (err) {
      if (!this.items.includes(item)) return;
      item.parsed = { ok: false, error: String(err?.message || err) };
      item.state = "error";
    }
    this.renderAttach();
    this.updateSendBtn();
  }

  setPendingFiles(fileList) {
    const files = [...(fileList || [])].filter(Boolean);
    if (this.fileInputEl) this.fileInputEl.value = "";
    if (!files.length) return;

    const existing = new Set(this.items.map((item) => this.itemKey(item.file)));
    const accepted = [];
    let duplicateCount = 0;
    let overLimit = 0;
    for (const file of files) {
      if (this.items.length + accepted.length >= MAX_ATTACHMENTS) {
        overLimit += 1;
        continue;
      }
      const key = this.itemKey(file);
      if (existing.has(key)) {
        duplicateCount += 1;
        continue;
      }
      existing.add(key);
      accepted.push(file);
    }

    if (accepted.length) {
      for (const file of accepted) {
        const item = {
          id: ++this.seq,
          file,
          state: "parsing",
          parsed: null,
        };
        this.items.push(item);
        void this.parseItem(item);
      }
      this.renderAttach();
      this.updateSendBtn();
    }

    if (overLimit) this.onNotice?.(`每条消息最多添加 ${MAX_ATTACHMENTS} 个附件，已忽略多余的 ${overLimit} 个。`);
    else if (duplicateCount) this.onNotice?.(`已跳过 ${duplicateCount} 个重复附件。`);
    else if (!accepted.length) this.onNotice?.("没有可添加的新附件。");
  }

  bind(attachBtnEl) {
    this.inputEl.addEventListener("input", () => {
      this.autosize();
      this.updateSendBtn();
      this.onInput?.();
    });
    this.inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        if (!this.isStreaming()) this.onSubmit?.();
      }
    });
    this.inputEl.addEventListener("paste", (e) => {
      const files = [...(e.clipboardData?.items || [])]
        .filter((item) => item.type.startsWith("image/"))
        .map((item) => item.getAsFile())
        .filter(Boolean);
      if (files.length) {
        e.preventDefault();
        this.setPendingFiles(files);
      }
    });
    attachBtnEl?.addEventListener("click", () => this.fileInputEl.click());
    this.fileInputEl.addEventListener("change", () => this.setPendingFiles(this.fileInputEl.files));

    this.host.addEventListener("dragenter", (e) => {
      e.preventDefault();
      this.dropOverlayEl.classList.add("is-on");
      this.composerEl.classList.add("is-dragover");
    });
    this.host.addEventListener("dragover", (e) => {
      e.preventDefault();
      this.dropOverlayEl.classList.add("is-on");
      this.composerEl.classList.add("is-dragover");
    });
    this.host.addEventListener("dragleave", (e) => {
      if (!this.host.contains(e.relatedTarget)) {
        this.dropOverlayEl.classList.remove("is-on");
        this.composerEl.classList.remove("is-dragover");
      }
    });
    this.host.addEventListener("drop", (e) => {
      e.preventDefault();
      this.dropOverlayEl.classList.remove("is-on");
      this.composerEl.classList.remove("is-dragover");
      this.setPendingFiles(e.dataTransfer?.files || []);
    });
  }
}