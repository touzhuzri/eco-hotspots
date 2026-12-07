/**
 * 右侧抽屉：工具与工作区、模型设置。
 * 只通过注入的 api 访问服务端；保存成功后回调装配层广播配置变更。
 */
import { PROVIDER_DEFAULTS, TOOL_LABELS, toolGlyph } from "../core/catalog.js";

export function paintStatus(el, text, kind = "") {
  el.textContent = text;
  el.className = `agent-setting-status${kind ? ` is-${kind}` : ""}`;
}

function fmtSize(size) {
  if (size == null) return "";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("读取文件失败"));
    reader.onload = () => {
      const result = String(reader.result || "");
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.readAsDataURL(file);
  });
}

/** 工具与工作区抽屉：工具清单、插件管理（启停/删除/从工作区安装）与工作区文件浏览。 */
export class RuntimeDrawer {
  constructor({
    listEl,
    statusEl,
    rootEl,
    countEl,
    api,
    pluginsListEl,
    pluginWsPathEl,
    pluginInstallBtnEl,
    pluginImportZipBtnEl,
    pluginZipInputEl,
    pluginStatusEl,
    wsListEl,
    wsCurPathEl,
    wsRefreshBtnEl,
    wsProjectsListEl,
    wsProjectPathEl,
    wsProjectNameEl,
    wsProjectAddBtnEl,
    wsProjectStatusEl,
    wsUploadBtnEl,
    wsUploadDirBtnEl,
    wsUploadInputEl,
    wsUploadDirInputEl,
    wsUploadStatusEl,
    onPluginsChanged,
    getWorkspaceId = null,
    onProjectsChanged = null,
  }) {
    this.listEl = listEl;
    this.statusEl = statusEl;
    this.rootEl = rootEl;
    this.countEl = countEl;
    this.api = api;
    this.pluginsListEl = pluginsListEl || null;
    this.pluginWsPathEl = pluginWsPathEl || null;
    this.pluginInstallBtnEl = pluginInstallBtnEl || null;
    this.pluginImportZipBtnEl = pluginImportZipBtnEl || null;
    this.pluginZipInputEl = pluginZipInputEl || null;
    this.pluginStatusEl = pluginStatusEl || null;
    this.wsListEl = wsListEl || null;
    this.wsCurPathEl = wsCurPathEl || null;
    this.wsRefreshBtnEl = wsRefreshBtnEl || null;
    this.wsProjectsListEl = wsProjectsListEl || null;
    this.wsProjectPathEl = wsProjectPathEl || null;
    this.wsProjectNameEl = wsProjectNameEl || null;
    this.wsProjectAddBtnEl = wsProjectAddBtnEl || null;
    this.wsProjectStatusEl = wsProjectStatusEl || null;
    this.wsUploadBtnEl = wsUploadBtnEl || null;
    this.wsUploadDirBtnEl = wsUploadDirBtnEl || null;
    this.wsUploadInputEl = wsUploadInputEl || null;
    this.wsUploadDirInputEl = wsUploadDirInputEl || null;
    this.wsUploadStatusEl = wsUploadStatusEl || null;
    this.onPluginsChanged = typeof onPluginsChanged === "function" ? onPluginsChanged : null;
    this.getWorkspaceId = typeof getWorkspaceId === "function" ? getWorkspaceId : null;
    this.onProjectsChanged = typeof onProjectsChanged === "function" ? onProjectsChanged : null;
    this.wsPath = "";
    this.bindPluginActions();
  }

  paintPluginStatus(text, kind = "") {
    if (this.pluginStatusEl) paintStatus(this.pluginStatusEl, text, kind);
  }

  paintProjectStatus(text, kind = "") {
    if (this.wsProjectStatusEl) paintStatus(this.wsProjectStatusEl, text, kind);
  }

  paintUploadStatus(text, kind = "") {
    if (this.wsUploadStatusEl) paintStatus(this.wsUploadStatusEl, text, kind);
  }

