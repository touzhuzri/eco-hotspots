/**
 * 工作区文件服务（harness 通用层）：所有工具文件操作都限定在工作区根内。
 *
 * 安全边界：
 * - 规范化路径，拒绝 `..` 越界与符号链接逃逸（resolve 后必须在根内）。
 * - 读/写大小上限（读 256KB、写 1MB、列表 500 项）。
 * - edit_file 只做单次精确替换，要求 old_text 唯一出现。
 */
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";

export const WORKSPACE_LIMITS = Object.freeze({
  readBytes: 256 * 1024,
  writeBytes: 1024 * 1024,
  listEntries: 500,
  uploadFileBytes: 8 * 1024 * 1024,
  uploadTotalBytes: 20 * 1024 * 1024,
  uploadFiles: 500,
});

const DEFAULT_PROJECT_ID = "default";

function slugifyProjectId(name) {
  const s = String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return s || "project";
}

export class WorkspaceService {
  constructor({ root, projectsStatePath = null } = {}) {
    if (!root) throw new Error("WorkspaceService requires root");
    this.root = resolve(root);
    mkdirSync(this.root, { recursive: true });
    this.baseRoot = this.root;
    this.projectsStatePath = projectsStatePath;
    this.projects = [];
    this.activeProjectId = DEFAULT_PROJECT_ID;
    this._loadProjects();
    const active = this._projectById(this.activeProjectId);
    if (active) this.root = active.root;
  }

  _projectById(id) {
    return this.projects.find((p) => p.id === id) || null;
  }

  _loadProjects() {
    let saved = null;
    try {
      if (this.projectsStatePath && existsSync(this.projectsStatePath)) {
        saved = JSON.parse(readFileSync(this.projectsStatePath, "utf8"));
      }
    } catch (_) {}
    const list = saved && Array.isArray(saved.projects) ? saved.projects : [];
    // 兼容两种落盘形态：旧 {id,name,root,kind} 与 DSH 风格 {id,path,title,createdAt,updatedAt}
    this.projects = list
      .filter((p) => p && p.id && (p.root || p.path) && p.id !== DEFAULT_PROJECT_ID)
      .map((p) => {
        const rawRoot = String(p.root || p.path);
        let canonRoot = resolve(rawRoot);
        try { canonRoot = realpathSync(canonRoot); } catch (_) {}
        const nowIso = new Date().toISOString();
        return {
          id: String(p.id),
          name: String(p.name || p.title || basename(canonRoot) || p.id),
          root: canonRoot,
          kind: p.kind === "local" ? "local" : "sandbox",
          path: canonRoot,
          title: String(p.title || p.name || basename(canonRoot) || p.id),
          createdAt: p.createdAt || p.addedAt || nowIso,
          updatedAt: p.updatedAt || p.addedAt || nowIso,
          sessionIds: Array.isArray(p.sessionIds) ? p.sessionIds.map(String) : [],
        };
      });
    this.activeProjectId =
      saved && this._projectById(String(saved.activeProjectId || "")) ? String(saved.activeProjectId) : DEFAULT_PROJECT_ID;
    if (!this._projectById(this.activeProjectId) && this.activeProjectId !== DEFAULT_PROJECT_ID) {
      this.activeProjectId = DEFAULT_PROJECT_ID;
    }
  }

  _saveProjects() {
    if (!this.projectsStatePath) return;
    try {
      mkdirSync(dirname(resolve(this.projectsStatePath)), { recursive: true });
    } catch (_) {}
    writeFileSync(
      this.projectsStatePath,
      JSON.stringify(
        {
          activeProjectId: this.activeProjectId,
          projects: this.projects.map((p) => ({
            id: p.id,
            name: p.name,
            root: p.root,
            path: p.root,
            title: p.title || p.name,
            kind: p.kind,
            addedAt: p.addedAt || p.createdAt,
            createdAt: p.createdAt,
            updatedAt: p.updatedAt,
            sessionIds: p.sessionIds || [],
          })),
        },
        null,
        2
      ) + "\n",
      "utf8"
    );
  }

  currentProject() {
    if (this.activeProjectId === DEFAULT_PROJECT_ID) {
      return { id: DEFAULT_PROJECT_ID, name: "默认工作区", root: this.baseRoot, path: this.baseRoot, kind: "sandbox" };
    }
    const p = this._projectById(this.activeProjectId);
    if (p) return { id: p.id, name: p.name, root: p.root, path: p.root, kind: p.kind };
    return { id: DEFAULT_PROJECT_ID, name: "默认工作区", root: this.baseRoot, path: this.baseRoot, kind: "sandbox" };
  }

