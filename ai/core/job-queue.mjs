/**
 * 持久化聊天任务队列 + 后台 Worker。
 *
 * 设计边界：
 * - HTTP 请求只负责 enqueue / attach，不再拥有任务生命周期；
 * - 每个 job 落盘到 .run/chat-jobs/<id>/{job.json,events.jsonl}；
 * - worker 可并发执行，进程重启时把 interrupted/running job 重新排队；
 * - 检查点保存 AgentLoop 的 messages/state，恢复时从最后一次 round 继续；
 * - 权限问题进入 waiting_user，网络/服务错误在预算内自动重试。
 */
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";

const ACTIVE_STATUSES = new Set(["queued", "running", "waiting_user"]);
const TERMINAL_STATUSES = new Set(["completed", "failed", "cancelled"]);
const MAX_EVENTS = 4000;
const MAX_CHECKPOINT_BYTES = 4 * 1024 * 1024;
const MAX_BODY_BYTES = 24 * 1024 * 1024;

function nowIso() {
  return new Date().toISOString();
}

function isRetryable(error) {
  const text = String(error?.message || error || "");
  return /ECONN|ENOTFOUND|EAI_AGAIN|ETIMEDOUT|socket|network|fetch failed|timeout|stalled|长时间无进展|响应超时|429|rate.?limit|overload|busy|502|503|504/i.test(text);
}

function isPermission(error) {
  const text = String(error?.message || error || "");
  return /permission|权限|approval|审批|EACCES|EPERM|not allowed|拒绝/i.test(text);
}

function safeJson(value, maxBytes = MAX_CHECKPOINT_BYTES) {
  try {
    const text = JSON.stringify(value);
    if (!text || Buffer.byteLength(text, "utf8") > maxBytes) return null;
    return JSON.parse(text);
  } catch (_) {
    return null;
  }
}

export class ChatJobQueue {
  constructor({ root, runner, concurrency = 2, maxAttempts = 3, retryDelays = [1200, 3500, 8000], stallMs = 180000, maxContinuations = 4, continuationDelayMs = 800, maxModelCalls = 0, maxNoProgressContinuations = 2, logger = console } = {}) {
    if (!root) throw new Error("ChatJobQueue requires root");
    if (typeof runner !== "function") throw new Error("ChatJobQueue requires runner");
    this.root = root;
    this.runner = runner;
    this.concurrency = Math.max(1, Math.min(8, Number(concurrency) || 2));
    this.maxAttempts = Math.max(1, Math.min(8, Number(maxAttempts) || 3));
    this.retryDelays = Array.isArray(retryDelays) ? retryDelays : [1200, 3500, 8000];
    // 生产默认 180 秒；允许测试或特殊部署配置更短的看门狗周期。
    this.stallMs = Math.max(100, Number(stallMs) || 180000);
    const continuations = Number(maxContinuations);
    this.maxContinuations = Number.isFinite(continuations) ? Math.max(0, Math.min(100, Math.round(continuations))) : 24;
    this.continuationDelayMs = Math.max(0, Math.min(30000, Number(continuationDelayMs) || 0));
    const modelLimit = Number(maxModelCalls);
    this.maxModelCalls = Number.isFinite(modelLimit) && modelLimit > 0 ? Math.max(4, Math.min(500, Math.round(modelLimit))) : 0;
    this.maxNoProgressContinuations = Math.max(1, Math.min(10, Number(maxNoProgressContinuations) || 2));
    this.logger = logger;
    this.jobs = new Map();
    this.listeners = new Map();
    this.controllers = new Map();
    this.activeIds = new Set();
    this.pumpScheduled = false;
    this.stopped = false;
    mkdirSync(this.root, { recursive: true });
    this.#load();
  }

  #jobDir(id) { return join(this.root, id); }
  #jobPath(id) { return join(this.#jobDir(id), "job.json"); }
  #eventsPath(id) { return join(this.#jobDir(id), "events.jsonl"); }

