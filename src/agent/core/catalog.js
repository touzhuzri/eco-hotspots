/**
 * harness 控制台目录数据：工具标签、服务商默认值、示例提示。
 * 只放静态数据与纯投影逻辑，不依赖 DOM。
 */

export const TOOL_LABELS = {
  list_files: "浏览文件",
  read_file: "读取资料",
  write_file: "保存结果",
  edit_file: "修订内容",
  todo_write: "更新任务",
  todo_read: "查看任务",
  task_set: "任务状态",
  task_get: "查看任务",
  memory_read: "读取记忆",
  memory_write: "保存偏好",
  run_code: "运行验证",
  now_time: "读取时间",
  plugin_manager: "插件管理",
  chem_analyze: "分析分子",
  chem_search: "检索分子库",
  chem_lookup: "查询分子",
  chem_similar: "检索相似结构",
  chem_substructure: "子结构检索",
  chem_papers: "整理文献证据",
  uv_analyze: "紫外光谱分析",
  ir_analyze: "红外光谱分析",
  fluorescence_analyze: "荧光光谱分析",
  nmr_analyze: "核磁谱图分析",
  mv_plan: "规划 MV 时长",
  mv_prepare: "创建 Claude MV",
  mv_render: "渲染 Claude MV",
  mv_build: "构建 Claude MV",
  deliver_file: "交付文件",
  open_uv_vis_simulator: "紫外可见仿真",
  open_refractometer_simulator: "阿贝折射仪仿真",
  open_v5100_simulator: "V-5100 结构模型",
  render_chart: "生成数据图表",
};

export const TOOL_KINDS = {
  list_files: "workspace",
  read_file: "workspace",
  write_file: "workspace",
  edit_file: "workspace",
  todo_write: "todo",
  todo_read: "todo",
  task_set: "todo",
  task_get: "todo",
  memory_read: "memory",
  memory_write: "memory",
  run_code: "run",
  now_time: "time",
  plugin_manager: "plugin",
  chem_analyze: "chem",
  chem_search: "chem",
  chem_lookup: "chem",
  chem_similar: "chem",
  chem_substructure: "chem",
  chem_papers: "chem",
  uv_analyze: "chem",
  ir_analyze: "chem",
  fluorescence_analyze: "chem",
  nmr_analyze: "chem",
  mv_plan: "media",
  mv_prepare: "media",
  mv_render: "media",
  mv_build: "media",
  deliver_file: "artifact",
  open_uv_vis_simulator: "instrument",
  open_refractometer_simulator: "instrument",
  open_v5100_simulator: "instrument",
  render_chart: "chart",
};

export const PROVIDER_DEFAULTS = {
  glm: {
    baseURL: "https://open.bigmodel.cn/api/paas/v4",
    model: "glm-4.6",
  },
  deepseek: {
    baseURL: "https://api.deepseek.com/v1",
    model: "deepseek-chat",
  },
  mimo: {
    baseURL: "https://api.xiaomimimo.com/v1",
    model: "mimo-v2-flash",
  },
  custom: { baseURL: "", model: "" },
};

export const SUGGESTIONS = [
  {
    label: "多谱图联合解析",
    detail: "UV-Vis · IR · 荧光 · NMR 独立检峰与交叉核对",
    prompt: "请使用四个独立工具处理我随后提供的谱图数据：UV-Vis 调 uv_analyze、红外调 ir_analyze、荧光调 fluorescence_analyze、核磁调 nmr_analyze；分别做基线、平滑、检峰、积分和峰形拟合，最后整理成一份交叉核对摘要，并列出仍需补测的实验信息。",
  },
  {
    label: "结构候选核对",
    detail: "SMILES、RDKit 属性与谱图证据一起验证",
    prompt: "我会提供一个 SMILES 和若干谱图数据。请先用 RDKit 计算分子属性，再分别调用相应的光谱分析工具；把结构特征、谱图峰和可能的候选片段列成证据表，所有归属都注明为非定论。",
  },
  {
    label: "分子—文献证据链",
    detail: "LOTUS 相似分子 → DOI → OpenAlex / Crossref",
    prompt: "请从给定结构出发，检索 LOTUS 中的相似分子，提取 DOI，并用 OpenAlex/Crossref 补齐题名、年份、期刊和链接，生成一张可追溯的分子—文献证据表。",
  },
  {
    label: "PPT / 表格成图",
    detail: "从 PPT、Excel、CSV 提取数值，生成可导出折线图或散点图",
    prompt: "请读取我上传的 PPT/Excel/CSV，先按表格行列提取表头、单位、数值和空值，再整理成适合绘图的 series，调用 render_chart 生成图表。相图或实验曲线优先用 line/scatter；不要编造缺失数据，并列出不确定项和数据来源。",
  },
  {
    label: "研究记录与复现",
    detail: "整理数据、处理参数、峰表和待补验证项",
    prompt: "请为一项天然产物结构研究建立可复现记录：整理输入数据、处理参数、谱图峰表、文献依据和待补验证项；不绑定工作区时也要给出完整的本地记录草案。",
  },
];