  /** 当前会话绑定的工作区 id（装配层注入；缺省空串走活动项目）。 */
  currentWorkspaceId() {
    try {
      return this.getWorkspaceId ? String(this.getWorkspaceId() || "") : "";
    } catch (_) {
      return "";
    }
  }

  /** 会话切换/绑定变更时调用：回到当前会话工作区根目录并刷新浏览。 */
  setWorkspaceContext() {
    this.wsPath = "";
    if (this.wsListEl || this.wsCurPathEl) this.loadWorkspaces();
  }

  renderProjects(res) {
    if (!this.wsProjectsListEl) return;
    this.wsProjectsListEl.innerHTML = "";
    const list = Array.isArray(res?.projects) ? res.projects : [];
    if (!list.length) {
      const empty = document.createElement("div");
      empty.className = "agent-tool-empty";
      empty.textContent = "还没有工作区项目。";
      this.wsProjectsListEl.appendChild(empty);
      return;
    }
    for (const p of list) {
      const row = document.createElement("div");
      row.className = "agent-plugin-row";
      const main = document.createElement("div");
      main.className = "agent-plugin-main";
      const title = document.createElement("b");
      title.textContent = `${p.name || p.id} `;
      const kind = document.createElement("span");
      kind.className = "agent-plugin-ver";
      kind.textContent = p.kind === "local" ? "本机文件夹" : "沙箱";
      title.appendChild(kind);
      const sub = document.createElement("em");
      sub.textContent = p.root || p.id;
      main.append(title, sub);
      if (p.exists === false) {
        const miss = document.createElement("div");
        miss.className = "agent-plugin-error";
        miss.textContent = "该目录当前不存在，切换时会尝试创建或报错。";
        main.appendChild(miss);
      }
      const side = document.createElement("div");
      side.className = "agent-plugin-side";
      const badge = document.createElement("span");
      badge.className = "agent-badge";
      badge.textContent = p.active ? "当前" : p.id === "default" ? "默认" : "项目";
      side.appendChild(badge);
      if (!p.active) {
        const sw = document.createElement("button");
        sw.type = "button";
        sw.className = "agent-mini-btn";
        sw.textContent = "切换";
        sw.addEventListener("click", () => this.switchProject(p, sw));
        side.appendChild(sw);
      }
      if (p.id !== "default") {
        const del = document.createElement("button");
        del.type = "button";
        del.className = "agent-mini-btn is-danger";
        del.textContent = "移除登记";
        del.addEventListener("click", () => this.removeProject(p, del));
        side.appendChild(del);
      }
      row.append(main, side);
      this.wsProjectsListEl.appendChild(row);
    }
  }

  async loadProjects() {
    if (!this.wsProjectsListEl || typeof this.api.listWorkspaceProjects !== "function") return;
    try {
      this.renderProjects(await this.api.listWorkspaceProjects());
    } catch (_) {
      this.wsProjectsListEl.innerHTML = "";
      const empty = document.createElement("div");
      empty.className = "agent-tool-empty";
      empty.textContent = "工作区项目读取失败（AI 服务可能未连接）。";
      this.wsProjectsListEl.appendChild(empty);
    }
  }

