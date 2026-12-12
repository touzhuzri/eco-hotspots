/** harness 消息渲染：用户消息、Agent 回合（头/状态/思考/工具轨迹/清单/正文/错误）、空态。 */
import { fmtTime, thinkTitleText } from "../core/format.js";
import { mdToHtml } from "../core/markdown.js";
import { SUGGESTIONS } from "../core/catalog.js";
import { paintToolChip, taskStateCardEl, todoCardEl, toolChipEl, toolDetailEl } from "./cards.js";
import { userFiles } from "../core/history.js";
import { messageFiles, renderFileCards } from "./artifacts.js?v=20261315";

export function buildUserEl(m, callbacks = {}) {
  const { onEdit, onDelete } = callbacks;
  const root = document.createElement("div");
  root.className = "agent-msg agent-msg-user";
  const body = document.createElement("div");
  body.className = "agent-msg-body";
  const textEl = document.createElement("div");
  textEl.className = "agent-msg-text";
  textEl.textContent = m.text || "";
  body.appendChild(textEl);
  const files = userFiles(m);
  if (files.length) {
    const fileWrap = document.createElement("div");
    fileWrap.className = "agent-msg-files";
    for (const file of files) {
      const chip = document.createElement("div");
      chip.className = "agent-msg-file";
      const size = Number(file.size || 0);
      const sizeText = size > 1024 * 1024 ? `${(size / 1024 / 1024).toFixed(1)} MB` : size > 1024 ? `${Math.round(size / 1024)} KB` : "";
      chip.textContent = `📎 ${file.name || "附件"}${sizeText ? ` · ${sizeText}` : ""}`;
      chip.title = file.name || "附件";
      fileWrap.appendChild(chip);
    }
    body.appendChild(fileWrap);
    for (const file of files) {
      if (file.kind !== "image" || !file.dataUrl) continue;
      const img = document.createElement("img");
      img.className = "agent-msg-image";
      img.src = file.dataUrl;
      img.alt = file.name || "图片附件";
      body.appendChild(img);
    }
  }

  const actions = document.createElement("div");
  actions.className = "agent-user-actions";
  const action = (label, handler, title) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "agent-user-action";
    button.textContent = label;
    button.title = title || label;
    button.addEventListener("click", (event) => { event.stopPropagation(); handler(); });
    return button;
  };
  const editor = document.createElement("div");
  editor.className = "agent-user-editor";
  editor.hidden = true;
  const textarea = document.createElement("textarea");
  textarea.className = "agent-input agent-user-editor-input";
  textarea.rows = 3;
  textarea.value = m.text || "";
  const editorActions = document.createElement("div");
  editorActions.className = "agent-user-editor-actions";
  const editBtn = action("编辑", () => {
    editor.hidden = false;
    actions.hidden = true;
    body.hidden = true;
    textarea.value = m.text || "";
    textarea.focus();
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
  }, "编辑这条提问并重新生成回复");
  actions.append(editBtn, action("删除", () => onDelete?.(m), "删除这条提问及其全部回复"));

  const cancel = action("取消", () => { editor.hidden = true; actions.hidden = false; body.hidden = false; });
  const save = action("保存并重新生成", () => onEdit?.(m, textarea.value.trim()), "保存修改并重新生成这一轮回复");
  save.classList.add("is-primary");
  editorActions.append(save, cancel);
  editor.append(textarea, editorActions);
  textarea.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      onEdit?.(m, textarea.value.trim());
    }
    if (event.key === "Escape") {
      editor.hidden = true;
      actions.hidden = false;
      body.hidden = false;
    }
  });

  root.append(body, editor, actions);
  return root;
}
export function buildAssistantEl(msg, callbacks = {}) {
  const { onRetry, onContinue, onRegenerate, onBranch, onDelete } = callbacks;
  const root = document.createElement("div");
  root.className = "agent-msg agent-msg-ai";

  const head = document.createElement("div");
  head.className = "agent-msg-head";
  const avatar = document.createElement("span");
  avatar.className = "agent-avatar";
  avatar.textContent = "⌗";
  const name = document.createElement("span");
  name.textContent = "Agent";
  const time = document.createElement("em");
  time.textContent = fmtTime(msg.ts || Date.now());
const actions = document.createElement("div");
  actions.className = "agent-message-actions";
  const actionButton = (label, className, title, handler) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `agent-message-action ${className || ""}`.trim();
    btn.textContent = label;
    btn.title = title || label;
    btn.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      handler?.();
    });
    return btn;
  };
  const copyBtn = actionButton("复制", "is-copy", "复制这条回复", async () => {
    try {
      await navigator.clipboard.writeText(msg.text || "");
      copyBtn.textContent = "已复制";
      setTimeout(() => (copyBtn.textContent = "复制"), 1200);
    } catch (_) {
      copyBtn.textContent = "复制失败";
      setTimeout(() => (copyBtn.textContent = "复制"), 1200);
    }
  });
  const regenBtn = actionButton("重新生成", "is-regenerate", "用上一条用户消息重新生成", () => onRegenerate?.(msg));
  const branchBtn = actionButton("分支", "is-branch", "从这条回复创建新会话分支", () => onBranch?.(msg));
  const deleteBtn = actionButton("删除", "is-delete", "删除这条回复", () => onDelete?.(msg));
  actions.append(copyBtn, regenBtn, branchBtn, deleteBtn);
  head.append(avatar, name, time, actions);
  root.appendChild(head);

  const status = document.createElement("div");
  status.className = "agent-live-status";
  status.textContent = msg.statusText || "";
  status.hidden = !msg.statusText;
  root.appendChild(status);

  const think = document.createElement("details");
  think.className = "agent-think";
  think.hidden = !msg.think;
  const thinkMeta = document.createElement("em");
  thinkMeta.textContent = msg.think ? `${msg.think.length.toLocaleString("zh-CN")} 字` : "";
  const thinkTitle = document.createElement("span");
  thinkTitle.className = "agent-think-title";
  thinkTitle.textContent = thinkTitleText(msg.think);
  const thinkSummary = document.createElement("summary");
  thinkSummary.append(document.createTextNode("思考过程 "), thinkTitle, thinkMeta);
  const thinkBody = document.createElement("div");
  thinkBody.className = "agent-think-body";
  thinkBody.textContent = msg.think || "";
  think.append(thinkSummary, thinkBody);
  root.appendChild(think);

  const toolTrace = document.createElement("details");
  toolTrace.className = "agent-tool-trace";
  toolTrace.hidden = !(msg.tools || []).length;
  const toolTraceSummary = document.createElement("summary");
  const toolTraceTitle = document.createElement("span");
  toolTraceTitle.className = "agent-tool-trace-title";
  toolTraceTitle.textContent = "工具调用";
  const toolTraceMeta = document.createElement("em");
  toolTraceMeta.className = "agent-tool-trace-meta";
  toolTraceSummary.append(toolTraceTitle, toolTraceMeta);
  const toolTraceBody = document.createElement("div");
  toolTraceBody.className = "agent-tool-trace-body";

  const tools = document.createElement("div");
  tools.className = "agent-tools";
  for (const t of msg.tools || []) {
    tools.appendChild(toolChipEl(t));
  }
  toolTraceBody.appendChild(tools);

  const toolDetails = document.createElement("div");
  toolDetails.className = "agent-tool-details";
  for (const t of msg.tools || []) {
    if (t.args != null || t.result != null) toolDetails.appendChild(toolDetailEl(t));
  }
  toolTraceBody.appendChild(toolDetails);

  toolTrace.append(toolTraceSummary, toolTraceBody);
  root.appendChild(toolTrace);

  const cardHost = document.createElement("div");
  if (msg.task) cardHost.appendChild(taskStateCardEl(msg.task));
  else if (Array.isArray(msg.todo)) cardHost.appendChild(todoCardEl(msg.todo));
  root.appendChild(cardHost);

  const traceHost = document.createElement("div");
  traceHost.className = "agent-trace";
  toolTraceBody.appendChild(traceHost);

  const chemHost = document.createElement("div");
  chemHost.className = "agent-chem-host";
  root.appendChild(chemHost);

  const chartHost = document.createElement("div");
  chartHost.className = "agent-chart-host";
  root.appendChild(chartHost);

  const fileHost = document.createElement("div");
  fileHost.className = "agent-file-host";
  renderFileCards(fileHost, messageFiles(msg));
  root.appendChild(fileHost);

  const budgetEl = document.createElement("div");
  budgetEl.className = "agent-context-budget";
  budgetEl.hidden = !(msg.contextBudget && msg.contextBudget.estimatedTokens != null);
  if (msg.contextBudget) {
    const b = msg.contextBudget;
    budgetEl.textContent = `上下文 ~${b.estimatedTokens}/${b.budgetTokens} tok${b.hasSummary ? " · 已摘要" : ""}${b.droppedMessages ? ` · 舍弃 ${b.droppedMessages}` : ""}`;
    budgetEl.title = `系统 ${b.systemTokens} · 摘要 ${b.summaryTokens} · 近窗 ${b.recentTokens} · 消息 ${b.messageCount}`;
  }
  root.appendChild(budgetEl);

  const text = document.createElement("div");
  text.className = "agent-text";
  if (msg.text) text.innerHTML = mdToHtml(msg.text);
  root.appendChild(text);

  const error = document.createElement("div");
  error.className = "agent-error";
  error.hidden = !msg.error;
  const errorText = document.createElement("span");
  errorText.textContent = msg.error || "";
  const continueBtn = document.createElement("button");
  continueBtn.type = "button";
  continueBtn.className = "agent-retry";
  continueBtn.textContent = "继续生成";
  continueBtn.hidden = !(msg.stopped && msg.text?.trim());
  continueBtn.addEventListener("click", () => onContinue?.(msg));
  const retryBtn = document.createElement("button");
  retryBtn.type = "button";
  retryBtn.className = "agent-retry";
  retryBtn.textContent = "重试";
  retryBtn.hidden = !!msg.stopped;
  retryBtn.addEventListener("click", () => onRetry?.(msg));
  error.append(errorText, document.createElement("br"), continueBtn, retryBtn);
  root.appendChild(error);

  return {
    root, status, think, thinkBody, thinkMeta, thinkTitle, tools, toolDetails, text,
    cardHost, traceHost, chemHost, chartHost, fileHost, budgetEl, error, errorText, retryBtn, continueBtn, toolTrace, toolTraceTitle, toolTraceMeta,
  };
}

