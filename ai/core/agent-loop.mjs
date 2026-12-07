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

function clampAutoContinue(value) {
  const n = Number(value ?? 3);
  return Number.isFinite(n) ? Math.max(0, Math.min(10, Math.round(n))) : 3;
}

export class AgentLoop {
  constructor({ provider, registry, permissions, maxToolRounds = 16, maxAutoContinue = 3, contextBudget = null, recentMessages = null } = {}) {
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
    this.contextBudget = contextBudget;
    this.recentMessages = recentMessages;
    this.lastContextMetrics = null;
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
    emit?.({ type: "context_budget", round, ...governed.metrics, workingSet: governed.workingSet });
    return governed;
  }

  visibleTools() {
    return this.registry
      .getAll()
      .filter((tool) => !this.permissions || this.permissions.evaluate(tool).allowed)
      .map((tool) => tool.toOpenAI());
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
    const beforeTask = JSON.stringify(normalizeTask(state?.task));
    emit?.({ type: "tool_start", name });
    const tool = this.registry.get(name);
    const policy = tool
      ? this.permissions
        ? this.permissions.evaluate(tool, args, { state, runContext })
        : { allowed: true }
      : { allowed: false, reason: `未知工具 ${name}` };
    const guardReason = tool && policy.allowed ? this.#taskGuard(name, state) : null;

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
      const code = guardReason ? "task_guard" : !tool ? "unknown_tool" : "permission_denied";
      execution = {
        tool: tool || null,
        result: normalizeToolResult({ ok: false, error: reason, code }),
        presentation: {},
      };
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

  async #executeCalls(calls, options) {
    const parsed = calls.map((call) => ({ call, args: parseToolArgs(call) }));
    const outcomes = new Array(parsed.length);
    const canParallel = (item) => {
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
        for (const { index, outcome } of done) outcomes[index] = outcome;
      } else {
        outcomes[i] = await this.#runOne(parsed[i].call, parsed[i].args, options);
        i++;
      }
    }
    return outcomes.filter(Boolean);
  }

  /** 一段轮次循环（原 run 主体）：模型输出 -> 工具批 -> 回填，最多 maxToolRounds 轮。 */
  async #runRounds({ messages, emit, state, signal, onNoToolCalls, runContext }) {
    for (let round = 0; round < this.maxToolRounds; round++) {
      if (signal?.aborted) {
        return { content: "", endReason: "aborted", toolRounds: round, messages };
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
      const outcomes = await this.#executeCalls(calls, { emit, state, signal, round, runContext });
      for (const outcome of outcomes) {
        messages.push({
          role: "tool",
          tool_call_id: outcome.call.id,
          name: outcome.call.function.name,
          content: JSON.stringify(outcome.modelResult),
        });
      }
      if (signal?.aborted) {
        return { content, endReason: "aborted", toolRounds: round + 1, messages };
      }
    }

    return { content: "", endReason: "max-tool-rounds", toolRounds: this.maxToolRounds, messages };
  }

  async run({ messages, emit = () => {}, state = {}, signal, onNoToolCalls, runContext = null } = {}) {
    if (!Array.isArray(messages)) throw new Error("AgentLoop.run requires messages[]");

    // 恢复展示：入口即投影当前任务（跨请求恢复时前端卡片立刻有内容）
    if (normalizeTask(state?.task)) this.#emitTaskState(emit, state);

    let autoContinues = 0;
    for (;;) {
      const result = await this.#runRounds({ messages, emit, state, signal, onNoToolCalls, runContext });
      const task = normalizeTask(state?.task);

      // 任务未立项或已终结/阻塞：正常收尾（完成必须经状态机，见守卫与证据要求）
      if (!isTaskOpen(task) || result.endReason === "aborted") {
        return task ? { ...result, task } : result;
      }
      // max-tool-rounds 由外层整理最终回答；任务自动续跑不与之叠加
      if (result.endReason === "max-tool-rounds") {
        return { ...result, task };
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
        text: `任务未完成（${task.state}），自动续跑 ${autoContinues}/${this.maxAutoContinue}…`,
      });
      this.#emitTaskState(emit, state);
      messages.push({
        role: "user",
        content:
          `【系统提示】任务尚未完成，不能就此结束。${taskSummary(task)}\n` +
          "请继续用工具推进当前步骤；全部步骤完成后，先调用 task_set(action=\"verify\")，核对 doneCriteria 后用 task_set(action=\"complete\", evidence=[\"具体证据文本\"]) 完成，或在无法继续时用 task_set(action=\"block\", reason=\"...\") 如实阻塞。不要只用文字宣称完成。",
      });
    }
  }
}
