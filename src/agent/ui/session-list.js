/** 左侧会话栏：按工作区分组（未绑定单独一组）、置顶优先、搜索过滤、归档折叠、标题/时间/归档/删除。 */
import { fmtRelativeTime, fmtTime } from "../core/format.js";
import { sessionWorkspaceId, NO_WORKSPACE_ID } from "../core/session-store.js";

function groupLabel(workspaceId, names) {
  const wid = String(workspaceId || NO_WORKSPACE_ID);
  if (wid === NO_WORKSPACE_ID) return "未绑定工作区";
  if (wid === "default") return "默认工作区";
  const known = names && names[wid];
  return known ? `📁 ${known}` : `📁 工作区 ${wid.slice(0, 8)}…`;
}

function matches(item, query) {
  if (!query) return true;
  const q = query.toLowerCase();
  const hay = `${item.title || ""} ${sessionWorkspaceId(item)}`.toLowerCase();
  return hay.includes(q);
}

export function renderSessionList({
  listEl, headTitleEl, sessions, activeId, runningIds = null, jobStates = null,
  onSwitch, onDelete, onTogglePin, onToggleArchive,
  workspaceNames = null, query = "", showArchived = false,
}) {
  listEl.innerHTML = "";
  const active = sessions.find((x) => x.id === activeId) || sessions[0] || null;
  if (headTitleEl) headTitleEl.textContent = active?.title || "智能体工作台";
  const q = String(query || "").trim();
  const visible = sessions.filter((s) => matches(s, q) && (showArchived || !s.archived));
  if (!visible.length) {
    const empty = document.createElement("div");
    empty.className = "agent-sessions-empty";
    empty.textContent = sessions.length ? "没有匹配的会话。" : "暂无会话，点击上方新建。";
    listEl.appendChild(empty);
    return;
  }
  const running = (id) => !!(runningIds && (typeof runningIds.has === "function" ? runningIds.has(id) : runningIds.includes?.(id)));
  const jobFor = (id) => jobStates && (typeof jobStates.get === "function" ? jobStates.get(id) : jobStates[id]) || null;
  const pinned = visible.filter((s) => s.pinned);
  const rest = visible.filter((s) => !s.pinned);

  const renderRow = (item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    const job = jobFor(item.id);
    const isRunning = running(item.id) || !!job?.active;
    btn.className = `agent-session${item.id === activeId ? " is-active" : ""}${item.pinned ? " is-pinned" : ""}${item.archived ? " is-archived" : ""}${isRunning ? " is-running" : ""}`;
    if (item.pinned) {
      const pin = document.createElement("span");
      pin.className = "agent-session-pin";
      pin.textContent = "📌";
      pin.title = "已置顶";
      btn.appendChild(pin);
    }
    const title = document.createElement("span");
    title.className = "agent-session-title";
    title.textContent = item.title || "新建会话";
    const time = document.createElement("span");
    time.className = "agent-session-time";
    const progressText = job?.progressLabel || (job?.status === "waiting_user" ? "等待授权" : "");
    time.textContent = progressText || fmtRelativeTime(item.updatedAt || item.createdAt || Date.now());
    time.title = progressText ? `${progressText}\n${fmtTime(job.updatedAt || Date.now())}` : fmtTime(item.updatedAt || item.createdAt || Date.now());
    const arc = document.createElement("span");
    arc.className = "agent-session-act";
    arc.textContent = item.archived ? "↩" : "🗄";
    arc.title = item.archived ? "取消归档" : "归档";
    arc.addEventListener("click", (e) => { e.stopPropagation(); onToggleArchive?.(item.id); });
    const del = document.createElement("span");
    del.className = "agent-session-del";
    del.textContent = "×";
    del.title = "删除会话";
    del.addEventListener("click", (e) => { e.stopPropagation(); onDelete?.(item.id); });
    if (isRunning) {
      const runDot = document.createElement("span");
      runDot.className = "agent-session-running";
      runDot.title = job?.progressLabel ? `后台运行：${job.progressLabel}` : "后台运行中";
      runDot.setAttribute("aria-label", "后台运行中");
      btn.appendChild(runDot);
    }
    btn.append(title, time, arc, del);
    btn.addEventListener("click", () => onSwitch?.(item.id, btn));
    btn.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      onTogglePin?.(item.id);
    });
    btn.title = `${item.title || "新建会话"}\n${isRunning ? `${progressText || "后台运行中"}；可直接切换，切回后继续查看进度` : "右键置顶/取消置顶"}`;
    return btn;
  };

  if (pinned.length) {
    const head = document.createElement("div");
    head.className = "agent-sessions-group";
    head.textContent = "📌 已置顶";
    listEl.appendChild(head);
    for (const item of pinned) listEl.appendChild(renderRow(item));
  }

  const groups = new Map();
  for (const item of rest) {
    const wid = sessionWorkspaceId(item);
    if (!groups.has(wid)) groups.set(wid, []);
    groups.get(wid).push(item);
  }
  const ordered = [...groups.entries()].sort((a, b) => {
    const ta = Math.max(...a[1].map((s) => s.updatedAt || s.createdAt || 0));
    const tb = Math.max(...b[1].map((s) => s.updatedAt || s.createdAt || 0));
    return tb - ta;
  });
  const multiGroup = ordered.length > 1 || pinned.length > 0;
  for (const [wid, items] of ordered) {
    if (multiGroup) {
      const head = document.createElement("div");
      head.className = "agent-sessions-group";
      head.textContent = groupLabel(wid, workspaceNames);
      head.title = wid === NO_WORKSPACE_ID ? "未绑定工作区的会话（普通聊天可用）" : wid;
      listEl.appendChild(head);
    }
    for (const item of items) listEl.appendChild(renderRow(item));
  }
}
