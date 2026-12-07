/**
 * HTTP 路由适配层（harness）。
 * 通用面：health / models / config / test / vision-test / file / chat，
 * 加插件管理（list/enable/disable/install/install-from-workspace/delete）
 * 与工作区文件（list/tree/stat/read/write/delete）。
 * 专用业务路由（similar、kb）已随旧工具一并移除，备份在 scratch/backup-harness/。
 */
import { parseFileBuffer } from "../files.mjs";
import { unzipEntries } from "../core/zip.mjs";
import { runChat } from "./run-chat.mjs";
import { rebuildSessionState } from "../core/session-events.mjs";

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
  const skills = runtime.skills || null;
  const sessionStates = runtime.sessionStates || null;
  const sessionEvents = runtime.sessionEvents || null;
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
      const removed = sessionEvents.remove(sid);
      if (sessionStates) { try { sessionStates.remove(sid); } catch (_) {} }
      return json(res, 200, { ok: true, removed, sessionId: sid });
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

    if (url.pathname === "/api/ai/chat" && req.method === "POST") {
      let body;
      try {
        body = await readBody(req, 24 * 1024 * 1024);
      } catch (err) {
        const tooLarge = /请求体过大/.test(String(err?.message || err));
        return json(res, tooLarge ? 413 : 400, { ok: false, error: err.message });
      }
      res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      });
      res.flushHeaders?.();

      const abort = new AbortController();
      const onClose = () => abort.abort();
      res.once("close", onClose);
      const emit = (obj) => {
        if (!res.writableEnded && !abort.signal.aborted) {
          res.write(`data: ${JSON.stringify(obj)}\n\n`);
        }
      };
      try {
        await runChat({
          emit,
          body,
          configStore,
          provider,
          loop,
          workspace,
          plugins,
          skills,
          sessionStates,
          sessionEvents,
          signal: abort.signal,
        });
        if (!abort.signal.aborted) emit({ type: "done" });
      } catch (err) {
        console.error("[agent] chat error:", err);
        if (!abort.signal.aborted) {
          emit({ type: "error", message: String(err?.message || err).slice(0, 500) });
          emit({ type: "done" });
        }
      } finally {
        res.off("close", onClose);
        if (!res.writableEnded) res.end();
      }
      return;
    }

    return json(res, 404, { ok: false, error: "Not Found" });
  };
}
