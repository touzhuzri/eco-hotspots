/**
 * 持久化任务状态机（harness 核心）：按 sessionId 随会话状态落盘。
 *
 * 状态流转：
 *   pending ──start──▶ running ──step──▶ running
 *      │                  │  ├─block──▶ blocked ──resume──▶ running
 *      │                  │  ├─verify─▶ verifying ──pass──▶ completed
 *      │                  │  │             └─fail──────────▶ running（回到执行修正）
 *      │                  │  └─fail───▶ failed
 *      └──────────────────┴───fail───▶ failed
 *
 * 完成（completed）必须有验证证据（evidence）——过渡守卫拒绝无证据完成。
 * 本模块是纯状态机：不认识工具、不发事件；事件投影（task_state）由 AgentLoop 统一负责。
 */

export const TASK_STATES = Object.freeze(["pending", "running", "blocked", "verifying", "completed", "failed"]);
export const TASK_STATE_SET = new Set(TASK_STATES);

const MAX_PLAN_ITEMS = 64;
const MAX_TEXT = 2000;
const MAX_EVIDENCE_ITEMS = 20;
const MAX_EVIDENCE_TEXT = 2000;

function str(value, max = MAX_TEXT) {
  return String(value ?? "").slice(0, max);
}

function nowIso() {
  return new Date().toISOString();
}

/** 归一化计划项：{text, status}，status 只允许 pending|in_progress|completed（与 todo 兼容）。 */
export function normalizePlan(items) {
  if (!Array.isArray(items)) return [];
  return items.slice(0, MAX_PLAN_ITEMS).map((it) => ({
    text: str(it?.text || "").slice(0, 200),
    status: ["pending", "in_progress", "completed"].includes(it?.status) ? it.status : "pending",
  }));
}

/** 空任务（无任务时）：state=null 表示尚未立项。 */
export function emptyTask() {
  return null;
}

/** 立项：创建 pending 任务（goal 必填，plan≥1，doneCriteria 至少 1 条）。 */
export function createTask({ goal, plan, doneCriteria } = {}) {
  const g = str(goal).trim();
  if (!g) return { ok: false, error: "goal 不能为空：请用一句话说明任务目标" };
  const p = normalizePlan(plan);
  if (!p.length) return { ok: false, error: "plan 不能为空：请至少列 1 步" };
  const dc = Array.isArray(doneCriteria)
    ? doneCriteria.map((c) => str(c).trim()).filter(Boolean).slice(0, 20)
    : [];
  if (!dc.length) return { ok: false, error: "doneCriteria 不能为空：请至少写 1 条完成判据" };
  const t = nowIso();
  return {
    ok: true,
    task: {
      goal: g,
      state: "pending",
      plan: p,
      currentStep: 0,
      doneCriteria: dc,
      evidence: [],
      blockedReason: "",
      createdAt: t,
      updatedAt: t,
    },
  };
}

/** 归一化已落盘任务（兼容旧会话无 task 字段）；非法返回 null。 */
export function normalizeTask(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const state = TASK_STATE_SET.has(raw.state) ? raw.state : "pending";
  const plan = normalizePlan(raw.plan);
  const evidence = Array.isArray(raw.evidence)
    ? raw.evidence.slice(-MAX_EVIDENCE_ITEMS).map((e) => str(e, MAX_EVIDENCE_TEXT))
    : [];
  return {
    goal: str(raw.goal || ""),
    state,
    plan,
    currentStep: Number.isInteger(raw.currentStep)
      ? Math.max(0, Math.min(raw.currentStep, Math.max(0, plan.length - 1)))
      : 0,
    doneCriteria: Array.isArray(raw.doneCriteria) ? raw.doneCriteria.map((c) => str(c)).slice(0, 20) : [],
    evidence,
    blockedReason: str(raw.blockedReason || ""),
    createdAt: str(raw.createdAt || nowIso()),
    updatedAt: str(raw.updatedAt || nowIso()),
  };
}

function cloneTask(task) {
  return task ? JSON.parse(JSON.stringify(task)) : null;
}

/**
 * 按动作推进状态机。action:
 *   start | step{index?} | block{reason} | resume | verify | complete{evidence} | pass{evidence} | fail{reason} | progress{plan}
 * 返回 {ok, task, changed, error?}；非法过渡返回 ok:false 且不改状态。
 */