export function renderEmpty({ onQuickAsk } = {}) {
  const empty = document.createElement("div");
  empty.className = "agent-empty agent-research-empty";
  const mark = document.createElement("div");
  mark.className = "agent-empty-mark";
  mark.textContent = "⌬";
  const kicker = document.createElement("div");
  kicker.className = "agent-empty-kicker";
  kicker.textContent = "CHEMISTRY RESEARCH AGENT";
  const h = document.createElement("h2");
  h.textContent = "从一次真实的研究任务开始";
  const p = document.createElement("p");
  p.textContent =
    "把分子结构、谱图数据、PPT/表格数据、LOTUS 检索与论文证据组织成一条可追溯的研究链路。描述你的研究问题，系统会选择合适的本地工具完成计算，并把结果整理成可复核的结论。";
  const badges = document.createElement("div");
  badges.className = "agent-capability-badges";
  for (const text of ["分子画布", "RDKit 属性", "LOTUS 227k", "UV-Vis / IR / 荧光 / NMR", "PPT / 表格成图", "OpenAlex / Crossref"]) {
    const badge = document.createElement("span");
    badge.textContent = text;
    badges.appendChild(badge);
  }
  const cards = document.createElement("div");
  cards.className = "agent-capability-cards";
  for (const s of SUGGESTIONS) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "agent-capability-card";
    const title = document.createElement("b");
    title.textContent = s.label;
    const detail = document.createElement("small");
    detail.textContent = s.detail || "";
    card.append(title, detail);
    card.addEventListener("click", () => onQuickAsk?.(s.prompt));
    cards.appendChild(card);
  }
  empty.append(mark, kicker, h, p, badges, cards);
  return empty;
}

export { paintToolChip };