/** 通用工具结果摘要：优先 path，其次条目数/退出码，最后错误。 */
export function toolSummary(name, result) {
  if (!result || typeof result !== "object") return "";
  if (result.error) return String(result.error).slice(0, 60);
  if (typeof result.path === "string" && result.path) {
    if (name === "list_files") return result.path === "." ? `${result.entries?.length ?? 0} 项` : result.path;
    return result.path;
  }
  if (name === "list_files" && Array.isArray(result.entries)) return `${result.entries.length} 项`;
  if (name === "run_code") return result.exitCode === 0 ? "验证通过" : result.exitCode != null ? `验证失败 (${result.exitCode})` : "已完成";
  if (name === "todo_write" || name === "todo_read") {
    const items = result.items || [];
    return `${items.filter((i) => i.status === "completed").length}/${items.length} 完成`;
  }
  if (name === "task_set" || name === "task_get") {
    const t = result.task;
    if (!t) return result.error ? String(result.error).slice(0, 60) : "无任务";
    const done = (t.plan || []).filter((i) => i.status === "completed").length;
    return `${t.state} · ${done}/${(t.plan || []).length}`;
  }
  if (name === "memory_write") return String(result.key || "");
  if (name === "memory_read") return result.key ? String(result.key) : "全部";
  if (name === "now_time") return String(result.local || result.now || "").slice(0, 48);
  if (name === "plugin_manager") {
    if (result.error) return String(result.error).slice(0, 60);
    return result.application || (result.ok ? "已完成" : "失败");
  }
  if (name === "chem_analyze") {
    const d = result.descriptors || result.card || {};
    return d.exactmw != null ? `MW ${d.exactmw}` : result.canonical || result.smiles || "已分析";
  }
  if (name === "chem_similar") {
    const n = (result.results || []).length;
    const top = result.results?.[0];
    return top ? `${n} 条 · 最高 ${(Number(top.similarity) * 100).toFixed(1)}%` : `${n} 条`;
  }
  if (name === "chem_search" || name === "chem_substructure") {
    const n = (result.results || []).length;
    return result.total != null ? `${n} 条 · 共 ${result.total}` : `${n} 条`;
  }
  if (name === "chem_lookup") {
    const m = result.molecule || {};
    return m.name ? `${m.name}${m.formula ? ` · ${m.formula}` : ""}` : "";
  }
  if (name === "chem_papers") return `${(result.papers || []).length} 篇论文`;
  if (name === "mv_plan") return `${result.cues?.length || 0} 段 · ${Number(result.duration || 0).toFixed(1)} 秒`;
  if (name === "mv_prepare") return `${result.project || "MV 工程"} · ${result.cues || 0} 个时间点`;
  if (name === "mv_render") return result.ok ? `${result.mode || "render"} · ${result.output || ""}` : String(result.error || "渲染失败").slice(0, 60);
  if (name === "mv_build") return result.ok ? `${result.cues || 0} 段 · ${Number(result.duration || 0).toFixed(1)} 秒 · preview` : String(result.error || "构建失败").slice(0, 60);
  if (name === "deliver_file") return result?.file?.name || result?.file?.path || String(result?.error || "文件交付失败").slice(0, 60);
  if (name === "open_uv_vis_simulator" || name === "open_refractometer_simulator" || name === "open_v5100_simulator") return result.title || "仪器仿真";
  if (name === "render_chart") {
    const spec = result.spec || {};
    const n = (spec.series || []).reduce((sum, s) => sum + (s.points?.length || 0), 0) || (spec.data || []).length;
    return `${spec.type || "chart"} · ${n} 个数据点`;
  }
  if (typeof result.stdout === "string" && result.stdout.trim()) {
    return result.stdout.trim().split("\n")[0].slice(0, 48);
  }
  return "";
}

/** 工具行图标：按 kind 前缀区分类型。 */
export function toolGlyph(name) {
  const kind = TOOL_KINDS[name] || "";
  if (kind === "workspace") return "▣";
  if (kind === "todo") return "☑";
  if (kind === "memory") return "✎";
  if (kind === "run") return "▶";
  if (kind === "time") return "◷";
  if (kind === "chem") return "⚗";
  if (kind === "chart") return "◫";
  if (kind === "media") return "🎬";
  if (kind === "instrument") return "🔬";
  return "⚙";
}
