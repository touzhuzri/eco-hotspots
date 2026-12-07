import { defineTool } from "../core/tool-contract.mjs";

/** 知识库工具：每轮最多显式检索 3 次；hits 只进前端引用卡，不回填模型上下文。 */
export function createKnowledgeTools(knowledge) {
  return [
    defineTool({
      name: "search_knowledge",
      description:
        "检索用户上传的知识库（PDF/Word/Excel/PPT/CSV/文本），返回最相关的段落。问题涉及用户上传的课程资料、论文、报告、讲义，或自动检索结果不够时使用。query 用具体关键词，不要传整段问题。结果必须标注《文件名》第 N 段；知识库没有的信息要明说。",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "检索关键词，中英文均可" },
          limit: { type: "number", description: "返回段落数，1–8，默认 5" },
        },
        required: ["query"],
      },
      permission: "read",
      timeoutMs: 90000,
      isConcurrencySafe: () => true,
      async execute(args, ctx = {}) {
        const state = ctx.state || {};
        const max = 3;
        if ((state.kbCalls || 0) >= max) {
          return {
            ok: false,
            error: `本轮已检索知识库 ${max} 次，请直接基于已有段落回答。`,
          };
        }
        state.kbCalls = (state.kbCalls || 0) + 1;

        if (!knowledge.stats().docs) {
          return { ok: true, results: [], note: "知识库还是空的。" };
        }
        const hits = await knowledge.search(args?.query, {
          limit: Math.max(1, Math.min(8, Number(args?.limit) || 5)),
          minScore: 0.26,
        });
        return {
          ok: true,
          count: hits.length,
          results: hits.map((h) => ({
            source: `《${h.docName}》第 ${h.chunk} 段`,
            score: h.score,
            text: h.text.slice(0, 1600),
          })),
          hits: knowledge.publicHits(hits),
          note: hits.length
            ? "引用时写《文件名》第 N 段。"
            : "知识库里没有找到相关内容，请如实说明。",
        };
      },
      presentResult(_args, result) {
        return {
          modelResult: result?.hits ? { ...result, hits: undefined } : result,
          events:
            Array.isArray(result?.hits) && result.hits.length
              ? [{ type: "source", items: result.hits }]
              : [],
        };
      },
    }),
  ];
}
