/**
 * plugin_manager 工具（对齐 DSH agent-facing 插件管理契约）：
 * Agent 在工作区内写好插件包后，可自行安装/启停/卸载并在同轮次后续调用其工具。
 * 安装源限定工作区目录（与用户抽屉的 install-from-workspace 同一路径），
 * 不接受远程 registry/git/tarball，保证本机可信边界。
 */
import { defineTool } from "../core/tool-contract.mjs";

export function createPluginManagerTools({ plugins, workspace } = {}) {
  if (!plugins) return [];
  const manager = typeof plugins.manageByTool === "function" ? plugins : null;
  if (!manager) return [];
  return [
    defineTool({
      name: "plugin_manager",
      kind: "plugin",
      description:
        "管理当前 profile 的插件/list 与安装：list_plugins 列插件、list_bundles 列包、set_plugin 启停、install_bundle 用 target=工作区内插件目录相对路径 安装、remove_bundle 卸载。安装前先在工作区按 harness.plugin.json + 入口模块写好插件包。结果里的 application 是权威状态：applied 表示已生效、其工具在后续轮次可调用；failed 时按 nextStep 处理并如实告知用户，不要编造已安装。",
      parameters: {
        type: "object",
        properties: {
          action: {
            type: "string",
            enum: ["list_plugins", "list_bundles", "set_plugin", "install_bundle", "remove_bundle"],
            description: "管理动作：列插件 / 列包 / 启停 / 安装工作区插件包 / 卸载",
          },
          target: {
            type: "string",
            description: "插件 id（启停/卸载）或工作区内插件目录相对路径（安装），如 my-tools",
          },
          enabled: {
            type: "boolean",
            description: "set_plugin 与 install_bundle 时是否启用，缺省 true",
          },
        },
        required: ["action"],
      },
      permission: "write",
      timeoutMs: 30000,
      isConcurrencySafe: false,
      execute: async (args, ctx) => {
        void workspace;
        return manager.manageByTool({
          action: String(args?.action || ""),
          target: args?.target != null ? String(args.target) : "",
          enabled: args?.enabled !== false,
          workspaceRoot: ctx?.workspaceRoot || null,
        });
      },
    }),
  ];
}

export const PLUGIN_MANAGER_TOOL_NAME = "plugin_manager";