  #load() {
    for (const name of readdirSync(this.root, { withFileTypes: true })) {
      if (!name.isDirectory()) continue;
      const file = this.#jobPath(name.name);
      if (!existsSync(file)) continue;
      try {
        const job = JSON.parse(readFileSync(file, "utf8"));
        if (!job?.id) continue;
        if (job.status === "running") {
          job.status = "queued";
          job.lastError = job.lastError || "服务重启，任务已从检查点重新排队";
          job.recovered = true;
          job.updatedAt = nowIso();
          this.#save(job);
        }
        this.jobs.set(job.id, job);
      } catch (error) {
        this.logger.warn?.(`[jobs] 无法读取 ${file}: ${error?.message || error}`);
      }
    }
  }

  #save(job) {
    const dir = this.#jobDir(job.id);
    mkdirSync(dir, { recursive: true });
    const file = this.#jobPath(job.id);
    const temp = `${file}.tmp`;
    writeFileSync(temp, JSON.stringify(job, null, 2) + "\n", "utf8");
    renameSync(temp, file);
  }

  #public(job) {
    const plan = Array.isArray(job.checkpoint?.state?.task?.plan) ? job.checkpoint.state.task.plan : [];
    const done = plan.filter((item) => item.status === "completed").length;
    return {
      id: job.id,
      sessionId: job.sessionId || null,
      workspaceId: job.workspaceId || null,
      status: job.status,
      active: ACTIVE_STATUSES.has(job.status),
      attempts: job.attempts || 0,
      continuations: Number(job.continuations || 0),
      noProgressRuns: Number(job.noProgressRuns || 0),
      modelCalls: Number(job.modelCalls || 0),
      maxModelCalls: this.maxModelCalls,
      maxContinuations: this.maxContinuations,
      maxAttempts: this.maxAttempts,
      createdAt: job.createdAt,
      updatedAt: job.updatedAt,
      startedAt: job.startedAt || null,
      endedAt: job.endedAt || null,
      lastError: job.lastError || null,
      waitingReason: job.waitingReason || null,
      progress: {
        round: Number(job.progress?.round || 0),
        tool: job.progress?.tool || "",
        label: job.progress?.label || "",
        taskState: job.checkpoint?.state?.task?.state || job.progress?.taskState || null,
        taskStep: done,
        taskTotal: plan.length,
        continuous: job.autoContinue === true,
        sessionModelCalls: Number(job.checkpoint?.state?.counters?.modelCalls || 0),
        sessionToolCalls: Number(job.checkpoint?.state?.counters?.toolCalls || 0),
      },
      checkpoint: job.checkpoint ? {
        round: job.checkpoint.round ?? null,
        messageCount: Array.isArray(job.checkpoint.messages) ? job.checkpoint.messages.length : 0,
        taskState: job.checkpoint.state?.task?.state || null,
        updatedAt: job.checkpoint.updatedAt || null,
      } : null,
    };
  }

  #emit(job, type, payload = {}) {
    job.seq = Number(job.seq || 0) + 1;
    job.updatedAt = nowIso();
    const event = { seq: job.seq, ts: job.updatedAt, jobId: job.id, type, ...payload };
    try {
      appendFileSync(this.#eventsPath(job.id), JSON.stringify(event) + "\n", "utf8");
    } catch (error) {
      this.logger.warn?.(`[jobs] 事件写入失败 ${job.id}: ${error?.message || error}`);
    }
    for (const listener of this.listeners.get(job.id) || []) {
      try { listener(event); } catch (_) {}
    }
    return event;
  }

  #setStatus(job, status, extra = {}) {
    job.status = status;
    job.updatedAt = nowIso();
    Object.assign(job, extra);
    if (TERMINAL_STATUSES.has(status)) job.endedAt = job.updatedAt;
    else job.endedAt = null;
    this.#save(job);
    this.#emit(job, "job_state", { job: this.#public(job) });
  }

  start() {
    this.stopped = false;
    this.#pump();
    return this;
  }

  enqueue({ sessionId = null, workspaceId = null, body = {} } = {}) {
    const id = `job_${Date.now().toString(36)}_${randomUUID().slice(0, 8)}`;
    const t = nowIso();
    const job = {
      id,
      sessionId: sessionId ? String(sessionId) : null,
      workspaceId: workspaceId ? String(workspaceId) : null,
      status: "queued",
      createdAt: t,
      updatedAt: t,
      attempts: 0,
      resumes: 0,
      continuations: 0,
      noProgressRuns: 0,
      modelCalls: 0,
      modelBudgetHit: false,
      lastProgressSignature: null,
      autoContinue: false,
      seq: 0,
      body: safeJson(body, MAX_BODY_BYTES) || {},
      checkpoint: null,
      progress: { round: 0, tool: "", label: "排队中" },
      lastError: null,
      waitingReason: null,
    };
    this.jobs.set(id, job);
    this.#save(job);
    this.#emit(job, "job_created", { job: this.#public(job) });
    this.#pump();
    return this.#public(job);
  }

  get(id) {
    const job = this.jobs.get(String(id || ""));
    return job ? this.#public(job) : null;
  }

  list({ sessionId = null, activeOnly = false } = {}) {
    const sid = sessionId ? String(sessionId) : null;
    return [...this.jobs.values()]
      .filter((job) => (!sid || job.sessionId === sid) && (!activeOnly || ACTIVE_STATUSES.has(job.status)))
      .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
      .map((job) => this.#public(job));
  }

  events(id, { afterSeq = 0, limit = 2000 } = {}) {
    const job = this.jobs.get(String(id || ""));
    if (!job) return null;
    const from = Math.max(0, Number(afterSeq) || 0);
    const max = Math.max(1, Math.min(MAX_EVENTS, Number(limit) || 2000));
    const file = this.#eventsPath(job.id);
    const result = [];
    if (existsSync(file)) {
      try {
        for (const line of readFileSync(file, "utf8").split("\n")) {
          if (!line.trim()) continue;
          const event = JSON.parse(line);
          if (Number(event.seq) > from) {
            result.push(event);
            // 重连时优先返回最近的上下文，避免大量流式 token 事件把后续状态挤掉。
            if (result.length > max) result.shift();
          }
        }
      } catch (_) {}
    }
    return { events: result, nextSeq: result.length ? result[result.length - 1].seq : from, job: this.#public(job) };
  }

  subscribe(id, listener) {
    const key = String(id || "");
    if (!this.listeners.has(key)) this.listeners.set(key, new Set());
    this.listeners.get(key).add(listener);
    return () => {
      const set = this.listeners.get(key);
      if (!set) return;
      set.delete(listener);
      if (!set.size) this.listeners.delete(key);
    };
  }

  checkpoint(id, snapshot) {
    const job = this.jobs.get(String(id || ""));
    if (!job) return false;
    const safe = safeJson(snapshot);
    if (!safe) return false;
    job.checkpoint = { ...safe, updatedAt: nowIso() };
    job.progress = {
      ...(job.progress || {}),
      round: Number(safe.round || job.progress?.round || 0),
      taskState: safe.state?.task?.state || job.progress?.taskState || null,
    };
    this.#save(job);
    this.#emit(job, "job_checkpoint", {
      checkpoint: {
        round: safe.round ?? null,
        messageCount: Array.isArray(safe.messages) ? safe.messages.length : 0,
        taskState: safe.state?.task?.state || null,
      },
    });
    return true;
  }

  #pump() {
    if (this.stopped || this.pumpScheduled) return;
    this.pumpScheduled = true;
    queueMicrotask(() => {
      this.pumpScheduled = false;
      if (this.stopped) return;
      const now = Date.now();
      while (this.activeIds.size < this.concurrency) {
        const next = [...this.jobs.values()]
          .filter((job) => job.status === "queued" && (!job.nextAttemptAt || job.nextAttemptAt <= now))
          .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))[0];
        if (!next) break;
        this.activeIds.add(next.id);
        Promise.resolve(this.#run(next)).catch((error) => {
          this.logger.error?.(`[jobs] worker fatal ${next.id}:`, error);
        }).finally(() => {
          this.activeIds.delete(next.id);
          this.#pump();
        });
      }
    });
  }

  async #run(job) {
    if (job.status !== "queued") return;
    const autoContinue = job.autoContinue === true;
    job.autoContinue = false;
    job.attempts = Number(job.attempts || 0) + 1;
    job.startedAt = job.startedAt || nowIso();
    job.nextAttemptAt = null;
    job.lastError = null;
    job.waitingReason = null;
    job.permissionPaused = false;
    job.stallDetected = false;
    job.modelBudgetHit = false;
    this.#setStatus(job, "running", { progress: { ...(job.progress || {}), label: "启动中" } });
    const controller = new AbortController();
    this.controllers.set(job.id, controller);
    let lastProgressAt = Date.now();
    let toolRunning = false;
    let watchdog = null;
    const emit = (event) => {
      if (!event || typeof event !== "object") return;
      lastProgressAt = Date.now();
      if (event.type === "context_budget") {
        job.modelCalls = Number(job.modelCalls || 0) + 1;
        if (this.maxModelCalls > 0 && job.modelCalls >= this.maxModelCalls && !job.modelBudgetHit) {
          job.modelBudgetHit = true;
          job.lastError = `已达到单任务模型调用上限 ${this.maxModelCalls} 次，已暂停以避免继续消耗额度。`;
          job.progress = { ...(job.progress || {}), label: "额度保护：暂停自动续跑" };
          this.#emit(job, "job_budget", { modelCalls: job.modelCalls, maxModelCalls: this.maxModelCalls, reason: job.lastError });
          queueMicrotask(() => controller.abort());
        }
      }
      if (event.type === "tool_start") toolRunning = true;
      if (event.type === "tool") toolRunning = false;
      if (event.type === "approval_required" || event.type === "permission_required" || (event.type === "tool" && event.result?.code === "permission_denied")) {
        job.permissionPaused = true;
        job.waitingReason = event.reason || event.result?.error || event.message || "需要用户授权";
      }
      if (event.type === "error") {
        job.lastError = String(event.message || "任务执行失败").slice(0, 500);
        job.progress = { ...(job.progress || {}), label: "执行失败" };
      } else if (event.type === "tool") {
        job.progress = { ...(job.progress || {}), tool: event.name || "", label: event.name ? `工具：${event.name}` : "执行工具" };
      } else if (event.type === "step_check") {
        job.progress = { ...(job.progress || {}), label: event.check?.ok ? "自动自检通过" : "自动自检发现失败，转修正" };
      } else if (event.type === "status") {
        job.progress = { ...(job.progress || {}), label: String(event.text || "").slice(0, 160) };
      } else if (event.type === "delta" || event.type === "replace") {
        job.progress = { ...(job.progress || {}), label: "整理回答中" };
      }
      this.#save(job);
      this.#emit(job, event.type, event);
    };
    watchdog = setInterval(() => {
      if (controller.signal.aborted || job.status !== "running" || toolRunning) return;
      if (Date.now() - lastProgressAt < this.stallMs) return;
      job.stallDetected = true;
      job.lastError = `模型响应长时间无进展（${Math.round(this.stallMs / 1000)} 秒）`;
      job.progress = { ...(job.progress || {}), label: "响应停滞，准备自动重试" };
      this.#save(job);
      this.#emit(job, "job_stall", { stallMs: this.stallMs, error: job.lastError });
      controller.abort();
    }, Math.max(100, Math.min(15000, Math.floor(this.stallMs / 2))));
    watchdog.unref?.();
    const checkpoint = (snapshot) => {
      const saved = this.checkpoint(job.id, snapshot);
      // 用户恢复输入一旦进入检查点就不再重复附加到后续自动续跑。
      if (saved && job.resumeInput) {
        job.resumeInput = null;
        this.#save(job);
      }
      return saved;
    };
    try {
      const result = await this.runner({
        job: this.#public(job),
        body: { ...(job.body || {}), resumeCheckpoint: job.checkpoint || undefined, resumeInput: job.resumeInput || undefined, autoContinue },
        emit,
        checkpoint,
        signal: controller.signal,
      });
      if (job.stallDetected) throw new Error(job.lastError || "模型响应长时间无进展");
      if (job.modelBudgetHit) throw new Error(job.lastError);
      if (controller.signal.aborted || job.status === "cancelled") return;
      if (job.permissionPaused) {
        this.#setStatus(job, "waiting_user", { waitingReason: job.waitingReason || "需要用户授权或决策" });
        return;
      }
if (result?.endReason === "session-budget") {
        const counters = job.checkpoint?.state?.counters || {};
        this.#setStatus(job, "waiting_user", {
          waitingReason: `当前聊天会话调用计数达到硬上限（模型 ${counters.modelCalls || 0} 次，工具 ${counters.toolCalls || 0} 次）。请新建聊天继续。`,
          progress: { ...(job.progress || {}), label: "会话预算保护" },
        });
        return;
      }
      if (result?.endReason === "task-incomplete") {
        const task = job.checkpoint?.state?.task || null;
        const progressSignature = task ? JSON.stringify({
          state: task.state,
          currentStep: task.currentStep,
          plan: (task.plan || []).map((item) => item.status),
          evidence: (task.evidence || []).length,
          updatedAt: task.updatedAt,
        }) : "no-task";
        if (job.lastProgressSignature && job.lastProgressSignature === progressSignature) {
          job.noProgressRuns = Number(job.noProgressRuns || 0) + 1;
        } else {
          job.noProgressRuns = 0;
        }
        job.lastProgressSignature = progressSignature;
        if (job.noProgressRuns >= this.maxNoProgressContinuations) {
          this.#setStatus(job, "waiting_user", {
            waitingReason: `连续 ${job.noProgressRuns + 1} 轮检查点没有推进任务步骤，已暂停自动续跑以节省额度。`,
            progress: { ...(job.progress || {}), label: "无进展：暂停自动续跑" },
          });
          return;
        }
        const nextContinuation = Number(job.continuations || 0) + 1;
        if (nextContinuation <= this.maxContinuations) {
          job.continuations = nextContinuation;
          // 正常的长任务续跑不应消耗错误重试次数。
          job.attempts = Math.max(0, Number(job.attempts || 0) - 1);
          job.autoContinue = true;
          job.nextAttemptAt = Date.now() + this.continuationDelayMs;
          const taskState = task?.state || "running";
          job.progress = {
            ...(job.progress || {}),
            label: `任务仍在${taskState}，自动续跑 ${nextContinuation}/${this.maxContinuations}`,
            taskState,
          };
          this.#setStatus(job, "queued", { lastError: null });
          this.#emit(job, "job_continue", {
            continuation: nextContinuation,
            maxContinuations: this.maxContinuations,
            delayMs: this.continuationDelayMs,
            taskState,
            goal: task?.goal || "",
          });
          setTimeout(() => this.#pump(), this.continuationDelayMs + 10).unref?.();
          return;
        }
        throw new Error(`任务在 ${this.maxContinuations} 次自动续跑后仍未完成，已停止以免无限消耗额度。`);
      }
      const taskState = job.checkpoint?.state?.task?.state || null;
      if (taskState === "blocked") {
        const reason = job.checkpoint?.state?.task?.blockedReason || "任务等待用户授权或决策";
        this.#setStatus(job, "waiting_user", { waitingReason: reason, progress: { ...(job.progress || {}), label: "等待用户授权或决策" } });
        return;
      }
      if (taskState === "failed") {
        const message = job.checkpoint?.state?.task?.blockedReason || "任务报告为失败";
        this.#setStatus(job, "failed", { lastError: message, progress: { ...(job.progress || {}), label: "失败" } });
        this.#emit(job, "error", { message });
        this.#emit(job, "done", {});
        return;
      }
      if (result?.endReason === "error" || job.lastError) throw new Error(job.lastError || "任务执行失败");
      this.#setStatus(job, "completed", { progress: { ...(job.progress || {}), label: "已完成" } });
      this.#emit(job, "done", {});
    } catch (error) {
      const message = String(job.modelBudgetHit ? job.lastError : job.stallDetected ? job.lastError : error?.message || error || "任务失败").slice(0, 500);
      if (!job.stallDetected && !job.modelBudgetHit && (controller.signal.aborted || job.status === "cancelled")) return;
      job.lastError = message;
      if (isPermission(error) || job.permissionPaused) {
        this.#setStatus(job, "waiting_user", { waitingReason: message });
        return;
      }
      if (job.modelBudgetHit) {
        this.#setStatus(job, "waiting_user", { waitingReason: job.lastError || message, progress: { ...(job.progress || {}), label: "额度保护：等待确认" } });
        return;
      }
      if ((job.stallDetected || isRetryable(error)) && job.attempts < this.maxAttempts) {
        const delay = this.retryDelays[Math.min(job.attempts - 1, this.retryDelays.length - 1)] || 1200;
        job.nextAttemptAt = Date.now() + delay;
        this.#setStatus(job, "queued", { lastError: message, progress: { ...(job.progress || {}), label: `自动重试 ${job.attempts}/${this.maxAttempts}` } });
        this.#emit(job, "job_retry", { attempt: job.attempts, maxAttempts: this.maxAttempts, delayMs: delay, error: message });
        setTimeout(() => this.#pump(), delay + 10).unref?.();
        return;
      }
      this.#setStatus(job, "failed", { lastError: message, progress: { ...(job.progress || {}), label: "失败" } });
      this.#emit(job, "error", { message });
      this.#emit(job, "done", {});
    } finally {
      clearInterval(watchdog);
      this.controllers.delete(job.id);
      this.#save(job);
    }
  }


  resume(id, { input = "", resetAttempts = false } = {}) {
    const job = this.jobs.get(String(id || ""));
    if (!job) return { ok: false, error: "任务不存在" };
    if (job.status === "running" || job.status === "queued") return { ok: true, job: this.#public(job), alreadyActive: true };
    if (job.status === "completed") return { ok: false, error: "任务已经完成" };
    job.status = "queued";
    job.endedAt = null;
    job.waitingReason = null;
    job.lastError = null;
    job.nextAttemptAt = null;
    job.resumeInput = String(input || "").trim() || null;
    job.autoContinue = false;
    job.continuations = 0;
    job.modelCalls = 0;
    job.modelBudgetHit = false;
    job.noProgressRuns = 0;
    job.lastProgressSignature = null;
    job.resumes = Number(job.resumes || 0) + 1;
    if (resetAttempts) job.attempts = 0;
    this.#save(job);
    this.#emit(job, "job_resumed", { job: this.#public(job), input: job.resumeInput });
    this.#pump();
    return { ok: true, job: this.#public(job) };
  }

  cancel(id) {
    const job = this.jobs.get(String(id || ""));
    if (!job) return { ok: false, error: "任务不存在" };
    this.controllers.get(job.id)?.abort();
    this.#setStatus(job, "cancelled", { progress: { ...(job.progress || {}), label: "已取消" } });
    this.#emit(job, "done", {});
    return { ok: true, job: this.#public(job) };
  }

  stop() {
    this.stopped = true;
    for (const controller of this.controllers.values()) controller.abort();
    this.controllers.clear();
  }
}

export function createChatJobQueue(options) {
  return new ChatJobQueue(options);
}
