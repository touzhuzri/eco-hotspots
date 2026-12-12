/** 通用文件交付工具：仅允许交付当前聊天分区内的产物。 */
import { isAbsolute, relative, resolve } from "node:path";
import { defineTool } from "../core/tool-contract.mjs";
import { workspaceArtifact } from "../core/artifacts.mjs";

export function createArtifactTools() {
  return [
    defineTool({
      name: "deliver_file",
      kind: "artifact",
      description:
        "把当前聊天分区内已经生成的文件直接交付到聊天中。path 必须是当前聊天分区内的相对路径；不能读取或交付其他聊天的文件。",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string", description: "当前聊天分区内的相对文件路径" },
          title: { type: "string", description: "文件卡片标题，可选" },
          caption: { type: "string", description: "一句交付说明，可选" },
        },
        required: ["path"],
      },
      permission: "read",
      timeoutMs: 5000,
      isConcurrencySafe: () => true,
      execute: async (args, ctx = {}) => {
        try {
          const sessionRoot = ctx?.sessionRoot || ctx?.workspaceRoot;
          const projectRoot = ctx?.projectRoot || ctx?.workspaceRoot;
          const absolute = resolve(sessionRoot, String(args?.path || ""));
          const sessionRelative = relative(sessionRoot, absolute);
          if (!sessionRelative || sessionRelative.startsWith("..") || isAbsolute(sessionRelative)) throw new Error("deliver_file 只允许当前聊天分区内的文件");
          const projectRelative = relative(projectRoot, absolute);
          if (!projectRelative || projectRelative.startsWith("..") || isAbsolute(projectRelative)) {
            throw new Error("deliver_file 只允许当前聊天分区内的文件");
          }
          const file = workspaceArtifact({
            workspaceRoot: projectRoot,
            workspaceId: ctx?.workspaceId,
            path: projectRelative.replace(/\\/g, "/"),
            title: args?.title,
            caption: args?.caption,
          });
          return { ok: true, file };
        } catch (error) {
          return { ok: false, error: String(error?.message || error), code: "invalid_args" };
        }
      },
      presentResult: (_args, result) =>
        result?.ok && result?.file ? { events: [{ type: "file", file: result.file }] } : { events: [] },
    }),
  ];
}
