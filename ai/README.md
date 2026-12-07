# ai/ — 通用智能体 harness 后端

本目录是「智能体」模式的后端：一个通用 Agent 内核（AgentLoop + 工具注册表 + 权限/上下文/会话机制）加可扩展工具与插件系统。它不执着于任何专用聊天框：前端工作台（`src/agent/`）只是这套内核的一个控制台（工具轨迹、todo 卡、插件/工作区面板、模型设置）。

旧的 LOTUS 专用问答面（查询 / 相似分子 / 知识库检索 / 图表 / 场景卡等工具与路由）已随 harness 化移除，备份在 `scratch/backup-harness/`，不再提供服务。世界树静态站的数据与浏览功能不受影响，那是另一套与 AI 解耦的静态站。

## 架构

```
ai/server.mjs              薄入口：await createRuntime() 后监听（默认 127.0.0.1:8790）
ai/agent/
  runtime.mjs              组合根：配置 / 服务商 / 工作区 / 工具注册表 / 插件管理器 / AgentLoop
  http.mjs                 HTTP 路由：health / models / config / test / vision-test / file / chat
                           + 插件管理（/api/ai/plugins*）+ 工作区文件（/api/ai/workspace*）
  run-chat.mjs             一次对话编排：会话绑定解析 / 附件注入 / 可选识图 / 无 Key 演示 / 事件流
ai/core/
  tool-contract.mjs        工具契约 defineTool / ToolRegistry（register 返回注销函数、include 原子注册）
  agent-loop.mjs           AgentLoop：模型流 → 工具调用 → 结果回灌，含权限校验与并发批次
  permissions.mjs          权限等级与预设（standard / local-only / locked）
  context.mjs              上下文压缩（历史投影、长结果截断）
  plugin-manager.mjs       插件管理器：扫描 / 校验 / 激活 / 启停 / 安装 / 卸载 / 盘点 + manageByTool（plugin_manager 动作面）
  run-context.mjs          请求级运行上下文：{workspace, workspaceId, workspaceRoot, sessionId, state}
  session-state.mjs        会话状态存储：todo/memory 按 sessionId 跨请求保留（落盘 .run/session-state.json）
ai/tools/                  内置通用工具包（build.mjs 组装进注册表）
  workspace.mjs            list_files / read_file / write_file / edit_file（按请求级工作区根解析）
  task-memory.mjs          todo_write / todo_read / memory_read / memory_write（会话状态，跨请求保留）
  run-code.mjs             run_code（Node 子进程沙箱，cwd 为会话绑定的工作区根）
  plugin-manager.mjs       plugin_manager：Agent 自行 list/启停/安装/卸载插件（install_bundle 目标为工作区内相对路径）
ai/data/workspace.mjs      工作区文件服务：路径锁在当前活动工作区内，含 list/read/write/edit/stat/tree/remove/upload，
                           以及多项目登记（默认沙箱 + 可添加本机文件夹，状态在 .run/workspace-projects.json）
ai/llm/
  config.mjs               服务商配置与 Key 存储（glm / deepseek / mimo / custom）
  provider.mjs             OpenAI 兼容流式客户端与识图
ai/files.mjs               附件解析（图片 / 文档文本提取）
ai/plugins/                内置插件（随仓库提交，不可删不可覆盖）
  time-context/            示例：贡献当前时间工具 now_time
plugins/（仓库根）          用户插件安装目录（不入库；启停状态在 .run/plugins.json）
workspace/（仓库根）        默认工作区沙箱根（不入库）；也可把本机任意文件夹添加为项目工作区（登记不入库，见上）
```

## 接口

