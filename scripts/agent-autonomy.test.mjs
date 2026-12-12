import test from "node:test";
import assert from "node:assert/strict";
import { AgentLoop } from "../ai/core/agent-loop.mjs";
import { defineTool } from "../ai/core/tool-contract.mjs";

test("open tasks continue automatically across exhausted tool-round budgets", async () => {
  let providerCalls = 0;
  const tool = defineTool({
    name: "noop",
    kind: "test",
    permission: "read",
    description: "noop",
    parameters: { type: "object", properties: {} },
    isConcurrencySafe: () => true,
    execute: async () => ({ ok: true }),
  });
  const registry = {
    getAll: () => [tool],
    get: (name) => name === "noop" ? tool : null,
    execute: async () => ({ tool, result: { ok: true, data: {} }, presentation: {}, durationMs: 0 }),
  };
  const provider = {
    stream: async () => {
      providerCalls += 1;
      return {
        content: "",
        calls: [{ id: `call_${providerCalls}`, type: "function", function: { name: "noop", arguments: "{}" } }],
      };
    },
  };
  const statuses = [];
  const loop = new AgentLoop({ provider, registry, maxToolRounds: 1, maxAutoContinue: 2 });
  const state = {
    task: {
      goal: "finish",
      state: "running",
      plan: [{ text: "step", status: "in_progress" }],
      currentStep: 0,
      doneCriteria: ["done"],
      evidence: [],
      blockedReason: "",
    },
  };
  const result = await loop.run({
    messages: [{ role: "user", content: "finish" }],
    emit: (event) => { if (event.type === "status") statuses.push(event.text); },
    state,
  });
  assert.equal(result.endReason, "task-incomplete");
  assert.equal(providerCalls, 3);
  assert.ok(statuses.some((text) => /自动开启下一段预算/.test(text)));
});