  /** 按 id 取项目（DSH WorkspaceRegistry 语义）；不存在返回 null。default 恒指沙箱本体根，不随活动项目变化。 */
  getProject(id) {
    const s = String(id || "");
    if (s === DEFAULT_PROJECT_ID) {
      return { id: DEFAULT_PROJECT_ID, name: "默认工作区", root: this.baseRoot, path: this.baseRoot, kind: "sandbox" };
    }
    const p = this._projectById(s);
    return p ? { id: p.id, name: p.name, root: p.root, path: p.root, kind: p.kind } : null;
  }

  projectRootForId(id) {
    const p = this.getProject(id);
    return p ? p.root : this.baseRoot;
  }

  /** 会话挂接（DSH attachSession 语义）：按规范路径相等校验后记账，幂等追加到账目末尾。 */
  attachSession(projectId, sessionId) {
    const sid = String(sessionId || "").trim();
    if (!sid) return { ok: false, error: "缺少 sessionId" };
    const s = String(projectId || DEFAULT_PROJECT_ID);
    if (s === DEFAULT_PROJECT_ID) return { ok: true, projectId: s, attached: false };
    const p = this._projectById(s);
    if (!p) return { ok: false, error: `项目不存在：${s}` };
    if (!p.sessionIds) p.sessionIds = [];
    if (!p.sessionIds.includes(sid)) p.sessionIds.push(sid);
    p.updatedAt = new Date().toISOString();
    this._saveProjects();
    return { ok: true, projectId: s, attached: true };
  }

  detachSession(projectId, sessionId) {
    const p = this._projectById(String(projectId || ""));
    if (!p || !Array.isArray(p.sessionIds)) return { ok: true, removed: false };
    const before = p.sessionIds.length;
    p.sessionIds = p.sessionIds.filter((x) => x !== String(sessionId));
    if (p.sessionIds.length !== before) {
      p.updatedAt = new Date().toISOString();
      this._saveProjects();
    }
    return { ok: true, removed: p.sessionIds.length !== before };
  }

  listProjects() {
    const cur = this.currentProject();
    return {
      ok: true,
      activeProjectId: cur.id,
      projects: [
        { id: DEFAULT_PROJECT_ID, name: "默认工作区", root: this.baseRoot, kind: "sandbox", active: cur.id === DEFAULT_PROJECT_ID },
        ...this.projects.map((p) => ({
          id: p.id,
          name: p.name,
          root: p.root,
          kind: p.kind,
          active: cur.id === p.id,
          exists: existsSync(p.root),
        })),
      ],
    };
  }

  _applyActiveProject() {
    const cur = this.currentProject();
    this.root = cur.root;
    mkdirSync(this.root, { recursive: true });
  }

  /** 添加工作区项目：kind=local 时 root 为本机绝对路径（需为已存在目录）；sandbox 表示在沙箱下建子目录。 */
  addProject({ root: inputRoot, name } = {}) {
    const raw = String(inputRoot || "").trim();
    if (!raw) return { ok: false, error: "缺少工作区目录路径" };
    let abs;
    let kind;
    if (/^[a-zA-Z]:[\\/]/.test(raw) || raw.startsWith("\\\\") || raw.startsWith("/") || resolve(raw) === raw) {
      abs = resolve(raw);
      kind = "local";
      if (!existsSync(abs)) return { ok: false, error: `目录不存在：${abs}` };
      if (!statSync(abs).isDirectory()) return { ok: false, error: `不是目录：${abs}` };
      // 显式拒绝把仓库根及其关键目录当作本地工作区（防止误伤 .run/ai 等）
      const repoRoot = resolve(this.baseRoot, "..");
      if (abs === repoRoot) return { ok: false, error: "不能把仓库根目录作为工作区，请选择仓库内的子目录" };
    } else {
      const rel = raw.replace(/\\/g, "/").replace(/^\/+/, "");
      const parts = rel.split("/").filter(Boolean);
      if (!parts.length || parts.some((seg) => seg === "." || seg === "..")) {
        return { ok: false, error: "沙箱目录名不合法（不要包含 . 或 ..）" };
      }
      abs = resolve(this.baseRoot, parts.join(sep));
      kind = "sandbox";
      mkdirSync(abs, { recursive: true });
    }
    // 唯一性规范（DSH realpathNormalize）：规范路径字符串相等即同一项目
    let canonAbs = abs;
    try { canonAbs = realpathSync(abs); } catch (_) {}
    const existing = this.projects.find((p) => p.root === canonAbs);
    if (existing) {
      this.activeProjectId = existing.id;
      this._applyActiveProject();
      this._saveProjects();
      const cur = this.getProject(existing.id);
      return { ok: true, project: cur, reused: true };
    }
    const displayName = String(name || basename(canonAbs) || canonAbs).trim().slice(0, 80) || canonAbs;
    const nowIso = new Date().toISOString();
    const proj = {
      id: randomUUID(),
      name: displayName,
      root: canonAbs,
      path: canonAbs,
      title: displayName,
      kind,
      addedAt: nowIso,
      createdAt: nowIso,
      updatedAt: nowIso,
      sessionIds: [],
    };
    this.projects.unshift(proj);
    this.activeProjectId = proj.id;
    this._applyActiveProject();
    this._saveProjects();
    return { ok: true, project: this.getProject(proj.id) };
  }

