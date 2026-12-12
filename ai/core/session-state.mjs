/**
 * 会话运行状态存储（harness）：todo/memory 按 sessionId 跨请求保留。
 *
 * 前端 localStorage 负责消息历史持久化；这里只存工具状态
 * （todo 清单、会话记忆），键为 sessionId，内存表 + .run/session-state.json 落盘。
 * 状态随对话连续性走，不写业务数据；超限时清理最旧会话。
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { normalizeTask } from "./task-state.mjs";

const MAX_SESSIONS = 200;

export class SessionStateStore {
  constructor({ statePath = null } = {}) {
    this.statePath = statePath;
    this.map = new Map();
    this._load();
  }

  _load() {
    if (!this.statePath || !existsSync(this.statePath)) return;
    try {
      const raw = JSON.parse(readFileSync(this.statePath, "utf8"));
      if (raw && typeof raw === "object" && !Array.isArray(raw)) {
        for (const [k, v] of Object.entries(raw)) {
          if (v && typeof v === "object") this.map.set(String(k), v);
        }
      }
    } catch (err) {
      console.warn(`[session-state] 状态文件读取失败，按空状态处理：${err?.message || err}`);
    }
  }

  _save() {
    if (!this.statePath) return;
    try {
      mkdirSync(dirname(this.statePath), { recursive: true });
      const obj = {};
      for (const [k, v] of this.map) obj[k] = v;
      writeFileSync(this.statePath, JSON.stringify(obj, null, 2) + "\n", "utf8");
    } catch (err) {
      console.warn(`[session-state] 状态保存失败：${err?.message || err}`);
    }
  }

  /** 取会话状态引用（不存在则新建空状态并记账）。task 归一化后挂在 s.task。 */
  get(sessionId) {
    const id = String(sessionId || "").trim();
    if (!id) return null;
    let s = this.map.get(id);
    if (!s) {
      s = { todo: [], memory: {}, task: null, workflow: null, workspacePartition: null, counters: null, updatedAt: new Date().toISOString() };
      this.map.set(id, s);
      this._prune();
    }
    s.task = normalizeTask(s.task);
    return s;
  }

  peek(sessionId) {
    const id = String(sessionId || "").trim();
    return id ? this.map.get(id) || null : null;
  }

  /** 写回状态并刷新时间戳（state 为引用时也安全）。task 一并归一化落盘。 */
  put(sessionId, state) {
    const id = String(sessionId || "").trim();
    if (!id || !state || typeof state !== "object") return;
    state.todo = Array.isArray(state.todo) ? state.todo : [];
    state.memory = state.memory && typeof state.memory === "object" ? state.memory : {};
    state.task = normalizeTask(state.task);
    state.updatedAt = new Date().toISOString();
    this.map.set(id, state);
    this._prune();
    this._save();
  }

  remove(sessionId) {
    const id = String(sessionId || "").trim();
    if (!id) return null;
    const removed = this.map.get(id) || null;
    if (this.map.delete(id)) this._save();
    return removed;
  }

  _prune() {
    if (this.map.size <= MAX_SESSIONS) return;
    const sorted = [...this.map.entries()].sort(
      (a, b) => String(a[1]?.updatedAt || "").localeCompare(String(b[1]?.updatedAt || ""))
    );
    for (const [k] of sorted.slice(0, this.map.size - MAX_SESSIONS)) this.map.delete(k);
  }
}

export function createSessionStateStore(options) {
  return new SessionStateStore(options);
}
