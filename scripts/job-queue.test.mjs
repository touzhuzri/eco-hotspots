import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createChatJobQueue } from "../ai/core/job-queue.mjs";

async function waitFor(check, timeoutMs = 3000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const value = await check();
    if (value) return value;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error("waitFor timeout");
}

test("chat job runs in background, checkpoints, and completes", async () => {
  const root = mkdtempSync(join(tmpdir(), "chat-jobs-"));
  const queue = createChatJobQueue({
    root,
    concurrency: 1,
    runner: async ({ emit, checkpoint }) => {
      emit({ type: "status", text: "执行中" });
      await checkpoint({ round: 1, messages: [{ role: "user", content: "test" }], state: { task: null } });
      emit({ type: "delta", text: "完成" });
      return { endReason: "completed" };
    },
  });
  try {
    queue.start();
    const job = queue.enqueue({ sessionId: "s1", body: { messages: [] } });
    const done = await waitFor(() => {
      const current = queue.get(job.id);
      return current?.status === "completed" ? current : null;
    });
    assert.equal(done.status, "completed");
    assert.equal(done.checkpoint.round, 1);
    const events = queue.events(job.id).events;
    assert.ok(events.some((event) => event.type === "job_created"));
    assert.ok(events.some((event) => event.type === "job_checkpoint"));
    assert.ok(events.some((event) => event.type === "done"));
  } finally {
    queue.stop();
    rmSync(root, { recursive: true, force: true });
  }
});

test("retryable failures are retried automatically", async () => {
  const root = mkdtempSync(join(tmpdir(), "chat-retry-"));
  let attempts = 0;
  const queue = createChatJobQueue({
    root,
    concurrency: 1,
    maxAttempts: 3,
    retryDelays: [10, 20],
    runner: async () => {
      attempts += 1;
      if (attempts < 2) throw new Error("fetch failed: network timeout");
      return { endReason: "completed" };
    },
  });
  try {
    queue.start();
    const job = queue.enqueue({ sessionId: "s2", body: {} });
    const done = await waitFor(() => {
      const current = queue.get(job.id);
      return current?.status === "completed" ? current : null;
    });
    assert.equal(done.attempts, 2);
    assert.ok(queue.events(job.id).events.some((event) => event.type === "job_retry"));
  } finally {
    queue.stop();
    rmSync(root, { recursive: true, force: true });
  }
});

test("permission problems pause until resumed", async () => {
  const root = mkdtempSync(join(tmpdir(), "chat-permission-"));
  let attempts = 0;
  const queue = createChatJobQueue({
    root,
    concurrency: 1,
    runner: async ({ emit }) => {
      attempts += 1;
      if (attempts === 1) emit({ type: "approval_required", reason: "需要授权写文件" });
      return { endReason: "completed" };
    },
  });
  try {
    queue.start();
    const job = queue.enqueue({ sessionId: "s3", body: {} });
    const paused = await waitFor(() => {
      const current = queue.get(job.id);
      return current?.status === "waiting_user" ? current : null;
    });
    assert.match(paused.waitingReason, /授权/);
    const resumed = queue.resume(job.id, { input: "已授权，继续" });
    assert.equal(resumed.ok, true);
    const done = await waitFor(() => {
      const current = queue.get(job.id);
      return current?.status === "completed" ? current : null;
    });
    assert.equal(done.attempts, 2);
  } finally {
    queue.stop();
    rmSync(root, { recursive: true, force: true });
  }
});