  async switchProject(project, btn) {
    if (!project?.id) return;
    if (btn) btn.disabled = true;
    this.paintProjectStatus(`正在切换到 ${project.name || project.id}…`);
    try {
      const data = await this.api.switchWorkspaceProject(project.id);
      this.wsPath = "";
      this.renderProjects({ projects: data?.projects, activeProjectId: data?.activeProjectId });
      this.paintProjectStatus(`已切换到「${data?.project?.name || project.name || project.id}」。`, "ok");
      this.onPluginsChanged?.();
      await this.load();
    } catch (err) {
      this.paintProjectStatus(`切换失败：${String(err?.message || err).slice(0, 200)}`, "err");
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  async removeProject(project, btn) {
    if (!project?.id) return;
    if (!window.confirm(`移除工作区项目登记「${project.name || project.id}」？不会删除磁盘上的文件夹。`)) return;
    if (btn) btn.disabled = true;
    this.paintProjectStatus(`正在移除 ${project.id}…`);
    try {
      const data = await this.api.removeWorkspaceProject(project.id);
      this.wsPath = "";
      this.renderProjects({ projects: data?.projects, activeProjectId: data?.activeProjectId });
      this.onProjectsChanged?.(data?.projects);
      this.paintProjectStatus(`已移除项目登记「${project.name || project.id}」。`, "ok");
      this.onPluginsChanged?.();
      await this.load();
    } catch (err) {
      this.paintProjectStatus(`移除失败：${String(err?.message || err).slice(0, 200)}`, "err");
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  async uploadPickedFiles(fileList) {
    const files = [...(fileList || [])];
    if (!files.length) return;
    this.paintUploadStatus(`正在导入 ${files.length} 个文件…`);
    try {
      const payload = [];
      for (const f of files) {
        payload.push({
          relPath: f.webkitRelativePath || f.name,
          name: f.webkitRelativePath || f.name,
          dataBase64: await fileToBase64(f),
        });
      }
      const data = await this.api.workspaceUpload(this.wsPath, payload, this.currentWorkspaceId());
      this.paintUploadStatus(`已导入 ${data?.imported ?? files.length} 个文件到当前目录。`, "ok");
      await this.loadWorkspaces();
    } catch (err) {
      this.paintUploadStatus(`导入失败：${String(err?.message || err).slice(0, 240)}`, "err");
    }
  }

  async loadWorkspaces() {
    if (!this.wsListEl || typeof this.api.workspaceList !== "function") return;
    // 未绑定工作区（且无显式当前 id）时给引导，不拉文件树误导为项目目录
    const wid = this.currentWorkspaceId();
    if (!wid || wid === "none") {
      if (this.wsCurPathEl) this.wsCurPathEl.textContent = "未绑定";
      this.wsListEl.innerHTML = "";
      const guide = document.createElement("div");
      guide.className = "agent-tool-empty";
      guide.textContent = "当前会话未绑定工作区：点输入框左下角「＋」选择工作区或添加本机目录后，这里会显示文件。普通聊天不受影响。";
      this.wsListEl.appendChild(guide);
      return;
    }
    try {
      const res = await this.api.workspaceList(this.wsPath, wid);
      this.renderWsFiles(res);
    } catch (_) {
      if (this.wsCurPathEl) this.wsCurPathEl.textContent = this.wsPath || ".";
      this.wsListEl.innerHTML = "";
      const empty = document.createElement("div");
      empty.className = "agent-tool-empty";
      empty.textContent = "工作区列表读取失败（AI 服务可能未连接）。";
      this.wsListEl.appendChild(empty);
    }
  }

  renderWsFiles(res) {
    if (!this.wsListEl) return;
    const path = res?.path || this.wsPath || ".";
    this.wsPath = path === "." ? "" : path;
    if (this.wsCurPathEl) this.wsCurPathEl.textContent = path;
    this.wsListEl.innerHTML = "";
    const entries = Array.isArray(res?.entries) ? res.entries : [];
    if (!entries.length) {
      const empty = document.createElement("div");
      empty.className = "agent-tool-empty";
      empty.textContent = "该目录是空的。在工作区里写入文件后会在这里出现。";
      this.wsListEl.appendChild(empty);
      return;
    }
    if (this.wsPath) {
      const up = document.createElement("button");
      up.type = "button";
      up.className = "agent-ws-file";
      up.innerHTML = '<span class="agent-ws-file-icon" aria-hidden="true">↩</span><span class="agent-ws-file-name">返回上级目录</span>';
      up.addEventListener("click", () => {
        const parts = this.wsPath.split("/").filter(Boolean);
        parts.pop();
        this.wsPath = parts.join("/");
        this.loadWorkspaces();
      });
      this.wsListEl.appendChild(up);
    }
    for (const ent of entries) {
      const row = document.createElement(this.wsPath !== undefined && ent.type === "dir" ? "button" : "div");
      row.className = "agent-ws-file";
      if (ent.type === "dir") row.type = "button";
      const icon = document.createElement("span");
      icon.className = "agent-ws-file-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = ent.type === "dir" ? "📁" : "📄";
      const name = document.createElement("span");
      name.className = "agent-ws-file-name";
      name.textContent = ent.name;
      const meta = document.createElement("span");
      meta.className = "agent-ws-file-meta";
      meta.textContent = ent.type === "dir" ? "目录" : fmtSize(ent.size);
      row.append(icon, name, meta);
      if (ent.type === "dir") {
        row.addEventListener("click", () => {
          this.wsPath = this.wsPath ? `${this.wsPath}/${ent.name}` : ent.name;
          this.loadWorkspaces();
        });
      }
      this.wsListEl.appendChild(row);
    }
  }

  renderPlugins(plugins) {
    if (!this.pluginsListEl) return;
    this.pluginsListEl.innerHTML = "";
    const list = Array.isArray(plugins) ? plugins : [];
    if (!list.length) {
      const empty = document.createElement("div");
      empty.className = "agent-tool-empty";
      empty.textContent = "还没有插件。内置插件在 ai/plugins/，用户插件在仓库根 plugins/。";
      this.pluginsListEl.appendChild(empty);
      return;
    }
    for (const p of list) {
      const row = document.createElement("div");
      row.className = "agent-plugin-row";
      const main = document.createElement("div");
      main.className = "agent-plugin-main";
      const title = document.createElement("b");
      title.textContent = `${p.name || p.id} `;
      const ver = document.createElement("span");
      ver.className = "agent-plugin-ver";
      ver.textContent = `v${p.version || "0.1.0"}`;
      title.appendChild(ver);
      const sub = document.createElement("em");
      sub.textContent = p.id;
      main.append(title, sub);
      if (p.description) {
        const desc = document.createElement("div");
        desc.className = "agent-plugin-desc";
        desc.textContent = p.description;
        main.appendChild(desc);
      }
      if (Array.isArray(p.tools) && p.tools.length) {
        const tline = document.createElement("div");
        tline.className = "agent-plugin-meta";
        tline.textContent = `工具：${p.tools.join("、")}`;
        main.appendChild(tline);
      }
      if (p.error) {
        const errLine = document.createElement("div");
        errLine.className = "agent-plugin-error";
        errLine.textContent = p.error;
        main.appendChild(errLine);
      }
      const side = document.createElement("div");
      side.className = "agent-plugin-side";
      const badge = document.createElement("span");
      badge.className = "agent-badge";
      badge.textContent = p.builtin ? "内置" : p.phase === "active" ? "已启用" : p.phase === "failed" ? "加载失败" : "已停用";
      side.appendChild(badge);
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "agent-mini-btn";
      const isActive = p.phase === "active";
      toggle.textContent = isActive ? "停用" : "启用";
      toggle.addEventListener("click", () => this.togglePlugin(p, !isActive, toggle));
      side.appendChild(toggle);
      if (p.deletable) {
        const del = document.createElement("button");
        del.type = "button";
        del.className = "agent-mini-btn is-danger";
        del.textContent = "删除";
        del.addEventListener("click", () => this.removePlugin(p, del));
        side.appendChild(del);
      }
      row.append(main, side);
      this.pluginsListEl.appendChild(row);
    }
  }

  async togglePlugin(plugin, enable, btn) {
    if (!plugin?.id) return;
    if (btn) btn.disabled = true;
    this.paintPluginStatus(enable ? `正在启用 ${plugin.id}…` : `正在停用 ${plugin.id}…`);
    try {
      const data = enable ? await this.api.enablePlugin(plugin.id) : await this.api.disablePlugin(plugin.id);
      this.renderPlugins(data?.plugins);
      this.paintPluginStatus(`插件 ${plugin.id} 已${enable ? "启用" : "停用"}。`, "ok");
      this.onPluginsChanged?.();
      await this.load();
    } catch (err) {
      this.paintPluginStatus(`操作失败：${String(err?.message || err).slice(0, 200)}`, "err");
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  async removePlugin(plugin, btn) {
    if (!plugin?.id) return;
    if (!window.confirm(`删除用户插件「${plugin.name || plugin.id}」？其工具将立即注销，该操作不可撤销。`)) return;
    if (btn) btn.disabled = true;
    this.paintPluginStatus(`正在删除 ${plugin.id}…`);
    try {
      const data = await this.api.deletePlugin(plugin.id);
      this.renderPlugins(data?.plugins);
      this.paintPluginStatus(`插件 ${plugin.id} 已删除。`, "ok");
      this.onPluginsChanged?.();
      await this.load();
    } catch (err) {
      this.paintPluginStatus(`删除失败：${String(err?.message || err).slice(0, 200)}`, "err");
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  bindPluginActions() {
    if (this.pluginInstallBtnEl) {
      this.pluginInstallBtnEl.addEventListener("click", async () => {
        const path = (this.pluginWsPathEl?.value || "").trim();
        if (!path) {
          this.paintPluginStatus("请先填写工作区内的插件目录相对路径。", "err");
          this.pluginWsPathEl?.focus();
          return;
        }
        this.pluginInstallBtnEl.disabled = true;
        this.paintPluginStatus(`正在从工作区安装 ${path}…`);
        try {
          const data = await this.api.installPluginFromWorkspace(path, true);
          this.renderPlugins(data?.plugins);
          this.paintPluginStatus(data?.note || `插件已安装：${path}`, "ok");
          this.onPluginsChanged?.();
          await this.load();
        } catch (err) {
          this.paintPluginStatus(`安装失败：${String(err?.message || err).slice(0, 240)}`, "err");
        } finally {
          this.pluginInstallBtnEl.disabled = false;
        }
      });
    }
    if (this.wsRefreshBtnEl) {
      this.wsRefreshBtnEl.addEventListener("click", () => this.loadWorkspaces());
    }
    if (this.pluginImportZipBtnEl && this.pluginZipInputEl) {
      this.pluginImportZipBtnEl.addEventListener("click", () => this.pluginZipInputEl.click());
    }
    if (this.pluginZipInputEl) {
      this.pluginZipInputEl.addEventListener("change", async () => {
        const file = this.pluginZipInputEl.files?.[0];
        this.pluginZipInputEl.value = "";
        if (!file) return;
        this.paintPluginStatus(`正在导入插件包 ${file.name}…`);
        try {
          const data = await this.api.installPluginFromZip(await fileToBase64(file), { enable: true });
          this.renderPlugins(data?.plugins);
          this.paintPluginStatus(data?.note || `插件包已安装：${file.name}`, "ok");
          this.onPluginsChanged?.();
          await this.load();
        } catch (err) {
          this.paintPluginStatus(`导入失败：${String(err?.message || err).slice(0, 240)}`, "err");
        }
      });
    }
    if (this.wsUploadBtnEl && this.wsUploadInputEl) {
      this.wsUploadBtnEl.addEventListener("click", () => this.wsUploadInputEl.click());
    }
    if (this.wsUploadInputEl) {
      this.wsUploadInputEl.addEventListener("change", async () => {
        const files = this.wsUploadInputEl.files;
        this.wsUploadInputEl.value = "";
        await this.uploadPickedFiles(files);
      });
    }
    if (this.wsUploadDirBtnEl && this.wsUploadDirInputEl) {
      this.wsUploadDirBtnEl.addEventListener("click", () => this.wsUploadDirInputEl.click());
    }
    if (this.wsUploadDirInputEl) {
      this.wsUploadDirInputEl.addEventListener("change", async () => {
        const files = this.wsUploadDirInputEl.files;
        this.wsUploadDirInputEl.value = "";
        await this.uploadPickedFiles(files);
      });
    }
    if (this.wsProjectAddBtnEl) {
      this.wsProjectAddBtnEl.addEventListener("click", async () => {
        const root = (this.wsProjectPathEl?.value || "").trim();
        const name = (this.wsProjectNameEl?.value || "").trim();
        if (!root) {
          this.paintProjectStatus("请先填写要添加的文件夹路径。", "err");
          this.wsProjectPathEl?.focus();
          return;
        }
        this.wsProjectAddBtnEl.disabled = true;
        this.paintProjectStatus(`正在添加项目 ${root}…`);
        try {
          const data = await this.api.addWorkspaceProject(root, name || undefined);
          this.wsPath = "";
          this.renderProjects({ projects: data?.projects, activeProjectId: data?.activeProjectId });
          this.onProjectsChanged?.(data?.projects);
          this.onProjectsChanged?.(data?.projects);
          this.paintProjectStatus(`已添加并切换到「${data?.project?.name || name || root}」。`, "ok");
          this.onPluginsChanged?.();
          await this.load();
        } catch (err) {
          this.paintProjectStatus(`添加失败：${String(err?.message || err).slice(0, 240)}`, "err");
        } finally {
          this.wsProjectAddBtnEl.disabled = false;
        }
      });
    }
  }

  render(d) {
    const tools = Array.isArray(d?.tools) ? d.tools : [];
    if (this.rootEl) {
      // 抽屉根目录显示当前会话绑定的工作区根（健康接口只给活动项目根，会话根以选择器为准）
      const wid = this.currentWorkspaceId();
      const projs = Array.isArray(d?.workspace?.projects) ? d.workspace.projects : [];
      const hit = wid ? projs.find((p) => p.id === wid) : null;
      this.rootEl.textContent = hit?.root || d?.workspace?.root || "workspace";
      this.rootEl.title = hit?.root || d?.workspace?.root || "";
    }
    if (this.countEl) this.countEl.textContent = String(tools.length);
    this.listEl.innerHTML = "";
    if (!tools.length) {
      const empty = document.createElement("div");
      empty.className = "agent-tool-empty";
      empty.textContent = "还没有工具注册。工具由服务端工具注册表提供。";
      this.listEl.appendChild(empty);
      return;
    }
    for (const t of tools) {
      const row = document.createElement("div");
      row.className = "agent-tool-row";
      const glyph = document.createElement("span");
      glyph.className = "agent-tool-glyph";
      glyph.setAttribute("aria-hidden", "true");
      glyph.textContent = toolGlyph(t.name);
      const main = document.createElement("div");
      main.className = "agent-tool-row-main";
      const name = document.createElement("b");
      name.textContent = TOOL_LABELS[t.name] || t.name;
      const sub = document.createElement("em");
      sub.textContent = t.name;
      main.append(name, sub);
      const meta = document.createElement("span");
      meta.className = "agent-tool-row-meta";
      meta.textContent = [t.kind, t.permission, t.environment].filter(Boolean).join(" · ");
      row.append(glyph, main, meta);
      this.listEl.appendChild(row);
    }
  }

  async load() {
    paintStatus(this.statusEl, "正在读取 harness 状态…");
    const [healthRes, pluginsRes, wsRes, projectsRes] = await Promise.allSettled([
      this.api.health(),
      typeof this.api.listPlugins === "function" ? this.api.listPlugins() : Promise.reject(new Error("no api")),
      typeof this.api.workspaceList === "function"
        ? this.api.workspaceList(this.wsPath, this.currentWorkspaceId())
        : Promise.reject(new Error("no api")),
      typeof this.api.listWorkspaceProjects === "function"
        ? this.api.listWorkspaceProjects()
        : Promise.reject(new Error("no api")),
    ]);
    if (healthRes.status === "fulfilled") {
      const d = healthRes.value;
      this.render(d);
      paintStatus(
        this.statusEl,
        `权限预设 ${d.permissionPreset || "standard"} · 最大工具轮次 ${d.maxToolRounds ?? "–"} · 服务 ${d.service || "harness"}`,
        "ok"
      );
    } else {
      if (this.countEl) this.countEl.textContent = "–";
      paintStatus(this.statusEl, "读取失败：请确认 AI 服务正在运行（node ai/server.mjs）。", "err");
    }
    if (pluginsRes.status === "fulfilled") {
      this.renderPlugins(pluginsRes.value?.plugins);
    } else if (this.pluginsListEl) {
      this.pluginsListEl.innerHTML = "";
      const empty = document.createElement("div");
      empty.className = "agent-tool-empty";
      empty.textContent = "插件列表读取失败（AI 服务可能未连接）。";
      this.pluginsListEl.appendChild(empty);
    }
    if (projectsRes.status === "fulfilled") {
      this.renderProjects(projectsRes.value);
    } else if (this.wsProjectsListEl) {
      this.wsProjectsListEl.innerHTML = "";
      const empty = document.createElement("div");
      empty.className = "agent-tool-empty";
      empty.textContent = "工作区项目读取失败（AI 服务可能未连接）。";
      this.wsProjectsListEl.appendChild(empty);
    }
    if (wsRes.status === "fulfilled") {
      this.renderWsFiles(wsRes.value);
    } else if (this.wsListEl) {
      this.wsListEl.innerHTML = "";
      const empty = document.createElement("div");
      empty.className = "agent-tool-empty";
      empty.textContent = "工作区列表读取失败（AI 服务可能未连接）。";
      this.wsListEl.appendChild(empty);
    }
  }
}

export function makeVisionTestImage() {
  const c = document.createElement("canvas");
  c.width = 180;
  c.height = 130;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#0b141c";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = "#7fe0a2";
  ctx.beginPath();
  ctx.arc(90, 52, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#eafff0";
  ctx.font = "16px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("VISION TEST", 90, 106);
  return c.toDataURL("image/png");
}

export class SettingsDrawer {
  constructor({ els, api, onConfigSaved }) {
    this.els = els;
    this.api = api;
    this.onConfigSaved = onConfigSaved;
    this.presets = { ...PROVIDER_DEFAULTS };
    this.bind();
  }

  applyConfig(cfg) {
    if (!cfg) return;
    const e = this.els;
    if (cfg.presets) this.presets = { ...PROVIDER_DEFAULTS, ...cfg.presets };
    if (cfg.provider && [...e.provider.options].some((o) => o.value === cfg.provider)) {
      e.provider.value = cfg.provider;
    }
    e.base.value = cfg.baseURL || "";
    e.model.value = cfg.model || "";
    e.key.value = "";
    e.key.placeholder = cfg.hasKey ? "已配置，留空不修改" : "填入 API Key";
    paintStatus(
      e.status,
      cfg.hasKey ? `已配置 · ${cfg.provider} / ${cfg.model}` : "未配置 API Key；填写后保存，或在 ai/.env 中填写",
      cfg.hasKey ? "ok" : ""
    );

    e.visionBase.value = cfg.visionBaseURL || "";
    e.visionModel.value = cfg.visionModel || "";
    e.visionKey.value = "";
    e.visionKey.placeholder = cfg.hasVisionKey ? "已配置，留空不修改" : "填入视觉服务 Key";
    if (cfg.visionReady) {
      paintStatus(e.visionStatus, `识图已就绪 · ${cfg.visionModel || cfg.model}`, "ok");
    } else if (cfg.visionModel) {
      paintStatus(e.visionStatus, "已填视觉模型，但缺少可用的 Key", "err");
    } else {
      paintStatus(e.visionStatus, "留空表示复用上面的对话服务商；纯文本模型无法识图");
    }
  }

  async load() {
    try {
      this.applyConfig(await this.api.getConfig());
    } catch (_) {
      paintStatus(this.els.status, "AI 服务未启动：请先运行 node ai/server.mjs 后刷新", "err");
    }
  }

  async push() {
    const e = this.els;
    const data = await this.api.saveConfig({
      provider: e.provider.value,
      baseURL: e.base.value.trim(),
      model: e.model.value.trim(),
      apiKey: e.key.value.trim(),
      visionBaseURL: e.visionBase.value.trim(),
      visionModel: e.visionModel.value.trim(),
      visionApiKey: e.visionKey.value.trim(),
    });
    this.applyConfig(data.config);
    this.onConfigSaved?.();
    return data;
  }

  bind() {
    const e = this.els;
    e.provider.addEventListener("change", () => {
      const p = this.presets[e.provider.value] || PROVIDER_DEFAULTS[e.provider.value];
      if (!p) return;
      if (!e.base.value || e.base.dataset.auto !== "0") e.base.value = p.baseURL;
      if (!e.model.value || e.model.dataset.auto !== "0") e.model.value = p.model;
      e.base.dataset.auto = "1";
      e.model.dataset.auto = "1";
    });
    e.base.addEventListener("input", () => (e.base.dataset.auto = "0"));
    e.model.addEventListener("input", () => (e.model.dataset.auto = "0"));

    e.save.addEventListener("click", async () => {
      e.save.disabled = true;
      paintStatus(e.status, "保存中…");
      try {
        const data = await this.push();
        const vReady = data.config?.visionReady;
        paintStatus(
          e.status,
          data.config?.hasKey
            ? `已保存。${vReady ? "识图已就绪" : "识图未就绪"}。API Key 只保存在本机 .run/ai-config.json。`
            : "已保存，但还没有 API Key。",
          "ok"
        );
      } catch (err) {
        paintStatus(e.status, `保存失败：${String(err.message || err).slice(0, 200)}`, "err");
      } finally {
        e.save.disabled = false;
      }
    });

    e.test.addEventListener("click", async () => {
      e.test.disabled = true;
      paintStatus(e.status, "保存并测试连接…");
      try {
        await this.push();
        const data = await this.api.testConnection();
        paintStatus(e.status, `连接正常 · ${data.model || e.model.value} · ${data.latencyMs}ms`, "ok");
      } catch (err) {
        paintStatus(e.status, `连接失败：${String(err.message || err).slice(0, 240)}`, "err");
      } finally {
        e.test.disabled = false;
      }
    });

    e.visionTest.addEventListener("click", async () => {
      e.visionTest.disabled = true;
      paintStatus(e.visionStatus, "保存配置并测试识图…");
      try {
        await this.push();
        const data = await this.api.testVision(makeVisionTestImage());
        paintStatus(
          e.visionStatus,
          `识图正常 · ${data.model || e.visionModel.value || ""} · ${String(data.sample || "").slice(0, 60)}`,
          "ok"
        );
      } catch (err) {
        paintStatus(e.visionStatus, `识图失败：${String(err.message || err).slice(0, 240)}`, "err");
      } finally {
        e.visionTest.disabled = false;
      }
    });

    e.visionClear.addEventListener("click", async () => {
      if (!window.confirm("清除已保存的视觉 API Key？")) return;
      try {
        const data = await this.api.saveConfig({ clearVisionKey: true });
        this.applyConfig(data.config);
        this.onConfigSaved?.();
        paintStatus(e.visionStatus, "已清除视觉 API Key");
      } catch (err) {
        paintStatus(e.visionStatus, `清除失败：${String(err.message || err).slice(0, 200)}`, "err");
      }
    });
  }
}
