import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRunContext } from "../ai/core/run-context.mjs";
import { createArtifactTools } from "../ai/tools/artifacts.mjs";

test("each chat gets a stable, time-based isolated workspace partition", () => {
  const root = mkdtempSync(join(tmpdir(), "run-context-"));
  try {
    const workspace = { getProject: (id) => ({ id, root }), root };
    const stateA = {};
    const stateB = {};
    const a = createRunContext({ workspace, workspaceId: "default", sessionId: "chat-a", state: stateA });
    const b = createRunContext({ workspace, workspaceId: "default", sessionId: "chat-b", state: stateB });
    const aAgain = createRunContext({ workspace, workspaceId: "default", sessionId: "chat-a", state: stateA });
    assert.notEqual(a.workspaceRoot, b.workspaceRoot);
    assert.ok(a.workspaceRoot.startsWith(join(root, ".agent-sessions")));
    assert.equal(a.workspaceRoot, aAgain.workspaceRoot);
    assert.match(a.partition.id, /^\d{8}-\d{6}-/);
    assert.equal(a.projectRoot, root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("deliver_file cannot read another chat partition", async () => {
  const root = mkdtempSync(join(tmpdir(), "run-context-deliver-"));
  try {
    const workspace = { getProject: (id) => ({ id, root }), root };
    const a = createRunContext({ workspace, workspaceId: "default", sessionId: "chat-a", state: {} });
    const b = createRunContext({ workspace, workspaceId: "default", sessionId: "chat-b", state: {} });
    const tools = createArtifactTools();
    const deliver = tools.find((tool) => tool.name === "deliver_file");
    const crossPath = `../../${b.partition.id}/secret.txt`;
    const result = await deliver.execute({ path: crossPath }, a);
    assert.equal(result.ok, false);
    assert.match(result.error, /当前聊天分区/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});