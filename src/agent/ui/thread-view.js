/**
 * 对话线程视图：消息渲染、流式期间的 refs 缓存、贴底滚动与工具轨迹状态。
 * 不负责网络与提交逻辑，只把消息对象投影为 DOM。
 * harness 通用版：只认 status/think/delta/replace/tool_start/tool/error，
 * 未知事件（chart/scene/source 等旧专用投影）直接忽略。
 */
import { friendlyError, thinkTitleText } from "../core/format.js";
import { mdToHtml } from "../core/markdown.js";
import { toolSummary } from "../core/catalog.js";
import { paintToolChip, taskStateCardEl, todoCardEl, toolChipEl, toolDetailEl } from "./cards.js";
import { renderSimilarList, renderPaperCards } from "./chem-workbench.js?v=20261305";
import { renderChartCard } from "./charts.js?v=20261305";
import { buildAssistantEl, buildUserEl, renderEmpty } from "./messages.js?v=20261305";

export class ThreadView {
  constructor({ threadEl, threadInnerEl, jumpBtnEl, composerWrapEl, callbacks = {} }) {
    this.threadEl = threadEl;
    this.threadInnerEl = threadInnerEl;
    this.jumpBtnEl = jumpBtnEl;
    this.composerWrapEl = composerWrapEl;
    this.callbacks = callbacks;
    this.refsByMessage = new WeakMap();
    this.toolChips = new WeakMap();
    this.toolStarts = new WeakMap();
    this.stickBottom = true;
    this.unread = false;
    this.rafId = null;
  }

  assistantCallbacks() {
    return {
      onRetry: (m) => this.callbacks.onRetry?.(m),
      onContinue: (m) => this.callbacks.onContinue?.(m),
    };
  }

  buildAssistant(msg) {
    const built = buildAssistantEl(msg, this.assistantCallbacks());
    if (msg.chartSpec && built.chartHost) renderChartCard(built.chartHost, msg.chartSpec);
    const chips = [...built.tools.children];
    (msg.tools || []).forEach((tool, index) => {
      if (chips[index]) this.toolChips.set(tool, chips[index]);
    });
    return built;
  }

  refsFor(msg, { reuse = false } = {}) {
    if (reuse) {
      const existing = this.refsByMessage.get(msg);
      if (existing) return existing;
    }
    const built = this.buildAssistant(msg);
    this.refsByMessage.set(msg, built);
    return built;
  }

  isNearBottom() {
    return this.threadEl.scrollHeight - this.threadEl.scrollTop - this.threadEl.clientHeight < 90;
  }

  updateJumpBtn() {
    const show = !this.isNearBottom();
    if (show && this.jumpBtnEl.hidden) {
      this.jumpBtnEl.style.bottom = `${this.composerWrapEl.offsetHeight + 10}px`;
    }
    this.jumpBtnEl.hidden = !show;
    if (show) this.jumpBtnEl.textContent = this.unread ? "↓ 新消息" : "↓ 回到底部";
    else this.unread = false;
  }

  scrollBottom(force = false) {
    if (!this.stickBottom && !force) {
      this.updateJumpBtn();
      return;
    }
    this.threadEl.scrollTop = this.threadEl.scrollHeight;
    this.stickBottom = true;
    this.unread = false;
    this.updateJumpBtn();
  }

  onScroll() {
    this.stickBottom = this.isNearBottom();
    if (this.stickBottom) this.unread = false;
    this.updateJumpBtn();
  }

  jumpToBottom() {
    this.stickBottom = true;
    this.unread = false;
    this.scrollBottom(true);
  }

  renderThread(session) {
    this.threadInnerEl.innerHTML = "";
    if (!session.messages.length) {
      this.threadInnerEl.appendChild(renderEmpty({ onQuickAsk: (t) => this.callbacks.onQuickAsk?.(t) }));
      return;
    }
    for (const m of session.messages) {
      if (m.role === "user") this.threadInnerEl.appendChild(buildUserEl(m));
      else {
        const built = this.buildAssistant(m);
        this.refsByMessage.set(m, built);
        this.threadInnerEl.appendChild(built.root);
      }
    }
    this.stickBottom = true;
    this.scrollBottom(true);
  }

  attachAssistant(msg, refs) {
    this.threadInnerEl.querySelector(".agent-empty")?.remove();
    if (!refs.root.isConnected) this.threadInnerEl.appendChild(refs.root);
    this.stickBottom = true;
    this.unread = false;
    this.scrollBottom(true);
  }

