import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createMvTools, planNarrationTimeline } from "../ai/tools/mv.mjs";
import { createClaudeSkillService } from "../ai/core/claude-skills.mjs";
import { attachmentPayload } from "../src/agent/core/history.js";
import { isAudioFile } from "../ai/files.mjs";
import { createSkillTools } from "../ai/tools/skills.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const TEMPLATE = resolve(ROOT, "ai/skills/claude-mv/template");

test("claude-mv is discovered as a built-in skill", () => {
  const service = createClaudeSkillService({ builtinRoot: resolve(ROOT, "ai/skills") });
  const skill = service.discover().find((item) => item.id === "claude-mv");
  assert.ok(skill);
  assert.equal(skill.source, "builtin");
  assert.equal(skill.hasTemplate, true);
});

test("text-only planning estimates cue durations and total duration", () => {
  const plan = planNarrationTimeline("森林地下的菌根网络会把不同植物连接起来。它帮助植物交换养分和水分。过度采伐会破坏这个网络。", { readingSpeed: 4.2 });
  assert.ok(plan.cues.length >= 2);
  assert.ok(plan.duration > 6);
  assert.equal(plan.cues[0].start, 0);
  assert.ok(plan.cues.every((cue) => cue.end > cue.start));
});

test("mv_plan and mv_prepare support text without audio", async () => {
  const tools = createMvTools({ skills: { prepare: async () => { throw new Error("mv_plan should not scaffold"); } } });
  const planTool = tools.find((tool) => tool.name === "mv_plan");
  const plan = await planTool.execute({ text: "第一段提出问题。第二段解释原因。第三段给出结论。" });
  assert.equal(plan.ok, true);
  assert.ok(plan.duration > 3);
  assert.equal(plan.mode, "text-auto-plan");

  const workspaceRoot = mkdtempSync(join(tmpdir(), "claude-mv-text-test-"));
  try {
    const skills = {
      async prepare(id, options) {
        assert.equal(id, "claude-mv");
        cpSync(TEMPLATE, join(workspaceRoot, options.target), { recursive: true });
        return { ok: true, checks: {}, readyForPreview: false, readyForEncode: false };
      },
    };
    const prepare = createMvTools({ skills }).find((tool) => tool.name === "mv_prepare");
    const result = await prepare.execute({ target: "text-mv", text: plan.cues.map((cue) => cue.text).join("") }, { workspaceRoot });
    assert.equal(result.ok, true);
    assert.equal(result.mode, "text-auto-plan");
    assert.equal(result.audio, null);
    const config = readFileSync(join(workspaceRoot, "text-mv", "src", "config.js"), "utf8");
    assert.doesNotMatch(config, /audio:/);
    const brief = JSON.parse(readFileSync(join(workspaceRoot, "text-mv", "mv", "brief.json"), "utf8"));
    assert.equal(brief.audio, null);
    assert.equal(brief.mode, "text-auto-plan");
  } finally {
    rmSync(workspaceRoot, { recursive: true, force: true });
  }
});

test("mv_prepare accepts voice audio plus timestamp cues without lyrics", async () => {
  const workspaceRoot = mkdtempSync(join(tmpdir(), "claude-mv-test-"));
  try {
    writeFileSync(join(workspaceRoot, "voice.wav"), "RIFF-test-audio", "utf8");
    const skills = {
      async prepare(id, options) {
        assert.equal(id, "claude-mv");
        cpSync(TEMPLATE, join(workspaceRoot, options.target), { recursive: true });
        return {
          ok: true,
          checks: { previewReady: true, readyForEncode: false },
          readyForPreview: true,
          readyForEncode: false,
        };
      },
    };
    const tools = createMvTools({ skills });
    const prepare = tools.find((tool) => tool.name === "mv_prepare");
    const result = await prepare.execute({
      target: "demo-mv",
      audioPath: "voice.wav",
      timestamps: "00:00 开场\n00:08 第一段讲解\n00:18-00:28 总结",
      title: "地下森林",
    }, { workspaceRoot });
    assert.equal(result.ok, true);
    assert.equal(result.cues, 3);
    assert.equal(result.mode, "audio-timeline");
    const brief = JSON.parse(readFileSync(join(workspaceRoot, "demo-mv", "mv", "brief.json"), "utf8"));
    assert.equal(brief.cues[0].start, 0);
    assert.equal(brief.cues[1].start, 8);
    assert.equal(brief.cues[2].end, 28);
    const studio = readFileSync(join(workspaceRoot, "demo-mv", "studio.html"), "utf8");
    assert.match(studio, /<script src="src\/scenes\/voice_timeline\.js"><\/script>/);
    assert.doesNotMatch(studio, /<!--\s*<script src="src\/scenes\/voice_timeline\.js"/);
    const config = readFileSync(join(workspaceRoot, "demo-mv", "src", "config.js"), "utf8");
    assert.match(config, /audio: "assets\/voice\.wav"/);
  } finally {
    rmSync(workspaceRoot, { recursive: true, force: true });
  }
});

test("audio attachments keep workspace paths for MV tools", () => {
  assert.equal(isAudioFile("narration.mp3", ""), true);
  assert.equal(isAudioFile("voice.bin", "audio/wav"), true);
  const payload = attachmentPayload([{ ok: true, kind: "audio", name: "narration.wav", type: "audio/wav", path: "uploads/audio/narration.wav", bytes: 1234 }]);
  assert.equal(payload.audioFiles.length, 1);
  assert.equal(payload.audioFiles[0].path, "uploads/audio/narration.wav");
});

