/**
 * 通用 Agent Loop（harness step/turn 模型）
 *
 * Loop 只负责：模型输出 -> 工具批执行 -> 结果回填 -> 下一轮。
 * 不知道任何具体业务工具；任务状态机（task-state）经 state.task 接入：
 * - 任务处于 pending/blocked/verifying 时，task_set/task_get 之外的工具被守卫拒绝；
 * - 模型无工具调用直接返回正文时，若任务仍开放（未完成且未阻塞），在有限预算内自动续跑；
 * - 任务状态变化统一投影为 task_state 事件（前端任务卡以此为准）。
 * 空正文兜底仍由外层经 onNoToolCalls 以通用方式注入。
 */

import { compactToolResult } from "./context.mjs";
import { governContext } from "./context-budget.mjs";
import { normalizeTask, isTaskOpen, taskSummary } from "./task-state.mjs";
import { normalizeToolResult, makeTrace } from "./tool-result.mjs";
import { compactModelResult } from "./tool-contract.mjs";

const TASK_TOOLS = new Set(["task_set", "task_get"]);
const LOOP_RESET_TOOLS = new Set(["task_set", "write_file", "edit_file", "mv_prepare", "mv_render", "skill_prepare", "plugin_manager"]);
const WORKFLOW_INSPECTION_TOOLS = new Set(["read_file", "list_files", "run_code"]);
const WORKFLOW_PASS_TOOLS = new Set(["task_set", "task_get", "memory_read", "memory_write", "deliver_file"]);

function parseToolArgs(call) {
  try {
    const parsed = JSON.parse(call?.function?.arguments || "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch (_) {
    return {};
  }
}

function clampRounds(value) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(1, Math.min(50, Math.round(n))) : 16;
}

function clampRepeatedToolCalls(value) {
  const n = Number(value ?? 5);
  return Number.isFinite(n) ? Math.max(2, Math.min(20, Math.round(n))) : 5;
}

function clampAutoContinue(value) {
  const n = Number(value ?? 3);
  return Number.isFinite(n) ? Math.max(0, Math.min(10, Math.round(n))) : 3;
}

export class AgentLoop {
  constructor({ provider, registry, permissions, maxToolRounds = 10, maxAutoContinue = 1, maxRepeatedToolCalls = 5, warnRepeatedToolCalls = 2, sessionSoftModelCalls = 40, sessionHardModelCalls = 80, sessionSoftToolCalls = 100, sessionHardToolCalls = 300, contextBudget = null, recentMessages = null } = {}) {
    if (!provider || typeof provider.stream !== "function") {
      throw new Error("AgentLoop requires a provider with stream()");
    }
    if (!registry || typeof registry.execute !== "function") {
      throw new Error("AgentLoop requires a ToolRegistry");
    }
    this.provider = provider;
    this.registry = registry;
    this.permissions = permissions || null;
    this.maxToolRounds = clampRounds(maxToolRounds);
    this.maxAutoContinue = clampAutoContinue(maxAutoContinue);
    this.maxRepeatedToolCalls = clampRepeatedToolCalls(maxRepeatedToolCalls);
    this.warnRepeatedToolCalls = Math.max(1, Math.min(this.maxRepeatedToolCalls, Math.round(Number(warnRepeatedToolCalls) || 2)));
    this.sessionSoftModelCalls = Math.max(5, Math.round(Number(sessionSoftModelCalls) || 40));
    this.sessionHardModelCalls = Math.max(this.sessionSoftModelCalls, Math.round(Number(sessionHardModelCalls) || 80));
    this.sessionSoftToolCalls = Math.max(10, Math.round(Number(sessionSoftToolCalls) || 100));
    this.sessionHardToolCalls = Math.max(this.sessionSoftToolCalls, Math.round(Number(sessionHardToolCalls) || 300));
    this.contextBudget = contextBudget;
    this.recentMessages = recentMessages;
    this.lastContextMetrics = null;
  }

#sessionCounters(state) {
    if (!state || typeof state !== "object") return null;
    if (!state.counters || typeof state.counters !== "object") {
      state.counters = { modelCalls: 0, toolCalls: 0, warnings: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    }
    const counters = state.counters;
    counters.modelCalls = Number(counters.modelCalls || 0);
    counters.toolCalls = Number(counters.toolCalls || 0);
    counters.warnings = Number(counters.warnings || 0);
    return counters;
  }

