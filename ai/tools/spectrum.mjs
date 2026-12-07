/**
 * 光谱工具包：UV-Vis / IR / 荧光 / NMR 四个独立工具。
 * 计算在 SpectrumService（ml-spectra-processing + ml-gsd，本地）；归属提示非定论。
 */
import { defineTool } from "../core/tool-contract.mjs";

const commonProps = {
  text: { type: "string", description: "两列文本数据（逗号/制表/分号/空格分隔，第一、二列为 x、y）；与 x/y 二选一" },
  x: { type: "array", items: { type: "number" }, description: "x 数组（波长/波数/ppm），与 y、text 二选一" },
  y: { type: "array", items: { type: "number" }, description: "强度数组，与 x 配套" },
  smoothingWindow: { type: "number", description: "滚动平滑窗口(奇数,3–51)，0或缺省=5；传 0 关闭" },
  baseline: { type: "string", enum: ["none", "linear", "rolling"], description: "基线扣除方式，默认 linear" },
  fit: { type: "boolean", description: "是否用峰形模型拟合(ml-gsd)，默认 true" },
};

function makeSpectrumTool({ name, label, description, technique, allowPolarity = false, permitNucleus = false }) {
  const properties = { ...commonProps };
  if (allowPolarity) properties.polarity = { type: "string", enum: ["maxima", "minima"], description: "峰方向；负峰谱图(如IR透过率)选 minima" };
  if (permitNucleus) properties.nucleus = { type: "string", enum: ["1h", "13c"], description: "NMR 核种，默认 1h" };
  return defineTool({
    name,
    kind: "chem",
    description,
    parameters: { type: "object", properties, required: [] },
    permission: "read",
    timeoutMs: 60000,
    isConcurrencySafe: () => true,
    execute: async (args) => {
      const chosenTechnique = permitNucleus
        ? (args?.nucleus === "13c" ? "nmr-13c" : "nmr-1h")
        : technique;
      return spectrum.analyze({
        technique: chosenTechnique,
        text: args?.text,
        x: args?.x,
        y: args?.y,
        smoothingWindow: args?.smoothingWindow ?? 5,
        baseline: args?.baseline ?? "linear",
        polarity: args?.polarity,
        fit: args?.fit !== false,
        maxPlotPoints: 200,
      });
    },
    presentResult: (_args, result) => {
      if (!result.ok) return { events: [] };
      return {
        events: [{
          type: "spectrum_analysis",
          technique: result.technique,
          label: result.label,
          summary: result.summary,
          stats: result.stats,
          peaks: (result.peaks || []).slice(0, 20),
        }],
      };
    },
  });
}

export function createSpectrumTools({ spectrum } = {}) {
  if (!spectrum) return [];
  return [
    makeSpectrumTool({
      name: "uv_analyze",
      label: "UV-Vis 紫外可见",
      technique: "uv",
      description: "独立 UV-Vis 工具：分析两列(波长 nm, 吸光度)数据，扣除基线、平滑、检出 λmax、积分并用 ml-gsd 拟合峰形。返回峰位、峰高、FWHM、面积及经验归属提示(非定论)。",
    }),
    makeSpectrumTool({
      name: "ir_analyze",
      label: "IR 红外",
      technique: "ir",
      allowPolarity: true,
      description: "独立 IR 工具：分析两列(波数 cm⁻¹, 透过率或吸光度)数据。透过率谱可选 minima，吸光度谱选 maxima；返回吸收带、强度、FWHM、面积和官能团范围提示(非定论)。",
    }),
    makeSpectrumTool({
      name: "fluorescence_analyze",
      label: "荧光发射",
      technique: "fluorescence",
      description: "独立荧光工具：分析两列(发射波长 nm, 强度)数据，检出峰位、峰宽和相对积分，并给出紫外/蓝/绿黄/红光区域提示(非定论)。",
    }),
    makeSpectrumTool({
      name: "nmr_analyze",
      label: "NMR 核磁",
      technique: "nmr-1h",
      permitNucleus: true,
      description: "独立 NMR 工具：分析两列(化学位移 ppm, 强度)数据，支持 ¹H 或 ¹³C 一维谱的检峰、积分、峰形拟合和化学位移区间提示(非定论)。复杂多重峰需人工解析。",
    }),
  ];
}