test("running jobs recover from a persisted checkpoint after restart", async () => {
  const root = mkdtempSync(join(tmpdir(), "chat-recover-"));
  const jobId = "job_recover";
  mkdirSync(join(root, jobId), { recursive: true });
  writeFileSync(join(root, jobId, "job.json"), JSON.stringify({
    id: jobId,
    sessionId: "s4",
    workspaceId: "default",
    status: "running",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    attempts: 1,
    seq: 0,
    body: { messages: [{ role: "user", content: "original" }] },
    checkpoint: { round: 2, messages: [{ role: "user", content: "resume" }], state: { task: null } },
    progress: { round: 2, label: "运行中" },
  }, null, 2));
  let sawCheckpoint = false;
  const queue = createChatJobQueue({
    root,
    concurrency: 1,
    runner: async ({ body }) => {
      sawCheckpoint = body.resumeCheckpoint?.round === 2;
      return { endReason: "completed" };
    },
  });
  try {
    queue.start();
    const done = await waitFor(() => {
      const current = queue.get(jobId);
      return current?.status === "completed" ? current : null;
    });
    assert.equal(sawCheckpoint, true);
    assert.equal(done.attempts, 2);
  } finally {
    queue.stop();
    rmSync(root, { recursive: true, force: true });
  }
});

test("a stalled model stream is aborted and retried", async () => {
  const root = mkdtempSync(join(tmpdir(), "chat-stall-"));
  let attempts = 0;
  const queue = createChatJobQueue({
    root,
    concurrency: 1,
    maxAttempts: 2,
    retryDelays: [10],
    stallMs: 150,
    runner: async ({ signal }) => {
      attempts += 1;
      if (attempts === 1) {
        return new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
        });
      }
      return { endReason: "completed" };
    },
  });
  try {
    queue.start();
    const job = queue.enqueue({ sessionId: "stall", body: {} });
    const done = await waitFor(() => {
      const current = queue.get(job.id);
      return current?.status === "completed" ? current : null;
    }, 4000);
    assert.equal(done.attempts, 2);
    assert.ok(queue.events(job.id).events.some((event) => event.type === "job_stall"));
  } finally {
    queue.stop();
    rmSync(root, { recursive: true, force: true });
  }
});

