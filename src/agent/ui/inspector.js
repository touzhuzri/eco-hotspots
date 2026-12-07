/**
 * 右侧 Inspector（P1 控制台）：任务状态/当前步、可折叠计划、文件改动、工具轨迹、事件日志。
 * 数据来自当前会话消息投影 + 服务端事件日志（list/rebuild）；只负责呈现与回调，不持有网络细节。
 */
import { esc, fmtDuration } from "../core/format.js";
import { TASK_STATE_LABELS, taskStateCardEl } from "./cards.js";
import { captureRect, animateExpand, animateCollapse } from "../../ui/morph.js?v=20261305";

function el(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text != null) n.textContent = text;
  return n;
}

export class Inspector {
  constructor({ rootEl, api, getSession, onOpenTools }) {
    this.rootEl = rootEl;
    this.api = api;
    this.getSession = getSession;
    this.onOpenTools = onOpenTools || null;
    this.events = [];
    this.bound = false;
    this._originRect = null;
    this._closing = false;
  }

  bind() {
    if (this.bound || !this.rootEl) return;
    this.bound = true;
    this.rootEl.querySelector("#inspectorClose")?.addEventListener("click", (event) => this.close(event.currentTarget));
    this.rootEl.querySelectorAll("[data-insp-tab]").forEach((btn) => {
      btn.addEventListener("click", () => this.switchTab(btn.dataset.inspTab, btn));
    });
    this.rootEl.querySelector("#inspRefresh")?.addEventListener("click", () => this.loadEvents());
    this.rootEl.querySelector("#inspRebuild")?.addEventListener("click", () => this.rebuild());
    this.rootEl.querySelector("#inspOpenTools")?.addEventListener("click", (event) => this.onOpenTools?.("tools", event.currentTarget));
    this.rootEl.querySelector("#inspOpenSettings")?.addEventListener("click", (event) => this.onOpenTools?.("settings", event.currentTarget));
  }

  open(sourceEl = null) {
    if (!this.rootEl || this._closing) return;
    this.bind();
    const origin = captureRect(sourceEl);
    if (origin) this._originRect = origin;
    this.rootEl.hidden = false;
    document.body.classList.add("agent-inspector-on");
    this.render();
    this.loadEvents();
    if (this._originRect) animateExpand(this.rootEl, this._originRect, { duration: 420 });
  }

  async close(sourceEl = null) {
    if (!this.rootEl || this.rootEl.hidden || this._closing) return;
    this._closing = true;
    const targetRect = captureRect(sourceEl) || this._originRect;
    if (targetRect) await animateCollapse(this.rootEl, targetRect, { duration: 330 });
    this.rootEl.hidden = true;
    document.body.classList.remove("agent-inspector-on");
    this._closing = false;
  }

  toggle(sourceEl = null) {
    if (this.rootEl?.hidden) this.open(sourceEl);
    else this.close(sourceEl);
  }

  isOpen() {
    return !!(this.rootEl && !this.rootEl.hidden);
  }

  switchTab(name, sourceEl = null) {
    if (!this.rootEl) return;
    const tabs = [...this.rootEl.querySelectorAll("[data-insp-tab]")];
    const panes = [...this.rootEl.querySelectorAll("[data-insp-pane]")];
    const pane = panes.find((p) => p.dataset.inspPane === name);
    const current = panes.find((p) => !p.hidden);
    if (!pane || pane === current) return;
    tabs.forEach((b) => {
      b.classList.toggle("is-active", b.dataset.inspTab === name);
      b.setAttribute("aria-selected", b.dataset.inspTab === name ? "true" : "false");
    });
    panes.forEach((p) => { p.hidden = p !== pane; });
    if (name === "logs") this.loadEvents();
    if (name === "files" || name === "tools") this.render();
    if (sourceEl) animateExpand(pane, captureRect(sourceEl), { duration: 260 });
  }

