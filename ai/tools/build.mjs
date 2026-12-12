import { ToolRegistry } from "../core/tool-contract.mjs";
import { createRunCodeTools } from "./run-code.mjs";
import { createTaskMemoryTools } from "./task-memory.mjs";
import { createPluginManagerTools } from "./plugin-manager.mjs";
import { createWorkspaceTools } from "./workspace.mjs";
import { createChemTools } from "./chem.mjs";
import { createSpectrumTools } from "./spectrum.mjs";
import { createPresentTools } from "./present.mjs";
import { createArtifactTools } from "./artifacts.mjs";

/**
 * 工具组合根（harness）：只注册通用工作区/任务/记忆/代码执行/插件管理/化学工具。
 * 后续工具拓展只需在 ai/tools/ 新增工具包并在这里 include。
 * plugins 可选：传入时额外注册 plugin_manager（Agent 自安装插件）。
 * chem 可选：传入时注册 chem_analyze/chem_search/chem_lookup/chem_similar/chem_substructure/chem_papers（与 workspace 解耦）。
 * spectrum 可选：传入时注册 uv_analyze / ir_analyze / fluorescence_analyze / nmr_analyze（离线光谱分析，与 workspace 解耦）。
 */
export function buildToolRegistry({ workspace, plugins = null, chem = null, spectrum = null }) {
  const registry = new ToolRegistry();
  registry.include(createWorkspaceTools(workspace));
  registry.include(createTaskMemoryTools());
  registry.include(createRunCodeTools(workspace));
  if (chem) registry.include(createChemTools({ chem }));
  if (spectrum) registry.include(createSpectrumTools({ spectrum }));
  registry.include(createPresentTools());
  registry.include(createArtifactTools());
  if (plugins) registry.include(createPluginManagerTools({ plugins, workspace }));
  return registry;
}
