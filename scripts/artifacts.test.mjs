import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { workspaceArtifact } from "../ai/core/artifacts.mjs";
import { createArtifactTools } from "../ai/tools/artifacts.mjs";
import { filesFromTools, messageFiles } from "../src/agent/ui/artifacts.js";

test("workspace artifacts describe media with preview and download URLs", () => {
  const root = mkdtempSync(join(tmpdir(), "artifacts-"));
  try {
    mkdirSync(join(root, "out"), { recursive: true });
    writeFileSync(join(root, "out", "clip.mp4"), Buffer.from("fake-video"));
    const file = workspaceArtifact({
      workspaceRoot: root,
      workspaceId: "default",
      path: "out/clip.mp4",
      title: "测试视频",
      caption: "预览",
    });
    assert.equal(file.kind, "video");
    assert.equal(file.mime, "video/mp4");
    assert.equal(file.path, "out/clip.mp4");
    assert.equal(file.title, "测试视频");
    assert.match(file.url, /^\/api\/ai\/workspace\/download\?/);
    assert.match(file.downloadUrl, /download=1/);
    assert.equal(file.workspaceId, "default");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("workspace artifacts reject traversal and missing files", () => {
  const root = mkdtempSync(join(tmpdir(), "artifacts-safe-"));
  try {
    assert.throws(() => workspaceArtifact({ workspaceRoot: root, path: "../secret.txt" }), /越出工作区/);
    assert.throws(() => workspaceArtifact({ workspaceRoot: root, path: "missing.png" }), /不存在/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("deliver_file emits a chat file card event", async () => {
  const root = mkdtempSync(join(tmpdir(), "artifacts-tool-"));
  try {
    writeFileSync(join(root, "result.png"), Buffer.from("fake-image"));
    const tool = createArtifactTools()[0];
    const result = await tool.execute({ path: "result.png", title: "结果图" }, { workspaceRoot: root, workspaceId: "default" });
    assert.equal(result.ok, true);
    const presentation = tool.presentResult({ path: "result.png" }, result);
    assert.equal(presentation.events[0].type, "file");
    assert.equal(presentation.events[0].file.kind, "image");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
test("historical tool results are projected into visible file cards", () => {
  const deliver = filesFromTools([
    {
      name: "deliver_file",
      result: {
        ok: true,
        file: {
          id: "file_video",
          kind: "video",
          name: "video.mp4",
          path: "demo/out/video.mp4",
          url: "/api/ai/workspace/download?path=demo%2Fout%2Fvideo.mp4&workspaceId=default",
          downloadUrl: "/api/ai/workspace/download?path=demo%2Fout%2Fvideo.mp4&workspaceId=default&download=1",
        },
      },
    },
  ]);
  assert.equal(deliver.length, 1);
  assert.equal(deliver[0].kind, "video");

  const inferred = messageFiles({
    tools: [{ name: "mv_render", result: { ok: true, mode: "preview", project: "demo", output: "out/check/sheet.jpg" } }],
  });
  assert.equal(inferred.length, 1);
  assert.equal(inferred[0].kind, "image");
  assert.match(inferred[0].url, /demo%2Fout%2Fcheck%2Fsheet.jpg/);
});
