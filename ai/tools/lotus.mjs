import { defineTool } from "../core/tool-contract.mjs";

/** LOTUS 领域工具包：筛选聚合、相似分子、元数据解释。 */
export function createLotusTools({ lotus, similarity }) {
  return [
    defineTool({
      name: "query_molecules",
      description:
        "按 LOTUS 字段筛选分子并聚合。筛选字段直接放在参数顶层（不要嵌套 filters）。classes 使用拉丁分类名（如 Flavonoids/Flavones、Alkaloids、Terpenoids），family 是来源科（如 Fabaceae/Asteraceae）。不要编造数字，必须先调用本工具。",
      parameters: {
        type: "object",
        properties: {
          class_contains: { type: "string", description: "分类名包含，如 Flavon" },
          classes: { type: "array", items: { type: "string" } },
          family: { type: "string", description: "来源科，如 Asteraceae" },
          mass_min: { type: "number" },
          mass_max: { type: "number" },
          xlogp_min: { type: "number" },
          xlogp_max: { type: "number" },
          formula: { type: "string" },
          name_contains: { type: "string" },
          group_by: { type: "string", enum: ["family", "class"] },
          group_limit: { type: "number" },
          limit: { type: "number" },
        },
      },
      permission: "read",
      timeoutMs: 30000,
      isConcurrencySafe: () => true,
      execute: async (args) => lotus.query(args || {}),
    }),
    defineTool({
      name: "find_similar",
      description:
        "用 RDKit Morgan 指纹 + Tanimoto 找结构相似分子。输入 LOTUS InChIKey。用户问“和这个分子相似的”时使用。",
      parameters: {
        type: "object",
        properties: {
          inchikey: { type: "string" },
          limit: { type: "number" },
        },
        required: ["inchikey"],
      },
      permission: "read",
      timeoutMs: 60000,
      isConcurrencySafe: () => true,
      execute: async (args) => similarity.findSimilar(args || {}),
    }),
    defineTool({
      name: "explain",
      description:
        "获取指定 InChIKey 的 LOTUS 元数据（名称、分类、来源科、分子式、质量、XLogP），用于带出处的解释。",
      parameters: {
        type: "object",
        properties: {
          inchikeys: { type: "array", items: { type: "string" } },
        },
      },
      permission: "read",
      timeoutMs: 30000,
      isConcurrencySafe: () => true,
      execute: async (args) => lotus.explain(args || {}),
    }),
  ];
}