  currentTask(session) {
    const msgs = session?.messages || [];
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i].task) return msgs[i].task;
    }
    return null;
  }

  allTools(session) {
    const out = [];
    for (const m of session?.messages || []) {
      for (const t of m.tools || []) out.push({ ...t, ts: m.ts || null });
    }
    return out;
  }

  render() {
    if (!this.rootEl) return;
    const session = this.getSession?.();
    const sub = this.rootEl.querySelector("#inspectorSub");
    if (sub) sub.textContent = session ? `${session.title || "会话"} · ${session.id?.slice(0, 8) || ""}` : "当前会话";
    this.renderTask(session);
    this.renderFiles(session);
    this.renderTools(session);
  }

  renderTask(session) {
    const host = this.rootEl?.querySelector("#inspTask");
    const tree = this.rootEl?.querySelector("#inspTree");
    if (!host) return;
    host.innerHTML = "";
    const task = this.currentTask(session);
    host.appendChild(taskStateCardEl(task));
    if (tree) {
      tree.innerHTML = "";
      if (task?.plan?.length) {
        const det = el("details", "agent-task-tree");
        det.open = true;
        const sum = el("summary", null, `计划树 · ${task.plan.filter((p) => p.status === "completed").length}/${task.plan.length}`);
        const list = el("ul", "agent-todo-list");
        task.plan.forEach((p, i) => {
          const li = el("li", `is-${p.status || "pending"}`, `${p.status === "completed" ? "☑" : p.status === "in_progress" ? "▸" : "☐"} ${i + 1}. ${p.text || ""}`);
          list.appendChild(li);
        });
        det.append(sum, list);
        tree.appendChild(det);
      }
    }
  }

  renderFiles(session) {
    const host = this.rootEl?.querySelector("#inspFiles");
    if (!host) return;
    host.innerHTML = "";
    const tools = this.allTools(session).filter((t) => t.name === "write_file" || t.name === "edit_file");
    if (!tools.length) {
      host.appendChild(el("div", "agent-tool-empty", "本会话还没有文件改动记录。"));
      return;
    }
    for (const t of tools) {
      const row = el("div", "agent-insp-row");
      const path = t.args?.path || t.result?.path || "(未命名)";
      const bytes = t.result?.bytes != null ? ` · ${t.result.bytes} 字` : "";
      row.append(
        el("b", null, `${t.name === "edit_file" ? "改" : "写"} ${path}`),
        el("span", "agent-insp-meta", `${t.result?.ok === false ? "失败" : "成功"}${bytes}`)
      );
      if (t.args?.content || t.args?.new_text) {
        const det = el("details", "agent-insp-diff");
        const sum = el("summary", null, "内容 diff 预览");
        const pre = el("pre", null, String(t.args.new_text ?? t.args.content ?? "").slice(0, 4000));
        det.append(sum, pre);
        row.appendChild(det);
      }
      host.appendChild(row);
    }
  }

  renderTools(session) {
    const host = this.rootEl?.querySelector("#inspTools");
    if (!host) return;
    host.innerHTML = "";
    const tools = this.allTools(session);
    if (!tools.length) {
      host.appendChild(el("div", "agent-tool-empty", "本会话还没有工具调用。"));
      return;
    }
    for (const t of tools) {
      const row = el("div", "agent-insp-row");
      const ok = t.result?.ok !== false;
      const dur = t.durationMs != null ? ` · ${fmtDuration(t.durationMs)}` : "";
      const code = t.trace?.code || t.result?.code ? ` · ${t.trace?.code || t.result?.code}` : "";
      row.append(
        el("b", null, t.name),
        el("span", ok ? "agent-insp-ok" : "agent-insp-err", `${ok ? "成功" : "失败"}${code}${dur}`)
      );
      if (t.summary) row.appendChild(el("em", "agent-insp-meta", t.summary));
      host.appendChild(row);
    }
  }

  renderLogs() {
    const host = this.rootEl?.querySelector("#inspLogs");
    if (!host) return;
    host.innerHTML = "";
    if (!this.events.length) {
      host.appendChild(el("div", "agent-tool-empty", "还没有事件（发一次对话后这里会出现）。"));
      return;
    }
    for (const ev of this.events) {
      const row = el("div", "agent-insp-row agent-insp-log");
      row.append(
        el("b", null, `#${ev.seq} ${ev.type}`),
        el("span", "agent-insp-meta", String(ev.ts || "").slice(11, 19))
      );
      const p = ev.payload || {};
      let detail = "";
      if (ev.type === "tool.result") detail = `${p.name || ""} ${p.ok ? "ok" : "失败"}${p.code ? ` (${p.code})` : ""}${p.durationMs != null ? ` · ${p.durationMs}ms` : ""}`;
      else if (ev.type === "task.state") detail = `${p.task?.state || ""} · ${p.task?.goal || ""}`;
      else if (ev.type === "context.budget") detail = `~${p.estimatedTokens}/${p.budgetTokens} tok`;
      else if (p.message) detail = String(p.message).slice(0, 160);
      else if (p.endReason) detail = `endReason=${p.endReason}`;
      if (detail) row.appendChild(el("em", "agent-insp-meta", detail));
      host.appendChild(row);
    }
  }

  async loadEvents() {
    const session = this.getSession?.();
    if (!session?.id || typeof this.api.listSessionEvents !== "function") return;
    try {
      const data = await this.api.listSessionEvents(session.id, { limit: 500 });
      this.events = Array.isArray(data?.events) ? data.events : [];
      this.renderLogs();
    } catch (_) {
      const host = this.rootEl?.querySelector("#inspLogs");
      if (host) host.innerHTML = `<div class="agent-tool-empty">事件读取失败（AI 服务未连接）。</div>`;
    }
  }

  async rebuild() {
    const session = this.getSession?.();
    if (!session?.id || typeof this.api.rebuildSession !== "function") return;
    try {
      const data = await this.api.rebuildSession(session.id);
      const r = data?.rebuilt;
      const host = this.rootEl?.querySelector("#inspLogs");
      if (host && r) {
        const note = el("div", "agent-insp-row", `重建：任务=${r.task?.state || "无"}，工具 ${r.tools?.length || 0} 次，事件 ${r.eventCount} 条`);
        host.prepend(note);
      }
    } catch (_) {}
  }

  /** 流结束后由装配层调用：有打开的 Inspector 时刷新投影。 */
  onStreamEnd() {
    if (this.isOpen()) {
      this.render();
      this.loadEvents();
    }
  }
}

export { TASK_STATE_LABELS };