test("mv_render attaches its preview or video as a chat file card", async () => {
  const workspaceRoot = mkdtempSync(join(tmpdir(), "claude-mv-artifact-"));
  try {
    const project = join(workspaceRoot, "demo");
    mkdirSync(project, { recursive: true });
    writeFileSync(join(project, "render.mjs"), `
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
const arg = process.argv.find((item) => item.startsWith("--out="));
const out = resolve(arg ? arg.slice(6) : "out/video.mp4");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, "fake-mp4");
`, "utf8");
    const render = createMvTools({ skills: {} }).find((tool) => tool.name === "mv_render");
    const result = await render.execute(
      { project: "demo", mode: "encode", out: "out/video.mp4" },
      { workspaceRoot, workspaceId: "default" }
    );
    assert.equal(result.ok, true);
    assert.equal(result.file.kind, "video");
    assert.equal(result.file.path, "demo/out/video.mp4");
    const presentation = render.presentResult({}, result);
    assert.equal(presentation.events[0].type, "file");
  } finally {
    rmSync(workspaceRoot, { recursive: true, force: true });
  }
});

test("reading the Claude MV skill starts the controlled workflow before project creation", async () => {
  const tool = createSkillTools({
    skills: {
      read: () => ({ ok: true, skill: "claude-mv", content: "# skill" }),
      discover: () => [],
    },
  }).find((item) => item.name === "skill_read");
  const state = {};
  const result = await tool.execute({ skill: "claude-mv" }, { state, workspaceRoot: ROOT });
  assert.equal(result.ok, true);
  assert.equal(state.workflow.id, "claude-mv");
  assert.equal(state.workflow.stage, "build");
});

test("mv_prepare accepts JSON timestamp objects and safely reuses an existing project", async () => {
  const workspaceRoot = mkdtempSync(join(tmpdir(), "claude-mv-reuse-"));
  try {
    const project = join(workspaceRoot, "reuse-mv");
    mkdirSync(join(project, "src", "scenes"), { recursive: true });
    writeFileSync(join(project, "studio.html"), "<html><body></body></html>", "utf8");
    writeFileSync(join(project, "render.mjs"), "// reuse", "utf8");
    writeFileSync(join(project, "src", "config.js"), "const PROJECT={duration:3};", "utf8");
    let prepareCalls = 0;
    const tools = createMvTools({
      skills: {
        async prepare() { prepareCalls += 1; throw new Error("should reuse"); },
        checkEnvironment() { return { previewReady: false, encodeReady: false }; },
      },
    });
    const prepare = tools.find((tool) => tool.name === "mv_prepare");
    const result = await prepare.execute({
      target: "reuse-mv",
      duration: 3,
      timestamps: [
        { start: 0, end: 1.2, text: "第一段" },
        { start: 1.5, end: 3, text: "第二段" },
      ],
      installDeps: false,
    }, { workspaceRoot });
    assert.equal(result.ok, true);
    assert.equal(prepareCalls, 0);
    const timeline = JSON.parse(readFileSync(join(project, "mv", "timeline.json"), "utf8"));
    assert.equal(timeline.cues.length, 2);
    assert.equal(timeline.cues[0].end, 1.2);
  } finally {
    rmSync(workspaceRoot, { recursive: true, force: true });
  }
});
test("mv_build executes the whole Claude MV chain in one tool call", async () => {
  const workspaceRoot = mkdtempSync(join(tmpdir(), "claude-mv-atomic-"));
  try {
    const project = join(workspaceRoot, "atomic-mv");
    mkdirSync(join(project, "src", "scenes"), { recursive: true });
    writeFileSync(join(project, "studio.html"), "<html><body></body></html>", "utf8");
    writeFileSync(join(project, "src", "config.js"), "const PROJECT={duration:3};", "utf8");
    writeFileSync(join(project, "render.mjs"), `
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
const arg = process.argv.find((item) => item.startsWith("--out="));
const out = resolve(arg ? arg.slice(6) : "out/check/sheet.jpg");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, "fake-preview");
`, "utf8");
    const tool = createMvTools({
      skills: {
        async prepare() { throw new Error("should reuse"); },
        checkEnvironment() { return { previewReady: true, encodeReady: true }; },
      },
    }).find((item) => item.name === "mv_build");
    const state = { workflow: { id: "claude-mv", stage: "build", inspections: 0, skillReads: 1, verifyCalls: 0, writes: 0, renders: 0 } };
    const sceneCode = "(() => { shots([[0, () => {}]]); })();";
    const result = await tool.execute({
      target: "atomic-mv",
      duration: 3,
      timestamps: [{ start: 0, end: 3 }],
      title: "原子工作流",
      sceneCode,
    }, { workspaceRoot, workspaceId: "default", state });
    assert.equal(result.ok, true);
    assert.equal(result.application, "updated");
    assert.equal(result.file.kind, "image");
    assert.equal(state.workflow.stage, "preview_done");
    assert.match(readFileSync(join(project, "src", "scenes", "voice_timeline.js"), "utf8"), /shots/);
    const presentation = tool.presentResult({}, result);
    assert.equal(presentation.events[0].type, "file");
  } finally {
    rmSync(workspaceRoot, { recursive: true, force: true });
  }
});