| 路由 | 方法 | 说明 |
|---|---|---|
| `/api/ai/health` | GET | 服务状态：provider/model/hasKey/maxToolRounds/permissionPreset/workspace/plugins 摘要/工具清单/vision |
| `/api/ai/models` | GET | 服务商模型列表（需已配置 Key） |
| `/api/ai/config` | GET/POST | 模型与视觉模型配置；保存 Key 只写本机 `.run/ai-config.json` |
| `/api/ai/test` | POST | 连通性测试（发一句「只回复：OK」） |
| `/api/ai/vision-test` | POST | 识图连通性测试 |
| `/api/ai/file` | POST | 附件解析：base64 文件 → 文本或图片信息 |
| `/api/ai/chat` | POST (SSE) | 对话流：`status/think/delta/replace/tool_start/tool/error/done`；请求可带 `sessionId`（状态连续）与 `workspaceId`（会话绑定的项目工作区） |
| `/api/ai/plugins` | GET | 插件盘点快照（id/名称/版本/阶段/工具/是否内置/可删） |
| `/api/ai/plugins/enable` · `/disable` | POST `{id}` | 启用 / 停用插件（工具立即注册/注销） |
| `/api/ai/plugins/install` | POST | 安装 bundle：`{id?, manifest, files:{相对路径→文本}, enable?}` |
| `/api/ai/plugins/install-from-workspace` | POST `{path, enable?}` | 从工作区目录复制安装插件 |
| `/api/ai/plugins/install-zip` | POST | 安装 zip 包：`{data: base64, enable?, id?}`（根目录需含 `harness.plugin.json`，顶层文件夹会自动剥离） |
| `/api/ai/plugins/:id` | DELETE | 卸载用户插件（内置插件拒绝） |
| `/api/ai/workspace` | GET/DELETE `?path=&workspaceId=` | 列目录 / 删除文件或目录（带 `workspaceId` 时按该项目根解析） |
| `/api/ai/workspace/tree` · `/stat` · `/read` | GET `?path=&workspaceId=` | 树形列举 / 状态 / 读文件 |
| `/api/ai/workspace/write` | POST `{path, content, workspaceId?}` | 写文件 |
| `/api/ai/workspace/upload` | POST `{path, files:[{relPath, dataBase64}], workspaceId?}` | 批量导入文件到当前目录（单文件 ≤8MB、总 ≤20MB、≤500 项） |
| `/api/ai/workspace/projects` | GET/POST | 列出工作区项目 / 添加项目（`{root, name?}`：本机绝对路径或沙箱相对名），并切为当前 |
| `/api/ai/workspace/projects/switch` | POST `{id}` | 切换当前工作区项目（`default` 为默认沙箱） |
| `/api/ai/workspace/projects/:id` | DELETE | 移除项目登记（不删除磁盘文件；默认沙箱不可移除） |
| `/api/ai/chem/analyze` · `/chem/similar` · `/chem/papers` | POST | 分子工作台：SMILES 属性（分子式/InChIKey/描述符）/ 结构检索（`mode=similar\|substructure\|expanded`、`limit`、`min_similarity`、`expand_seeds`、`include_papers`，结果含 SMILES；论文含关联分子）/ DOI 论文元数据 |
| `/api/ai/chem/search` | GET | LOTUS 库检索：`name/formula/classes/family/mass_min/mass_max/xlogp_min/xlogp_max/limit/offset`（名称相关性与分子式精确匹配排序，返回 `total`） |
| `/api/ai/chem/lookup` | GET | 按 InChIKey 精确查询单个分子（`?inchikey=`） |
| `/api/ai/chem/substructure` | POST | 子结构检索：`{smarts 或 smiles, limit, offset, max_scan, exact_total}`；默认收集满 limit 即停（`complete=false`、`total=null`），`exact_total=true` 全量计数 |

站点侧 `deploy/site-server.mjs` 把 `/api/ai/*` 反向代理到本机 8790，并在代码层阻断把 `ai/` 静态暴露出去。

## 工具

内置通用工具（权限等级见括号）：

- `list_files` / `read_file`（read）、`write_file` / `edit_file`（write）：工作区文件，路径被锁在会话绑定的工作区根内（请求级解析；不带 `workspaceId` 时用当前活动项目根，默认是 `workspace/` 沙箱），拒绝 `..` 与逃逸，大小上限（读 256KB、写 1MB、单次列目录 500 项）
- `todo_write` / `todo_read`（write/read）：任务清单，按 `sessionId` 跨请求保留（服务端 `.run/session-state.json`，上限 200 个会话）
- `memory_read` / `memory_write`（read/write）：会话级记忆键值，同样按 `sessionId` 保留
- `run_code`（run）：在会话绑定的工作区根以 Node 子进程执行代码（30 秒超时、输出截断）；`local-only` / `locked` 预设下禁用
- `plugin_manager`（write）：Agent 自行管理插件——`list_plugins` / `list_bundles` 列插件与包、`set_plugin` 启停、`install_bundle` 从当前工作区目录自安装、`remove_bundle` 卸载；返回的 `application`（applied/failed）与 `nextStep` 是权威执行状态，它不会声称未验证的安装结果
- 化学工具（read，与 workspace 解耦）：`chem_analyze`（SMILES → 分子式/InChIKey/描述符）、`chem_search`（LOTUS 按名称/分子式/类群/来源科/质量/XLogP 筛选，名称相关性排序 + `total` 分页）、`chem_lookup`（InChIKey 精确查询）、`chem_similar`（任意 SMILES/InChIKey 的 Morgan 相似检索，含 SMILES 回填与 `min_similarity`/`include_papers` 选项）、`chem_substructure`（SMILES 片段/SMARTS 子结构检索，默认快速采样、以 `complete=false` 标记不完整，`exact_total=true` 时全量计数）、`chem_papers`（DOI → OpenAlex/Crossref 元数据）
- 插件贡献的工具（示例：`time-context` 的 `now_time`，read）

