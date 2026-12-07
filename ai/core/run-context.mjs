/**
 * 请求级运行上下文（DSH per-session cwd 的本项目适配）：
 * 一次对话绑定其会话的工作区根与状态引用，工具经 ctx.workspaceRoot 解析文件根。
 * 不再依赖全局单例 workspace.root（切换会话即切换根目录）。
 */
export function createRunContext({ workspace = null, workspaceId = null, sessionId = null, state = null } = {}) {
  const project = workspace && typeof workspace.getProject === "function"
    ? workspace.getProject(workspaceId)
    : null;
  const root = project?.root || workspace?.root || null;
  return {
    workspace,
    workspaceId: project?.id || workspaceId || "default",
    workspaceRoot: root,
    sessionId: sessionId ? String(sessionId) : null,
    state: state && typeof state === "object" ? state : { todo: [], memory: {}, task: null },
  };
}

/** 从 ctx 中取请求级工作区根（工具层统一入口）。 */
export function workspaceRootOf(ctx) {
  return ctx?.workspaceRoot || ctx?.workspace?.root || null;
}
