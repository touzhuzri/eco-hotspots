/**
 * 模拟分析仪器插件。
 * 三个仿真站点本地部署在 vendor/instruments/，不依赖运行期 CDN。
 * presentResult 发出 instrument_simulator 事件，由前端打开全屏工作台。
 */

const INSTRUMENTS = Object.freeze({
  "uv-vis": {
    title: "紫外-可见分光光度计",
    subtitle: "260 nm 吸光度测量 · 18 步标准操作",
    src: "/vendor/instruments/uv-vis-lab/index.html",
    expected: "教学终点读数：A = 0.412，T = 38.7 %T（260 nm）",
    steps: [
      "开机并完成仪器预热",
      "准备石英比色皿、空白与样品",
      "设置 260 nm 并完成 Auto Zero",
      "测量样品并记录吸光度",
      "按规范关机、清洗和整理",
    ],
  },
  v5100: {
    title: "METASH V-5100 可见分光光度计",
    subtitle: "六视角结构模型 · 样品盖与四槽比色架",
    src: "/vendor/instruments/v5100-spectrophotometer/index.html",
    expected: "结构认知模型：六视角、样品盖开合、四槽比色架换样；不提供真实测量读数。",
    steps: [
      "总览整机比例与样品室/控制面板分区",
      "切换正面、侧面、背面和俯视视角",
      "打开样品盖观察四槽比色架",
      "拖动或单击拉杆切换 1–4 号比色位",
      "点击部件查看结构说明",
    ],
  },
  refractometer: {
    title: "WYA-3S 数字阿贝折射仪",
    subtitle: "20% 葡萄糖溶液 · 12 步标准操作",
    src: "/vendor/instruments/wya3s-refractometer/index.html",
    expected: "教学终点读数：nD = 1.36394，Brix = 24.8%（20.0 °C）",
    steps: [
      "接通电源并等待检测系统稳定",
      "清洁上下棱镜并滴加 1–2 滴样品",
      "调节照明与目镜，使分界线对准十字线",
      "依次使用屏幕「测试」「单位」「保存」",
      "取出样品、清洁棱镜并结束",
    ],
  },
});

function simulatorTool(id) {
  const meta = INSTRUMENTS[id];
  return {
    name: ({ "uv-vis": "open_uv_vis_simulator", refractometer: "open_refractometer_simulator", v5100: "open_v5100_simulator" })[id],
    kind: "instrument",
    permission: "read",
    timeoutMs: 5000,
    isConcurrencySafe: () => true,
    description:
      `打开${meta.title}${id === "v5100" ? "三维结构模型" : "三维操作仿真"}（本地离线，不绑定工作区）。` +
      `${id === "v5100" ? "用于六视角结构认知、样品室观察与部件教学。" : "用于演示仪器操作、标准流程与教学读数。"}${meta.expected} ` +
      "调用后前端会展示可打开的仪器卡；如需全屏操作，直接打开该卡或使用输入框「＋ → 模拟仪器」。不要声称已经完成真实仪器测量。",
    parameters: { type: "object", properties: {} },
    execute: async () => ({
      ok: true,
      instrument: id,
      title: meta.title,
      subtitle: meta.subtitle,
      src: meta.src,
      expected: meta.expected,
      steps: [...meta.steps],
      note: id === "v5100"
        ? "这是结构示意，不是原厂工程图，也不提供真实测量数据。"
        : "这是教学仿真，不是原厂软件；读数不可用于真实实验报告。",
    }),
    presentResult: (_args, result) => {
      if (!result?.ok) return { events: [] };
      return {
        events: [{
          type: "instrument_simulator",
          autoOpen: true,
          instrument: result.instrument,
          title: result.title,
          subtitle: result.subtitle,
          src: result.src,
          expected: result.expected,
          steps: result.steps,
          note: result.note,
        }],
      };
    },
  };
}

export function activate(ctx) {
  ctx.log("模拟分析仪器插件已激活");
  return {
    tools: [simulatorTool("uv-vis"), simulatorTool("refractometer"), simulatorTool("v5100")],
  };
}

export const INSTRUMENT_SIMULATORS = INSTRUMENTS;
