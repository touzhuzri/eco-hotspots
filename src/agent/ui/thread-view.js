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
import { renderFileCards } from "./artifacts.js?v=20261315";
import { buildAssistantEl, buildUserEl, renderEmpty } from "./messages.js?v=20261315";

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
      onRegenerate: (m) => this.callbacks.onRegenerate?.(m),
      onBranch: (m) => this.callbacks.onBranch?.(m),
      onDelete: (m) => this.callbacks.onDelete?.(m),
      onContinue: (m) => this.callbacks.onContinue?.(m),
    };
  }

  userCallbacks() {
    return {
      onEdit: (m, text) => this.callbacks.onEditUser?.(m, text),
      onDelete: (m) => this.callbacks.onDelete?.(m),
    };
  }

  buildAssistant(msg) {
    const built = buildAssistantEl(msg, this.assistantCallbacks());
    this.updateToolTrace(msg, built);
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
      if (m.role === "user") this.threadInnerEl.appendChild(buildUserEl(m, this.userCallbacks()));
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


  paintInstrumentCard(msg, refs) {
    if (!refs.chemHost) return;
    const event = msg.instrumentSim;
    if (!event) return;
    let host = refs.chemHost.querySelector("[data-instrument-sim]");
    if (!host) {
      host = document.createElement("div");
      host.dataset.instrumentSim = "1";
      refs.chemHost.appendChild(host);
    }
    host.replaceChildren();
    const card = document.createElement("div");
    card.className = "agent-instrument-card";
    const kicker = document.createElement("div");
    kicker.className = "agent-chem-sec-head";
    kicker.textContent = "模拟仪器插件";
    const title = document.createElement("b");
    title.className = "agent-instrument-card-title";
    title.textContent = event.title || "模拟仪器";
    const sub = document.createElement("p");
    sub.className = "agent-instrument-card-sub";
    sub.textContent = event.subtitle || "本地三维教学仿真";
    const expected = document.createElement("p");
    expected.className = "agent-instrument-card-expected";
    expected.textContent = event.expected || "操作步骤与读数会实时同步。";
    const actions = document.createElement("div");
    actions.className = "agent-instrument-card-actions";
    const open = document.createElement("button");
    open.type = "button";
    open.className = "agent-setting-btn is-primary";
    open.textContent = "打开仪器工作台";
    open.addEventListener("click", () => this.callbacks.onOpenInstrument?.({ instrument: event.instrument }));
    const external = document.createElement("a");
    external.className = "agent-setting-btn";
    external.href = event.src || "#";
    external.target = "_blank";
    external.rel = "noopener";
    external.textContent = "新标签页";
    actions.append(open, external);
    card.append(kicker, title, sub, expected, actions);
    host.appendChild(card);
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
    } else if (event.type === "instrument_simulator") {
      msg.instrumentSim = { ...event };
      this.paintInstrumentCard(msg, refs);
      if (event.autoOpen) this.callbacks.onOpenInstrument?.({ instrument: event.instrument });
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
    } else if (event.type === "file" && event.file) {
      msg.files = Array.isArray(msg.files) ? msg.files : [];
      const key = event.file.id || `${event.file.path}:${event.file.size}`;
      if (!msg.files.some((item) => (item?.id || `${item?.path}:${item?.size}`) === key)) msg.files.push(event.file);
      renderFileCards(refs.fileHost, msg.files);
    } else if (event.type === "session_budget") {
      msg.sessionBudget = event;
      if (refs.budgetEl) {
        refs.budgetEl.hidden = false;
        refs.budgetEl.textContent = `会话累计 · 模型 ${event.modelCalls || 0}/${event.hardLimit || "?"} · 工具 ${event.toolCalls || 0}/${event.toolHardLimit || "?"}`;
      }
      if (event.level === "soft") this.paintStatus(refs, "调用次数偏多，继续但已软提醒模型…");
    } else if (event.type === "guard_warning") {
      this.paintStatus(refs, "检测到重复动作，已软提醒模型，不中断当前任务…");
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

  updateToolTrace(msg, refs) {
    if (!refs?.toolTrace) return;
    const tools = Array.isArray(msg?.tools) ? msg.tools : [];
    const running = tools.filter((tool) => tool.running).length;
    const duration = tools.reduce((sum, tool) => sum + (Number(tool.durationMs) || 0), 0);
    refs.toolTrace.hidden = tools.length === 0;
    if (refs.toolTraceTitle) refs.toolTraceTitle.textContent = running ? "工具调用进行中" : "工具调用";
    if (refs.toolTraceMeta) {
      const durationText = duration >= 1000 ? `${(duration / 1000).toFixed(duration >= 10000 ? 0 : 1)}s` : duration ? `${Math.round(duration)}ms` : "";
      refs.toolTraceMeta.textContent = tools.length
        ? `${tools.length} 项${running ? ` · ${running} 运行中` : durationText ? ` · ${durationText}` : " · 已折叠"}`
        : "";
    }
  }
  startTool(msg, refs, name) {
    const tool = { name: name || "tool", summary: "", running: true, args: null, result: null };
    msg.tools.push(tool);
    const chip = toolChipEl(tool);
    this.toolChips.set(tool, chip);
    this.toolStarts.set(tool, Date.now());
    refs.tools.appendChild(chip);
    this.updateToolTrace(msg, refs);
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
    this.updateToolTrace(msg, refs);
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

  finishRunningTools(msg, refs) {
    for (const t of msg.tools || []) {
      if (t.running) {
        t.running = false;
        if (t.durationMs == null && this.toolStarts.has(t)) t.durationMs = Date.now() - this.toolStarts.get(t);
        this.toolStarts.delete(t);
        const chip = this.toolChips.get(t);
        if (chip) paintToolChip(chip, t);
      }
    }
    this.updateToolTrace(msg, refs);
  }
}
