/**
 * 智能体工作台装配层（薄）。
 *
 * 只负责组装：骨架(core/ui) + 会话存储(core) + API 客户端(client) +
 * 线程视图/输入区/抽屉(ui)，以及提交/流式/重试的编排。
 * 对外契约保持不变：mountAgent(host, { scene, onExitToTree, onApplyScene })
 *   -> { focus(), refreshHealth(), openSettings() }
 * harness 版：scene/onApplyScene 参数保留兼容但不再使用（无场景卡/选中产物上下文）。
 */
import { createAgentApi } from "./client/api.js?v=20261315";
import { friendlyChatError } from "./client/errors.js";
import { sessionTitleFrom } from "./core/format.js";
import {
  attachmentPayload,
  buildHistory,
  createAssistantMessage,
  imageAttachmentsFromUser,
  previousUserMessage,
} from "./core/history.js";
import { SessionStore, sessionWorkspaceId, wireWorkspaceId, isWorkspaceBound, NO_WORKSPACE_ID } from "./core/session-store.js";
import { Inspector } from "./ui/inspector.js?v=20261305";
import { captureRect, animateExpand, animateCollapse } from "../ui/morph.js?v=20261305";
import { ChemWorkbench } from "./ui/chem-workbench.js?v=20261305";
import { InstrumentWorkbench } from "./ui/instrument-lab.js?v=20261320";
import { Composer } from "./ui/composer.js";
import { RuntimeDrawer, SettingsDrawer } from "./ui/drawers.js";
import { renderSessionList } from "./ui/session-list.js?v=20261305";
import { SKELETON } from "./ui/skeleton.js?v=20261317";
import { ThreadView } from "./ui/thread-view.js?v=20261315";

