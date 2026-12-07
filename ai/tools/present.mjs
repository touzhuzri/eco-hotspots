import { defineTool } from "../core/tool-contract.mjs";

const SCENE_TITLES = {
  focus: "带我去看",
  highlight: "高亮显示",
  reset: "回到总览",
};

/** 呈现与确认卡工具：图表直接呈现；场景动作只提案，由用户在前端确认后执行。 */
export function createPresentTools() {
  return [
    defineTool({
      name: "render_chart",
      description:
        "把整理好的数据画成图表并显示在聊天中。PPT/Excel/CSV 表格先提取数值，再用 series 画折线或散点；分类统计用 bar/treemap。相图、组成-温度曲线、浓度-响应曲线优先用 line/scatter，并明确 x_label/y_label。",
      parameters: {
        type: "object",
        properties: {
          type: { type: "string", enum: ["line", "scatter", "bar", "treemap"] },
          title: { type: "string" },

          subtitle: { type: "string", description: "可选副标题，例如实验名称或处理条件" },

          source: { type: "string", description: "可选数据来源，例如 PPT 第 24 页或上传文件名" },
          x_label: { type: "string" },
          y_label: { type: "string" },
          series: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                color: { type: "string" },
                points: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      x: { type: "number" },
                      y: { type: "number" },
                      label: { type: "string" },
                    },
                    required: ["x", "y"],
                  },
                },
              },
              required: ["name", "points"],
            },
          },
          data: {
            type: "array",
            items: {
              type: "object",
              properties: {
                label: { type: "string" },
                value: { type: "number" },
              },
              required: ["label", "value"],
            },
          },
        },
        required: ["type", "title"],
      },
      permission: "read",
      timeoutMs: 5000,
      execute: async (args) => ({ ok: true, spec: args || {} }),
      presentResult(_args, result) {
        return {
          events: result?.ok && result?.spec ? [{ type: "chart", spec: result.spec }] : [],
        };
      },
    }),
    defineTool({
      name: "scene_action",
      description:
        "提出世界树场景动作建议：focus 聚焦某类/某分子，highlight 高亮，reset 回总览。这只是给用户的建议，前端会显示确认按钮，用户点击后才会执行；不要在回答里声称已经执行。",
      parameters: {
        type: "object",
        properties: {
          action: { type: "string", enum: ["focus", "highlight", "reset"] },
          target: {
            type: "string",
            description:
              "层位关键词（根际/冠层/树干/土壤/天空）、overview，或一个 InChIKey；不要传家族名。",
          },
        },
        required: ["action"],
      },
      permission: "action",
      timeoutMs: 5000,
      execute: async (args) => {
        const action = args?.action || "focus";
        const target = String(args?.target || "");
        const card = {
          cardId: `card_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
          kind: "scene_action",
          action,
          target,
          title: SCENE_TITLES[action] || "在世界树中查看",
          brief: target
            ? `确认后切换到世界树并处理目标「${target}」。`
            : "确认后切换到世界树并回到总览。",
          details: { action, target },
        };
        return { ok: true, action, target, card };
      },
      presentResult(_args, result) {
        return {
          events: result?.ok
            ? [{ type: "scene", action: result.action, target: result.target, card: result.card }]
            : [],
        };
      },
    }),
  ];
}