权限预设（环境变量 `AI_PERMISSION_PRESET`）：

- `standard`（默认）：允许 read / write / run，拒绝 external（如未来联网工具）
- `local-only`：拒绝 run 与 external，只允许本地读写
- `locked`：只允许 read

## 扩展方式

### 方式一：内置工具包

在 `ai/tools/` 新建文件，用 `defineTool` 定义工具（name / description / parameters / permission / kind / timeoutMs / `execute`），然后在 `ai/tools/build.mjs` 注册。注册后自动获得：权限校验、超时、结果压缩、并发分级与前端工具轨迹展示。

```js
export function buildEchoToolPack() {
  return [defineTool({
    name: "echo", kind: "demo", permission: "read",
    description: "回显输入文本。",
    parameters: { type: "object", properties: { text: { type: "string" } }, required: ["text"] },
    execute: async (args) => ({ ok: true, echo: args.text }),
  })];
}
```

### 方式二：插件（可在运行时安装/卸载）

插件是一个目录，含清单 `harness.plugin.json` 与入口模块。清单字段：

```json
{
  "id": "my-plugin", "name": "显示名", "version": "1.0.0",
  "description": "能力说明（告诉模型与用户何时触发、有什么风险）",
  "entry": "index.mjs", "enabled": true,
  "tools": ["my_tool"], "config": {}
}
```

入口模块导出 `activate(ctx)`，`ctx` 提供 `plugin` 元信息、`config`（清单默认值与 `.run/plugins.json` 中用户值的合并）、`workspace`、日志与 `registerTool(def) -> 注销函数`：

```js
export function activate(ctx) {
  const off = ctx.registerTool({
    name: "my_tool", kind: "demo", permission: "read",
    description: "...",
    parameters: { type: "object", properties: {} },
    execute: async () => ({ ok: true }),
  });
  return { dispose: off }; // 停用时自动调用注销；也可以直接 return { tools: [...] }
}
```

兼容形态：`activate` 返回 `{ tools }`、工具数组，或模块导出 `tools` 数组。停用插件即调用注销函数，工具立即对新会话消失；启用重新激活。启停状态持久化在 `.run/plugins.json`，重启自动恢复。

插件位置与安装：

- 内置：`ai/plugins/<id>/`（随仓库提交，不可删、不可覆盖）
- 用户：仓库根 `plugins/<id>/`（可装可删，不入库）
- 安装方式：① 工作区安装——在当前工作区里写好插件目录，工作台抽屉或 `POST /api/ai/plugins/install-from-workspace` 填路径即可；② zip 包导入——抽屉「导入 zip 包安装」或 `POST /api/ai/plugins/install-zip` 提交 base64（服务端零依赖解包，根目录含清单、顶层单文件夹包装会自动剥离）；③ bundle 安装——`POST /api/ai/plugins/install` 提交清单 + 文件映射（ ≤50 文件、单文件 ≤256KB、总 ≤2MB，路径禁止绝对路径/`..`）

安全边界：插件是本机可信代码，与 `run_code` 同信任级，只能来自上述来源；工具名与注册表冲突（或包内自冲突）会拒绝激活；卸载会校验目标目录确实在用户插件根内。远程市场索引暂未接入（仅留接口位），不会自动从网络拉取或更新任何代码。

## 工作区项目与文件导入