export function transitionTask(task, action = {}) {
  const kind = String(action?.action || "");
  if (!task) {
    if (kind === "create") {
      const created = createTask(action);
      return created.ok
        ? { ok: true, task: created.task, changed: true }
        : { ok: false, task: null, changed: false, error: created.error };
    }
    return { ok: false, task: null, changed: false, error: "尚未立项：请先 task_set(action=create)" };
  }
  const next = cloneTask(task);
  const from = next.state;
  const touch = () => { next.updatedAt = nowIso(); };

  switch (kind) {
    case "create": {
      // 已有活动任务时拒绝覆盖（完成/失败后可重新立项）
      if (!["completed", "failed"].includes(from)) {
        return { ok: false, task, changed: false, error: `已有活动任务（${from}），不能直接覆盖；先完成或失败它，或用 update 修改计划` };
      }
      const created = createTask(action);
      return created.ok
        ? { ok: true, task: created.task, changed: true }
        : { ok: false, task, changed: false, error: created.error };
    }
    case "start": {
      if (from !== "pending") return { ok: false, task, changed: false, error: `无法 start：当前状态 ${from}` };
      next.state = "running";
      next.currentStep = 0;
      if (next.plan.length) next.plan[0].status = "in_progress";
      touch();
      return { ok: true, task: next, changed: true };
    }
    case "step": {
      if (from !== "running") return { ok: false, task, changed: false, error: `无法 step：当前状态 ${from}` };
      const idx = Number.isInteger(action.index)
        ? Math.max(0, Math.min(action.index, Math.max(0, next.plan.length - 1)))
        : Math.min(next.currentStep + 1, Math.max(0, next.plan.length - 1));
      next.plan.forEach((item, i) => {
        if (i < idx) item.status = "completed";
        else if (i === idx) item.status = "in_progress";
        else item.status = "pending";
      });
      next.currentStep = idx;
      touch();
      return { ok: true, task: next, changed: true };
    }
    case "progress": {
      // 用完整 plan 同步 todo 兼容层；只允许活动状态，步数变化时自动校正 currentStep
      if (!["running", "verifying", "blocked"].includes(from)) {
        return { ok: false, task, changed: false, error: `无法 progress：当前状态 ${from}` };
      }
      const p = normalizePlan(action.plan);
      if (!p.length) return { ok: false, task, changed: false, error: "plan 不能为空" };
      next.plan = p;
      const inIdx = p.findIndex((i) => i.status === "in_progress");
      next.currentStep = inIdx >= 0 ? inIdx : Math.min(next.currentStep, p.length - 1);
      touch();
      return { ok: true, task: next, changed: true };
    }
    case "block": {
      if (!["running", "pending", "verifying"].includes(from)) {
        return { ok: false, task, changed: false, error: `无法 block：当前状态 ${from}` };
      }
      const reason = str(action.reason || "").trim();
      if (!reason) return { ok: false, task, changed: false, error: "block 缺少 reason：请说明阻塞原因（缺什么/等什么）" };
      next.state = "blocked";
      next.blockedReason = reason;
      touch();
      return { ok: true, task: next, changed: true };
    }
    case "resume": {
      if (from !== "blocked") return { ok: false, task, changed: false, error: `无法 resume：当前状态 ${from}` };
      next.state = "running";
      next.blockedReason = "";
      touch();
      return { ok: true, task: next, changed: true };
    }
    case "verify": {
      if (from !== "running") return { ok: false, task, changed: false, error: `无法 verify：当前状态 ${from}` };
      next.state = "verifying";
      touch();
      return { ok: true, task: next, changed: true };
    }
    case "complete":
    case "pass": {
      if (!["running", "verifying"].includes(from)) {
        return { ok: false, task, changed: false, error: `无法完成：当前状态 ${from}` };
      }
      const ev = Array.isArray(action.evidence)
        ? action.evidence.map((e) => str(e, MAX_EVIDENCE_TEXT).trim()).filter(Boolean)
        : [];
      const merged = [...next.evidence, ...ev].slice(-MAX_EVIDENCE_ITEMS);
      if (!merged.length) {
        return {
          ok: false, task, changed: false,
          error: "完成必须有验证证据（evidence）：请先核对 doneCriteria 并给出证据文本（如文件路径/运行输出/读回内容），不要只说已完成",
        };
      }
      next.evidence = merged;
      next.state = "completed";
      next.plan = next.plan.map((i) => ({ ...i, status: "completed" }));
      next.blockedReason = "";
      touch();
      return { ok: true, task: next, changed: true };
    }
    case "fail": {
      if (["completed", "failed"].includes(from)) {
        return { ok: false, task, changed: false, error: `任务已终结（${from}）` };
      }
      const reason = str(action.reason || "").trim();
      next.state = "failed";
      next.blockedReason = reason || next.blockedReason || "";
      if (reason) {
        next.evidence = [...next.evidence, `失败：${reason}`].slice(-MAX_EVIDENCE_ITEMS);
      }
      touch();
      return { ok: true, task: next, changed: true };
    }
    case "verify_failed": {
      if (from !== "verifying") return { ok: false, task, changed: false, error: `无法 verify_failed：当前状态 ${from}` };
      const reason = str(action.reason || "").trim();
      next.state = "running";
      if (reason) next.evidence = [...next.evidence, `验证未过：${reason}`].slice(-MAX_EVIDENCE_ITEMS);
      touch();
      return { ok: true, task: next, changed: true };
    }
    default:
      return { ok: false, task, changed: false, error: `未知任务动作：${kind}` };
  }
}

/** 是否还有未完成步骤（供自动续跑判断）：completed/failed 或 blocked 视为不再自动续跑。 */
export function isTaskOpen(task) {
  return !!task && !["completed", "failed", "blocked"].includes(task.state);
}

/** 给模型的简短状态摘要（续跑提示用）。 */
export function taskSummary(task) {
  if (!task) return "（尚未立项）";
  const done = task.plan.filter((p) => p.status === "completed").length;
  const cur = task.plan[task.currentStep];
  return (
    `目标：${task.goal}｜状态：${task.state}｜步骤 ${done}/${task.plan.length} 完成` +
    (cur ? `｜当前：${cur.text}` : "") +
    (task.blockedReason ? `｜阻塞：${task.blockedReason}` : "") +
    (task.evidence.length ? `｜证据 ${task.evidence.length} 条` : "")
  );
}
