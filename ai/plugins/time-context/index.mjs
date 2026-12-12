/**
 * 示例内置插件：当前时间工具。
 * 入口导出 activate(ctx)：ctx 提供 plugin/config/workspace/registerTool/log。
 * 返回 { tools } 的工具定义为纯对象，宿主用 defineTool 统一校验与注册。
 */
export function activate(ctx) {
  ctx.log("time-context 已激活");
  return {
    tools: [
      {
        name: "now_time",
        kind: "time",
        permission: "read",
        timeoutMs: 5000,
        description:
          "获取当前本地日期与时间（ISO 字符串、本地字符串与时间戳）。回答今天几号、现在几点、时区等问题时调用，不要凭记忆编造当前时间。",
        parameters: { type: "object", properties: {} },
        isConcurrencySafe: () => true,
        execute: async () => {
          const d = new Date();
          return {
            ok: true,
            now: d.toISOString(),
            local: d.toLocaleString("zh-CN", { hour12: false }),
            timestamp: d.getTime(),
          };
        },
      },
    ],
  };
}