  #beforeModelCall(state, emit) {
    const counters = this.#sessionCounters(state);
    if (!counters) return true;
    counters.modelCalls += 1;
    counters.updatedAt = new Date().toISOString();
    if (counters.modelCalls > this.sessionHardModelCalls) {
      emit?.({ type: "session_budget", level: "hard", modelCalls: counters.modelCalls, toolCalls: counters.toolCalls, softLimit: this.sessionSoftModelCalls, hardLimit: this.sessionHardModelCalls });
      return false;
    }
    if (counters.modelCalls === this.sessionSoftModelCalls + 1) {
      counters.warnings += 1;
      emit?.({ type: "session_budget", level: "soft", modelCalls: counters.modelCalls, toolCalls: counters.toolCalls, softLimit: this.sessionSoftModelCalls, hardLimit: this.sessionHardModelCalls });
    }
    return true;
  }
  /** 分层治理一遍 messages 并投影预算指标（每轮调用前）。 */
  #govern(messages, emit, state, round) {
    const governed = governContext(messages, {
      budgetTokens: this.contextBudget ?? undefined,
      recentLimit: this.recentMessages ?? undefined,
      state,
    });
    this.lastContextMetrics = governed.metrics;
    // 就地替换为治理后数组（保持 messages 引用，调用方无需改）
    messages.length = 0;
    messages.push(...governed.messages);
    emit?.({ type: "context_budget", round, ...governed.metrics, sessionModelCalls: Number(state?.counters?.modelCalls || 0), sessionToolCalls: Number(state?.counters?.toolCalls || 0), sessionSoftModelCalls: this.sessionSoftModelCalls, sessionHardModelCalls: this.sessionHardModelCalls, workingSet: governed.workingSet });
    return governed;
  }

  visibleTools() {
    return this.registry
      .getAll()
      .filter((tool) => !this.permissions || this.permissions.evaluate(tool).allowed)
      .map((tool) => tool.toOpenAI());
  }

  /** Claude MV 受控流水线：限制无效源码检查，但允许技能参考和必要工程文件。 */
  #workflowGuard(name, args, state) {
    const workflow = state?.workflow;
    if (workflow?.id !== "claude-mv") return null;
    if (WORKFLOW_PASS_TOOLS.has(name)) return null;

    if (name === "skill_read") {
      if (workflow.stage === "preview_done") return "预览已经完成，不需要重新读取技能。";
      if (Number(workflow.skillReads || 0) >= 4) return "Claude MV 技能参考资料最多读取 4 次，已用完；请调用 mv_build 推进。";
      return null;
    }
    if (name === "mv_prepare" && ["scene_write", "preview", "preview_done"].includes(workflow.stage)) {
      return "Claude MV 工程已经创建，不要重复 mv_prepare；继续写正式场景。";
    }

    const path = String(args?.path || "").replace(/\\/g, "/").toLowerCase();
    if (name === "read_file" && /(?:^|\/)(core|clawd|timeline|sheets)\.js$|(?:^|\/)render\.mjs$/.test(path)) {
      return "引擎源码已由工程模板保证，不需要读取。请读取 ANIMATION_GUIDE.md、voice_timeline.js 或 timeline/brief 后立即写场景。";
    }

    if (workflow.stage === "build") {
      return `当前是 Claude MV 原子工作流阶段：请调用 mv_build 一次完成规划、建工程、写场景、校验、预览和交付；当前不允许 ${name}。`;
    }
    if (workflow.stage === "plan") {
      if (name === "mv_plan" || name === "mv_prepare") return null;
      if (WORKFLOW_INSPECTION_TOOLS.has(name) && Number(workflow.inspections || 0) < 2) return null;
      return `下一步必须调用 mv_plan 或直接 mv_prepare；当前不允许 ${name}。`;
    }

    if (workflow.stage === "prepare") {
      if (name === "mv_prepare") return null;
      if ((name === "list_files" || name === "read_file") && Number(workflow.inspections || 0) < 2) return null;
      return `时长规划已完成。下一步必须 mv_prepare；当前不允许 ${name}。`;
    }

    if (workflow.stage === "scene_write") {
      if (WORKFLOW_INSPECTION_TOOLS.has(name) && Number(workflow.inspections || 0) >= 3) {
        return "工程检查已达到 3 次上限。禁止继续读取源码；立即用 write_file/edit_file 写入 src/scenes/voice_timeline.js。";
      }
      if (name === "mv_render") return "正式场景尚未写入，不能先渲染。请先写 src/scenes/voice_timeline.js。";
      if (name === "run_code") return "写场景前不运行代码检查；先写入 voice_timeline.js，之后允许一次语法验证。";
      if (!["read_file", "list_files", "write_file", "edit_file"].includes(name)) {
        return `当前 Claude MV 阶段只允许必要检查、写场景或任务操作；不允许 ${name}。`;
      }
      return null;
    }

    if (workflow.stage === "preview") {
      if (name === "read_file" || name === "list_files") return "场景已写入，禁止继续浏览或读取源码；最多做一次语法验证，然后直接渲染 preview。";
      if (name === "run_code" && Number(workflow.verifyCalls || 0) >= 1) return "场景语法验证已使用过一次；请直接调用 mv_render mode=preview，或修正后重试。";
      if (!["run_code", "write_file", "edit_file", "mv_render"].includes(name)) {
        return `场景已写入，当前只允许一次验证、修正场景、渲染 preview 或任务操作；不允许 ${name}。`;
      }
      return null;
    }

    if (workflow.stage === "preview_done") {
      if (["read_file", "list_files", "run_code"].includes(name)) return "预览已经完成，不要再检查源码；请交付预览文件并用 task_set 核对完成判据。";
      if (["write_file", "edit_file", "mv_render", "mv_build"].includes(name)) return null;
      return `预览已完成，当前阶段不允许 ${name}。`;
    }
    return null;
  }
  /** 任务守卫：返回拒绝原因（字符串）或 null（放行）。task_* 工具恒放行。 */
  #taskGuard(name, state) {
    if (TASK_TOOLS.has(name)) return null;
    const task = normalizeTask(state?.task);
    if (!task) return null;
    if (task.state === "pending") {
      return "任务尚未开始（pending）：请先调用 task_set(action=\"start\") 再执行其他工具。";
    }
    if (task.state === "blocked") {
      return `任务被阻塞（blocked）：${task.blockedReason || "已阻塞"}。请先用 task_set(action=\"resume\") 恢复，或继续向用户说明阻塞情况。`;
    }
    if (task.state === "verifying") {
      return "任务处于验证中（verifying）：请核对 doneCriteria 后调用 task_set(action=\"complete\", evidence=[...]) 完成，或 task_set(action=\"verify_failed\", reason=...) 回到执行。";
    }
    return null;
  }

  #emitTaskState(emit, state) {
    const task = normalizeTask(state?.task);
    emit?.({ type: "task_state", task });
    return task;
  }

  async #runOne(call, args, { emit, state, signal, round = 0, runContext = null } = {}) {
    const name = call.function.name;
    const started = Date.now();
    const counters = this.#sessionCounters(state);
    if (counters) {
      counters.toolCalls += 1;
      counters.updatedAt = new Date().toISOString();
      if (counters.toolCalls === this.sessionSoftToolCalls + 1) {
        counters.warnings += 1;
        emit?.({ type: "session_budget", level: "soft", modelCalls: counters.modelCalls, toolCalls: counters.toolCalls, softLimit: this.sessionSoftModelCalls, hardLimit: this.sessionHardModelCalls, toolSoftLimit: this.sessionSoftToolCalls, toolHardLimit: this.sessionHardToolCalls });
      }
    }
    const beforeTask = JSON.stringify(normalizeTask(state?.task));
    const beforeWorkflow = JSON.stringify(state?.workflow || null);
    emit?.({ type: "tool_start", name });
    const tool = this.registry.get(name);
    const policy = tool
      ? this.permissions
        ? this.permissions.evaluate(tool, args, { state, runContext })
        : { allowed: true }
      : { allowed: false, reason: `未知工具 ${name}` };
    const workflowReason = tool && policy.allowed ? this.#workflowGuard(name, args, state) : null;
    const toolBudgetReason = counters && counters.toolCalls > this.sessionHardToolCalls ? `会话工具调用达到硬上限 ${this.sessionHardToolCalls} 次，请新建聊天继续。` : null;
    const guardReason = tool && policy.allowed ? toolBudgetReason || this.#taskGuard(name, state) || workflowReason : null;

    let execution;
    if (tool && policy.allowed && !guardReason) {
      const rawExec = await this.registry.execute(name, args, {
        state,
        signal,
        toolCallId: call.id,
        round,
        workspace: runContext?.workspace || null,
        workspaceRoot: runContext?.workspaceRoot || null,
        workspaceId: runContext?.workspaceId || null,
        sessionId: runContext?.sessionId || null,
        runContext,
      });
      execution = { ...rawExec, result: normalizeToolResult(rawExec.result) };
    } else {
      const reason = guardReason || policy.reason || `未知工具 ${name}`;
      const code = toolBudgetReason && guardReason === toolBudgetReason ? "session_budget" : workflowReason && guardReason === workflowReason ? "workflow_guard" : guardReason ? "task_guard" : !tool ? "unknown_tool" : "permission_denied";
      execution = {
        tool: tool || null,
        result: normalizeToolResult({ ok: false, error: reason, code }),
        presentation: {},
      };
    }

    if (execution.result?.ok && state?.workflow?.id === "claude-mv") {
      const workflow = state.workflow;
      if (name === "skill_read") {
        workflow.skillReads = Number(workflow.skillReads || 0) + 1;
      }
      if (["plan", "prepare", "scene_write"].includes(workflow.stage) && WORKFLOW_INSPECTION_TOOLS.has(name)) {
        workflow.inspections = Number(workflow.inspections || 0) + 1;
      }
      if (workflow.stage === "preview" && name === "run_code") {
        workflow.verifyCalls = Number(workflow.verifyCalls || 0) + 1;
      }
      if (["write_file", "edit_file"].includes(name)) {
        workflow.stage = "preview";
        workflow.verifyCalls = 0;
        workflow.writes = Number(workflow.writes || 0) + 1;
      }
    }
    const durationMs = execution.durationMs ?? Date.now() - started;
    const presentation = execution.presentation || {};
    const frontendResult = presentation.frontendResult ?? compactToolResult(name, execution.result);
    const trace = makeTrace({
      toolName: name,
      callId: call.id,
      startedAtMs: started,
      endedAtMs: Date.now(),
      result: execution.result,
      args,
      attempts: execution.attempts,
    });
    emit?.({ type: "tool", name, args, result: frontendResult, durationMs, trace });
    for (const event of presentation.events || []) emit?.(event);

    // 任务状态变化投影（task_set / todo 双写都会改 state.task）
    const afterTask = normalizeTask(state?.task);
    if (JSON.stringify(afterTask) !== beforeTask) {
      emit?.({ type: "task_state", task: afterTask });
    }
    if (JSON.stringify(state?.workflow || null) !== beforeWorkflow) {
      emit?.({ type: "workflow_state", workflow: state?.workflow || null });
    }

    const rawModelResult = presentation.modelResult ?? execution.result;
    const modelResult = compactModelResult(rawModelResult);
    return { call, args, result: execution.result, modelResult, frontendResult, durationMs, trace };
  }

  /**
   * 供策略层主动调用一个工具（如系统演示一条工具轨迹）。
   * 与轮内执行共用同一套权限、任务守卫、呈现和事件投影。
   */
  async executeTool(name, args = {}, { emit, state, signal, callId, runContext = null } = {}) {
    const call = {
      id: callId || `call_${name}_${Date.now().toString(36)}`,
      type: "function",
      function: { name: String(name), arguments: JSON.stringify(args || {}) },
    };
    return this.#runOne(call, args || {}, { emit, state, signal, round: -1, runContext });
  }

  #duplicateOutcome(item, { emit, state, round = 0 } = {}) {
    const { call, args } = item;
    const name = call.function.name;
    const started = Date.now();
    emit?.({ type: "tool_start", name });
    const result = normalizeToolResult({ ok: false, error: `重复工具调用已拦截：${name} 使用相同参数已超过 ${this.maxRepeatedToolCalls} 次。请改用其他工具、推进任务步骤，或说明真实阻塞。`, code: "duplicate_tool_call" });
    const frontendResult = compactToolResult(name, result);
    const trace = makeTrace({ toolName: name, callId: call.id, startedAtMs: started, endedAtMs: Date.now(), result, args, attempts: 1 });
    emit?.({ type: "tool", name, args, result: frontendResult, durationMs: 0, trace });
    return { call, args, result, modelResult: compactModelResult(result), frontendResult, durationMs: 0, trace };
  }

