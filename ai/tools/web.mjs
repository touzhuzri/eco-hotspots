import { defineTool } from "../core/tool-contract.mjs";

/** 联网工具：外部访问权限，每轮最多 3 次，避免模型反复换词重试。 */
export function createWebTools(webSearchService) {
  return [
    defineTool({
      name: "web_search",
      description:
        "联网搜索公开网页。只在以下情况使用：问题超出 LOTUS/世界树数据范围、本地工具查不到或不完整、用户明确要求联网/查最新资料/新闻。LOTUS 能回答的统计问题必须优先用 query_molecules，不要用本工具替代。查询中文分子名时尽量同时给出英文名（例如「青蒿素 artemisinin」），结果会准确很多。结果不是 LOTUS 数据，回答时必须注明“来自网络”并附来源链接。",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "搜索关键词，尽量具体，中英双语更好，例如「槲皮素 quercetin 最新研究 2024」",
          },
          limit: { type: "number", description: "返回条数，1–8，默认 5" },
        },
        required: ["query"],
      },
      permission: "external",
      timeoutMs: 60000,
      isConcurrencySafe: () => false,
      async execute(args, ctx = {}) {
        const state = ctx.state || {};
        const max = 3;
        if ((state.webCalls || 0) >= max) {
          return {
            ok: false,
            error: `本轮已联网搜索 ${max} 次，请直接基于已有结果回答，不要继续搜索。`,
          };
        }
        state.webCalls = (state.webCalls || 0) + 1;
        return webSearchService.search(args || {});
      },
    }),
  ];
}
