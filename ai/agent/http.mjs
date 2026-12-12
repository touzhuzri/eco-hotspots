/**
 * HTTP 路由适配层（harness）。
 * 通用面：health / models / config / test / vision-test / file / chat，
 * 加插件管理（list/enable/disable/install/install-from-workspace/delete）
 * 与工作区文件（list/tree/stat/read/write/delete）。
 * 专用业务路由（similar、kb）已随旧工具一并移除，备份在 scratch/backup-harness/。
 */
import { createReadStream, mkdirSync, statSync, writeFileSync } from "node:fs";
import { basename, extname, join, relative } from "node:path";
import { parseFileBuffer, isAudioFile } from "../files.mjs";
import { unzipEntries } from "../core/zip.mjs";
import { runChat } from "./run-chat.mjs";
import { rebuildSessionState } from "../core/session-events.mjs";
import { mimeForFile } from "../core/artifacts.mjs";

function readBody(req, limit = 2 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    let tooLarge = false;
    req.on("data", (c) => {
      if (tooLarge) return;
      size += c.length;
      if (size > limit) {
        tooLarge = true;
        chunks.length = 0;
        reject(new Error(`请求体过大（上限 ${Math.round(limit / 1024 / 1024)}MB）`));
        req.resume();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => {
      if (tooLarge) return;
      try {
        const text = Buffer.concat(chunks).toString("utf8");
        resolve(text ? JSON.parse(text) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", (err) => {
      if (!tooLarge) reject(err);
    });
  });
}

function json(res, code, obj) {
  const text = JSON.stringify(obj);
  res.writeHead(code, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Length": Buffer.byteLength(text),
  });
  res.end(text);
}

function dispositionHeader(name, download = false) {
  const safeAscii = String(name || "download")
    .replace(/[^\x20-\x7e]/g, "_")
    .replace(/["\\]/g, "_");
  const encoded = encodeURIComponent(String(name || "download"));
  return `${download ? "attachment" : "inline"}; filename="${safeAscii}"; filename*=UTF-8''${encoded}`;
}

function byteRange(header, size) {
  const match = String(header || "").match(/^bytes=(\d*)-(\d*)$/);
  if (!match) return null;
  const [, startRaw, endRaw] = match;
  if (!startRaw && !endRaw) return null;
  let start;
  let end;
  if (!startRaw) {
    const suffix = Math.max(1, Math.min(size, Number(endRaw) || 1));
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(startRaw);
    end = endRaw ? Number(endRaw) : size - 1;
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= size || end < start) return null;
  return { start, end: Math.min(size - 1, end) };
}

function serveWorkspaceFile(req, res, info, { download = false } = {}) {
  const mime = mimeForFile(info.name);
  const rangeHeader = req.headers?.range;
  const range = rangeHeader ? byteRange(rangeHeader, info.size) : null;
  const headers = {
    "Content-Type": mime,
    "Content-Disposition": dispositionHeader(info.name, download),
    "Cache-Control": "private, max-age=0, must-revalidate",
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
    "Last-Modified": new Date(info.mtimeMs).toUTCString(),
  };
  if (rangeHeader && !range) {
    res.writeHead(416, { ...headers, "Content-Range": `bytes */${info.size}` });
    res.end();
    return;
  }
  if (range) {
    headers["Content-Range"] = `bytes ${range.start}-${range.end}/${info.size}`;
    headers["Content-Length"] = range.end - range.start + 1;
    res.writeHead(206, headers);
  } else {
    headers["Content-Length"] = info.size;
    res.writeHead(200, headers);
  }
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  const stream = createReadStream(info.abs, range ? { start: range.start, end: range.end } : undefined);
  stream.on("error", () => {
    if (!res.headersSent) res.writeHead(500);
    res.destroy();
  });
  res.on("close", () => stream.destroy());
  stream.pipe(res);
}
function decodeBase64File(res, body, maxBytes = 16 * 1024 * 1024, tooLargeMessage) {
  const data = String(body?.data || "");
  if (!data) {
    json(res, 400, { ok: false, error: "缺少文件内容" });
    return null;
  }
  let buf;
  try {
    buf = Buffer.from(data, "base64");
  } catch (_) {
    json(res, 400, { ok: false, error: "文件内容不是有效的 base64" });
    return null;
  }
  if (!buf.length) {
    json(res, 400, { ok: false, error: "文件是空的" });
    return null;
  }
  if (buf.length > maxBytes) {
    json(res, 413, { ok: false, error: tooLargeMessage });
    return null;
  }
  return buf;
}

export function createRequestHandler(runtime) {
  const { configStore, provider, workspace, loop } = runtime;
  const plugins = runtime.plugins || runtime.pluginManager || null;
  const jobs = runtime.jobs || null;
  const skills = runtime.skills || null;
  const sessionStates = runtime.sessionStates || null;
  const sessionEvents = runtime.sessionEvents || null;
  const streamJobEvents = (res, jobId, afterSeq = 0) => {
    if (!jobs) {
      res.writeHead(503, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: false, error: "任务队列未装配" }));
      return;
    }
    const initial = jobs.get(jobId);
    if (!initial) {
      res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: false, error: "任务不存在" }));
      return;
    }
    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
    res.flushHeaders?.();
    let closed = false;
    let unsubscribe = () => {};
    let heartbeat = null;
    const send = (event) => {
      if (closed || res.writableEnded) return;
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    };
    const finish = () => {
      if (closed) return;
      closed = true;
      clearInterval(heartbeat);
      unsubscribe();
      if (!res.writableEnded) res.end();
    };
    const handle = (event) => {
      send(event);
      if (event?.type === "done") finish();
      if (event?.type === "job_state" && event?.job?.status === "waiting_user") finish();
    };
    const backlog = jobs.events(jobId, { afterSeq });
    for (const event of backlog?.events || []) handle(event);
    if (closed) return;
    const latest = jobs.get(jobId);
    if (latest?.status === "completed" || latest?.status === "failed" || latest?.status === "cancelled" || latest?.status === "waiting_user") {
      if (!backlog?.events?.some((event) => event.type === "done")) send({ type: "done", job: latest });
      finish();
      return;
    }
    unsubscribe = jobs.subscribe(jobId, handle);
    heartbeat = setInterval(() => {
      if (!closed && !res.writableEnded) res.write(": heartbeat\n\n");
    }, 15000);
    heartbeat.unref?.();
    res.once("close", () => {
      closed = true;
      clearInterval(heartbeat);
      unsubscribe();
    });
  };

  // 请求级工作区作用域：按 workspaceId 解析项目根（查不到回退服务根）
  const wsRootFor = (id) => (id && typeof workspace.projectRootForId === "function" ? workspace.projectRootForId(String(id)) : null);
  const wsOptsFor = (id) => {
    const root = wsRootFor(id);
    return root ? { root } : {};
  };

  return async function handleRequest(req, res) {
    const url = new URL(req.url || "/", "http://localhost");

    if (url.pathname === "/api/ai/health") {
      return json(res, 200, {
        ok: true,
        service: "harness",
        provider: configStore.provider,
        model: configStore.model,
        hasKey: !!configStore.apiKey,
        maxToolRounds: runtime.maxToolRounds,
        maxAutoContinue: runtime.maxAutoContinue ?? null,
        maxRepeatedToolCalls: runtime.maxRepeatedToolCalls ?? null,
        warnRepeatedToolCalls: runtime.warnRepeatedToolCalls ?? null,
        sessionSoftModelCalls: runtime.sessionSoftModelCalls ?? null,
        sessionHardModelCalls: runtime.sessionHardModelCalls ?? null,
        sessionSoftToolCalls: runtime.sessionSoftToolCalls ?? null,
        sessionHardToolCalls: runtime.sessionHardToolCalls ?? null,
        maxJobContinuations: runtime.maxJobContinuations ?? null,
        maxJobModelCalls: runtime.maxJobModelCalls ?? null,
        maxJobNoProgress: runtime.maxJobNoProgress ?? null,
        jobContinuationDelayMs: runtime.jobContinuationDelayMs ?? null,
        contextBudget: runtime.contextBudget ?? null,
        contextRecentMessages: runtime.contextRecentMessages ?? null,
        permissionPreset: runtime.permissionPreset,
        workspace: { root: workspace.root, project: workspace.currentProject() },
        plugins: plugins ? plugins.summary() : null,
        skills: skills ? skills.summary(workspace.currentProject()?.root || workspace.root) : null,
        tools: runtime.registry.getAll().map((tool) => ({
          name: tool.name,
          kind: tool.kind,
          permission: tool.permission,
          environment: tool.environment,
        })),
        vision: configStore.visionConfig().model,
        visionReady: configStore.visionReady(),
        visionCustom: !!process.env.AI_VISION_MODEL,
      });
    }

    if (url.pathname === "/api/ai/models" && req.method === "GET") {
      if (!configStore.apiKey || !configStore.baseURL) {
        return json(res, 400, { ok: false, error: "还没有配置 API Key" });
      }
      try {
        return json(res, 200, await provider.listModels());
      } catch (err) {
        return json(res, 200, {
          ok: false,
          error: String(err?.message || err).slice(0, 300),
        });
      }
    }

    if (url.pathname === "/api/ai/config" && req.method === "GET") {
      return json(res, 200, configStore.publicConfig());
    }

    if (url.pathname === "/api/ai/config" && req.method === "POST") {
      try {
        const body = await readBody(req);
        return json(res, 200, { ok: true, config: configStore.saveConfig(body) });
      } catch (err) {
        return json(res, 400, { ok: false, error: err.message });
      }
    }

    if (url.pathname === "/api/ai/test" && req.method === "POST") {
      if (!configStore.apiKey) {
        return json(res, 400, { ok: false, error: "还没有配置 API Key" });
      }
      const start = Date.now();
      try {
        const text = await provider.complete([{ role: "user", content: "只回复：OK" }]);
        return json(res, 200, {
          ok: true,
          latencyMs: Date.now() - start,
          model: configStore.model,
          sample: String(text).slice(0, 80),
        });
      } catch (err) {
        return json(res, 502, {
          ok: false,
          error: String(err?.message || err).slice(0, 500),
        });
      }
    }

    if (url.pathname === "/api/ai/vision-test" && req.method === "POST") {
      let body;
      try {
        body = await readBody(req, 12 * 1024 * 1024);
      } catch (err) {
        return json(res, 413, { ok: false, error: err.message });
      }
      const dataUrl = String(body?.dataUrl || "");
      if (!/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(dataUrl)) {
        return json(res, 400, {
          ok: false,
          error: "需要 dataUrl（data:image/png|jpeg|webp|gif;base64,...）",
        });
      }
      const vc = configStore.visionConfig();
      if (!vc.apiKey || !vc.baseURL || !vc.model) {
        return json(res, 400, { ok: false, error: "视觉模型未配置" });
      }
      try {
        return json(res, 200, await provider.testVision(dataUrl));
      } catch (err) {
        return json(res, 200, {
          ok: false,
          model: vc.model,
          error: String(err?.message || err).slice(0, 300),
        });
      }
    }

    if (url.pathname === "/api/ai/file" && req.method === "POST") {
      let body;
      try {
        body = await readBody(req, 64 * 1024 * 1024);
      } catch (err) {
        return json(res, 413, { ok: false, error: err.message });
      }
      const name = String(body?.name || "file").slice(0, 200);
      const buf = decodeBase64File(
        res,
        body,
        48 * 1024 * 1024,
        "文件超过 48MB，请先压缩或截取需要阅读的部分。"
      );
      if (!buf) return;
      if (isAudioFile(name, body?.type)) {
        try {
          const options = wsOptsFor(body?.workspaceId);
          const directory = workspace.resolveInside("uploads/audio", options);
          if (!directory.ok) return json(res, 400, { ok: false, error: directory.error });
          mkdirSync(directory.abs, { recursive: true });
          const extension = extname(name).toLowerCase() || ".audio";
          const stem = String(name).slice(0, Math.max(1, name.length - extension.length)).replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "voice";
          const storedName = `${stem}-${Date.now()}${extension}`;
          const absolute = join(directory.abs, storedName);
          writeFileSync(absolute, buf);
          const relativePath = relative(directory.root, absolute).replace(/\\/g, "/");
          return json(res, 200, {
          ok: true,
          kind: "audio",
          name,
          type: String(body?.type || "audio/*"),
          path: relativePath,
          bytes: buf.length,
          note: "语音/音频已保存到工作区，可用于 Claude MV 的 audioPath。",
          });
        } catch (error) {
          return json(res, 500, { ok: false, error: `语音文件保存失败：${String(error?.message || error).slice(0, 240)}` });
        }
      }
      const result = parseFileBuffer(name, body?.type, buf);
      console.log(`[agent] file ${name} -> ${result.ok ? `${result.chars} chars` : result.error}`);
      return json(res, 200, result);
    }

    // ── Claude Code 兼容技能 ───────────────────────────────
    if (url.pathname === "/api/ai/skills" && req.method === "GET") {
      if (!skills) return json(res, 503, { ok: false, error: "技能兼容层未装配" });
      const root = workspace.currentProject()?.root || workspace.root;
      const list = skills.discover(root);
      return json(res, 200, { ok: true, workspace: root, skills: list, summary: skills.summary(root) });
    }

    // ── 插件管理 ──────────────────────────────────────────
    if (url.pathname === "/api/ai/plugins" && req.method === "GET") {
      if (!plugins) return json(res, 503, { ok: false, error: "插件管理器未装配" });
      return json(res, 200, { ok: true, plugins: plugins.inventory(), summary: plugins.summary() });
    }

    if (url.pathname === "/api/ai/plugins/enable" && req.method === "POST") {
      if (!plugins) return json(res, 503, { ok: false, error: "插件管理器未装配" });
      try {
        const body = await readBody(req);
        const plugin = await plugins.setEnabled(String(body?.id || ""), true);
        return json(res, 200, { ok: true, plugin, plugins: plugins.inventory(), summary: plugins.summary() });
      } catch (err) {
        return json(res, 400, { ok: false, error: String(err?.message || err).slice(0, 300) });
      }
    }

    if (url.pathname === "/api/ai/plugins/disable" && req.method === "POST") {
      if (!plugins) return json(res, 503, { ok: false, error: "插件管理器未装配" });
      try {
        const body = await readBody(req);
        const plugin = await plugins.setEnabled(String(body?.id || ""), false);
        return json(res, 200, { ok: true, plugin, plugins: plugins.inventory(), summary: plugins.summary() });
      } catch (err) {
        return json(res, 400, { ok: false, error: String(err?.message || err).slice(0, 300) });
      }
    }

    if (url.pathname === "/api/ai/plugins/install" && req.method === "POST") {
      if (!plugins) return json(res, 503, { ok: false, error: "插件管理器未装配" });
      try {
        const body = await readBody(req, 4 * 1024 * 1024);
        const result = await plugins.install(body || {});
        return json(res, 200, { ok: true, ...result, plugins: plugins.inventory(), summary: plugins.summary() });
      } catch (err) {
        return json(res, 400, { ok: false, error: String(err?.message || err).slice(0, 300) });
      }
    }

    if (url.pathname === "/api/ai/plugins/install-zip" && req.method === "POST") {
      if (!plugins) return json(res, 503, { ok: false, error: "插件管理器未装配" });
      try {
        const body = await readBody(req, 8 * 1024 * 1024);
        const dataB64 = String(body?.data || body?.dataBase64 || "");
        if (!dataB64) throw new Error("缺少 zip 文件内容（base64）");
        const buf = Buffer.from(dataB64, "base64");
        if (!buf.length) throw new Error("zip 文件是空的");
        const entries = unzipEntries(buf);
        const result = await plugins.installFromZip(entries, {
          enable: body?.enable !== false,
          idOverride: body?.id || null,
        });
        return json(res, 200, { ok: true, ...result, plugins: plugins.inventory(), summary: plugins.summary() });
      } catch (err) {
        return json(res, 400, { ok: false, error: String(err?.message || err).slice(0, 300) });
      }
    }

    if (url.pathname === "/api/ai/plugins/install-from-workspace" && req.method === "POST") {
      if (!plugins) return json(res, 503, { ok: false, error: "插件管理器未装配" });
      try {
        const body = await readBody(req);
        const result = await plugins.installFromWorkspace(String(body?.path || ""), {
          enable: body?.enable !== false,
        });
        return json(res, 200, { ok: true, ...result, plugins: plugins.inventory(), summary: plugins.summary() });
      } catch (err) {
        return json(res, 400, { ok: false, error: String(err?.message || err).slice(0, 300) });
      }
    }

    if (url.pathname.startsWith("/api/ai/plugins/") && req.method === "DELETE") {
      if (!plugins) return json(res, 503, { ok: false, error: "插件管理器未装配" });
      try {
        const id = decodeURIComponent(url.pathname.slice("/api/ai/plugins/".length));
        const result = await plugins.remove(id);
        return json(res, 200, { ok: true, ...result, plugins: plugins.inventory(), summary: plugins.summary() });
      } catch (err) {
        return json(res, 400, { ok: false, error: String(err?.message || err).slice(0, 300) });
      }
    }

    // ── 工作区项目（多项目切换；默认沙箱 + 可添加本机文件夹）──
    if (url.pathname === "/api/ai/workspace/projects" && req.method === "GET") {
      return json(res, 200, workspace.listProjects());
    }
    if (url.pathname === "/api/ai/workspace/projects" && req.method === "POST") {
      try {
        const body = await readBody(req);
        const r = workspace.addProject({ root: String(body?.root || ""), name: body?.name ? String(body.name) : undefined });
        return r.ok
          ? json(res, 200, { ok: true, project: r.project, reused: !!r.reused, projects: workspace.listProjects().projects, activeProjectId: workspace.listProjects().activeProjectId })
          : json(res, 400, { ok: false, error: r.error });
      } catch (err) {
        return json(res, 400, { ok: false, error: String(err?.message || err).slice(0, 300) });
      }
    }
    if (url.pathname === "/api/ai/workspace/projects/switch" && req.method === "POST") {
      try {
        const body = await readBody(req);
        const r = workspace.switchProject(String(body?.id || ""));
        return r.ok
          ? json(res, 200, { ok: true, project: r.project, projects: workspace.listProjects().projects, activeProjectId: workspace.listProjects().activeProjectId })
          : json(res, 400, { ok: false, error: r.error });
      } catch (err) {
        return json(res, 400, { ok: false, error: String(err?.message || err).slice(0, 300) });
      }
    }
    if (url.pathname.startsWith("/api/ai/workspace/projects/") && req.method === "DELETE") {
      try {
        const id = decodeURIComponent(url.pathname.slice("/api/ai/workspace/projects/".length));
        const r = workspace.removeProject(id);
        return r.ok
          ? json(res, 200, { ok: true, removed: r.removed, projects: workspace.listProjects().projects, activeProjectId: workspace.listProjects().activeProjectId })
          : json(res, 400, { ok: false, error: r.error });
      } catch (err) {
        return json(res, 400, { ok: false, error: String(err?.message || err).slice(0, 300) });
      }
    }

    // ── 工作区文件（可带 ?workspaceId=；不带时用服务的活动项目根，与旧抽屉行为一致）──
    const wsPath = url.searchParams.get("path") || "";
    const wsOpts = wsOptsFor(url.searchParams.get("workspaceId") || "");
    const wsReply = (result) =>
      result?.ok ? json(res, 200, result) : json(res, 400, { ok: false, error: result?.error || "工作区操作失败" });

    if (url.pathname === "/api/ai/workspace/tree" && req.method === "GET") {
      return wsReply(workspace.tree(wsPath, wsOpts));
    }

    if (url.pathname === "/api/ai/workspace/stat" && req.method === "GET") {
      return wsReply(workspace.stat(wsPath, wsOpts));
    }

if (url.pathname === "/api/ai/workspace/download" && (req.method === "GET" || req.method === "HEAD")) {
      const info = workspace.fileInfo(wsPath, wsOpts);
      if (!info?.ok) return json(res, 404, { ok: false, error: info?.error || "文件不存在" });
      return serveWorkspaceFile(req, res, info, { download: url.searchParams.get("download") === "1" });
    }
    if (url.pathname === "/api/ai/workspace/read" && req.method === "GET") {
      return wsReply(workspace.read(wsPath, wsOpts));
    }

    if (url.pathname === "/api/ai/workspace/write" && req.method === "POST") {
      try {
        const body = await readBody(req);
        return wsReply(workspace.write(String(body?.path || ""), String(body?.content ?? ""), wsOptsFor(body?.workspaceId)));
      } catch (err) {
        return json(res, 400, { ok: false, error: String(err?.message || err).slice(0, 300) });
      }
    }

    if (url.pathname === "/api/ai/workspace/upload" && req.method === "POST") {
      try {
        const body = await readBody(req, 32 * 1024 * 1024);
        return wsReply(
          workspace.uploadFiles(String(body?.path || ""), Array.isArray(body?.files) ? body.files : [], wsOptsFor(body?.workspaceId))
        );
      } catch (err) {
        return json(res, 400, { ok: false, error: String(err?.message || err).slice(0, 300) });
      }
    }

    if (url.pathname === "/api/ai/workspace" && req.method === "GET") {
      return wsReply(workspace.list(wsPath, wsOpts));
    }

    if (url.pathname === "/api/ai/workspace" && req.method === "DELETE") {
      return wsReply(workspace.remove(wsPath, url.searchParams.get("workspaceId") ? wsOpts : {}));
    }

    // ── P1 会话事件：列表 / 重建 / 删除清理 ─────────────────
    if (url.pathname === "/api/ai/session-events" && req.method === "GET") {
      if (!sessionEvents) return json(res, 503, { ok: false, error: "事件日志未装配" });
      const sid = url.searchParams.get("sessionId") || "";
      if (!sid) return json(res, 400, { ok: false, error: "缺少 sessionId" });
      const afterSeq = Number(url.searchParams.get("afterSeq") || 0);
      const limit = Number(url.searchParams.get("limit") || 500);
      return json(res, 200, { ok: true, ...sessionEvents.list(sid, { afterSeq, limit }) });
    }

    if (url.pathname === "/api/ai/session-events/rebuild" && req.method === "GET") {
      if (!sessionEvents) return json(res, 503, { ok: false, error: "事件日志未装配" });
      const sid = url.searchParams.get("sessionId") || "";
      if (!sid) return json(res, 400, { ok: false, error: "缺少 sessionId" });
      const listed = sessionEvents.list(sid, { limit: 2000 });
      return json(res, 200, { ok: true, sessionId: sid, rebuilt: rebuildSessionState(listed.events), total: listed.total });
    }

    if (url.pathname === "/api/ai/session-events" && req.method === "DELETE") {
      if (!sessionEvents) return json(res, 503, { ok: false, error: "事件日志未装配" });
      const sid = url.searchParams.get("sessionId") || "";
      if (!sid) return json(res, 400, { ok: false, error: "缺少 sessionId" });
      const canceledJobs = [];
      if (jobs) {
        for (const job of jobs.list({ sessionId: sid, activeOnly: true })) {
          jobs.cancel(job.id);
          canceledJobs.push(job.id);
        }
      }
      const removedState = sessionStates ? sessionStates.remove(sid) : null;
      const partitionId = String(removedState?.workspacePartition?.id || "");
      let workspaceCleanup = null;
      if (workspace && /^[a-zA-Z0-9._-]+$/.test(partitionId)) {
        workspaceCleanup = workspace.remove(`.agent-sessions/${partitionId}`, wsOptsFor(url.searchParams.get("workspaceId") || ""));
      }
      const removed = sessionEvents.remove(sid);
      return json(res, 200, { ok: true, removed, sessionId: sid, canceledJobs, workspaceCleanup });
    }

    // ── 化学工作台（与 workspace 解耦）─────────────────────
    if (url.pathname === "/api/ai/chem/analyze" && req.method === "POST") {
      if (!runtime.chem) return json(res, 503, { ok: false, error: "化学服务未装配" });
      try {
        const body = await readBody(req);
        const r = await runtime.chem.analyzeSmiles(body?.smiles);
        if (!r) return json(res, 400, { ok: false, error: `SMILES 解析失败：${String(body?.smiles || "").slice(0, 80)}` });
        return json(res, 200, { ok: true, ...r });
      } catch (err) {
        return json(res, 400, { ok: false, error: String(err?.message || err).slice(0, 300) });
      }
    }
    if (url.pathname === "/api/ai/chem/similar" && req.method === "POST") {
      if (!runtime.chem) return json(res, 503, { ok: false, error: "化学服务未装配" });
      try {
        const body = await readBody(req);
        const limit = Math.min(50, Math.max(1, Number(body?.limit) || 20));
        const minSimilarity = Math.min(1, Math.max(0, Number(body?.min_similarity ?? body?.minSimilarity) || 0));
        const mode = ["similar", "substructure", "expanded"].includes(body?.mode) ? body.mode : "similar";
        const expandSeeds = Math.min(5, Math.max(1, Number(body?.expand_seeds ?? body?.expandSeeds) || 4));
        const smilesInput = body?.smiles ? String(body.smiles) : "";
        let r;
        if (mode === "substructure") {
          if (!body?.smarts && !body?.smiles) return json(res, 400, { ok: false, error: "substructure 模式需要 smiles 或 smarts" });
          r = await runtime.chem.substructureSearch({
            smarts: body?.smarts || null,
            smiles: body?.smiles || null,
            limit,
          });
        } else if (body?.inchikey) {
          r = await runtime.chem.similarByInchiKey(body.inchikey, { limit, minSimilarity, mode, expandSeeds });
        } else if (smilesInput) {
          r = mode === "expanded"
            ? await runtime.chem.expandedBySmiles(smilesInput, { limit, minSimilarity, expandSeeds })
            : await runtime.chem.similarBySmiles(smilesInput, { limit, minSimilarity });
        } else {
          return json(res, 400, { ok: false, error: "请提供 smiles 或 inchikey" });
        }
        if (!r.ok) return json(res, 400, { ok: false, error: r.error });
        const dois = [...new Set((r.results || []).map((x) => x.doi).filter(Boolean))].slice(0, 24);
        let papers = [];
        if (body?.include_papers !== false && body?.includePapers !== false) {
          const pr = await runtime.chem.papersForMolecules(r.results || []);
          papers = pr.papers || [];
        }
        return json(res, 200, { ok: true, ...r, mode, papers, dois });
      } catch (err) {
        return json(res, 400, { ok: false, error: String(err?.message || err).slice(0, 300) });
      }
    }
    if (url.pathname === "/api/ai/chem/search" && req.method === "GET") {
      if (!runtime.chem) return json(res, 503, { ok: false, error: "化学服务未装配" });
      const name = url.searchParams.get("name") || "";
      const formula = url.searchParams.get("formula") || "";
      const classesRaw = url.searchParams.get("classes") || "";
      const classes = classesRaw ? classesRaw.split(",").map((s) => s.trim()).filter(Boolean) : [];
      const family = url.searchParams.get("family") || "";
      // 空值/非数值参数视为未给出（null），否则 mass_min= 会被 Number("") 转成 0，
      // 被 searchLibrary 当成真实筛选条件而误触发全库扫描。
      const num = (k) => {
        const raw = url.searchParams.get(k);
        if (raw == null || raw.trim() === "") return null;
        const n = Number(raw);
        return Number.isFinite(n) ? n : null;
      };
      const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") || 20)));
      const offset = Math.max(0, Math.floor(Number(url.searchParams.get("offset") || 0)));
      return json(res, 200, { ok: true, ...runtime.chem.searchLibrary({ name, formula, classes, family, mass_min: num("mass_min"), mass_max: num("mass_max"), xlogp_min: num("xlogp_min"), xlogp_max: num("xlogp_max"), limit, offset }) });
    }
    if (url.pathname === "/api/ai/chem/lookup" && req.method === "GET") {
      if (!runtime.chem) return json(res, 503, { ok: false, error: "化学服务未装配" });
      const r = runtime.chem.lookupMolecule(url.searchParams.get("inchikey") || "");
      return r.ok ? json(res, 200, { ok: true, ...r }) : json(res, 400, { ok: false, error: r.error, code: r.code });
    }
    if (url.pathname === "/api/ai/chem/substructure" && req.method === "POST") {
      if (!runtime.chem) return json(res, 503, { ok: false, error: "化学服务未装配" });
      try {
        const body = await readBody(req);
        const r = await runtime.chem.substructureSearch({
          smarts: body?.smarts || null,
          smiles: body?.smiles || null,
          limit: body?.limit,
          offset: body?.offset,
          maxScan: body?.max_scan ?? body?.maxScan,
          exactTotal: body?.exact_total === true || body?.exactTotal === true,
        });
        return r.ok ? json(res, 200, { ok: true, ...r }) : json(res, 400, { ok: false, error: r.error, code: r.code });
      } catch (err) {
        return json(res, 400, { ok: false, error: String(err?.message || err).slice(0, 300) });
      }
    }
    if (url.pathname === "/api/ai/chem/spectrum/analyze" && req.method === "POST") {
      if (!runtime.spectrum) return json(res, 503, { ok: false, error: "光谱服务未装配" });
      try {
        const body = await readBody(req, 4 * 1024 * 1024);
        const r = runtime.spectrum.analyze(body || {});
        if (!r.ok) return json(res, 400, { ok: false, error: r.error, code: r.code });
        return json(res, 200, r);
      } catch (err) {
        return json(res, 400, { ok: false, error: String(err?.message || err).slice(0, 300) });
      }
    }
    if (url.pathname === "/api/ai/chem/papers" && req.method === "POST") {
      if (!runtime.chem) return json(res, 503, { ok: false, error: "化学服务未装配" });
      try {
        const body = await readBody(req);
        let dois = [];
        if (body?.doi) dois = [body.doi];
        else if (Array.isArray(body?.inchikeys)) {
          dois = body.inchikeys.map((k) => runtime.chem.getMetaSync(String(k).trim().toUpperCase())?.doi).filter(Boolean);
        }
        const papers = [];
        for (const d of [...new Set(dois)].slice(0, 12)) {
          const r = await runtime.chem.paperFor(d);
          if (r.paper) papers.push(r.paper);
        }
        return json(res, 200, { ok: true, papers, count: papers.length });
      } catch (err) {
        return json(res, 400, { ok: false, error: String(err?.message || err).slice(0, 300) });
      }
    }

    if (url.pathname === "/api/ai/jobs" && req.method === "GET") {
      if (!jobs) return json(res, 503, { ok: false, error: "任务队列未装配" });
      const sessionId = url.searchParams.get("sessionId") || "";
      const activeOnly = url.searchParams.get("all") !== "1";
      return json(res, 200, { ok: true, jobs: jobs.list({ sessionId: sessionId || null, activeOnly }) });
    }

    const jobMatch = url.pathname.match(/^\/api\/ai\/jobs\/([^/]+)(?:\/(events|resume|cancel))?$/);
    if (jobMatch) {
      if (!jobs) return json(res, 503, { ok: false, error: "任务队列未装配" });
      const jobId = decodeURIComponent(jobMatch[1]);
      const action = jobMatch[2] || "";
      if (!action && req.method === "GET") {
        const job = jobs.get(jobId);
        return job ? json(res, 200, { ok: true, job }) : json(res, 404, { ok: false, error: "任务不存在" });
      }
      if (action === "events" && req.method === "GET") {
        const after = Number(url.searchParams.get("after") || url.searchParams.get("afterSeq") || 0);
        return streamJobEvents(res, jobId, after);
      }
      if (action === "cancel" && req.method === "POST") {
        const result = jobs.cancel(jobId);
        return json(res, result.ok ? 200 : 404, result);
      }
      if (action === "resume" && req.method === "POST") {
        let body = {};
        try { body = await readBody(req); } catch (_) {}
        const result = jobs.resume(jobId, { input: body?.input || "", resetAttempts: body?.resetAttempts === true });
        return json(res, result.ok ? 200 : 400, result);
      }
      return json(res, 405, { ok: false, error: "不支持的任务操作" });
    }
    if (url.pathname === "/api/ai/chat" && req.method === "POST") {
      if (!jobs) return json(res, 503, { ok: false, error: "任务队列未装配" });
      let body;
      try {
        body = await readBody(req, 24 * 1024 * 1024);
      } catch (err) {
        const tooLarge = /请求体过大/.test(String(err?.message || err));
        return json(res, tooLarge ? 413 : 400, { ok: false, error: err.message });
      }
      const queued = jobs.enqueue({
        sessionId: body?.sessionId || null,
        workspaceId: body?.workspaceId || null,
        body,
      });
      return streamJobEvents(res, queued.id, 0);
    }

    return json(res, 404, { ok: false, error: "Not Found" });
  };
}
