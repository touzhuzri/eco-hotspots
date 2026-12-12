/**
 * 任务与记忆工具包（会话级状态，存于 ctx.state，按 sessionId 落盘）：
 * - task_set / task_get：持久化任务状态机（goal/plan/currentStep/doneCriteria/evidence/blockedReason）
 * - todo_write / todo_read：任务清单记账（与 task.plan 双写兼容，旧前端卡片继续可用）
 * - memory_read / memory_write：会话内键值记忆（如用户偏好、已确认事实）。
 */
import { defineTool } from "../core/tool-contract.mjs";
import { normalizeTask, transitionTask, taskSummary } from "../core/task-state.mjs";

function ensureTodo(state) {
  if (!Array.isArray(state.todo)) state.todo = [];
  return state.todo;
}

function ensureMemory(state) {
  if (!state.memory || typeof state.memory !== "object") state.memory = {};
  return state.memory;
}

export function createTaskMemoryTools() {
  return [
    defineTool({
      name: "task_set",
      kind: "todo",
      description:
        "维护持久化任务状态机：action=create 立项（goal 一句话目标、plan 步骤数组、doneCriteria 完成判据至少1条）→ start 开始 → step 推进当前步（index 可选）→ verify 进入验证 → complete 带 evidence 证据完成（无证据会被拒绝）→ block 带 reason 阻塞 / resume 恢复 / fail 失败 / progress 用完整 plan 同步步骤。完成判据核对后才可 complete；不要只说已完成。",
      parameters: {
        type: "object",
        properties: {
          action: {
            type: "string",
            enum: ["create", "start", "step", "progress", "block", "resume", "verify", "complete", "verify_failed", "fail"],
            description: "状态机动作",
          },
          goal: { type: "string", description: "create 时必填：一句话任务目标" },
          plan: {
            type: "array",
            description: "create/progress 时的步骤数组",
            items: {
              type: "object",
              properties: {
                text: { type: "string" },
                status: { type: "string", enum: ["pending", "in_progress", "completed"] },
              },
              required: ["text", "status"],
            },
          },
          doneCriteria: {
            type: "array",
            items: { type: "string" },
            description: "create 时必填：完成判据（至少1条，可核对）",
          },
          index: { type: "integer", description: "step 时可选：要推进到的步索引（0 起），缺省下一步" },
          evidence: {
            type: "array",
            items: { type: "string" },
            description: "complete 时必填：验证证据文本（如文件路径、运行输出、读回内容摘要）",
          },
          reason: { type: "string", description: "block/fail/verify_failed 时的原因" },
        },
        required: ["action"],
      },
      permission: "write",
      timeoutMs: 5000,
      isConcurrencySafe: false,
      execute: async (args, ctx) => {
        const state = (ctx.state ||= {});
        const current = normalizeTask(state.task);
        const result = transitionTask(current, {
          action: String(args?.action || ""),
          goal: args?.goal,
          plan: args?.plan,
          doneCriteria: args?.doneCriteria,
          index: Number.isInteger(args?.index) ? args.index : undefined,
          evidence: args?.evidence,
          reason: args?.reason,
        });
        if (!result.ok) {
          return { ok: false, error: result.error, task: result.task };
        }
        state.task = result.task;
        if (String(args?.action || "") === "create") state.workflow = null;
        // todo 兼容双写：plan 变化时同步 todo，前端旧清单卡与 task_state 卡都可读
        if (result.task && Array.isArray(result.task.plan)) {
          state.todo = result.task.plan.map((p) => ({ ...p }));
        }
        return {
          ok: true,
          application: "applied",
          task: result.task,
          summary: taskSummary(result.task),
          changed: result.changed,
        };
      },
    }),
    defineTool({
      name: "task_get",
      kind: "todo",
      description: "读取当前持久化任务（含 goal/state/plan/currentStep/doneCriteria/evidence/blockedReason）。没有任务时返回 task=null。",
      parameters: { type: "object", properties: {} },
      permission: "read",
      timeoutMs: 5000,
      isConcurrencySafe: () => true,
      execute: async (_args, ctx) => {
        const task = normalizeTask(ctx.state?.task);
        return { ok: true, task, summary: taskSummary(task) };
      },
    }),
    defineTool({
      name: "todo_write",
      kind: "todo",
      description:
        "更新任务清单：传入完整清单（每项 text + status: pending|in_progress|completed）。多步任务开始时先列清单，执行中推进状态，完成后回写。",
      parameters: {
        type: "object",
        properties: {
          items: {
            type: "array",
            items: {
              type: "object",
              properties: {
                text: { type: "string" },
                status: { type: "string", enum: ["pending", "in_progress", "completed"] },
              },
              required: ["text", "status"],
            },
          },
        },
        required: ["items"],
      },
      permission: "write",
      timeoutMs: 5000,
      isConcurrencySafe: false,
      execute: async (args, ctx) => {
        const items = Array.isArray(args?.items) ? args.items : [];
        const todo = items.map((it) => ({
          text: String(it?.text || "").slice(0, 200),
          status: ["pending", "in_progress", "completed"].includes(it?.status) ? it.status : "pending",
        }));
        const state = (ctx.state ||= {});
        state.todo = todo;
        // 与任务状态机双写：活动任务存在时同步 plan（保持 currentStep 与单一事实来源一致）
        const task = normalizeTask(state.task);
        if (task && ["running", "blocked", "verifying"].includes(task.state) && todo.length) {
          const synced = transitionTask(task, { action: "progress", plan: todo });
          if (synced.ok) state.task = synced.task;
        }
        return { ok: true, items: [...todo] };
      },
    }),
    defineTool({
      name: "todo_read",
      kind: "todo",
      description: "读取当前任务清单。",
      parameters: { type: "object", properties: {} },
      permission: "read",
      timeoutMs: 5000,
      isConcurrencySafe: () => true,
      execute: async (_args, ctx) => {
        const items = ensureTodo(ctx.state || {});
        return { ok: true, items: items.map((i) => ({ ...i })) };
      },
    }),
    defineTool({
      name: "memory_read",
      kind: "memory",
      description: "读取会话记忆：不传 key 返回全部键值，传 key 只读一项。",
      parameters: {
        type: "object",
        properties: { key: { type: "string" } },
      },
      permission: "read",
      timeoutMs: 5000,
      isConcurrencySafe: () => true,
      execute: async (args, ctx) => {
        const memory = ensureMemory(ctx.state || {});
        const key = String(args?.key || "").trim();
        if (!key) return { ok: true, memory: { ...memory } };
        return { ok: true, key, value: memory[key] ?? null };
      },
    }),
    defineTool({
      name: "memory_write",
      kind: "memory",
      description: "写入一条会话记忆（key → value）。适合记用户明确给出的偏好、约定与已确认事实；不要记猜测。",
      parameters: {
        type: "object",
        properties: {
          key: { type: "string" },
          value: { type: "string" },
        },
        required: ["key", "value"],
      },
      permission: "write",
      timeoutMs: 5000,
      isConcurrencySafe: false,
      execute: async (args, ctx) => {
        const memory = ensureMemory(ctx.state ||= {});
        const key = String(args?.key || "").trim().slice(0, 80);
        if (!key) return { ok: false, error: "key 不能为空" };
        memory[key] = String(args?.value ?? "").slice(0, 2000);
        return { ok: true, key, value: memory[key] };
      },
    }),
  ];
}