test("identical repeated tool calls are blocked before they can loop indefinitely", async () => {
  let executions = 0;
  const tool = defineTool({
    name: "read_same",
    kind: "test",
    permission: "read",
    description: "read same",
    parameters: { type: "object", properties: {} },
    isConcurrencySafe: () => true,
    execute: async () => ({ ok: true }),
  });
  const registry = {
    getAll: () => [tool],
    get: (name) => name === "read_same" ? tool : null,
    execute: async () => { executions += 1; return { tool, result: { ok: true }, presentation: {}, durationMs: 0 }; },
  };
  const provider = {
    stream: async () => ({
      content: "",
      calls: [{ id: `call_${executions}_${Date.now()}`, type: "function", function: { name: "read_same", arguments: "{}" } }],
    }),
  };
  const events = [];
  const loop = new AgentLoop({ provider, registry, maxToolRounds: 5, maxAutoContinue: 0, maxRepeatedToolCalls: 2 });
  const state = {
    task: {
      goal: "avoid loop",
      state: "running",
      plan: [{ text: "work", status: "in_progress" }],
      currentStep: 0,
      doneCriteria: ["done"],
      evidence: [],
      blockedReason: "",
    },
  };
  const result = await loop.run({ messages: [{ role: "user", content: "go" }], emit: (event) => events.push(event), state });
  assert.equal(result.endReason, "task-incomplete");
  assert.equal(executions, 2);
  assert.ok(events.some((event) => event.type === "tool" && event.result?.code === "duplicate_tool_call"));
});
test("Claude MV workflow blocks endless source inspection before scene writing", async () => {
  let inspections = 0;
  const readTool = defineTool({
    name: "read_file",
    kind: "test",
    permission: "read",
    description: "read",
    parameters: { type: "object", properties: { path: { type: "string" } }, required: ["path"] },
    isConcurrencySafe: () => true,
    execute: async () => ({ ok: true }),
  });
  const registry = {
    getAll: () => [readTool],
    get: (name) => name === "read_file" ? readTool : null,
    execute: async () => { inspections += 1; return { tool: readTool, result: { ok: true }, presentation: {}, durationMs: 0 }; },
  };
  let calls = 0;
  const provider = {
    stream: async () => {
      calls += 1;
      return { content: "", calls: [{ id: `call_${calls}`, type: "function", function: { name: "read_file", arguments: JSON.stringify({ path: `file${calls}.js` }) } }] };
    },
  };
  const events = [];
  const loop = new AgentLoop({ provider, registry, maxToolRounds: 4, maxAutoContinue: 0, maxRepeatedToolCalls: 5 });
  const state = {
    task: { goal: "mv", state: "running", plan: [{ text: "scene", status: "in_progress" }], currentStep: 0, doneCriteria: ["done"], evidence: [], blockedReason: "" },
    workflow: { id: "claude-mv", stage: "scene_write", project: "demo", inspections: 0, verifyCalls: 0, writes: 0, renders: 0 },
  };
  await loop.run({ messages: [{ role: "user", content: "go" }], emit: (event) => events.push(event), state });
  assert.equal(inspections, 3);
  assert.equal(state.workflow.inspections, 3);
  assert.ok(events.some((event) => event.type === "tool" && event.result?.code === "workflow_guard"));
});
test("Claude MV prepare stage allows a bounded skill reference reload", async () => {
  let reads = 0;
  const skillTool = defineTool({
    name: "skill_read",
    kind: "test",
    permission: "read",
    description: "skill",
    parameters: { type: "object", properties: { skill: { type: "string" } }, required: ["skill"] },
    isConcurrencySafe: () => true,
    execute: async () => ({ ok: true }),
  });
  const registry = {
    getAll: () => [skillTool],
    get: (name) => name === "skill_read" ? skillTool : null,
    execute: async () => { reads += 1; return { tool: skillTool, result: { ok: true }, presentation: {}, durationMs: 0 }; },
  };
  const provider = { stream: async () => ({ content: "ok", calls: [] }) };
  const loop = new AgentLoop({ provider, registry, maxToolRounds: 1, maxAutoContinue: 0 });
  const state = {
    task: { goal: "mv", state: "running", plan: [{ text: "prepare", status: "in_progress" }], currentStep: 0, doneCriteria: ["done"], evidence: [], blockedReason: "" },
    workflow: { id: "claude-mv", stage: "prepare", project: "", inspections: 0, skillReads: 0 },
  };
  const result = await loop.executeTool("skill_read", { skill: "claude-mv" }, { state, emit: () => {} });
  assert.equal(result.result.ok, true);
  assert.equal(reads, 1);
  assert.equal(state.workflow.skillReads, 1);
});
test("repeated tools warn softly before the hard stop", async () => {
  let executions = 0;
  const tool = defineTool({
    name: "repeat_tool",
    kind: "test",
    permission: "read",
    description: "repeat",
    parameters: { type: "object", properties: {} },
    isConcurrencySafe: () => true,
    execute: async () => ({ ok: true }),
  });
  const registry = {
    getAll: () => [tool],
    get: (name) => name === "repeat_tool" ? tool : null,
    execute: async () => { executions += 1; return { tool, result: { ok: true }, presentation: {}, durationMs: 0 }; },
  };
  let n = 0;
  const provider = { stream: async () => ({ content: "", calls: [{ id: `c${n++}`, type: "function", function: { name: "repeat_tool", arguments: "{}" } }] }) };
  const events = [];
  const loop = new AgentLoop({ provider, registry, maxToolRounds: 5, maxAutoContinue: 0, maxRepeatedToolCalls: 4, warnRepeatedToolCalls: 2 });
  const state = { task: { goal: "repeat", state: "running", plan: [{ text: "x", status: "in_progress" }], currentStep: 0, doneCriteria: ["done"], evidence: [], blockedReason: "" } };
  await loop.run({ messages: [{ role: "user", content: "go" }], emit: (event) => events.push(event), state });
  assert.equal(executions, 4);
  assert.ok(events.some((event) => event.type === "guard_warning"));
  assert.ok(events.some((event) => event.type === "tool" && event.result?.code === "duplicate_tool_call"));
});

test("session call counters persist across runs in the same chat", async () => {
  const registry = { getAll: () => [], get: () => null, execute: async () => ({ result: { ok: true }, presentation: {} }) };
  const provider = { stream: async () => ({ content: "ok", calls: [] }) };
  const loop = new AgentLoop({ provider, registry, maxToolRounds: 2, maxAutoContinue: 0 });
  const state = {};
  await loop.run({ messages: [{ role: "user", content: "one" }], state });
  await loop.run({ messages: [{ role: "user", content: "two" }], state });
  assert.equal(state.counters.modelCalls, 2);
  assert.equal(state.counters.toolCalls, 0);
});