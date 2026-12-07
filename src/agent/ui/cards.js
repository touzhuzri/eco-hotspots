/**
 * 对话内嵌呈现（harness 通用）：工具轨迹行与任务清单卡。
 * 纯渲染 + 回调，不依赖会话存储与网络，不认识任何业务工具。
 */
import { esc, fmtDuration } from "../core/format.js";
import { TOOL_LABELS, toolGlyph } from "../core/catalog.js";

export function toolChipText(tool) {
  const label = TOOL_LABELS[tool.name] || tool.name;
  const dur = tool.durationMs != null ? ` · ${fmtDuration(tool.durationMs)}` : "";
  return `${label}${tool.summary ? ` · ${tool.summary}` : ""}${dur}`;
}

export function toolChipEl(tool) {
  const chip = document.createElement("span");
  chip.className = `agent-tool${tool.running ? " is-running" : ""}`;
  const glyph = document.createElement("span");
  glyph.className = "agent-tool-glyph";
  glyph.setAttribute("aria-hidden", "true");
  glyph.textContent = toolGlyph(tool.name);
  const text = document.createElement("span");
  text.className = "agent-tool-text";
  text.textContent = toolChipText(tool);
  chip.append(glyph, text);
  chip.title = tool.name;
  return chip;
}

export function paintToolChip(chip, tool) {
  chip.classList.toggle("is-running", !!tool.running);
  const text = chip.querySelector(".agent-tool-text");
  if (text) text.textContent = toolChipText(tool);
  else chip.textContent = toolChipText(tool);
}

/** 展开行：参数与结果 JSON（details 原生折叠）。 */
export function toolDetailEl(tool) {
  const det = document.createElement("details");
  det.className = "agent-tool-detail";
  const sum = document.createElement("summary");
  sum.textContent = "详情";
  const pre = document.createElement("pre");
  const payload = {};
  if (tool.args != null) payload.args = tool.args;
  if (tool.result != null) payload.result = truncateForView(tool.result);
  pre.textContent = JSON.stringify(payload, null, 2).slice(0, 6000);
  det.append(sum, pre);
  return det;
}

function truncateForView(value, depth = 0) {
  if (depth > 3) return "…";
  if (typeof value === "string") return value.length > 1200 ? value.slice(0, 1200) + "…" : value;
  if (Array.isArray(value)) {
    const arr = value.slice(0, 12).map((v) => truncateForView(v, depth + 1));
    if (value.length > 12) arr.push(`…（共 ${value.length} 项）`);
    return arr;
  }
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = truncateForView(v, depth + 1);
    return out;
  }
  return value;
}

export const TASK_STATE_LABELS = {
  pending: "待开始",
  running: "执行中",
  blocked: "已阻塞",
  verifying: "验证中",
  completed: "已完成",
  failed: "已失败",
};

/** 任务状态卡：task_state 事件投影（goal/状态/当前步/判据/证据/阻塞原因）。 */
export function taskStateCardEl(task) {
  const card = document.createElement("div");
  card.className = `agent-task-card is-${task?.state || "pending"}`;
  if (!task) {
    const head = document.createElement("div");
    head.className = "agent-task-head";
    head.textContent = "任务 · 尚未立项";
    card.appendChild(head);
    return card;
  }
  const head = document.createElement("div");
  head.className = "agent-task-head";
  const stateEl = document.createElement("span");
  stateEl.className = "agent-task-state";
  stateEl.textContent = TASK_STATE_LABELS[task.state] || task.state;
  const goalEl = document.createElement("span");
  goalEl.className = "agent-task-goal";
  goalEl.textContent = task.goal || "（无目标）";
  head.append(stateEl, document.createTextNode(" "), goalEl);
  card.appendChild(head);

  const meta = document.createElement("div");
  meta.className = "agent-task-meta";
  const plan = Array.isArray(task.plan) ? task.plan : [];
  const done = plan.filter((p) => p.status === "completed").length;
  const cur = plan[Number(task.currentStep || 0)];
  meta.textContent =
    `步骤 ${done}/${plan.length}` +
    (cur && task.state !== "completed" ? ` · 当前：${cur.text}` : "") +
    (task.blockedReason ? ` · 阻塞：${task.blockedReason}` : "");
  card.appendChild(meta);

  if (Array.isArray(task.doneCriteria) && task.doneCriteria.length) {
    const dc = document.createElement("div");
    dc.className = "agent-task-criteria";
    dc.textContent = `完成判据：${task.doneCriteria.join("；")}`;
    card.appendChild(dc);
  }
  if (Array.isArray(task.evidence) && task.evidence.length) {
    const ev = document.createElement("div");
    ev.className = "agent-task-evidence";
    ev.textContent = `证据（${task.evidence.length}）：${task.evidence[task.evidence.length - 1]}`;
    ev.title = task.evidence.join("\n");
    card.appendChild(ev);
  }
  if (plan.length) {
    const list = document.createElement("ul");
    list.className = "agent-todo-list agent-task-plan";
    for (const it of plan) {
      const li = document.createElement("li");
      li.className = `is-${esc(it.status || "pending")}`;
      const mark = it.status === "completed" ? "☑" : it.status === "in_progress" ? "▸" : "☐";
      li.textContent = `${mark} ${it.text || ""}`;
      list.appendChild(li);
    }
    card.appendChild(list);
  }
  return card;
}

/** 任务清单卡：todo_write / todo_read 的 items 投影。 */
export function todoCardEl(items) {
  const card = document.createElement("div");
  card.className = "agent-todo-card";
  const head = document.createElement("div");
  head.className = "agent-todo-head";
  const done = (items || []).filter((i) => i.status === "completed").length;
  head.textContent = `任务清单 · ${done}/${(items || []).length} 完成`;
  card.appendChild(head);
  const list = document.createElement("ul");
  list.className = "agent-todo-list";
  for (const it of items || []) {
    const li = document.createElement("li");
    li.className = `is-${esc(it.status || "pending")}`;
    const mark = it.status === "completed" ? "☑" : it.status === "in_progress" ? "▸" : "☐";
    li.textContent = `${mark} ${it.text || ""}`;
    list.appendChild(li);
  }
  card.appendChild(list);
  return card;
}
