/**
 * 会话存储：localStorage 中的 { sessions, activeId }。
 * 迁移策略：沿用旧键 eco-agent-sessions-v1，旧数据直接读入（结构兼容）。
 * 超限时去掉已缓存图片 dataUrl 重试一次（保持旧行为）。
 */
import { uid } from "./format.js";

export const SESSION_STORAGE_KEY = "eco-agent-sessions-v1";

export const DEFAULT_WORKSPACE_ID = "default";
/** 未绑定工作区：普通聊天可用，文件工具/浏览走沙箱兜底（前端显示引导）。 */
export const NO_WORKSPACE_ID = "none";

export function createSessionObject({ workspaceId } = {}) {
  const wid = String(workspaceId || "").trim();
  return {
    id: uid(),
    title: "新建会话",
    createdAt: Date.now(),
    updatedAt: Date.now(),
    // 会话工作区："" / "none" = 未绑定（新建默认，可在＋菜单选）；"default" = 沙箱；uuid = 本地项目
    workspaceId: wid || NO_WORKSPACE_ID,
    pinned: false,
    archived: false,
    messages: [],
  };
}

/** 取会话的工作区 id：旧会话无字段按未绑定读（新建/旧会话迁移口径一致）。 */
export function sessionWorkspaceId(session) {
  const wid = String(session?.workspaceId || "").trim();
  return wid || NO_WORKSPACE_ID;
}

/** 发给后端的 workspaceId：未绑定时显式传 default 沙箱，与服务端兜底一致。 */
export function wireWorkspaceId(session) {
  const wid = sessionWorkspaceId(session);
  return !wid || wid === NO_WORKSPACE_ID ? DEFAULT_WORKSPACE_ID : wid;
}

export function isWorkspaceBound(session) {
  const wid = sessionWorkspaceId(session);
  return !!wid && wid !== NO_WORKSPACE_ID;
}

export class SessionStore {
  constructor({ storage = null, key = SESSION_STORAGE_KEY } = {}) {
    this.storage = storage || globalThis.localStorage;
    this.key = key;
    this.sessions = [];
    this.activeId = null;
    this.persistTimer = 0;
    this.load();
  }

  load() {
    try {
      const raw = JSON.parse(this.storage?.getItem(this.key) || "null");
      if (raw && Array.isArray(raw.sessions)) {
        this.sessions = raw.sessions.filter((s) => s && Array.isArray(s.messages));
        this.activeId = raw.activeId || null;
      }
    } catch (_) {
      this.sessions = [];
      this.activeId = null;
    }
    this.active();
  }

  /** 确保存在当前会话（无则建一个） */
  active() {
    let s = this.sessions.find((x) => x.id === this.activeId);
    if (!s) {
      s = this.sessions[0] || null;
      if (!s) {
        s = createSessionObject();
        this.sessions.unshift(s);
      }
      this.activeId = s.id;
    }
    return s;
  }

  create(opts = {}) {
    const s = createSessionObject(opts);
    this.sessions.unshift(s);
    this.activeId = s.id;
    this.persist();
    return s;
  }

  switchTo(id) {
    if (id === this.activeId) return false;
    if (!this.sessions.some((x) => x.id === id)) return false;
    this.activeId = id;
    this.persist();
    return true;
  }

  /** 把某会话绑定到指定工作区项目（＋菜单/顶部选择器用）；空 id 解绑（未绑定）。 */
  setWorkspaceId(id, workspaceId) {
    const s = this.sessions.find((x) => x.id === id);
    if (!s) return null;
    const wid = String(workspaceId || "").trim() || NO_WORKSPACE_ID;
    if (sessionWorkspaceId(s) === wid) return s;
    s.workspaceId = wid;
    s.updatedAt = Date.now();
    this.persist();
    return s;
  }

  setPinned(id, pinned) {
    const s = this.sessions.find((x) => x.id === id);
    if (!s) return null;
    s.pinned = !!pinned;
    this.persist();
    return s;
  }

  setArchived(id, archived) {
    const s = this.sessions.find((x) => x.id === id);
    if (!s) return null;
    s.archived = !!archived;
    s.updatedAt = Date.now();
    this.persist();
    return s;
  }

  remove(id) {
    const target = this.sessions.find((x) => x.id === id);
    if (!target) return null;
    this.sessions = this.sessions.filter((x) => x.id !== id);
    if (this.activeId === id) {
      if (!this.sessions.length) this.sessions.push(createSessionObject());
      this.activeId = this.sessions[0].id;
    }
    this.persist();
    return target;
  }

  touch(session) {
    if (session) session.updatedAt = Date.now();
  }

  persist() {
    try {
      this.storage.setItem(this.key, JSON.stringify({ sessions: this.sessions, activeId: this.activeId }));
    } catch (_) {
      // 内存超限时去掉已缓存的图片 dataUrl 再试一次
      try {
        const slim = JSON.parse(JSON.stringify({ sessions: this.sessions, activeId: this.activeId }));
        for (const s of slim.sessions) {
          for (const m of s.messages) {
            if (m.file) m.file.dataUrl = undefined;
          }
        }
        this.storage.setItem(this.key, JSON.stringify(slim));
      } catch (e) {
        console.warn("[agent] 会话保存失败", e);
      }
    }
  }

  persistSoon() {
    if (this.persistTimer) return;
    this.persistTimer = setTimeout(() => {
      this.persistTimer = 0;
      this.persist();
    }, 400);
  }
}