export function mountAgent(host, { scene = null, onExitToTree = null, onApplyScene = null, onThemeChange = null } = {}) {
  void scene;
  void onApplyScene;
  if (!host) return null;
  host.style.height = "100%";
  host.innerHTML = SKELETON;

  const $ = (sel) => host.querySelector(sel);
  const sessionListEl = $("#sessionList");
  const headTitleEl = $("#headTitle");
  const runtimePillEl = $("#runtimePill");
  const healthEl = $("#health");
  const healthTextEl = healthEl.querySelector("span");
  const toolsCountEl = $("#toolsCount");
  const wsRootEl = $("#wsRoot");
  const mainColEl = $("#mainCol");
  const threadEl = $("#thread");
  const threadInnerEl = $("#threadInner");
  const jumpBtnEl = $("#jumpBottomBtn");
  const composerWrapEl = host.querySelector(".agent-composer-wrap");
  const composerEl = $("#composer");
  const inputEl = $("#input");
  const sendBtnEl = $("#sendBtn");
  const attachBarEl = $("#attachBar");
  const dropOverlayEl = $("#dropOverlay");
  const backdropEl = $("#drawerBackdrop");
  const toolsDrawerEl = $("#toolsDrawer");
  const setDrawerEl = $("#setDrawer");
  const wsSelectEl = $("#wsSelect");
  const wsSelectWrapEl = $("#wsSelectWrap");
  const plusBtnEl = $("#plusBtn");
  const plusMenuEl = $("#plusMenu");
  const plusWsListEl = $("#plusWsList");
  const composerHintEl = $("#composerHint");
  const sessionSearchEl = $("#sessionSearch");
  const toggleArchivedBtnEl = $("#toggleArchivedBtn");
  const agentViewEl = host.closest(".agent-view");
  const themeBtnEl = $("#agentThemeBtn");
  const themeMenuEl = $("#agentThemeMenu");
  const themeLabelEl = $("#agentThemeLabel");

  const store = new SessionStore();
  // 页面重载后旧流已不存在：清理 persisted 的瞬时运行态，避免工具永久显示“运行中”。
  for (const session of store.sessions) {
    for (const message of session.messages || []) {
      if (message.role === "assistant") message.statusText = "";
      for (const tool of message.tools || []) tool.running = false;
    }
  }
  const api = createAgentApi();

  const chatRuns = new Map();
  const backgroundJobs = new Map();
  const jobStreamRuns = new Map();
  const activeSession = () => store.active();
  const AGENT_THEME_LABELS = { hud: "春意盎然", paper: "暖砂", sage: "苔原", ink: "暮光", winter: "雪境", newyear: "岁序春灯" };
  let agentTheme = localStorage.getItem("eco.agent.theme.v1") || "hud";
  let chemWorkbench = null;
  let instrumentWorkbench = null;

  function closeThemeMenu() {
    if (themeMenuEl) themeMenuEl.hidden = true;
    themeBtnEl?.setAttribute("aria-expanded", "false");
  }

  function setAgentTheme(theme, { persist = true, notify = true } = {}) {
    const next = AGENT_THEME_LABELS[theme] ? theme : "hud";
    agentTheme = next;
    host.dataset.agentTheme = next;
    document.body.dataset.agentTheme = next;
    if (agentViewEl) agentViewEl.dataset.agentTheme = next;
    chemWorkbench?.setTheme(next);
    instrumentWorkbench?.setTheme(next);
    if (themeLabelEl) themeLabelEl.textContent = AGENT_THEME_LABELS[next];
    themeBtnEl?.setAttribute("title", "切换智能体主题（当前：" + AGENT_THEME_LABELS[next] + "）");
    themeMenuEl?.querySelectorAll("[data-theme-opt]").forEach((btn) => {
      const active = btn.dataset.themeOpt === next;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-checked", active ? "true" : "false");
    });
    if (persist) {
      try { localStorage.setItem("eco.agent.theme.v1", next); } catch (_) {}
    }
    if (notify) onThemeChange?.(next);
  }

  function toggleThemeMenu() {
    if (!themeMenuEl || !themeBtnEl) return;
    const willOpen = themeMenuEl.hidden;
    if (willOpen) {
      closePlusMenu();
      themeMenuEl.hidden = false;
      themeBtnEl.setAttribute("aria-expanded", "true");
    } else {
      closeThemeMenu();
    }
  }
  const activeRun = () => chatRuns.get(store.activeId) || null;
  const activeJob = () => backgroundJobs.get(store.activeId) || null;
  const isActiveStreaming = () => !!activeRun() || (!!activeJob()?.active && activeJob()?.status !== "waiting_user");
  const abortActiveRun = () => {
    const run = activeRun();
    if (run?.jobId) api.cancelJob(run.jobId).catch(() => {});
    if (run) run.cancelRequested = true;
    run?.controller?.abort();
  };


  function jobProgressLabel(job) {
    if (!job) return "";
    if (job.status === "waiting_user") return job.waitingReason ? `等待：${String(job.waitingReason).slice(0, 24)}` : "等待授权";
    if (job.status === "queued") return job.progress?.label ? `排队 · ${String(job.progress.label).slice(0, 24)}` : "排队中";
    if (job.status === "running") {
      const task = job.progress?.taskTotal ? ` ${job.progress.taskStep}/${job.progress.taskTotal}` : "";
      const sessionCalls = job.progress?.sessionModelCalls ? ` · 会话${job.progress.sessionModelCalls}次` : "";
      return `后台运行${task}${sessionCalls}${job.progress?.label ? ` · ${String(job.progress.label).slice(0, 26)}` : ""}`;
    }
    if (job.status === "completed") return "已完成";
    if (job.status === "failed") return "失败";
    return job.status || "";
  }

  function sidebarJobStates() {
    const map = new Map();
    for (const [sessionId, job] of backgroundJobs) map.set(sessionId, { ...job, progressLabel: jobProgressLabel(job) });
    return map;
  }

  async function refreshJobs() {
    if (typeof api.listJobs !== "function") return;
    try {
      const data = await api.listJobs("", true);
      backgroundJobs.clear();
      for (const job of data?.jobs || []) {
        if (job?.sessionId && job.active) backgroundJobs.set(job.sessionId, job);
      }
      renderSessions();
      attachActiveJobIfNeeded();
      composer.updateSendBtn();
    } catch (_) {}
  }

  function applyQueueEvent(msg, refs, event) {
    if (!event || !event.type) return false;
    if (event.jobId) {
      msg.jobId = event.jobId;
      msg.jobSeq = Number(event.seq || msg.jobSeq || 0);
    }
    if (event.seq != null) msg.jobSeq = Number(event.seq);
    if (event.type === "job_created" && event.job) {
      msg.jobStatus = event.job.status;
      if (event.job.sessionId) backgroundJobs.set(event.job.sessionId, event.job);
      renderSessions();
      return true;
    }
    if (event.type === "job_state" && event.job) {
      msg.jobStatus = event.job.status;
      if (event.job.sessionId) backgroundJobs.set(event.job.sessionId, event.job);
      if (event.job.status === "waiting_user") {
        msg.statusText = event.job.waitingReason ? `等待：${String(event.job.waitingReason).slice(0, 80)}` : "等待用户授权或决策";
        threadView.paintStatus(refs, msg.statusText);
      } else if (event.job.status === "queued") {
        msg.statusText = "后台排队中";
        threadView.paintStatus(refs, msg.statusText);
      } else if (event.job.status === "running") {
        msg.statusText = "后台运行中…";
        threadView.paintStatus(refs, msg.statusText);
      }
      renderSessions();
      return true;
    }
    if (event.type === "job_checkpoint") return true;
    if (event.type === "job_retry") {
      msg.statusText = `连接失败，自动重试 ${event.attempt}/${event.maxAttempts}`;
      threadView.paintStatus(refs, msg.statusText);
      return true;
    }
    if (event.type === "job_stall") {
      msg.statusText = "模型响应停滞，正在自动恢复…";
      threadView.paintStatus(refs, msg.statusText);
      return true;
    }
    if (event.type === "job_budget") {
      msg.statusText = `额度保护：已达到 ${event.maxModelCalls} 次模型调用，已暂停自动续跑`;
      threadView.paintStatus(refs, msg.statusText);
      renderSessions();
      return true;
    }
    if (event.type === "job_continue") {
      msg.statusText = `任务尚未完成，自动续跑 ${event.continuation}/${event.maxContinuations}`;
      threadView.paintStatus(refs, msg.statusText);
      return true;
    }
    if (event.type === "job_resumed") {
      msg.statusText = "从检查点继续执行…";
      threadView.paintStatus(refs, msg.statusText);
      return true;
    }
    if (event.type === "step_check") {
      const check = event.check || {};
      msg.lastCheck = check;
      msg.statusText = check.ok ? "工具自检通过，继续下一步…" : "工具失败，正在自动修正…";
      threadView.paintStatus(refs, msg.statusText);
      return true;
    }
    if (event.type === "done") return true;
    threadView.applyEvent(msg, refs, event);
    return true;
  }

  function finishAttachedJob(session, msg, refs) {
    const latestJob = backgroundJobs.get(session.id);
    const waiting = latestJob?.status === "waiting_user";
    threadView.finishRunningTools(msg, refs);
    threadView.renderTextNow(msg, refs);
    if (waiting) {
      msg.statusText = latestJob.waitingReason ? `等待授权：${latestJob.waitingReason}` : "任务暂停，等待授权或补充信息";
      refs.status.hidden = false;
      threadView.paintStatus(refs, msg.statusText);
    } else {
      msg.statusText = "";
      refs.status.hidden = true;
      if (!msg.text.trim() && !msg.error) msg.error = "后台任务已结束，但没有返回正文。";
      if (msg.error) {
        refs.error.hidden = false;
        refs.errorText.textContent = msg.error;
        refs.retryBtn.hidden = false;
      }
    }
    store.touch(session);
    store.persist();
    jobStreamRuns.delete(session.id);
    renderSessions();
    composer.updateSendBtn();
    refreshJobs();
  }

  function attachJobToSession(sessionId, jobId) {
    if (!jobId || jobStreamRuns.has(sessionId) || chatRuns.has(sessionId)) return false;
    const session = store.sessions.find((item) => item.id === sessionId);
    if (!session) return false;
    let msg = [...(session.messages || [])].reverse().find((item) => item.role === "assistant" && item.jobId === jobId);
    if (!msg) {
      msg = [...(session.messages || [])].reverse().find((item) => item.role === "assistant" && !item.error && item.jobStatus !== "completed");
    }
    if (!msg) {
      msg = createAssistantMessage();
      msg.jobId = jobId;
      session.messages.push(msg);
    }
    msg.jobId = jobId;
    msg.jobStatus = "running";
    const refs = threadView.refsFor(msg, { reuse: true });
    threadView.attachAssistant(msg, refs);
    const controller = new AbortController();
    const streamRun = { sessionId, jobId, controller };
    jobStreamRuns.set(sessionId, streamRun);
    api.streamJobEvents(jobId, {
      after: Number(msg.jobSeq || 0),
      signal: controller.signal,
      onEvent: (event) => {
        applyQueueEvent(msg, refs, event);
        store.persistSoon();
      },
    }).then(() => {
      if (jobStreamRuns.get(sessionId) === streamRun) finishAttachedJob(session, msg, refs);
    }).catch((error) => {
      if (controller.signal.aborted) return;
      if (jobStreamRuns.get(sessionId) === streamRun) {
        msg.statusText = "连接中断，后台任务仍在继续";
        threadView.paintStatus(refs, msg.statusText);
        jobStreamRuns.delete(sessionId);
        setTimeout(() => attachActiveJobIfNeeded(), 1800);
      }
      console.warn("[agent] job attach error", error);
    });
    return true;
  }

  function attachActiveJobIfNeeded() {
    const session = activeSession();
    const job = backgroundJobs.get(session?.id);
    if (job?.active) attachJobToSession(session.id, job.id);
  }


  // ── 对话线程视图 ────────────────────────────────────────
  const threadView = new ThreadView({
    threadEl,
    threadInnerEl,
    jumpBtnEl,
    composerWrapEl,
    callbacks: {
      onRetry: (msg) => retryAssistant(msg),
      onRegenerate: (msg) => retryAssistant(msg),
      onBranch: (msg) => branchFromMessage(msg),
      onDelete: (msg) => deleteMessageTurn(msg),
      onEditUser: (msg, value) => editUserMessage(msg, value),
      onContinue: (msg) => continueAssistant(msg),
      onQuickAsk: (text) => quickAsk(text),
      onOpenInstrument: (detail) => openInstrument(detail),
    },
  });

  // ── 输入区 ──────────────────────────────────────────────
  const composer = new Composer({
    host,
    inputEl,
    sendBtnEl,
    fileInputEl: $("#fileInput"),
    attachBtnEl: $("#attachBtn"),
    attachBarEl,
    dropOverlayEl,
    composerEl,
    api,
    getWorkspaceId: () => wireWorkspaceId(store.active()),
    isStreaming: isActiveStreaming,
    onSubmit: () => submit(),
    onNotice: (text) => {
      if (!composerHintEl) return;
      composerHintEl.textContent = text;
      composerHintEl.classList.add("is-error");
      clearTimeout(composerNoticeTimer);
      composerNoticeTimer = setTimeout(() => {
        composerHintEl.classList.remove("is-error");
        syncWorkspaceUi();
      }, 4200);
    },
  });

  // ── 抽屉 ────────────────────────────────────────────────
  const runtimeDrawer = new RuntimeDrawer({
    listEl: $("#toolsList"),
    statusEl: $("#toolsStatus"),
    rootEl: wsRootEl,
    countEl: toolsCountEl,
    api,
    pluginsListEl: $("#pluginsList"),
    pluginWsPathEl: $("#pluginWsPath"),
    pluginInstallBtnEl: $("#pluginInstallWsBtn"),
    pluginImportZipBtnEl: $("#pluginImportZipBtn"),
    pluginZipInputEl: $("#pluginZipInput"),
    pluginStatusEl: $("#pluginStatus"),
    wsListEl: $("#wsFilesList"),
    wsCurPathEl: $("#wsCurPath"),
    wsRefreshBtnEl: $("#wsRefreshBtn"),
    wsProjectsListEl: $("#wsProjectsList"),
    wsProjectPathEl: $("#wsProjectPath"),
    wsProjectNameEl: $("#wsProjectName"),
    wsProjectAddBtnEl: $("#wsProjectAddBtn"),
    wsProjectStatusEl: $("#wsProjectStatus"),
    wsUploadBtnEl: $("#wsUploadBtn"),
    wsUploadDirBtnEl: $("#wsUploadDirBtn"),
    wsUploadInputEl: $("#wsUploadInput"),
    wsUploadDirInputEl: $("#wsUploadDirInput"),
    wsUploadStatusEl: $("#wsUploadStatus"),
    onPluginsChanged: () => refreshHealth(),
    getWorkspaceId: () => wireWorkspaceId(store.active()),
    onProjectsChanged: (projects) => {
      if (Array.isArray(projects)) {
        workspaceProjectsCache = projects;
        renderWorkspaceSelect();
        renderSessions();
      } else {
        loadWorkspaceProjects();
      }
    },
  });

  const inspector = new Inspector({
    rootEl: $("#inspector"),
    api,
    getSession: () => store.active(),
    onOpenTools: (kind, sourceEl) => openDrawer(kind || "tools", sourceEl),
  });

  chemWorkbench = new ChemWorkbench({
    rootEl: $("#chemDrawer"),
    backdropEl: $("#drawerBackdrop"),
    api,
    onFocusInput: () => inputEl.focus(),
    onAskAgent: (text) => quickAsk(text),
  });

  instrumentWorkbench = new InstrumentWorkbench({
    rootEl: $("#instrumentDrawer"),
    backdropEl: $("#drawerBackdrop"),
    onAskAgent: (text) => quickAsk(text),
  });
  instrumentWorkbench.setTheme(agentTheme);

  const settingsDrawer = new SettingsDrawer({
    els: {
      provider: $("#setProvider"),
      base: $("#setBase"),
      model: $("#setModel"),
      key: $("#setKey"),
      save: $("#setSave"),
      test: $("#setTest"),
      status: $("#setStatus"),
      visionBase: $("#visionBase"),
      visionModel: $("#visionModel"),
      visionKey: $("#visionKey"),
      visionStatus: $("#visionStatus"),
      visionTest: $("#visionTest"),
      visionClear: $("#visionClear"),
    },
    api,
    onConfigSaved: () => {
      window.dispatchEvent(new Event("eco:ai-config-changed"));
      refreshHealth();
    },
  });
  void settingsDrawer;

  let drawerKind = null;
  let composerNoticeTimer = null;
  let drawerOriginRect = null;
  let drawerSeq = 0;


  async function openInstrument(detail = {}) {
    if (chemWorkbench?.isOpen?.()) await chemWorkbench.close();
    instrumentWorkbench?.open(null, { instrument: detail?.instrument || "uv-vis" });
  }

  function drawerElement(kind) {
    if (kind === "tools") return toolsDrawerEl;
    if (kind === "settings") return setDrawerEl;
    return null;
  }

  async function openDrawer(kind, sourceEl = null) {
    if (!kind) return closeDrawer(sourceEl);
    const nextEl = drawerElement(kind);
    if (!nextEl) return;
    if (drawerKind === kind && !nextEl.hidden) return;

    const token = ++drawerSeq;
    const origin = captureRect(sourceEl);
    if (origin) drawerOriginRect = origin;
    const previousEl = drawerElement(drawerKind);
    if (previousEl && previousEl !== nextEl) previousEl.hidden = true;

    toolsDrawerEl.hidden = kind !== "tools";
    setDrawerEl.hidden = kind !== "settings";
    backdropEl.hidden = false;
    drawerKind = kind;
    if (kind === "tools") runtimeDrawer.load();
    if (kind === "settings") settingsDrawer.load();

    if (drawerOriginRect) {
      await animateExpand(nextEl, drawerOriginRect, { duration: 440 });
    }
    if (token !== drawerSeq) return;
  }

  async function closeDrawer(sourceEl = null) {
    if (!drawerKind) {
      backdropEl.hidden = true;
      return;
    }
    const token = ++drawerSeq;
    const currentEl = drawerElement(drawerKind);
    const targetRect = captureRect(sourceEl) || drawerOriginRect;
    if (currentEl && targetRect) {
      await animateCollapse(currentEl, targetRect, { duration: 330 });
    }
    if (token !== drawerSeq) return;
    if (currentEl) currentEl.hidden = true;
    backdropEl.hidden = true;
    drawerKind = null;
  }

  // ── 会话列表与工作区选择器 ──────────────────────────────
  let workspaceNamesCache = {};
  let workspaceProjectsCache = [];

  function workspaceOf(session) {
    return sessionWorkspaceId(session);
  }

  function workspaceOptionLabel(p) {
    if (p.id === NO_WORKSPACE_ID) return "未绑定（先聊天）";
    return p.name || p.id;
  }

  /** 渲染对话顶部工作区选择器 + ＋菜单列表：选项来自服务端项目列表，值=当前会话绑定。 */
  function renderWorkspaceSelect() {
    const session = store.active();
    const wid = workspaceOf(session);
    const list = Array.isArray(workspaceProjectsCache) ? workspaceProjectsCache : [];
    const known = new Set(list.map((p) => p.id));
    const bound = isWorkspaceBound(session);

    if (wsSelectEl) {
      wsSelectEl.innerHTML = "";
      const noneOpt = document.createElement("option");
      noneOpt.value = NO_WORKSPACE_ID;
      noneOpt.textContent = "未绑定工作区";
      wsSelectEl.appendChild(noneOpt);
      if (!list.length || !known.has("default")) {
        const opt = document.createElement("option");
        opt.value = "default";
        opt.textContent = "默认沙箱";
        wsSelectEl.appendChild(opt);
      }
      for (const p of list) {
        const opt = document.createElement("option");
        opt.value = p.id;
        opt.textContent = workspaceOptionLabel(p);
        opt.title = p.root || p.id;
        wsSelectEl.appendChild(opt);
      }
      if (bound && wid !== NO_WORKSPACE_ID && !known.has(wid)) {
        const opt = document.createElement("option");
        opt.value = wid;
        opt.textContent = `工作区已失效（${workspaceNamesCache[wid] || wid}）`;
        wsSelectEl.appendChild(opt);
      }
      wsSelectEl.value = wid || NO_WORKSPACE_ID;
      wsSelectEl.disabled = isActiveStreaming();
      try {
        wsSelectEl.setAttribute("aria-label", `当前会话工作区：${wsSelectEl.selectedOptions?.[0]?.textContent || wid}`);
      } catch (_) {}
    }
    if (wsSelectWrapEl) {
      const hit = list.find((p) => p.id === wid);
      wsSelectWrapEl.title = hit?.root
        ? `当前会话工作区：${hit.root}\n切换只改本会话，不影响其他会话`
        : bound
          ? "当前会话工作区（默认沙箱）\n切换只改本会话，不影响其他会话"
          : "当前会话未绑定工作区（普通聊天可用）\n点 ＋ 可选择或添加目录";
      wsSelectWrapEl.classList.toggle("is-unbound", !bound);
    }
    if (composerHintEl) {
      composerHintEl.textContent = bound
        ? "点 ＋ 可添加多个附件 · 同一会话可连续补充文件 · 工具轨迹会逐步展示"
        : "未绑定工作区：可直接聊天；点 ＋ 可连续添加多个附件";
    }
    renderPlusWorkspaceList();
  }

  function renderPlusWorkspaceList() {
    if (!plusWsListEl) return;
    const session = store.active();
    const wid = workspaceOf(session);
    const list = Array.isArray(workspaceProjectsCache) ? workspaceProjectsCache : [];
    plusWsListEl.innerHTML = "";
    const mkItem = (value, label, title) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `agent-plus-item agent-plus-ws-item${wid === value ? " is-active" : ""}`;
      btn.setAttribute("role", "menuitemradio");
      btn.setAttribute("aria-checked", wid === value ? "true" : "false");
      btn.textContent = `${wid === value ? "✓ " : "　"}${label}`;
      if (title) btn.title = title;
      btn.disabled = isActiveStreaming();
      btn.addEventListener("click", () => {
        closePlusMenu();
        setSessionWorkspace(value);
      });
      plusWsListEl.appendChild(btn);
      return btn;
    };
    mkItem(NO_WORKSPACE_ID, "未绑定（先聊天）", "不绑目录，普通聊天可用");
    mkItem("default", "默认沙箱（workspace/）", "仓库内沙箱目录");
    for (const p of list) {
      if (p.id === "default") continue;
      mkItem(p.id, p.name || p.id, p.root || p.id);
    }
    if (!list.length) {
      const hint = document.createElement("div");
      hint.className = "agent-plus-hint";
      hint.textContent = "还没有本机项目，用下方「添加本机目录」登记。";
      plusWsListEl.appendChild(hint);
    }
  }

  async function loadWorkspaceProjects() {
    try {
      const data = await api.listWorkspaceProjects();
      workspaceProjectsCache = Array.isArray(data?.projects) ? data.projects : [];
      const names = {};
      for (const p of workspaceProjectsCache) names[p.id] = p.name || p.id;
      workspaceNamesCache = names;
      renderWorkspaceSelect();
      renderSessions();
    } catch (_) {
      renderWorkspaceSelect();
    }
  }

  /** 切会话/新建后同步选择器与抽屉浏览根到会话绑定（不改全局活动项目）。 */
  function syncWorkspaceUi() {
    renderWorkspaceSelect();
    runtimeDrawer.setWorkspaceContext();
  }

  /** 对话内切换当前会话工作区（含解绑）：只改本会话并持久化；流中禁用（选择器 disabled）。 */
  async function setSessionWorkspace(value) {
    if (isActiveStreaming()) return;
    const session = store.active();
    const raw = String(value || "").trim();
    const wid = raw || NO_WORKSPACE_ID;
    if (wid === workspaceOf(session)) return;
    // 失效/未知 uuid：不改绑定（服务端 chat 会回退活动项目，直接绑会造成静默串根）
    if (wid !== "default" && wid !== NO_WORKSPACE_ID && !workspaceProjectsCache.some((p) => p.id === wid)) {
      renderWorkspaceSelect();
      return;
    }
    store.setWorkspaceId(session.id, wid);
    renderWorkspaceSelect();
    renderSessions();
    // 同步服务端活动项目只作抽屉全局浏览兜底；对话工具始终按 payload 的 workspaceId 解析
    if (wid !== "default" && wid !== NO_WORKSPACE_ID) {
      try { await api.switchWorkspaceProject(wid); } catch (_) {}
    }
    runtimeDrawer.setWorkspaceContext();
    inspector?.render();
    refreshHealth();
  }

  function askDirectoryPath() {
    return new Promise((resolve) => {
      const overlay = document.createElement("div");
      overlay.className = "agent-text-viewer";
      const card = document.createElement("form");
      card.className = "agent-text-viewer-card agent-input-dialog";
      const head = document.createElement("div");
      head.className = "agent-text-viewer-head";
      const title = document.createElement("b");
      title.textContent = "添加本机工作目录";
      const close = document.createElement("button");
      close.type = "button";
      close.textContent = "✕";
      close.setAttribute("aria-label", "关闭");
      head.append(title, close);
      const body = document.createElement("div");
      body.className = "agent-input-dialog-body";
      const desc = document.createElement("p");
      desc.textContent = "输入本机文件夹的绝对路径。当前会话会绑定到该目录，其他会话不受影响。";
      const input = document.createElement("input");
      input.type = "text";
      input.placeholder = "例如 D:\\projects\\my-app";
      input.autocomplete = "off";
      input.spellcheck = false;
      const actions = document.createElement("div");
      actions.className = "agent-settings-actions";
      const add = document.createElement("button");
      add.type = "submit";
      add.className = "agent-setting-btn is-primary";
      add.textContent = "添加并绑定";
      const cancel = document.createElement("button");
      cancel.type = "button";
      cancel.className = "agent-setting-btn";
      cancel.textContent = "取消";
      actions.append(add, cancel);
      body.append(desc, input, actions);
      card.append(head, body);
      overlay.appendChild(card);
      const finish = (value) => {
        overlay.remove();
        resolve(value);
      };
      close.addEventListener("click", () => finish(null));
      cancel.addEventListener("click", () => finish(null));
      overlay.addEventListener("click", (event) => { if (event.target === overlay) finish(null); });
      card.addEventListener("submit", (event) => {
        event.preventDefault();
        finish(input.value.trim() || null);
      });
      document.body.appendChild(overlay);
      input.focus();
    });
  }

  /** ＋菜单：添加本机目录并绑定到当前会话（可选流程，取消即保持现状）。 */
  async function addDirectoryForSession() {
    if (isActiveStreaming()) return;
    const answer = await askDirectoryPath();
    if (answer === null) return;
    const root = answer.trim();
    if (!root) return;
    composerHintEl?.classList.remove("is-error");
    try {
      const data = await api.addWorkspaceProject(root);
      if (Array.isArray(data?.projects)) workspaceProjectsCache = data.projects;
      else await loadWorkspaceProjects();
      const pid = data?.project?.id;
      if (pid) {
        store.setWorkspaceId(store.active().id, pid);
        renderWorkspaceSelect();
        renderSessions();
        runtimeDrawer.setWorkspaceContext();
      }
    } catch (err) {
      if (composerHintEl) {
        composerHintEl.textContent = "添加目录失败：" + String(err?.message || err).slice(0, 200);
        composerHintEl.classList.add("is-error");
      }
    }
  }

  function closePlusMenu() {
    if (plusMenuEl) plusMenuEl.hidden = true;
    plusBtnEl?.setAttribute("aria-expanded", "false");
  }

  function togglePlusMenu() {
    if (!plusMenuEl || !plusBtnEl) return;
    const willOpen = plusMenuEl.hidden;
    if (willOpen) {
      renderPlusWorkspaceList();
      plusMenuEl.hidden = false;
      plusBtnEl.setAttribute("aria-expanded", "true");
    } else {
      closePlusMenu();
    }
  }

  let sessionQuery = "";
  let showArchived = false;

  function renderSessions() {
    renderSessionList({
      listEl: sessionListEl,
      headTitleEl,
      sessions: store.sessions,
      activeId: store.activeId,
      runningIds: new Set([...chatRuns.keys(), ...backgroundJobs.keys()]),
      jobStates: sidebarJobStates(),
      onSwitch: (id, sourceEl) => switchSession(id, sourceEl),
      onDelete: (id) => deleteSession(id),
      onTogglePin: (id) => {
        const t = store.sessions.find((x) => x.id === id);
        if (t) { store.setPinned(id, !t.pinned); renderSessions(); }
      },
      onToggleArchive: (id) => {
        const t = store.sessions.find((x) => x.id === id);
        if (t) { store.setArchived(id, !t.archived); renderSessions(); }
      },
      workspaceNames: workspaceNamesCache,
      query: sessionQuery,
      showArchived,
    });
    toggleArchivedBtnEl?.classList.toggle("is-active", showArchived);
    toggleArchivedBtnEl?.setAttribute("aria-pressed", showArchived ? "true" : "false");
  }

  function switchSession(id, sourceEl = null) {
    if (id === store.activeId) return;
    const originRect = captureRect(sourceEl);
    if (!store.switchTo(id)) return;
    renderSessions();
    refreshJobs();
    threadView.renderThread(activeSession());
    syncWorkspaceUi();
    composer.updateSendBtn();
    if (originRect) animateExpand(mainColEl, originRect, { duration: 460 });
    inputEl.focus({ preventScroll: true });
  }

  /** 新建会话：默认不绑工作区直接开始；目录通过 ＋ 菜单随选随绑（不再强制弹窗）。 */
  function createSession(sourceEl = null) {
    const originRect = captureRect(sourceEl);
    store.create({ workspaceId: NO_WORKSPACE_ID });
    renderSessions();
    threadView.renderThread(activeSession());
    syncWorkspaceUi();
    composer.updateSendBtn();
    if (originRect) animateExpand(mainColEl, originRect, { duration: 460 });
    inputEl.focus({ preventScroll: true });
  }

  function deleteSession(id) {
    const target = store.sessions.find((x) => x.id === id);
    if (!target) return;
    if (!window.confirm(`删除会话「${target.title || "新建会话"}」？该聊天的事件、状态和独立工作区文件都会永久删除。`)) return;
    chatRuns.get(id)?.controller?.abort();
    store.remove(id);
    if (typeof api.deleteSessionEvents === "function") {
      api.deleteSessionEvents(id, { workspaceId: wireWorkspaceId(target) }).catch(() => {});
    }
    renderSessions();
    renderWorkspaceSelect();
    threadView.renderThread(activeSession());
    syncWorkspaceUi();
    composer.updateSendBtn();
    inspector?.render();
  }

  // ── 发送与流式回答 ──────────────────────────────────────
  async function runAssistant(parsedList, opts = {}) {
    const session = activeSession();
    if (chatRuns.has(session.id)) return;
    const reuse =
      opts.reuseMsg && session.messages.includes(opts.reuseMsg) ? opts.reuseMsg : null;
    const msg = reuse || createAssistantMessage();
    if (!reuse) session.messages.push(msg);
    msg.error = null;
    msg.stopped = false;
    msg.statusText = "正在连接模型…";
    store.touch(session);

    let refs = threadView.refsFor(msg, { reuse: !!reuse });
    const currentRefs = () => {
      const cached = threadView.refsFor(msg, { reuse: true });
      if (cached?.root?.isConnected) refs = cached;
      return refs;
    };
    if (reuse) {
      refs.error.hidden = true;
      refs.errorText.textContent = "";
      refs.retryBtn.hidden = true;
      refs.continueBtn.hidden = true;
      refs.status.hidden = true;
      refs.status.textContent = "";
      refs.root.scrollIntoView?.({ block: "nearest" });
    }
    threadView.attachAssistant(msg, refs);

    const run = { sessionId: session.id, msg, controller: new AbortController(), jobId: msg.jobId || null, cancelRequested: false };
    chatRuns.set(session.id, run);
    composer.updateSendBtn();
    renderWorkspaceSelect();
    renderSessions();

    try {
      const payload = {
        messages: buildHistory(session, reuse ? { continueMsg: msg } : {}),
        // 会话绑定：未绑定时 wireWorkspaceId 回退 default 沙箱，普通聊天不受影响
        sessionId: session.id,
        workspaceId: wireWorkspaceId(session),
        ...attachmentPayload(parsedList),
      };
      await api.streamChat(payload, {
        signal: run.controller.signal,
        onEvent: (event) => {
          if (event?.jobId && !run.jobId) run.jobId = event.jobId;
          if (event?.jobId) msg.jobId = event.jobId;
          if (event?.seq != null) msg.jobSeq = Number(event.seq);
          applyQueueEvent(msg, currentRefs(), event);
          store.persistSoon();
        },
      });
    } catch (err) {
      if (err?.name === "AbortError" || run.controller.signal.aborted) {
        msg.stopped = true;
        if (!msg.error) msg.error = run.cancelRequested ? "任务已取消。" : "已断开当前查看连接。";
      } else if (run.jobId) {
        msg.statusText = "连接中断，后台任务仍在继续";
        refreshJobs().then(() => attachActiveJobIfNeeded());
        console.warn("[agent] stream detached, job continues", err);
      } else {
        msg.error = await friendlyChatError(err);
        console.warn("[agent]", err);
      }
    } finally {
      if (chatRuns.get(session.id) === run) chatRuns.delete(session.id);
      refs = currentRefs();
      const jobContinues = !!(run.jobId && backgroundJobs.get(session.id)?.active && !run.cancelRequested);
      if (!jobContinues) {
        msg.statusText = "";
        refs.status.hidden = true;
        refs.status.remove();
        threadView.finishRunningTools(msg, refs);
        threadView.renderTextNow(msg, refs);
        if (!msg.text.trim() && !msg.error && msg.jobStatus !== "waiting_user") {
          msg.error = "模型这次没有返回正文，可能是服务繁忙。点“重试”再试一次，或换个问法。";
        }
        if (msg.error) {
          refs.error.hidden = false;
          refs.errorText.textContent = msg.error;
          refs.retryBtn.hidden = !!msg.stopped;
          refs.continueBtn.hidden = !(msg.stopped && msg.text?.trim());
        } else {
          refs.continueBtn.hidden = true;
        }
      } else {
        msg.statusText = "后台继续执行，切换会话不会中断";
        threadView.paintStatus(refs, msg.statusText);
      }
      store.touch(session);
      store.persist();
      renderWorkspaceSelect();
      renderSessions();
      composer.updateSendBtn();
      if (store.activeId === session.id && !jobContinues) {
        threadView.scrollBottom();
        inspector?.onStreamEnd();
      }
      if (jobContinues) refreshJobs();
    }
  }

  async function submit() {
    const pausedJob = activeJob()?.status === "waiting_user" ? activeJob() : null;
    if (isActiveStreaming() && !pausedJob) return;
    const text = inputEl.value.trim();
    const items = composer.items || [];
    const ready = items.filter((item) => item.state === "ready" && item.parsed?.ok);
    if (!text && !ready.length) return;
    if (items.some((item) => item.state !== "ready")) return;
    const session = activeSession();
    const parsedList = ready.map((item) => item.parsed);
    const files = ready.map(({ file, parsed }) => ({
      name: file.name || "附件",
      size: file.size || 0,
      kind: parsed?.kind || (file.type.startsWith("image/") ? "image" : "doc"),
      type: file.type || "",
      dataUrl:
        parsed?.kind === "image" && parsed.dataUrl && parsed.dataUrl.length < 700000
          ? parsed.dataUrl
          : undefined,
      path: parsed?.path,
      bytes: parsed?.bytes,
      mime: parsed?.mime,
    }));
    const userMsg = {
      role: "user",
      ts: Date.now(),
      text: text || "(仅附件)",
      files: files.length ? files : undefined,
    };
    session.messages.push(userMsg);
    if (session.title === "新建会话") {
      session.title = sessionTitleFrom(text, ready[0]?.file?.name || "新会话");
    }
    store.touch(session);
    store.persist();

    inputEl.value = "";
    composer.autosize();
    composer.clearPending();
    threadView.renderThread(session);
    if (pausedJob) {
      await api.resumeJob(pausedJob.id, text);
      await refreshJobs();
      attachJobToSession(session.id, pausedJob.id);
      return;
    }
    await runAssistant(parsedList);
  }

  function quickAsk(text) {
    if (isActiveStreaming()) return;
    inputEl.value = text;
    composer.autosize();
    composer.updateSendBtn();
    submit();
  }

  function retryAssistant(msg) {
    if (isActiveStreaming()) return;
    const session = activeSession();
    const idx = session.messages.indexOf(msg);
    if (idx < 0) return;
    const prev = previousUserMessage(session, msg);
    session.messages.splice(idx, 1);
    store.persist();
    threadView.renderThread(session);
    runAssistant([...imageAttachmentsFromUser(prev), ...audioAttachmentsFromUser(prev)]);
  }

  function messageTurnRange(session, msg) {
    const idx = session.messages.indexOf(msg);
    if (idx < 0) return null;
    let start = idx;
    while (start >= 0 && session.messages[start]?.role !== "user") start -= 1;
    if (start < 0) return { start: idx, end: idx + 1 };
    let end = start + 1;
    while (end < session.messages.length && session.messages[end]?.role !== "user") end += 1;
    return { start, end };
  }

  function deleteMessageTurn(msg) {
    const session = activeSession();
    const range = messageTurnRange(session, msg);
    if (!range) return;
    if (!window.confirm("删除这条提问及其全部回复？")) return;
    const run = chatRuns.get(session.id);
    const runIndex = run?.msg ? session.messages.indexOf(run.msg) : -1;
    if (runIndex >= range.start && runIndex < range.end) abortActiveRun();
    session.messages.splice(range.start, range.end - range.start);
    store.touch(session);
    store.persist();
    threadView.renderThread(session);
    renderSessions();
    composer.updateSendBtn();
  }

  function editUserMessage(msg, value) {
    if (isActiveStreaming()) return;
    const session = activeSession();
    const idx = session.messages.indexOf(msg);
    if (idx < 0 || msg.role !== "user") return;
    const text = String(value || "").trim();
    const files = Array.isArray(msg.files) ? msg.files : [];
    if (!text && !files.length) return;
    msg.text = text || "(仅附件)";
    msg.ts = Date.now();
    // 编辑后旧回复及其后的消息全部截断，再用新内容生成这一轮。
    session.messages.splice(idx + 1);
    store.touch(session);
    store.persist();
    threadView.renderThread(session);
    runAssistant([...imageAttachmentsFromUser(msg), ...audioAttachmentsFromUser(msg)]);
  }
  function branchFromMessage(msg) {
    if (isActiveStreaming()) return;
    const source = activeSession();
    const idx = source.messages.indexOf(msg);
    if (idx < 0) return;
    const messages = JSON.parse(JSON.stringify(source.messages.slice(0, idx + 1)));
    for (const item of messages) {
      if (item.role !== "assistant") continue;
      item.statusText = "";
      item.stopped = false;
      item.error = null;
      for (const tool of item.tools || []) tool.running = false;
    }
    const branch = store.create({ workspaceId: sessionWorkspaceId(source) });
    branch.title = `${source.title || "会话"} · 分支`;
    branch.messages = messages;
    store.touch(branch);
    store.persist();
    renderSessions();
    threadView.renderThread(branch);
    renderWorkspaceSelect();
    syncWorkspaceUi();
    composer.updateSendBtn();
    inspector?.render();
  }
  function continueAssistant(msg) {
    if (isActiveStreaming()) return;
    const session = activeSession();
    if (!session.messages.includes(msg) || !msg.text?.trim()) return;
    const prev = previousUserMessage(session, msg);
    runAssistant([...imageAttachmentsFromUser(prev), ...audioAttachmentsFromUser(prev)], { reuseMsg: msg });
  }

  // ── 健康状态 ────────────────────────────────────────────
  async function refreshHealth() {
    try {
      const d = await api.health();
      const tools = Array.isArray(d.tools) ? d.tools : [];
      const toolCount = tools.length;
      if (toolsCountEl) toolsCountEl.textContent = String(toolCount);
      if (wsRootEl && d.workspace?.root) wsRootEl.textContent = d.workspace.root;
      if (runtimePillEl) {
        runtimePillEl.textContent =
          [d.permissionPreset, toolCount ? `${toolCount} 工具` : null].filter(Boolean).join(" · ") ||
          "harness";
      }
      if (d.hasKey) {
        healthEl.className = "agent-health is-ok";
        healthTextEl.textContent = `已连接 · ${d.model || d.provider || ""} · ${toolCount} 工具`;
      } else {
        healthEl.className = "agent-health is-demo";
        healthTextEl.textContent = "本地演示 · 未配置 API";
      }
    } catch (_) {
      healthEl.className = "agent-health is-err";
      healthTextEl.textContent = "AI 服务未启动";
      if (toolsCountEl) toolsCountEl.textContent = "–";
      if (runtimePillEl) runtimePillEl.textContent = "harness · 未连接";
    }
  }

  // ── 事件绑定 ────────────────────────────────────────────
  wsSelectEl?.addEventListener("change", () => {
    setSessionWorkspace(wsSelectEl.value);
  });
  plusBtnEl?.addEventListener("click", (e) => {
    e.stopPropagation();
    togglePlusMenu();
  });
  plusMenuEl?.addEventListener("click", (e) => e.stopPropagation());
  $("#plusAttachBtn")?.addEventListener("click", () => {
    closePlusMenu();
    $("#fileInput")?.click();
  });
  $("#plusAddDirBtn")?.addEventListener("click", () => {
    closePlusMenu();
    addDirectoryForSession();
  });
  $("#plusMvBtn")?.addEventListener("click", () => {
    closePlusMenu();
    composer.setDraft(
      "请用内置 Claude MV 制作讲解型 MV。\n" +
      "我会给一段文字，请先自动拆段并规划时长；语音、时间戳或歌词都不是必需项。\n\n" +
      "创作方向：\n\n" +
      "文字稿："
    );
  });
  $("#plusToolsBtn")?.addEventListener("click", (event) => {
    openDrawer("tools", event.currentTarget);
    closePlusMenu();
  });
  $("#plusInspectorBtn")?.addEventListener("click", (event) => {
    inspector.toggle(event.currentTarget);
    closePlusMenu();
  });
  const bindChemViewButton = (selector, view) => {
    $(selector)?.addEventListener("click", async (event) => {
      if (instrumentWorkbench?.isOpen?.()) await instrumentWorkbench.close();
      chemWorkbench.open(event.currentTarget, { view });
      closePlusMenu();
    });
  };
  const bindInstrumentButton = (selector, instrument) => {
    $(selector)?.addEventListener("click", async (event) => {
      if (chemWorkbench?.isOpen?.()) await chemWorkbench.close();
      instrumentWorkbench?.open(event.currentTarget, { instrument });
      closePlusMenu();
    });
  };
  bindChemViewButton("#plusChemBtn", "molecule");
  bindChemViewButton("#plusUvBtn", "uv");
  bindChemViewButton("#plusIrBtn", "ir");
  bindChemViewButton("#plusFluorBtn", "fluorescence");
  bindChemViewButton("#plusNmrBtn", "nmr");
  bindInstrumentButton("#plusUvVisLabBtn", "uv-vis");
  bindInstrumentButton("#plusRefractometerLabBtn", "refractometer");
  bindInstrumentButton("#plusV5100LabBtn", "v5100");
  sessionSearchEl?.addEventListener("input", () => {
    sessionQuery = sessionSearchEl.value || "";
    renderSessions();
  });
  toggleArchivedBtnEl?.addEventListener("click", () => {
    showArchived = !showArchived;
    renderSessions();
  });
  host.addEventListener("click", (e) => {
    if (plusMenuEl && !plusMenuEl.hidden && !plusMenuEl.contains(e.target) && e.target !== plusBtnEl) {
      closePlusMenu();
    }
    if (themeMenuEl && !themeMenuEl.hidden && !themeMenuEl.contains(e.target) && !themeBtnEl?.contains(e.target)) {
      closeThemeMenu();
    }
  });
  themeBtnEl?.addEventListener("click", (event) => {
    event.stopPropagation();
    toggleThemeMenu();
  });
  themeMenuEl?.addEventListener("click", (event) => {
    event.stopPropagation();
    const option = event.target?.closest?.("[data-theme-opt]");
    if (!option) return;
    setAgentTheme(option.dataset.themeOpt);
    closeThemeMenu();
  });
  $("#newSessionBtn").addEventListener("click", (event) => createSession(event.currentTarget));
  $("#toolsBtn").addEventListener("click", (event) => openDrawer("tools", event.currentTarget));
  $("#settingsBtn").addEventListener("click", (event) => openDrawer("settings", event.currentTarget));

  threadEl.addEventListener("scroll", () => threadView.onScroll(), { passive: true });
  jumpBtnEl.addEventListener("click", () => threadView.jumpToBottom());
  sendBtnEl.addEventListener("click", () => {
    if (isActiveStreaming()) abortActiveRun();
    else submit();
  });
  backdropEl.addEventListener("click", () => closeDrawer());
  host.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => closeDrawer(btn));
  });
  host.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && plusMenuEl && !plusMenuEl.hidden) closePlusMenu();
    if (e.key === "Escape" && themeMenuEl && !themeMenuEl.hidden) closeThemeMenu();
    if (e.key === "Escape" && !backdropEl.hidden) closeDrawer();
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      createSession($("#newSessionBtn"));
    }
  });

  window.addEventListener("eco:ai-config-changed", refreshHealth);
  window.addEventListener("eco:agent-theme-change", (event) => {
    const next = event?.detail?.theme;
    if (next && AGENT_THEME_LABELS[next]) setAgentTheme(next, { persist: false, notify: false });
  });

  // ── 初始化 ──────────────────────────────────────────────
  setAgentTheme(agentTheme, { persist: false });
  renderSessions();
  renderWorkspaceSelect();
  loadWorkspaceProjects();
  threadView.renderThread(activeSession());
  composer.autosize();
  composer.updateSendBtn();
  refreshHealth();
  refreshJobs();
  setInterval(refreshJobs, 4000);
  settingsDrawer.load();

  return {
    focus() {
      try {
        inputEl.focus({ preventScroll: true });
      } catch (_) {
        inputEl.focus();
      }
    },
    refreshHealth,
    openSettings: () => openDrawer("settings"),
  };
}
