/**
 * Append-only 会话事件日志（P1）：每会话一份 JSONL，按 seq 递增追加。
 *
 * 事件信封：{ seq, ts, sessionId, type, payload }
 * 类型：chat.started / chat.completed / chat.error / message.delta / tool.called /
 *       tool.result / task.state / context.budget / approval.requested / approval.decided /
 *       session.archived / session.deleted / session.restored ...（未知类型原样保留，便于回放兼容）
 *
 * 存储：内存索引 + <root>/<sessionId>.jsonl 落盘（创建目录）；单会话上限条数轮转内存窗，
 * 磁盘只追加不重写（删除会话时显式删文件）。本模块不发 SSE、不碰前端。
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { normalizeTask } from "./task-state.mjs";

const MAX_EVENTS_PER_SESSION = 2000;
const MAX_PAYLOAD_CHARS = 20000;

function safeId(id) {
  const s = String(id || "").replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 128);
  return s || "unknown";
}

function slimPayload(payload) {
  if (!payload || typeof payload !== "object") return payload ?? null;
  let text;
  try {
    text = JSON.stringify(payload);
  } catch (_) {
    return { note: "payload 无法序列化" };
  }
  if (text.length <= MAX_PAYLOAD_CHARS) return payload;
  return { truncated: true, preview: text.slice(0, 2000), note: "事件载荷过大已截断预览" };
}

export class SessionEventLog {
  constructor({ root = null } = {}) {
    this.root = root;
    this.index = new Map(); // sessionId -> { events: [], nextSeq }
    if (this.root) {
      try { mkdirSync(this.root, { recursive: true }); } catch (_) {}
    }
  }

  #file(sessionId) {
    return this.root ? join(this.root, `${safeId(sessionId)}.jsonl`) : null;
  }

  #entry(sessionId) {
    const id = safeId(sessionId);
    let e = this.index.get(id);
    if (!e) {
      e = { events: [], nextSeq: 1 };
      this.index.set(id, e);
      this.#loadFromDisk(id, e);
    }
    return e;
  }

  #loadFromDisk(id, entry) {
    const file = this.#file(id);
    if (!file || !existsSync(file)) return;
    try {
      const raw = readFileSync(file, "utf8");
      for (const line of raw.split("\n")) {
        if (!line.trim()) continue;
        try {
          const ev = JSON.parse(line);
          if (ev && typeof ev.seq === "number") {
            entry.events.push(ev);
            entry.nextSeq = Math.max(entry.nextSeq, ev.seq + 1);
          }
        } catch (_) {}
      }
      if (entry.events.length > MAX_EVENTS_PER_SESSION) {
        entry.events = entry.events.slice(-MAX_EVENTS_PER_SESSION);
      }
    } catch (_) {}
  }

  /** 追加一条事件并落盘；返回信封。 */
  append(sessionId, type, payload = null) {
    const id = safeId(sessionId);
    const entry = this.#entry(id);
    const ev = {
      seq: entry.nextSeq++,
      ts: new Date().toISOString(),
      sessionId: id,
      type: String(type || "unknown"),
      payload: slimPayload(payload),
    };
    entry.events.push(ev);
    if (entry.events.length > MAX_EVENTS_PER_SESSION) {
      entry.events = entry.events.slice(-MAX_EVENTS_PER_SESSION);
    }
    const file = this.#file(id);
    if (file) {
      try { appendFileSync(file, JSON.stringify(ev) + "\n", "utf8"); } catch (_) {}
    }
    return ev;
  }

  /** 读取事件（内存窗；支持 afterSeq 增量拉取供回放/轮询）。 */
  list(sessionId, { afterSeq = 0, limit = 500 } = {}) {
    const entry = this.#entry(String(sessionId));
    const from = Number(afterSeq) || 0;
    const lim = Math.max(1, Math.min(2000, Number(limit) || 500));
    const events = entry.events.filter((e) => e.seq > from).slice(0, lim);
    return { sessionId: safeId(sessionId), events, nextSeq: entry.nextSeq, total: entry.events.length };
  }

  has(sessionId) {
    return this.index.has(safeId(sessionId));
  }

  /** 删除会话日志（内存 + 磁盘）。 */
  remove(sessionId) {
    const id = safeId(sessionId);
    const hadMemory = this.index.delete(id);
    const file = this.#file(id);
    let hadDisk = false;
    if (file && existsSync(file)) {
      try { rmSync(file, { force: true }); hadDisk = true; } catch (_) {}
    }
    return hadMemory || hadDisk;
  }

  /** 已知会话 id 列表（内存索引；磁盘文件在下次 list 时懒加载）。 */
  sessionIds() {
    const ids = new Set(this.index.keys());
    if (this.root && existsSync(this.root)) {
      try {
        for (const name of readdirSync(this.root)) {
          if (name.endsWith(".jsonl")) ids.add(name.slice(0, -".jsonl".length));
        }
      } catch (_) {}
    }
    return [...ids];
  }
}

export function createSessionEventLog(options) {
  return new SessionEventLog(options);
}

/**
 * 状态重建（纯函数）：从事件序列重建任务/工具轨迹摘要/预算指标。
 * task.state 事件给出权威任务快照（取最后一条）；tool.result 按序还原轨迹；
 * context.budget 取最后一条指标。未知类型忽略。
 */
export function rebuildSessionState(events = []) {
  let task = null;
  const tools = [];
  let budget = null;
  let errors = 0;
  for (const ev of Array.isArray(events) ? events : []) {
    if (!ev || typeof ev !== "object") continue;
    const p = ev.payload || {};
    if (ev.type === "task.state") {
      task = normalizeTask(p.task);
    } else if (ev.type === "tool.result") {
      tools.push({
        name: String(p.name || ""),
        round: p.round ?? null,
        ok: p.ok === true,
        code: p.code || null,
        durationMs: p.durationMs ?? null,
        attempts: p.attempts ?? null,
        ts: ev.ts || null,
      });
    } else if (ev.type === "context.budget") {
      budget = p;
    } else if (ev.type === "chat.error") {
      errors += 1;
    }
  }
  return { task, tools, budget, errors, eventCount: Array.isArray(events) ? events.length : 0 };
}