async #executeCalls(calls, options) {
    const repeatState = options.repeatState instanceof Map ? options.repeatState : new Map();
    const parsed = calls.map((call) => ({ call, args: parseToolArgs(call) }));
    for (const item of parsed) {
      const key = `${item.call.function.name}:${JSON.stringify(item.args)}`;
      const seen = Number(repeatState.get(key) || 0);
      if (seen >= this.maxRepeatedToolCalls) item.blockedByRepeat = true;
      else {
        if (seen >= this.warnRepeatedToolCalls) item.softRepeatWarning = `相同工具与参数已重复调用 ${seen + 1} 次；请在下一步改为写入、验证或推进任务。`;
        repeatState.set(key, seen + 1);
      }
    }
    const outcomes = new Array(parsed.length);
    const canParallel = (item) => {
      if (item.blockedByRepeat) return false;
      const tool = this.registry.get(item.call.function.name);
      if (!tool) return false;
      try {
        return tool.isConcurrencySafe(item.args) === true;
      } catch (_) {
        return false;
      }
    };

    let i = 0;
    while (i < parsed.length) {
      if (parsed[i].blockedByRepeat) {
        outcomes[i] = this.#duplicateOutcome(parsed[i], options);
        i++;
        continue;
      }
      if (canParallel(parsed[i])) {
        const batchStart = i;
        const batch = [];
        while (i < parsed.length && canParallel(parsed[i])) batch.push(parsed[i++]);
        const done = await Promise.all(
          batch.map((item, offset) =>
            this.#runOne(item.call, item.args, options).then((outcome) => ({
              index: batchStart + offset,
              outcome,
            }))
          )
        );
        for (let j = 0; j < done.length; j++) {
          const { index, outcome } = done[j];
          const source = batch[outcome ? done[j].index - batchStart : 0];
          if (source?.softRepeatWarning) outcome.softRepeatWarning = source.softRepeatWarning;
          outcomes[index] = outcome;
        }
        if (done.some(({ outcome }) => outcome.result?.ok && LOOP_RESET_TOOLS.has(outcome.call.function.name))) {
          repeatState.clear();
        }
      } else {
        outcomes[i] = await this.#runOne(parsed[i].call, parsed[i].args, options);
        if (parsed[i]?.softRepeatWarning && outcomes[i]) outcomes[i].softRepeatWarning = parsed[i].softRepeatWarning;
        if (outcomes[i]?.result?.ok && LOOP_RESET_TOOLS.has(parsed[i].call.function.name)) repeatState.clear();
        i++;
      }
    }
    return outcomes.filter(Boolean);
  }
  /** 一段轮次循环（原 run 主体）：模型输出 -> 工具批 -> 回填，最多 maxToolRounds 轮。 */
  async #runRounds({ messages, emit, state, signal, onNoToolCalls, onCheckpoint, runContext, repeatState }) {
    for (let round = 0; round < this.maxToolRounds; round++) {
      if (signal?.aborted) {
        return { content: "", endReason: "aborted", toolRounds: round, messages };
      }
      if (!this.#beforeModelCall(state, emit)) {
        return { content: "", endReason: "session-budget", toolRounds: round, messages };
      }
      this.#govern(messages, emit, state, round);
      const step = await this.provider.stream(
        messages,
        this.visibleTools(),
        {
          onDelta: (text) => emit({ type: "delta", text }),
          onThink: (text) => emit({ type: "think", text }),
          onStatus: (text) => emit({ type: "status", text }),
        },
        { signal }
      );
      const content = step?.content || "";
      const calls = Array.isArray(step?.calls) ? step.calls.filter(Boolean) : [];

      if (!calls.length) {
        if (onNoToolCalls) {
          const handled = await onNoToolCalls({
            content,
            messages,
            emit,
            state,
            signal,
            round,
          });
          if (handled?.done) {
            return {
              content: handled.content ?? content,
              endReason: handled.endReason || "completed",
              toolRounds: round,
              messages,
            };
          }
          if (handled?.content != null) {
            return { content: handled.content, endReason: "completed", toolRounds: round, messages };
          }
        }
        return { content, endReason: "completed", toolRounds: round, messages };
      }

      calls.forEach((call, index) => {
        if (!call.id) call.id = `call_${round}_${index}`;
      });
      messages.push({ role: "assistant", content: content || null, tool_calls: calls });
      const outcomes = await this.#executeCalls(calls, { emit, state, signal, round, runContext, repeatState });
      for (const outcome of outcomes) {
        messages.push({
          role: "tool",
          tool_call_id: outcome.call.id,
          name: outcome.call.function.name,
          content: JSON.stringify(outcome.modelResult),
        });
      }
      const toolChecks = outcomes.map((outcome) => ({
        name: outcome.call.function.name,
        ok: outcome.result?.ok === true,
        code: outcome.result?.code || null,
        attempts: outcome.attempts || null,
        error: outcome.result?.error || null,
      }));
      const softWarnings = outcomes.map((outcome) => outcome.softRepeatWarning).filter(Boolean);
      if (softWarnings.length) {
        emit({ type: "guard_warning", level: "soft", message: softWarnings[0], tools: softWarnings.length });
        messages.push({ role: "user", content: `【软提醒】${softWarnings[0]} 本次调用已执行，但如果下一步仍重复同一动作，将触发硬停止。` });
      }
      const failedTools = toolChecks.filter((item) => !item.ok);
      emit({
        type: "step_check",
        check: {
          round: round + 1,
          ok: failedTools.length === 0,
          tools: toolChecks,
          failedTools,
          at: new Date().toISOString(),
        },
      });
      const permissionFailure = failedTools.find((item) => item.code === "permission_denied");
      if (permissionFailure) {
        emit({
          type: "approval_required",
          reason: permissionFailure.error || "工具权限不足，需要用户授权后继续。",
          tool: permissionFailure.name,
        });
      } else if (failedTools.length) {
        messages.push({
          role: "user",
          content:
            "【自动自检】本轮工具存在失败项。不要忽略失败继续宣称完成；请根据错误重试、改走替代工具、修正参数，或调用 task_set(action=\"block\", reason=...) 说明真实阻塞。",
        });
      }
      await onCheckpoint?.({
        messages,
        state,
        round: round + 1,
        task: normalizeTask(state?.task),
        check: { ok: failedTools.length === 0, failedTools },
      });
      if (signal?.aborted) {
        return { content, endReason: "aborted", toolRounds: round + 1, messages };
      }
    }

    return { content: "", endReason: "max-tool-rounds", toolRounds: this.maxToolRounds, messages };
  }

  async run({ messages, emit = () => {}, state = {}, signal, onNoToolCalls, onCheckpoint, runContext = null } = {}) {
    if (!Array.isArray(messages)) throw new Error("AgentLoop.run requires messages[]");

    // 恢复展示：入口即投影当前任务（跨请求恢复时前端卡片立刻有内容）
    if (normalizeTask(state?.task)) this.#emitTaskState(emit, state);

    let autoContinues = 0;
    const repeatState = new Map();
    for (;;) {
      const result = await this.#runRounds({ messages, emit, state, signal, onNoToolCalls, onCheckpoint, runContext, repeatState });
      const task = normalizeTask(state?.task);

      // 任务未立项或已终结/阻塞：正常收尾（完成必须经状态机，见守卫与证据要求）
      if (!isTaskOpen(task) || result.endReason === "aborted") {
        return task ? { ...result, task } : result;
      }
      if (autoContinues >= this.maxAutoContinue) {
        emit?.({
          type: "status",
          text: `任务仍未完成（${task.state}），自动续跑预算（${this.maxAutoContinue} 次）已用完。`,
        });
        return { ...result, endReason: "task-incomplete", task };
      }

      autoContinues += 1;
      emit?.({
        type: "status",
        text: result.endReason === "max-tool-rounds"
          ? `工具轮次预算用尽，任务仍为 ${task.state}；自动开启下一段预算 ${autoContinues}/${this.maxAutoContinue}…`
          : `任务未完成（${task.state}），自动续跑 ${autoContinues}/${this.maxAutoContinue}…`,
      });
      this.#emitTaskState(emit, state);
      messages.push({
        role: "user",
        content:
          `【系统提示】任务尚未完成，不能就此结束。${taskSummary(task)}\n` +
          "请继续用工具推进当前步骤，不要输出长篇解释或再次向用户索要提示词；全部步骤完成后，先调用 task_set(action=\"verify\")，核对 doneCriteria 后用 task_set(action=\"complete\", evidence=[\"具体证据文本\"]) 完成，或在无法继续时用 task_set(action=\"block\", reason=\"...\") 如实阻塞。不要只用文字宣称完成。",
      });
    }
  }
}
