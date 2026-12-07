/** 工作区文件工具包：list_files / read_file / write_file / edit_file（按请求级工作区根解析）。 */
import { defineTool } from "../core/tool-contract.mjs";

function ws(ctx) {
  return ctx?.workspace || null;
}

function optsOf(ctx) {
  return ctx?.workspaceRoot ? { root: ctx.workspaceRoot } : {};
}

export function createWorkspaceTools(workspace) {
  return [
    defineTool({
      name: "list_files",
      kind: "workspace",
      description: "列出工作区内某目录的内容（相对路径，空字符串为根目录）。只读。",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string", description: "相对目录路径，缺省为工作区根目录" },
        },
      },
      permission: "read",
      timeoutMs: 10000,
      isConcurrencySafe: () => true,
      execute: async (args, ctx) => (ws(ctx) || workspace).list(String(args?.path || ""), optsOf(ctx)),
    }),
    defineTool({
      name: "read_file",
      kind: "workspace",
      description: "读取工作区内的文本文件（上限 256KB）。路径为相对工作区根的路径。",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string", description: "相对路径，如 notes/todo.md" },
        },
        required: ["path"],
      },
      permission: "read",
      timeoutMs: 10000,
      isConcurrencySafe: () => true,
      execute: async (args, ctx) => (ws(ctx) || workspace).read(String(args?.path || ""), optsOf(ctx)),
    }),
    defineTool({
      name: "write_file",
      kind: "workspace",
      description: "把文本写入工作区文件（自动创建父目录，覆盖已有文件，上限 1MB）。写代码、笔记、数据文件时用。",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string", description: "相对路径，如 src/app.js" },
          content: { type: "string", description: "完整文件内容" },
        },
        required: ["path", "content"],
      },
      permission: "write",
      timeoutMs: 10000,
      isConcurrencySafe: false,
      execute: async (args, ctx) =>
        (ws(ctx) || workspace).write(String(args?.path || ""), String(args?.content ?? ""), optsOf(ctx)),
    }),
    defineTool({
      name: "edit_file",
      kind: "workspace",
      description:
        "对工作区文件做一次精确替换：old_text 必须在文件中唯一出现。适合小改；大改请用 write_file 重写。",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string", description: "相对路径" },
          old_text: { type: "string", description: "要替换的原文（文件中唯一）" },
          new_text: { type: "string", description: "替换后的文本" },
        },
        required: ["path", "old_text", "new_text"],
      },
      permission: "write",
      timeoutMs: 10000,
      isConcurrencySafe: false,
      execute: async (args, ctx) =>
        (ws(ctx) || workspace).edit(
          String(args?.path || ""),
          String(args?.old_text ?? ""),
          String(args?.new_text ?? ""),
          optsOf(ctx)
        ),
    }),
  ];
}