工作区有「项目」概念：`default` 是仓库根 `workspace/` 沙箱；还可把本机任意已存在的文件夹添加为项目工作区（抽屉「添加项目文件夹路径」，或 `POST /api/ai/workspace/projects`）。每个项目有稳定 UUID（路径为身份的一部分，`realpath` 规范化后唯一），记录含 `path/title/createdAt/updatedAt/sessionIds`（会话挂接账目）。

现在有两层工作区作用域：
- **活动项目**（全局）：抽屉里切换决定文件浏览与不带会话绑定的请求用哪个根；`switch` 后 `workspace.root` 随之变化。
- **会话绑定**（请求级）：新建会话时可填本机目录路径登记为项目并绑定到该会话；之后该会话的每次对话都带 `workspaceId`，服务端按请求级根解析文件工具与 `plugin_manager install_bundle` 的目标根，不依赖全局活动项目。会话列表按工作区分组显示。
- **对话内选择器**（顶部标题栏 📁 下拉）：随时切换当前会话的工作区，只改本会话并持久化（localStorage），切换会话时自动恢复该会话自己的工作区；流式输出中禁用。抽屉文件浏览与上传也按当前会话绑定解析。会话绑定的项目被移除登记时，选择器显示「工作区已失效」选项，发送行为回退活动项目，前端不会静默绑到错误目录。

安全边界：拒绝把仓库根目录本身设为本地工作区（防误伤 `.run/`、`ai/` 等），也拒绝不存在/非目录路径；移除项目只删登记不删磁盘文件。登记持久化在 `.run/workspace-projects.json`（含活动项目 id），重启恢复。

**会话状态连续性**：对话请求带 `sessionId` 时，`todo` 与 `memory` 在服务端按会话保留（`.run/session-state.json`，上限 200 个会话，超限淘汰最旧）；不带 `sessionId` 的请求用一次性临时状态。不同会话互不串扰。

文件导入：抽屉「添加文件 / 添加文件夹」把本地文件（保留相对路径）批量上传到当前浏览目录（`POST /api/ai/workspace/upload`，单文件 ≤8MB、总 ≤20MB；zip 包导入后若想解开，也可先上传到工作区再让 Agent 用 `run_code`/文件工具处理，当前服务端不自动解压到工作区——插件 zip 安装走上方专用链路）。

## 配置与运行

没有 npm 依赖，Node 20.12+ 即可。

```bash
# 方式一：随站点一键启动（站点把 /api/ai 代理到 8790）
./start.sh daemon            # Windows: start-windows.cmd

# 方式二：单跑 AI 代理
AI_PORT=8790 node ai/server.mjs
```

Key 配置二选一：`ai/.env`（模板见 `ai/.env.example`），或启动后在工作台「模型设置」抽屉里填写（保存到 `.run/ai-config.json`，不进仓库）。环境变量：

| 变量 | 默认 | 说明 |
|---|---|---|
| `AI_PORT` / `AI_HOST` | `8790` / `127.0.0.1` | 监听地址；只绑定本机，不要暴露公网 |
| `AI_PROVIDER` / `AI_BASE_URL` / `AI_MODEL` / `AI_API_KEY` | — | `.env` 覆盖项，与抽屉保存值合并 |
| `AI_VISION_MODEL` / `AI_VISION_BASE_URL` / `AI_VISION_API_KEY` | — | 视觉模型；留空复用对话服务商 |
| `AI_PERMISSION_PRESET` | `standard` | `standard` / `local-only` / `locked` |
| `AI_MAX_TOOL_ROUNDS` | `16` | 单次对话最大工具轮次 |

未配置 Key 时服务仍可启动：`/api/ai/chat` 返回演示应答（演示 `list_files` 等本地工具轨迹），健康接口 `hasKey=false`。

## 随 main 同步的评测与辅助模块

- `ai/tables.mjs`：上传表格的结构化分析（零依赖）；`ai/verify.mjs`：资料数量断言与 LOTUS 实际统计的确定性比较。二者随发布同步入库；当前 harness 经 `ai/files.mjs` 读取附件，后续可接入 `ai/tools/` 工具注册表。
- 评测脚本：`scripts/agent-eval.mjs`（智能体任务）、`scripts/rag-eval.mjs`（RAG 题集 `data/kb-eval/questions.json`）、`scripts/citation-eval.mjs`（引用核验）。
