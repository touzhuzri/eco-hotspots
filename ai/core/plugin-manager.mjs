/**
 * 插件管理器（harness）：借鉴 DSH 插件形态的本项目适配。
 *
 * DSH 原生插件是 Cordis 模块（清单 + apply(ctx) 注册贡献，loader 管理启停与
 * pluginInventory 只读投影）。这里按我们零依赖单服务的形态做等价实现：
 * - 插件目录含 harness.plugin.json 清单（id/name/version/description/entry/tools/config）
 * - 入口模块导出 activate(ctx)，ctx 提供 registerTool/log/workspace/config；
 *   也兼容直接导出 tools 数组或 activate 返回 { tools }
 * - 激活即把工具注册进同一个 ToolRegistry，停用即调用 disposer 注销
 * - 启停状态持久化到 .run/plugins.json，重启后自动恢复
 * - 内置插件扫描自 ai/plugins/（不可删），用户插件扫描自 <仓库>/plugins/（可装可删）
 */
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { defineTool } from "./tool-contract.mjs";

export const PLUGIN_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;
export const PLUGIN_LIMITS = Object.freeze({
  maxFiles: 50,
  maxFileBytes: 256 * 1024,
  maxTotalBytes: 2 * 1024 * 1024,
});

function isPlainObject(v) {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

export function assertPluginId(id) {
  const s = String(id || "").trim();
  if (!s || s.length > 64 || !PLUGIN_ID_RE.test(s) || s.includes("..")) {
    throw new Error(`插件 id 不合法：${id}（允许字母、数字、点、下划线、连字符，≤64 字符）`);
  }
  return s;
}

/** 校验安装包内相对路径：拒绝绝对路径、盘符与 .. 穿越。 */
export function assertSafeRelativePath(p) {
  const s = String(p || "").replace(/\\/g, "/").trim();
  if (!s || s.startsWith("/") || /^[a-zA-Z]:/.test(s)) {
    throw new Error(`插件文件路径不合法：${p}`);
  }
  const parts = s.split("/");
  if (parts.some((seg) => seg === ".." || seg === "")) {
    throw new Error(`插件文件路径越界：${p}`);
  }
  return parts.join("/");
}

function readJsonFile(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function normalizeManifest(raw, fallbackId, builtin) {
  const id = assertPluginId(raw?.id || raw?.name || fallbackId);
  return {
    id,
    title: String(raw?.title || raw?.name_zh || raw?.name || id),
    version: String(raw?.version || "0.1.0"),
    description: String(raw?.description || ""),
    entry: String(raw?.entry || raw?.main || "index.mjs"),
    declaredTools: Array.isArray(raw?.tools)
      ? raw.tools.filter((t) => typeof t === "string")
      : [],
    config: isPlainObject(raw?.config) ? raw.config : {},
    enabledDefault: raw?.enabled !== false,
    builtin,
  };
}

export class PluginManager {
  constructor({ registry, workspace = null, roots = [], userRoot = null, statePath = null } = {}) {
    if (!registry) throw new Error("PluginManager requires a ToolRegistry");
    this.registry = registry;
    this.workspace = workspace;
    // roots: [{ dir, builtin }]
    this.roots = roots.map((r) =>
      typeof r === "string" ? { dir: resolve(r), builtin: false } : { dir: resolve(r.dir), builtin: !!r.builtin }
    );
    this.userRoot = resolve(userRoot || this.roots.find((r) => !r.builtin)?.dir || this.roots[0]?.dir);
    this.statePath = statePath ? resolve(statePath) : null;
    this.records = new Map();
    this.state = { enabled: {}, config: {} };
    this._loadState();
  }

  _loadState() {
    if (!this.statePath || !existsSync(this.statePath)) return;
    try {
      const raw = readJsonFile(this.statePath);
      if (isPlainObject(raw?.enabled)) this.state.enabled = raw.enabled;
      if (isPlainObject(raw?.config)) this.state.config = raw.config;
    } catch (err) {
      console.warn(`[plugins] 状态文件读取失败，按默认启停处理：${err?.message || err}`);
    }
  }

  _saveState() {
    if (!this.statePath) return;
    try {
      mkdirSync(dirname(this.statePath), { recursive: true });
      writeFileSync(this.statePath, JSON.stringify(this.state, null, 2) + "\n", "utf8");
    } catch (err) {
      console.warn(`[plugins] 状态文件写入失败：${err?.message || err}`);
    }
  }

  _publicRecord(rec) {
    return {
      id: rec.id,
      name: rec.title,
      version: rec.version,
      description: rec.description,
      enabled: rec.enabled,
      phase: rec.phase,
      error: rec.error || null,
      tools: [...rec.tools],
      declaredTools: [...rec.declaredTools],
      builtin: rec.builtin,
      deletable: !rec.builtin,
    };
  }

  /** 只读盘点：每次调用重新扫描目录，与 DSH pluginInventory/list 同为即时快照。 */
  inventory() {
    this.scan();
    return [...this.records.values()].map((rec) => this._publicRecord(rec));
  }

  summary() {
    const all = [...this.records.values()];
    return {
      total: all.length,
      enabled: all.filter((r) => r.phase === "active").length,
      active: all.filter((r) => r.phase === "active").map((r) => r.id),
    };
  }

  get(id) {
    return this.records.get(String(id));
  }

  scan() {
    const next = new Map();
    for (const root of this.roots) {
      if (!existsSync(root.dir)) continue;
      let dirs = [];
      try {
        dirs = readdirSync(root.dir, { withFileTypes: true }).filter((d) => d.isDirectory());
      } catch (_) {
        continue;
      }
      for (const d of dirs) {
        const dir = join(root.dir, d.name);
        const manifestPath = join(dir, "harness.plugin.json");
        const pkgPath = join(dir, "package.json");
        let rec = null;
        try {
          if (existsSync(manifestPath)) {
            const m = normalizeManifest(readJsonFile(manifestPath), d.name, root.builtin);
            rec = { ...m, dir, phase: "pending", error: null, tools: [], dispose: null, enabled: m.enabledDefault };
          } else if (existsSync(pkgPath)) {
            const pkg = readJsonFile(pkgPath);
            const harness = isPlainObject(pkg.harness) ? pkg.harness : {};
            const m = normalizeManifest(
              { ...harness, id: harness.id || pkg.name, version: pkg.version, description: pkg.description, entry: harness.entry || pkg.main },
              d.name,
              root.builtin
            );
            rec = { ...m, dir, phase: "pending", error: null, tools: [], dispose: null, enabled: m.enabledDefault };
          }
        } catch (err) {
          rec = {
            id: d.name,
            title: d.name,
            version: "0.1.0",
            description: "",
            entry: "index.mjs",
            declaredTools: [],
            config: {},
            enabledDefault: false,
            builtin: root.builtin,
            dir,
            phase: "failed",
            error: String(err?.message || err).slice(0, 300),
            tools: [],
            dispose: null,
            enabled: false,
          };
        }
        if (!rec) continue;
        // 保留已加载插件的运行态（重新扫描不重启已加载插件，启停/失败状态不漂移）
        const prev = this.records.get(rec.id);
        if (prev && prev.dir === rec.dir) {
          rec.phase = prev.phase;
          rec.tools = prev.tools;
          rec.dispose = prev.dispose;
          rec.enabled = prev.enabled;
          rec.error = prev.error;
        }
        if (!next.has(rec.id)) next.set(rec.id, rec);
      }
    }
    this.records = next;
    return this.inventorySnapshot();
  }

  inventorySnapshot() {
    return [...this.records.values()].map((rec) => this._publicRecord(rec));
  }

  async _activateRecord(rec) {
    if (rec.phase === "active") return rec;
    rec.phase = "loading";
    rec.error = null;
    const collected = [];
    try {
      const entryAbs = join(rec.dir, rec.entry);
      if (!existsSync(entryAbs)) throw new Error(`入口文件不存在：${rec.entry}`);
      const mod = await import(pathToFileURL(entryAbs).href + `?t=${Date.now()}`);
      const ctx = {
        plugin: { id: rec.id, name: rec.title, version: rec.version, dir: rec.dir },
        config: { ...rec.config, ...(this.state.config[rec.id] || {}) },
        workspace: this.workspace,
        registerTool(def) {
          collected.push(def);
          return () => {
            const i = collected.indexOf(def);
            if (i >= 0) collected.splice(i, 1);
          };
        },
        log: (...args) => console.log(`[plugin:${rec.id}]`, ...args),
      };
      const activateFn =
        mod.activate ||
        mod.default?.activate ||
        (typeof mod.default === "function" ? mod.default : null);
      let out = null;
      if (activateFn) out = await activateFn(ctx);
      if (Array.isArray(out)) collected.push(...out);
      else if (Array.isArray(out?.tools)) collected.push(...out.tools);
      if (Array.isArray(mod.tools)) collected.push(...mod.tools);
      if (Array.isArray(mod.default?.tools)) collected.push(...mod.default.tools);

      const defined = collected.map((t) => (t?.__tinselTool ? t : defineTool(t)));
      const seen = new Set();
      for (const tool of defined) {
        if (seen.has(tool.name)) throw new Error(`插件内工具重名：${tool.name}`);
        seen.add(tool.name);
        if (this.registry.has(tool.name)) throw new Error(`工具名与已注册工具冲突：${tool.name}`);
      }
      rec.dispose = this.registry.include(defined);
      rec.tools = defined.map((t) => t.name);
      rec.phase = "active";
      rec.enabled = true;
      rec.error = null;
      console.log(`[plugins] 已启用 ${rec.id}（工具：${rec.tools.join(",") || "无"}）`);
    } catch (err) {
      rec.phase = "failed";
      rec.enabled = false;
      rec.tools = [];
      rec.dispose = null;
      rec.error = String(err?.message || err).slice(0, 300);
      console.warn(`[plugins] 插件 ${rec.id} 激活失败：${rec.error}`);
    }
    return rec;
  }

  _disableRecord(rec) {
    try {
      rec.dispose?.();
    } catch (_) {}
    rec.dispose = null;
    rec.tools = [];
    rec.phase = "disabled";
    rec.enabled = false;
    rec.error = null;
    return rec;
  }

  async loadEnabled() {
    this.scan();
    for (const rec of this.records.values()) {
      const desired = this.state.enabled[rec.id] ?? rec.enabledDefault;
      if (desired) await this._activateRecord(rec);
      else { rec.phase = "disabled"; rec.enabled = false; }
    }
    return this.inventorySnapshot();
  }

  async setEnabled(id, enabled) {
    this.scan();
    const rec = this.get(id);
    if (!rec) throw new Error(`插件不存在：${id}`);
    if (enabled) {
      await this._activateRecord(rec);
      this.state.enabled[rec.id] = rec.phase === "active" ? true : false;
    } else {
      this._disableRecord(rec);
      this.state.enabled[rec.id] = false;
    }
    this._saveState();
    if (enabled && rec.phase !== "active") {
      throw new Error(`插件 ${rec.id} 启用失败：${rec.error || "未知错误"}`);
    }
    return this._publicRecord(rec);
  }

  _writeBundle(id, manifestRaw, files) {
    const idSafe = assertPluginId(id);
    if (!isPlainObject(files)) throw new Error("安装包缺少 files（相对路径 → 文本内容）");
    const names = Object.keys(files);
    if (!names.length) throw new Error("安装包是空的：至少需要入口文件");
    if (names.length > PLUGIN_LIMITS.maxFiles) {
      throw new Error(`插件文件过多（${names.length} > ${PLUGIN_LIMITS.maxFiles}）`);
    }
    let total = 0;
    const prepared = names.map((name) => {
      const rel = assertSafeRelativePath(name);
      const content = String(files[name] ?? "");
      const bytes = Buffer.byteLength(content, "utf8");
      if (bytes > PLUGIN_LIMITS.maxFileBytes) {
        throw new Error(`插件文件过大：${rel}（${bytes} 字节，上限 ${PLUGIN_LIMITS.maxFileBytes}）`);
      }
      total += bytes;
      return { rel, content };
    });
    if (total > PLUGIN_LIMITS.maxTotalBytes) {
      throw new Error(`插件总大小过大（${total} 字节，上限 ${PLUGIN_LIMITS.maxTotalBytes}）`);
    }
    const manifest = normalizeManifest(
      { ...manifestRaw, id: idSafe },
      idSafe,
      false
    );
    const entryRel = assertSafeRelativePath(manifest.entry);
    if (!prepared.some((f) => f.rel === entryRel)) {
      throw new Error(`安装包缺少入口文件：${manifest.entry}`);
    }
    const targetDir = join(this.userRoot, idSafe);
    const existing = this.get(idSafe);
    if (existing?.builtin) throw new Error(`内置插件不可覆盖：${idSafe}`);
    if (existing?.phase === "active") this._disableRecord(existing);
    mkdirSync(targetDir, { recursive: true });
    for (const f of prepared) {
      const abs = join(targetDir, ...f.rel.split("/"));
      mkdirSync(dirname(abs), { recursive: true });
      writeFileSync(abs, f.content, "utf8");
    }
    writeFileSync(
      join(targetDir, "harness.plugin.json"),
      JSON.stringify(
        {
          id: manifest.id,
          name: manifest.title,
          version: manifest.version,
          description: manifest.description,
          entry: manifest.entry,
          enabled: manifest.enabledDefault,
          tools: manifest.declaredTools,
          config: manifest.config,
        },
        null,
        2
      ) + "\n",
      "utf8"
    );
    return { id: idSafe, dir: targetDir, manifest };
  }

    /** 从 zip 字节安装：entries 为宽容解析后的 {name→utf8 文本}；顶层无 manifest 文件夹时自动多剥一层。 */
  async installFromZip(entries, { enable = true, idOverride = null } = {}) {
    if (!isPlainObject(entries) || !Object.keys(entries).length) throw new Error("zip 包里没有文件");
    let files = entries;
    const hasRootManifest = Object.keys(files).some((k) => k.replace(/\\/g, "/").replace(/^\.\//, "") === "harness.plugin.json");
    if (!hasRootManifest) {
      const prefixSet = new Set(
        Object.keys(files)
          .map((k) => k.replace(/\\/g, "/").replace(/^\.\//, "").split("/")[0])
          .filter(Boolean)
      );
      if (prefixSet.size === 1) {
        const prefix = [...prefixSet][0];
        const stripped = {};
        let ok = true;
        for (const [k, v] of Object.entries(files)) {
          const norm = k.replace(/\\/g, "/").replace(/^\.\//, "");
          if (!norm.startsWith(prefix + "/")) { ok = false; break; }
          stripped[norm.slice(prefix.length + 1)] = v;
        }
        if (ok && Object.keys(stripped).some((k) => k === "harness.plugin.json")) files = stripped;
      }
    }
    const manifestKey = Object.keys(files).find((k) => k.replace(/\\/g, "/").replace(/^\.\//, "") === "harness.plugin.json");
    if (!manifestKey) throw new Error("zip 包中未找到 harness.plugin.json（插件包根目录应包含该文件）");
    let manifest;
    try {
      manifest = JSON.parse(String(files[manifestKey] ?? ""));
    } catch (e) {
      throw new Error(`harness.plugin.json 解析失败：${e?.message || e}`);
    }
    const fileMap = {};
    for (const [k, v] of Object.entries(files)) {
      const rel = k.replace(/\\/g, "/").replace(/^\.\//, "");
      if (!rel || rel.endsWith("/")) continue;
      fileMap[rel] = String(v ?? "");
    }
    const id = assertPluginId(idOverride || manifest.id || manifest.name);
    return this.install({ id, manifest, files: fileMap, enable });
  }

  /** DSH plugin_manager 工具兼容封面：动作面与 ChangeResult 语义对齐（application/nextStep）。 */
  async manageByTool(args = {}) {
    const action = String(args.action || "");
    const target = args.target != null ? String(args.target) : "";
    const enabled = args.enabled !== false;
    try {
      if (action === "list_plugins") {
        const entries = this.inventory().map((p) => ({
          id: p.id, name: p.name, version: p.version, phase: p.phase, enabled: p.enabled,
          builtin: p.builtin, deletable: p.deletable, tools: p.tools, error: p.error,
        }));
        return { ok: true, application: "applied", stage: "install", target: "", entries, total: entries.length, nextStep: "用返回的 id 作为 set_plugin / remove_bundle 的 target。" };
      }
      if (action === "list_bundles" || action === "list") {
        const entries = this.inventory().map((p) => ({
          name: p.id, version: p.version, enabled: p.enabled, phase: p.phase,
          builtin: p.builtin, removable: p.deletable, tools: p.tools, error: p.error,
        }));
        return { ok: true, application: "applied", stage: "install", target: "", entries, total: entries.length, nextStep: "内置插件不可卸载；用户插件用 remove_bundle 按 name 卸载。" };
      }
      if (action === "set_plugin" || action === "enable" || action === "disable") {
        const want = action === "set_plugin" ? enabled : action === "enable";
        if (!target) throw new Error("set_plugin 缺少 target（插件 id），请先用 list_plugins 取得准确 id");
        const plugin = await this.setEnabled(target, want);
        return {
          ok: true, application: "applied", stage: "enable", target: plugin.id, enabled: plugin.enabled, plugin,
          nextStep: want ? "工具已注册，后续轮次即可调用。" : "工具已注销，后续轮次不再可见。",
        };
      }
      if (action === "install_bundle" || action === "install" || action === "install_from_workspace") {
        if (!target) throw new Error("install_bundle 缺少 target（工作区内插件目录相对路径）");
        const result = await this.installFromWorkspace(target, { enable: enabled, root: args.workspaceRoot || null });
        return {
          ok: true, application: result.plugin?.phase === "active" ? "applied" : "failed",
          stage: "install", target: result.plugin?.id || target, enabled,
          plugin: result.plugin, note: result.note,
          nextStep: result.plugin?.phase === "active"
            ? "插件已启用，其工具在后续轮次即可调用；本轮可用 list_plugins 确认。"
            : `插件未激活（phase=${result.plugin?.phase}）：${result.plugin?.error || result.note || "请查看插件列表诊断"}。`,
        };
      }
      if (action === "remove_bundle" || action === "remove" || action === "uninstall") {
        if (!target) throw new Error("remove_bundle 缺少 target（插件 id）");
        const result = await this.remove(target);
        return { ok: true, application: "applied", stage: "remove", target: result.id, removed: true, nextStep: "插件已卸载，其工具已注销。" };
      }
      throw new Error(`未知 plugin_manager 动作：${action}（支持 list_plugins/list_bundles/set_plugin/install_bundle/remove_bundle）`);
    } catch (err) {
      const message = String(err?.message || err).slice(0, 300);
      return {
        ok: false, application: "failed", stage: action.startsWith("install") ? "install" : action.startsWith("remove") ? "remove" : "enable",
        target, error: message,
        nextStep: "把 error 原样告诉用户，不要编造结果；修正原因后重试。",
      };
    }
  }

  /** 安装插件包：{ id?, manifest, files:{相对路径→文本}, enable? } */
  async install(bundle = {}) {
    const manifest = isPlainObject(bundle.manifest) ? bundle.manifest : {};
    const id = assertPluginId(bundle.id || manifest.id || manifest.name);
    const { manifest: normalized } = this._writeBundle(id, manifest, bundle.files);
    this.scan();
    const rec = this.get(id);
    const enable = bundle.enable !== false;
    this.state.enabled[id] = enable;
    if (enable) await this._activateRecord(rec);
    else { rec.phase = "disabled"; rec.enabled = false; }
    this._saveState();
    return {
      plugin: this._publicRecord(rec),
      note:
        rec.phase === "active"
          ? "已安装并启用，工具立即对新会话生效。"
          : `已安装但未激活（phase=${rec.phase}），可在插件列表中查看失败原因或手动启用。`,
      manifestId: normalized.id,
    };
  }

  /** 从工作区目录安装：复制该目录中的插件文件（文本）到用户插件目录。root 为请求级工作区根（可选）。 */
  async installFromWorkspace(relativePath, { enable = true, root = null } = {}) {
    if (!this.workspace) throw new Error("工作区未装配，无法从工作区安装插件");
    const r = this.workspace.resolveInside(String(relativePath || ""), root ? { root } : {});
    if (!r.ok) throw new Error(r.error);
    const manifestPath = join(r.abs, "harness.plugin.json");
    if (!existsSync(manifestPath)) {
      throw new Error(`工作区目录中没有 harness.plugin.json：${relativePath}`);
    }
    const manifest = readJsonFile(manifestPath);
    const id = assertPluginId(manifest.id || manifest.name || basename(r.abs));
    const files = {};
    let total = 0;
    const walk = (absDir, relDir) => {
      for (const ent of readdirSync(absDir, { withFileTypes: true })) {
        if (ent.name === "node_modules" || ent.name === ".git") continue;
        const rel = relDir ? `${relDir}/${ent.name}` : ent.name;
        const abs = join(absDir, ent.name);
        if (ent.isDirectory()) {
          walk(abs, rel);
        } else if (ent.isFile()) {
          const size = statSync(abs).size;
          if (size > PLUGIN_LIMITS.maxFileBytes) {
            throw new Error(`插件文件过大：${rel}（${size} 字节）`);
          }
          total += size;
          if (total > PLUGIN_LIMITS.maxTotalBytes) throw new Error("插件总大小过大");
          files[assertSafeRelativePath(rel)] = readFileSync(abs, "utf8");
        }
      }
    };
    walk(r.abs, "");
    return this.install({ id, manifest, files, enable });
  }

  async remove(id) {
    this.scan();
    const rec = this.get(id);
    if (!rec) throw new Error(`插件不存在：${id}`);
    if (rec.builtin) throw new Error(`内置插件不可删除：${id}`);
    const rootAbs = resolve(this.userRoot);
    const dirAbs = resolve(rec.dir);
    if (dirAbs !== rootAbs && !dirAbs.startsWith(rootAbs + sep)) {
      throw new Error(`拒绝删除插件目录之外的路径：${id}`);
    }
    if (rec.phase === "active") this._disableRecord(rec);
    rmSync(dirAbs, { recursive: true, force: true });
    this.records.delete(rec.id);
    delete this.state.enabled[rec.id];
    delete this.state.config[rec.id];
    this._saveState();
    console.log(`[plugins] 已卸载插件 ${rec.id}`);
    return { id: rec.id, removed: true };
  }
}

export function createPluginManager(options) {
  return new PluginManager(options);
}