test("incomplete background tasks continue from the checkpoint without a user prompt", async () => {
  const root = mkdtempSync(join(tmpdir(), "chat-continue-"));
  let runs = 0;
  const bodies = [];
  const queue = createChatJobQueue({
    root,
    concurrency: 1,
    maxContinuations: 2,
    continuationDelayMs: 10,
    runner: async ({ body, checkpoint }) => {
      runs += 1;
      bodies.push(body);
      if (runs === 1) {
        await checkpoint({
          round: 3,
          messages: [{ role: "user", content: "制作讲解视频" }],
          state: {
            task: {
              goal: "制作讲解视频",
              state: "running",
              plan: [{ text: "渲染预览", status: "in_progress" }],
              currentStep: 0,
              doneCriteria: ["预览文件可打开"],
              evidence: [],
              blockedReason: "",
            },
          },
        });
        return { endReason: "task-incomplete" };
      }
      return { endReason: "completed" };
    },
  });
  try {
    queue.start();
    const job = queue.enqueue({ sessionId: "continue", body: {} });
    const done = await waitFor(() => {
      const current = queue.get(job.id);
      return current?.status === "completed" ? current : null;
    });
    assert.equal(runs, 2);
    assert.equal(bodies[1].autoContinue, true);
    assert.equal(bodies[1].resumeCheckpoint.round, 3);
    assert.equal(done.continuations, 1);
    assert.ok(queue.events(job.id).events.some((event) => event.type === "job_continue"));
  } finally {
    queue.stop();
    rmSync(root, { recursive: true, force: true });
  }
});
test("a blocked task pauses for user input and resumes from its checkpoint", async () => {
  const root = mkdtempSync(join(tmpdir(), "chat-blocked-"));
  let runs = 0;
  const queue = createChatJobQueue({
    root,
    concurrency: 1,
    runner: async ({ checkpoint }) => {
      runs += 1;
      if (runs === 1) {
        await checkpoint({
          round: 2,
          messages: [{ role: "user", content: "选择渲染方式" }],
          state: {
            task: {
              goal: "渲染完整视频",
              state: "blocked",
              plan: [{ text: "等待选择渲染方式", status: "in_progress" }],
              currentStep: 0,
              doneCriteria: ["MP4 文件可播放"],
              evidence: [],
              blockedReason: "请选择本地或云端渲染",
            },
          },
        });
        return { endReason: "completed" };
      }
      await checkpoint({
        round: 3,
        messages: [{ role: "user", content: "使用本地渲染" }],
        state: {
          task: {
            goal: "渲染完整视频",
            state: "completed",
            plan: [{ text: "等待选择渲染方式", status: "completed" }],
            currentStep: 0,
            doneCriteria: ["MP4 文件可播放"],
            evidence: ["out/video.mp4 已验证"],
            blockedReason: "",
          },
        },
      });
      return { endReason: "completed" };
    },
  });
  try {
    queue.start();
    const job = queue.enqueue({ sessionId: "blocked", body: {} });
    const paused = await waitFor(() => {
      const current = queue.get(job.id);
      return current?.status === "waiting_user" ? current : null;
    });
    assert.match(paused.waitingReason, /本地或云端/);
    queue.resume(job.id, { input: "使用本地渲染" });
    const done = await waitFor(() => {
      const current = queue.get(job.id);
      return current?.status === "completed" ? current : null;
    });
    assert.equal(done.attempts, 2);
  } finally {
    queue.stop();
    rmSync(root, { recursive: true, force: true });
  }
});
test("model-call budget pauses a runaway job", async () => {
  const root = mkdtempSync(join(tmpdir(), "chat-budget-"));
  const queue = createChatJobQueue({
    root,
    concurrency: 1,
    maxModelCalls: 4,
    runner: async ({ emit, signal }) => {
      for (let i = 0; i < 8; i++) {
        if (signal.aborted) throw new Error("aborted");
        emit({ type: "context_budget", estimatedTokens: 1000, budgetTokens: 32000 });
        await new Promise((resolve) => setTimeout(resolve, 5));
      }
      return { endReason: "completed" };
    },
  });
  try {
    queue.start();
    const job = queue.enqueue({ sessionId: "budget", body: {} });
    const paused = await waitFor(() => {
      const current = queue.get(job.id);
      return current?.status === "waiting_user" ? current : null;
    });
    assert.match(paused.waitingReason, /模型调用上限/);
    assert.equal(paused.modelCalls, 4);
    assert.ok(queue.events(job.id).events.some((event) => event.type === "job_budget"));
  } finally {
    queue.stop();
    rmSync(root, { recursive: true, force: true });
  }
});

test("repeated task checkpoints without progress stop automatic continuation", async () => {
  const root = mkdtempSync(join(tmpdir(), "chat-no-progress-"));
  let runs = 0;
  const queue = createChatJobQueue({
    root,
    concurrency: 1,
    maxContinuations: 10,
    maxNoProgressContinuations: 2,
    continuationDelayMs: 5,
    runner: async ({ checkpoint }) => {
      runs += 1;
      await checkpoint({
        round: runs,
        messages: [{ role: "user", content: "same" }],
        state: {
          task: {
            goal: "stuck",
            state: "running",
            plan: [{ text: "step", status: "in_progress" }],
            currentStep: 0,
            doneCriteria: ["done"],
            evidence: [],
            blockedReason: "",
            updatedAt: "2026-12-13T00:00:00.000Z",
          },
        },
      });
      return { endReason: "task-incomplete" };
    },
  });
  try {
    queue.start();
    const job = queue.enqueue({ sessionId: "no-progress", body: {} });
    const paused = await waitFor(() => {
      const current = queue.get(job.id);
      return current?.status === "waiting_user" ? current : null;
    });
    assert.match(paused.waitingReason, /没有推进任务步骤/);
    assert.equal(paused.noProgressRuns, 2);
    assert.equal(runs, 3);
  } finally {
    queue.stop();
    rmSync(root, { recursive: true, force: true });
  }
});