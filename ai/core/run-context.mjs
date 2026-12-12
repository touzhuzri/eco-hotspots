/**
 * 请求级运行上下文：每个聊天按创建时间拥有独立工作区分区。
 * 工具只看到 ctx.workspaceRoot（当前会话分区），不会跨聊天读取其他中间产物。
 * projectRoot 仅供文件下载与内部路径映射，不暴露给文件工具。
 */
import { mkdirSync } from "node:fs";
import { join, relative } from "node:path";

function safeSessionSegment(value) {
  return String(value || "anonymous")
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .slice(0, 96) || "anonymous";
}

function partitionStamp(iso) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

export function createRunContext({ workspace = null, workspaceId = null, sessionId = null, state = null } = {}) {
  const project = workspace && typeof workspace.getProject === "function"
    ? workspace.getProject(workspaceId)
    : null;
  const projectRoot = project?.root || workspace?.root || null;
  const normalizedSessionId = sessionId ? String(sessionId) : null;
  const sessionState = state && typeof state === "object" ? state : { todo: [], memory: {}, task: null, workflow: null };

  if (!sessionState.workspacePartition) {
    const createdAt = new Date().toISOString();
    const id = normalizedSessionId
      ? `${partitionStamp(createdAt)}-${safeSessionSegment(normalizedSessionId).slice(-16)}`
      : `${partitionStamp(createdAt)}-${Math.random().toString(36).slice(2, 8)}`;
    sessionState.workspacePartition = { id, createdAt };
  }
  const partition = sessionState.workspacePartition;
  const sessionRoot = projectRoot ? join(projectRoot, ".agent-sessions", partition.id) : null;
  if (sessionRoot) {
    try { mkdirSync(sessionRoot, { recursive: true }); } catch (_) {}
  }

  return {
    workspace,
    workspaceId: project?.id || workspaceId || "default",
    // 文件工具唯一可见根：当前聊天分区
    workspaceRoot: sessionRoot,
    sessionRoot,
    projectRoot,
    sessionRelative: projectRoot && sessionRoot ? relative(projectRoot, sessionRoot).replace(/\\/g, "/") : "",
    partition,
    sessionId: normalizedSessionId,
    state: sessionState,
  };
}

/** 从 ctx 中取当前聊天分区根（工具层统一入口）。 */
export function workspaceRootOf(ctx) {
  return ctx?.sessionRoot || ctx?.workspaceRoot || ctx?.workspace?.root || null;
}