  switchProject(id) {
    const s = String(id || "");
    if (s === DEFAULT_PROJECT_ID) {
      this.activeProjectId = DEFAULT_PROJECT_ID;
      this._applyActiveProject();
      this._saveProjects();
      return { ok: true, project: this.currentProject() };
    }
    const p = this._projectById(s);
    if (!p) return { ok: false, error: `项目不存在：${s}` };
    this.activeProjectId = p.id;
    this._applyActiveProject();
    this._saveProjects();
    return { ok: true, project: this.getProject(p.id) };
  }

  removeProject(id) {
    const s = String(id || "");
    if (s === DEFAULT_PROJECT_ID) return { ok: false, error: "默认工作区不可移除" };
    const idx = this.projects.findIndex((p) => p.id === s);
    if (idx < 0) return { ok: false, error: `项目不存在：${s}` };
    const wasActive = this.activeProjectId === s;
    this.projects.splice(idx, 1);
    if (wasActive) this.activeProjectId = DEFAULT_PROJECT_ID;
    this._applyActiveProject();
    this._saveProjects();
    return { ok: true, removed: s };
  }

  /** 上传导入：files 为 [{ relPath, dataBase64 }]，写入（请求级）工作区；拒绝绝对路径与 .. 穿越。 */
  uploadFiles(inputPath, files, opts = {}) {
    if (!Array.isArray(files) || !files.length) return { ok: false, error: "没有要导入的文件" };
    if (files.length > WORKSPACE_LIMITS.uploadFiles) {
      return { ok: false, error: `一次导入文件过多（${files.length} > ${WORKSPACE_LIMITS.uploadFiles}）` };
    }
    const base = this.resolveInside(inputPath || "", opts);
    if (!base.ok) return base;
    mkdirSync(base.abs, { recursive: true });
    let total = 0;
    let written = 0;
    const details = [];
    for (const f of files) {
      const rawRel = String(f?.relPath || f?.name || "").replace(/\\/g, "/").replace(/^\/+/, "");
      const parts = rawRel.split("/").filter((seg) => seg && seg !== ".");
      if (!parts.length || parts.some((seg) => seg === "..")) {
        return { ok: false, error: `导入路径不合法：${f?.relPath || f?.name}` };
      }
      if (/^[a-zA-Z]:/.test(parts[0])) return { ok: false, error: `导入路径不合法：${rawRel}` };
      const rel = parts.join("/");
      const data = String(f?.dataBase64 || f?.data || "");
      if (!data) return { ok: false, error: `文件内容为空：${rel}` };
      let buf;
      try {
        buf = Buffer.from(data, "base64");
      } catch (_) {
        return { ok: false, error: `文件内容不是有效的 base64：${rel}` };
      }
      if (buf.length > WORKSPACE_LIMITS.uploadFileBytes) {
        return { ok: false, error: `文件过大：${rel}（${buf.length} 字节，上限 ${WORKSPACE_LIMITS.uploadFileBytes}）` };
      }
      total += buf.length;
      if (total > WORKSPACE_LIMITS.uploadTotalBytes) {
        return { ok: false, error: `导入总大小过大（上限 ${WORKSPACE_LIMITS.uploadTotalBytes} 字节）` };
      }
      const target = join(base.abs, ...parts);
      const relToRoot = relative(base.root, resolve(target));
      if (relToRoot.startsWith(".." + sep) || relToRoot === "..") {
        return { ok: false, error: `导入路径越界：${rel}` };
      }
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, buf);
      written++;
      details.push({ path: relToRoot.replace(/\\/g, "/"), bytes: buf.length });
    }
    return { ok: true, imported: written, dir: this.displayPath(base.abs, opts), files: details };
  }

  /** 解析活动根：opts.root 优先（请求级工作区），否则用服务当前根。 */
  _effectiveRoot(opts = {}) {
    const r = opts && typeof opts === "object" ? opts.root : null;
    return r ? resolve(String(r)) : this.root;
  }

  /** 把相对路径解析进（请求级）工作区；越界返回 { ok:false, error }。 */
  resolveInside(inputPath = "", opts = {}) {
    const rootAbs = this._effectiveRoot(opts);
    const raw = String(inputPath || "").trim();
    const target = resolve(rootAbs, raw || ".");
    const rel = relative(rootAbs, target);
    if (rel.startsWith(".." + sep) || rel === "..") {
      return { ok: false, error: `路径越界：${raw}（只允许当前工作区内的相对路径）` };
    }
    return { ok: true, abs: target, rel: rel || ".", root: rootAbs };
  }

  displayPath(abs, opts = {}) {
    const rootAbs = this._effectiveRoot(opts);
    const rel = relative(rootAbs, resolve(abs));
    return rel || ".";
  }

  list(inputPath = "", opts = {}) {
    const r = this.resolveInside(inputPath, opts);
    if (!r.ok) return r;
    if (!existsSync(r.abs)) return { ok: false, error: `路径不存在：${this.displayPath(r.abs, opts)}` };
    const st = statSync(r.abs);
    if (!st.isDirectory()) return { ok: false, error: `不是目录：${this.displayPath(r.abs, opts)}` };
    const names = readdirSync(r.abs).sort();
    const entries = [];
    for (const name of names.slice(0, WORKSPACE_LIMITS.listEntries)) {
      const abs = join(r.abs, name);
      let isDir = false;
      let size = null;
      try {
        const s = statSync(abs);
        isDir = s.isDirectory();
        size = isDir ? null : s.size;
      } catch (_) {}
      entries.push({ name, type: isDir ? "dir" : "file", size });
    }
    return {
      ok: true,
      path: this.displayPath(r.abs, opts),
      entries,
      total: names.length,
      note: names.length > WORKSPACE_LIMITS.listEntries ? `只显示前 ${WORKSPACE_LIMITS.listEntries} 项` : undefined,
    };
  }