  /** 流式正文渲染：rAF 合帧，避免长回答逐字解析 markdown */
  renderTextNow(msg, refs) {
    if (this.rafId != null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    refs.text.innerHTML = mdToHtml(msg.text || "");
    if (this.stickBottom) {
      this.threadEl.scrollTop = this.threadEl.scrollHeight;
      this.unread = false;
    } else {
      this.unread = true;
    }
    this.updateJumpBtn();
  }

  scheduleTextRender(msg, refs) {
    if (this.rafId != null) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      this.renderTextNow(msg, refs);
    });
  }

  paintChemCard(msg, refs) {
    if (!refs.chemHost) return;
    const card = msg.chemCard;
    if (!card) return;
    refs.chemHost.innerHTML = "";
    const wrap = document.createElement("div");
    wrap.className = "agent-chem-card";
    const head = document.createElement("div");
    head.className = "agent-chem-sec-head";
    head.textContent = "结构卡（RDKit.js）";
    wrap.appendChild(head);
    const preview = document.createElement("div");
    preview.className = "agent-chem-card-preview";
    wrap.appendChild(preview);
    const meta = document.createElement("div");
    meta.className = "agent-chem-card-meta";
    meta.textContent = [
      card.formula ? `式 ${card.formula}` : "",
      card.exactmw != null ? `精确质量 ${card.exactmw}` : "",
      card.logp != null ? `LogP ${card.logp}` : "",
      card.tpsa != null ? `TPSA ${card.tpsa}` : "",
      card.hbd != null || card.hba != null ? `HBD/HBA ${card.hbd ?? "—"}/${card.hba ?? "—"}` : "",
      card.smiles ? `SMILES ${card.smiles}` : "",
    ].filter(Boolean).join(" · ");
    wrap.appendChild(meta);
    refs.chemHost.appendChild(wrap);
    if (card.smiles) {
      import("../../ui/smilesRender.js").then(async (m) => {
        try { preview.innerHTML = await m.renderSmilesToSvg(card.smiles); } catch (_) {}
      }).catch(() => {});
    }
  }

  paintChemSimilar(msg, refs) {
    if (!refs.chemHost) return;
    let host = refs.chemHost.querySelector("[data-chem-similar]");
    if (!host) {
      host = document.createElement("div");
      host.dataset.chemSimilar = "1";
      refs.chemHost.appendChild(host);
    }
    renderSimilarList(host, msg.chemSimilar || {});
  }

  paintChemPapers(msg, refs) {
    if (!refs.chemHost) return;
    let host = refs.chemHost.querySelector("[data-chem-papers]");
    if (!host) {
      host = document.createElement("div");
      host.dataset.chemPapers = "1";
      refs.chemHost.appendChild(host);
    }
    renderPaperCards(host, msg.chemPapers || []);
  }

  paintStatus(refs, text) {
    refs.status.hidden = false;
    refs.status.textContent = text;
  }

  paintThink(msg, refs) {
    refs.think.hidden = false;
    refs.thinkBody.textContent = msg.think;
    refs.thinkMeta.textContent = `${msg.think.length.toLocaleString("zh-CN")} 字`;
    refs.thinkTitle.textContent = thinkTitleText(msg.think);
  }

  /**
   * 应用一条 SSE 事件到消息与 DOM。返回处理结果供装配层做持久化节流。
   * tool 事件携带 args/result/durationMs：存入消息并追加展开详情行；
   * todo_write/todo_read 的 items 同步投影为任务清单卡（单卡替换）。
   * chart 事件投影为本地 SVG 数据图；未知事件直接忽略。
   */
  applyEvent(msg, refs, event) {
    if (!event?.type) return;
    if (event.type === "status") {
      msg.statusText = event.text || "Agent 正在执行…";
      this.paintStatus(refs, msg.statusText);
      if (this.stickBottom) this.scrollBottom(true);
    } else if (event.type === "think") {
      msg.think += event.text || "";
      this.paintThink(msg, refs);
    } else if (event.type === "tool_start") {
      this.startTool(msg, refs, event.name || "tool");
    } else if (event.type === "delta") {
      refs.status.hidden = true;
      msg.text += event.text || "";
      this.scheduleTextRender(msg, refs);
    } else if (event.type === "replace") {
      msg.text = event.text || "";
      this.renderTextNow(msg, refs);
    } else if (event.type === "tool") {
      this.finishTool(msg, refs, event.name || "tool", event.args, event.result, event.durationMs, event.trace);
    } else if (event.type === "task_state") {
      msg.task = event.task || null;
      refs.cardHost.innerHTML = "";
      refs.cardHost.appendChild(taskStateCardEl(msg.task));
    } else if (event.type === "chem_card") {
      msg.chemCard = event.card || null;
      this.paintChemCard(msg, refs);
    } else if (event.type === "chem_similar") {
      msg.chemSimilar = { query: event.query || null, mode: event.mode || null, metric: event.metric || "", results: event.results || [] };
      this.paintChemSimilar(msg, refs);
    } else if (event.type === "chem_search" || event.type === "chem_substructure") {
      msg.chemSimilar = { query: event.query || null, mode: event.type === "chem_substructure" ? "substructure" : (event.mode || null), metric: event.metric || "", results: event.results || [] };
      this.paintChemSimilar(msg, refs);
    } else if (event.type === "chem_papers") {
      msg.chemPapers = event.papers || [];
      this.paintChemPapers(msg, refs);
    } else if (event.type === "chart") {
      msg.chartSpec = event.spec || null;
      if (refs.chartHost) renderChartCard(refs.chartHost, msg.chartSpec);
    } else if (event.type === "context_budget") {
      msg.contextBudget = event;
      if (refs.budgetEl) {
        refs.budgetEl.hidden = false;
        refs.budgetEl.textContent = `上下文 ~${event.estimatedTokens}/${event.budgetTokens} tok${event.hasSummary ? " · 已摘要" : ""}${event.droppedMessages ? ` · 舍弃 ${event.droppedMessages}` : ""}`;
        refs.budgetEl.title = `系统 ${event.systemTokens} · 摘要 ${event.summaryTokens} · 近窗 ${event.recentTokens} · 消息 ${event.messageCount}`;
      }
    } else if (event.type === "error") {
      msg.error = friendlyError(event.message);
      this.paintStatus(refs, "执行失败");
      refs.error.hidden = false;
      refs.errorText.textContent = msg.error;
    }
  }

  startTool(msg, refs, name) {
    const tool = { name: name || "tool", summary: "", running: true, args: null, result: null };
    msg.tools.push(tool);
    const chip = toolChipEl(tool);
    this.toolChips.set(tool, chip);
    this.toolStarts.set(tool, Date.now());
    refs.tools.appendChild(chip);
    if (this.stickBottom) this.scrollBottom(true);
    return tool;
  }

  finishTool(msg, refs, name, args, result, durationMs, trace = null) {
    let tool = [...(msg.tools || [])].reverse().find((t) => t.name === name && t.running);
    if (!tool) {
      tool = { name, summary: "", running: false, args: null, result: null };
      msg.tools.push(tool);
    }
    tool.running = false;
    tool.args = args ?? null;
    tool.result = result ?? null;
    if (trace && typeof trace === "object") tool.trace = trace;
    tool.summary = toolSummary(name, result);
    tool.durationMs =
      durationMs ?? (this.toolStarts.has(tool) ? Date.now() - this.toolStarts.get(tool) : undefined);
    let chip = this.toolChips.get(tool);
    if (!chip || !chip.isConnected) {
      chip = toolChipEl(tool);
      this.toolChips.set(tool, chip);
      refs.tools.appendChild(chip);
    } else paintToolChip(chip, tool);
    this.toolStarts.delete(tool);
    // 追加参数/结果展开行
    if (refs.toolDetails) refs.toolDetails.appendChild(toolDetailEl(tool));
    // 任务清单投影：单卡替换（task_state 事件优先；无任务投影时回退旧 todo 卡）
    if (
      (name === "todo_write" || name === "todo_read") &&
      result &&
      Array.isArray(result.items)
    ) {
      msg.todo = result.items;
      if (!msg.task) {
        refs.cardHost.innerHTML = "";
        refs.cardHost.appendChild(todoCardEl(result.items));
      }
    }
    if (trace && refs.traceHost) {
      const line = document.createElement("div");
      line.className = "agent-trace-line";
      const okText = trace.ok ? "ok" : `失败：${trace.error || ""}`;
      line.textContent = `${trace.toolName} · ${trace.durationMs ?? durationMs ?? "?"}ms · ${okText}${trace.argsSummary ? ` · ${trace.argsSummary}` : ""}`;
      line.title = `${trace.startedAt || ""} → ${trace.endedAt || ""}`;
      refs.traceHost.appendChild(line);
    }
    if (this.stickBottom) this.scrollBottom(true);
    return tool;
  }

  finishRunningTools(msg) {
    for (const t of msg.tools || []) {
      if (t.running) {
        t.running = false;
        if (t.durationMs == null && this.toolStarts.has(t)) t.durationMs = Date.now() - this.toolStarts.get(t);
        this.toolStarts.delete(t);
        const chip = this.toolChips.get(t);
        if (chip) paintToolChip(chip, t);
      }
    }
  }
}