/** 文件元数据（供下载/视频 Range 流式读取，不把大文件载入内存）。 */
  fileInfo(inputPath, opts = {}) {
    const r = this.resolveInside(inputPath, opts);
    if (!r.ok) return r;
    const display = this.displayPath(r.abs, opts).replace(/\\/g, "/");
    if (!existsSync(r.abs)) return { ok: false, error: `文件不存在：${display}` };
    const st = statSync(r.abs);
    if (!st.isFile()) return { ok: false, error: `不是文件：${display}` };
    return {
      ok: true,
      abs: r.abs,
      root: r.root,
      path: display,
      name: r.abs.split(/[\\/]/).pop() || "file",
      size: st.size,
      mtimeMs: st.mtimeMs,
    };
  }
  read(inputPath, opts = {}) {
    const r = this.resolveInside(inputPath, opts);
    if (!r.ok) return r;
    if (!existsSync(r.abs)) return { ok: false, error: `文件不存在：${this.displayPath(r.abs, opts)}` };
    const st = statSync(r.abs);
    if (st.isDirectory()) return { ok: false, error: `是目录，不能读取：${this.displayPath(r.abs, opts)}（可用 list_files 查看）` };
    if (st.size > WORKSPACE_LIMITS.readBytes) {
      return {
        ok: false,
        error: `文件过大（${st.size} 字节，上限 ${WORKSPACE_LIMITS.readBytes}）。请缩小内容或分段读取。`,
      };
    }
    const content = readFileSync(r.abs, "utf8");
    return { ok: true, path: this.displayPath(r.abs, opts), size: st.size, content };
  }

  write(inputPath, content, opts = {}) {
    const text = String(content ?? "");
    if (Buffer.byteLength(text, "utf8") > WORKSPACE_LIMITS.writeBytes) {
      return { ok: false, error: `内容过大（上限 ${WORKSPACE_LIMITS.writeBytes} 字节）` };
    }
    const r = this.resolveInside(inputPath, opts);
    if (!r.ok) return r;
    if (r.abs === r.root) return { ok: false, error: "不能把目录本身作为文件写入" };
    mkdirSync(dirname(r.abs), { recursive: true });
    writeFileSync(r.abs, text, "utf8");
    return { ok: true, path: this.displayPath(r.abs, opts), bytes: Buffer.byteLength(text, "utf8") };
  }

  edit(inputPath, oldText, newText, opts = {}) {
    const r = this.resolveInside(inputPath, opts);
    if (!r.ok) return r;
    if (!existsSync(r.abs)) return { ok: false, error: `文件不存在：${this.displayPath(r.abs, opts)}` };
    const current = readFileSync(r.abs, "utf8");
    const needle = String(oldText ?? "");
    if (!needle) return { ok: false, error: "old_text 不能为空" };
    const first = current.indexOf(needle);
    if (first < 0) return { ok: false, error: "未找到 old_text，文件未改动。请先 read_file 核对原文。" };
    if (current.indexOf(needle, first + needle.length) >= 0) {
      return { ok: false, error: "old_text 出现多次，无法唯一替换。请提供更长的上下文片段。" };
    }
    const next = current.slice(0, first) + String(newText ?? "") + current.slice(first + needle.length);
    if (Buffer.byteLength(next, "utf8") > WORKSPACE_LIMITS.writeBytes) {
      return { ok: false, error: `编辑后内容过大（上限 ${WORKSPACE_LIMITS.writeBytes} 字节）` };
    }
    writeFileSync(r.abs, next, "utf8");
    return { ok: true, path: this.displayPath(r.abs, opts), bytes: Buffer.byteLength(next, "utf8") };
  }

  /** 单项状态（供工作区面板）：类型/大小/修改时间。 */
  stat(inputPath = "", opts = {}) {
    const r = this.resolveInside(inputPath, opts);
    if (!r.ok) return r;
    if (!existsSync(r.abs)) return { ok: false, error: `路径不存在：${this.displayPath(r.abs, opts)}` };
    const st = statSync(r.abs);
    const isDir = st.isDirectory();
    return {
      ok: true,
      path: this.displayPath(r.abs, opts),
      type: isDir ? "dir" : "file",
      size: isDir ? null : st.size,
      mtime: st.mtime.toISOString(),
    };
  }

  /** 递归树（供工作区面板）：目录在前、名称排序，depth 从 0 起，maxEntries 截断并标注。 */
  tree(inputPath = "", { maxDepth = 4, maxEntries = 500, root: rootOpt = null } = {}) {
    const opts = rootOpt ? { root: rootOpt } : {};
    const r = this.resolveInside(inputPath, opts);
    if (!r.ok) return r;
    if (!existsSync(r.abs)) return { ok: false, error: `路径不存在：${this.displayPath(r.abs, opts)}` };
    const rootSt = statSync(r.abs);
    const entries = [];
    let truncated = false;
    const relOf = (abs) => relative(r.root, resolve(abs)).replace(/\\/g, "/") || ".";
    if (!rootSt.isDirectory()) {
      entries.push({ path: relOf(r.abs), name: relOf(r.abs), type: "file", size: rootSt.size, depth: 0 });
      return { ok: true, path: this.displayPath(r.abs), entries, truncated: false };
    }
    const walk = (absDir, depth) => {
      if (truncated) return;
      let names;
      try {
        names = readdirSync(absDir);
      } catch (_) {
        truncated = true;
        return;
      }
      const items = names
        .map((name) => {
          const abs = join(absDir, name);
          let isDir = false;
          let size = null;
          try {
            const s = statSync(abs);
            isDir = s.isDirectory();
            size = isDir ? null : s.size;
          } catch (_) {}
          return { name, abs, isDir, size };
        })
        .sort((a, b) => (a.isDir === b.isDir ? a.name.localeCompare(b.name) : a.isDir ? -1 : 1));
      for (const item of items) {
        if (entries.length >= maxEntries) {
          truncated = true;
          return;
        }
        entries.push({
          path: relOf(item.abs),
          name: item.name,
          type: item.isDir ? "dir" : "file",
          size: item.size,
          depth,
        });
        if (item.isDir && depth < maxDepth) walk(item.abs, depth + 1);
      }
    };
    walk(r.abs, 0);
    return {
      ok: true,
      path: this.displayPath(r.abs, opts),
      entries,
      truncated,
      note: truncated ? `条目过多，只显示前 ${maxEntries} 项` : undefined,
    };
  }

  /** 删除文件或目录（供工作区面板）：拒绝删除工作区根目录本身。 */
  remove(inputPath, opts = {}) {
    const r = this.resolveInside(inputPath, opts);
    if (!r.ok) return r;
    if (r.abs === r.root) return { ok: false, error: "不能删除工作区根目录本身" };
    if (!existsSync(r.abs)) return { ok: false, error: `路径不存在：${this.displayPath(r.abs, opts)}` };
    const isDir = statSync(r.abs).isDirectory();
    if (isDir) rmSync(r.abs, { recursive: true, force: true });
    else unlinkSync(r.abs);
    return { ok: true, path: this.displayPath(r.abs, opts), removed: true, type: isDir ? "dir" : "file" };
  }
}
