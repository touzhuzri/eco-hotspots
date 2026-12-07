# 天然产物 · 世界树

一棵由 LOTUS 天然产物结构组成的 WebGL 星点世界树。

课程作业，以宣传化学内容为主。

每一颗星是一个天然产物结构；树冠、树干、根际与土壤对应来源生物的生态位置。可以缩放、检索、点亮、连线，也可以领养一颗属于自己的分子。

**在线体验：** <http://play.simpfun.cn:41018/>

![世界树](docs/preview-tree.png)

![闲置星点钟表](docs/preview-clock.png)

![待机 3D 分子](docs/preview-3d.png)

> 仅作科学传播与教学演示，**不构成任何用药建议**。

---

## 特性

- **星点世界树**：约 22.7 万个 LOTUS 结构点，按生态层位分布，支持旋转、缩放、惯性拖动和第一人称漫游。
- **二十四节气环**：地面节气刻度；生长入场时指针绕场一周，刻线逐条伸向节气文字。
- **季节花瓣**：樱花、油菜花、银杏每次刷新随机出现一种，背景大花瓣 + 前景极淡花瓣。
- **土壤长链烷烃**：从 LOTUS 的饱和无环烷烃库随机抽取，像蚯蚓一样浮现、翻动、消失。
- **闲置钟表**：长时间无交互时，全部树点沿弧线成群飞散，重组成表盘；二十四节气环立起成为 24 格刻度，生成时/分/秒针。表盘底纹由星点按华中农业大学校徽的明暗遮罩采样组成。
- **分子详情**：名称、分子式、质量、XLogP、环数、HBD/HBA、TPSA、分类、来源物种、生态说明与 LOTUS 来源。
- **结构式**：按需加载 RDKit.js，在浏览器内计算并渲染暗色结构式。
- **待机 3D 分子**：从 LOTUS SMILES 离线生成 3D 构象，在待机介绍卡里显示球棍模型；拖动旋转、滚轮缩放不会退出世界树，点击 3D 视口外才返回。未生成 3D 的分子自动回退 2D 结构式。
- **领养**：每颗分子只能被领养一次；可留名或匿名显示“神秘用户”；同一访客可领养多颗、可改名。领养信息只在该分子卡片中可见。
- **探索工具**：搜索、随机漫游、今日分子、类群/层位/化学分类/来源科筛选、附近分子、精选分子、收藏、对比、分享链接、下载资料。
- **响应式**：桌面双栏 + 顶部导航；移动端抽屉式探索栏。大屏按 1920×1080 设计框缩放界面浮层（1–1.5 倍），WebGL 场景保持全屏；渲染倍率按视口像素预算自适应，见 `src/display.js`。

## 操作

| 操作 | 方式 |
| --- | --- |
| 旋转 | 拖动 |
| 缩放 | 滚轮 / 双指 |
| 平移取景 | WASD |
| 进入/退出第一人称 | `~` 键 |
| 选中分子 | 点击星点 |
| 返回说明 | 详情卡左上角 |
| 全屏 | 加载页 F11 提示 / 点击提示 |

## 本地运行

### 方式 A：完整功能（站点 + 领养 + AI）

需要 Node.js 18+（推荐 22；AI 代理要求 20.12+）。

```bash
./start.sh daemon
# 站点      http://127.0.0.1:5173/
# AI API    http://127.0.0.1:5173/api/ai/health
# 领养 API  http://127.0.0.1:5173/api/claim/health
./start.sh status
./start.sh stop
```

`start.sh` 会同时启动静态站、内部领养服务和 AI 代理，并自动复用已运行的服务。Windows 使用 `start-windows.cmd`，同样会启动三个服务。

只想单独调试 AI：`./start-ai.sh`（Windows 用 `start-ai.cmd`）；暂时不启动 AI：`AI_DISABLED=1 ./start.sh`。

### 通用智能体 harness（可选）

1. 在 `ai/.env` 填写 GLM / DeepSeek / MiMo 的 API Key（也可以进入智能体工作台后，在右侧「模型设置」抽屉里填）
2. 直接运行 `./start.sh daemon`（Windows 用 `start-windows.cmd`），AI 代理会一并启动；站点把 `/api/ai` 代理到本机 `8790`
3. 世界树界面只负责浏览与筛选（零 AI）；点顶部中央「智能体」切换进入智能体工作台。工作台是通用 harness 控制台：左侧会话栏 + 中央对话流（思考 / 文本增量 / 工具轨迹 / todo 卡）+ 底部输入框；「工具与工作区」抽屉列出当前注册工具、插件与工作区文件；「模型设置」可配置服务商 / Base URL / 模型 / Key 与视觉模型
4. 工具是通用的：工作区文件（list/read/write/edit）、任务清单与会话记忆（todo/memory，按会话跨轮次保留）、运行代码（`run_code` 子进程）、插件管理（`plugin_manager`：Agent 能在工作区写好插件包后自行安装并调用新工具）、以及插件贡献的工具。工作区默认是仓库根 `workspace/` 沙箱；新建会话时可填本机文件夹路径把它登记为项目并绑定到该会话（每次对话都以会话绑定的目录为根工作），也能在抽屉里把本机任意文件夹添加为项目工作区并切换浏览根，还能把本地文件/文件夹上传导入当前工作区。旧的 LOTUS 专用问答面（查询 / 相似分子 / 知识库 / 图表 / 场景卡）已随旧工具一并移除，备份在 `scratch/backup-harness/`，不再由智能体提供；世界树静态站的数据与浏览功能不受影响
5. 识图：智能体输入框旁点「📎」上传结构式、图表或照片（也可拖放 / 粘贴），大图会先在浏览器前端压缩；视觉模型先描述图片，再交给主模型结合上下文回答。纯文本模型无法识图，可在「模型设置 → 视觉模型」里单独配置并点「测试识图」验证

AI 代理没有 npm 依赖；`ai/.env` 与 `.run/ai-config.json` 中的 Key 只保存在本机服务端，不进仓库。详见 [`ai/README.md`](ai/README.md)。

**AI 内核结构（harness + 插件系统）**：后端 `ai/server.mjs` 是薄入口（顶层 await 装配运行时），组合根在 `ai/agent/runtime.mjs`，路由在 `ai/agent/http.mjs`（含 `/api/ai/plugins` 与 `/api/ai/workspace/*`），`core/` 是通用内核（工具契约与注册表、AgentLoop、权限预设、上下文压缩、插件管理器 `plugin-manager.mjs`），`tools/` 只注册通用工具包（workspace / task-memory / run-code，由 `build.mjs` 组装），`data/workspace.mjs` 是工作区文件服务，`llm/` 是服务商配置与 OpenAI 兼容流式客户端。前端工作台是三层：`src/agent/core/`（会话存储 / 历史投影 / 格式化 / 目录数据）、`src/agent/client/`（SSE 与 API 客户端）、`src/agent/ui/`（线程 / 卡片 / 输入区 / 抽屉），`src/agent/mountAgent.js` 只负责装配，对外契约不变。

**扩展方式有两条**：一是内置工具包——在 `ai/tools/` 新建工具包（用 `defineTool` 定义 name/description/parameters/permission/timeoutMs，`execute` 返回结果），在 `ai/tools/build.mjs` 注册即可；二是插件——插件是一个目录（含 `harness.plugin.json` 清单 + 入口模块导出 `activate(ctx)`，经 `ctx.registerTool(def)` 注册工具并拿到注销函数）。

**插件系统**：内置插件在 `ai/plugins/`（不可覆盖、不可删除，随仓库提交，示例 `time-context` 贡献 `now_time` 工具）；用户插件装在仓库根 `plugins/`（可装可删，启停状态持久化在 `.run/plugins.json`，重启自动恢复）。安装有三种方式：从工作区目录安装（在工作区写好含清单的插件目录，填路径一键安装并启用）、导入 zip 包（根目录含 `harness.plugin.json`，服务端零依赖解包校验后安装），或提交 JSON bundle（清单 + 文件映射）。此外智能体自身也能自安装：用文件工具在当前工作区写好插件包后调用 `plugin_manager install_bundle`，以返回的 `application` 状态为准，随后直接调用新工具。插件是本机可信代码，与 `run_code` 同信任级，只能来自内置目录、用户插件目录、工作区复制或显式上传的包；工具名冲突会拒绝激活。远程市场索引暂未接（仅留接口位）。权限预设由环境变量 `AI_PERMISSION_PRESET=standard|local-only|locked` 切换（standard 允许全部非 external；local-only 禁止 run 与 external；locked 只允许只读工具）。健康检查 `/api/ai/health` 返回当前 `permissionPreset`、`plugins` 摘要、当前工作区项目与工具清单（含插件贡献的工具）。

### 方式 B：只预览前端

```bash
python -m http.server 5173
# http://127.0.0.1:5173/
```

Three.js 与 addons 已放在 `vendor/three/`，页面不再依赖 unpkg 等外网 CDN；更新 Three 后执行：

```bash
npm run vendor:three
```

如果同时需要领养，再开一个终端：

```bash
node deploy/claim-server.mjs
# 本机 localhost:5173 会直连 127.0.0.1:8788/api
```

## 服务器 / 面板部署

完整的部署、备份、回滚、零环境应急与排障手册见 [`docs/DEPLOYMENT_HANDOVER.md`](docs/DEPLOYMENT_HANDOVER.md)。

如果拿到的是校园离线一体包，先看包内 `README-FIRST.md`，解压后执行 `./install-offline.sh`。

推荐直接使用根目录脚本。默认**前台运行**，适合 Docker / 面板托管，进程不会退出。

```bash
chmod +x start.sh
./start.sh
```

其它命令：

```bash
./start.sh daemon   # 后台运行
./start.sh status
./start.sh stop
./start.sh restart
```

### 端口

只公开一个端口：

| 用途 | 默认 | 说明 |
| --- | --- | --- |
| 站点 + `/api` | `5173` | 对外访问 |
| 领养服务 | `8788` | 只绑定 `127.0.0.1`，由站点同源代理 |

- 面板若注入 `$PORT`，脚本会优先使用它。
- 也可以显式指定：

```bash
SITE_PORT=41018 ./start.sh
```

- 对外只需放行站点端口；**不需要暴露 8788**。
- 同源领养地址：`http://<你的地址>:<端口>/api/claim/health`。

### Node / mise

- 项目 `.mise.toml` 固定 `node = "22.14.0"`。
- 如果服务器的 mise `node` shim 尚未配置版本，`start.sh` 会尝试：
  1. 查找 mise / nvm 已安装的真实 Node；
  2. `mise install node@22.14.0`；
  3. `mise use -g node@22.14.0`；
  4. 重新进入脚本继续启动。

手工兜底：

```bash
mise use -g node@22.14.0
```

## 数据

- 结构、生物来源、分类、分子式、SMILES、描述符等均来自 **LOTUS Initiative frozen export 260413（CC0）**。
- 快照约 **227,319** 条结构记录、**1,602** 个物种节点、**2,038** 个精选分子。
- 元数据按 InChIKey 前两位分片压缩存放在 `data/molecules/`，按需加载。
- 3D 构象按同样规则分片存放在 `data/molecules3d/`，由 LOTUS SMILES 经 RDKit ETKDG 离线生成；按需加载，缺失时回退 2D。
- 全量 3D 分片约 60–80MB；生成耗时较长，建议单独同步到服务器，是否纳入 Git 视仓库体积自行决定。
- 分类/来源科 facets 与合法 InChIKey 集合见 `data/molecules/facets.json.gz`。
- 土壤长链烷烃池见 `data/curated/soil-alkanes.json`。
- 数据字段说明：`data/molecules/README.md`。

重建元数据：

```bash
python pipeline/build-molecule-meta.py
python pipeline/build-molecule-facets.py
python pipeline/build-soil-alkanes.py
# 3D 构象（可先用 --prefixes AA,AB 小范围试跑）
python pipeline/build-molecule-3d.py --workers 12
```

依赖 Python 3.10+、RDKit。原始 LOTUS 文件不随仓库分发，脚本默认读取：

```text
19360665/260413_frozen_metadata.csv.gz
```

## 领养服务

领养服务是零依赖 Node HTTP 服务：

- 一个 InChIKey 只能被领养一次；
- 同一 visitor token 可以领养多颗并改名；
- 名字留空显示“神秘用户”；
- 只保存 key、公开显示名、时间、visitor token 的 SHA-256；
- 不保存 IP / UA / 邮箱；
- 事件写入 `claims.jsonl`，已在 `.gitignore` 中忽略。

接口与部署细节见 [`deploy/CLAIM.md`](deploy/CLAIM.md)。

```text
GET   /api/claim?key=<InChIKey>&visitor=<token>
POST  /api/claim       { key, name, visitor }
PATCH /api/claim       { key, name, visitor }
GET   /api/claim/health
```

## 项目结构

```text
index.html                  页面骨架 / 加载页
css/styles.css              全部界面样式
src/main.js                 启动流程、数据装配、UI 挂载
src/scene/TreeScene.js      星点树、相机、节气环、花瓣、烷烃、闲置钟表
src/engine/                 LOTUS 元数据、facets、3D 构象、点位、领养客户端
src/ui/                     详情卡、探索栏、底栏、搜索、引导、对比、SMILES、3D 分子
src/data/                   节气、分类中文信息
data/curated/               精选节点、结构云、土壤烷烃池
data/molecules/             LOTUS 元数据分片 + facets
data/molecules3d/           LOTUS 3D 构象分片（RDKit ETKDG）
vendor/rdkit/               RDKit.js 与 WASM（BSD）
deploy/                     静态站、领养服务、部署说明
pipeline/                   数据构建脚本
start.sh                    一键启动（站点 + 领养 + AI）
```

## 技术栈

- Three.js r169：Points + 自定义 ShaderMaterial、EffectComposer / UnrealBloom、轨道相机
- RDKit.js：SMILES 解析与 2D 结构渲染
- 原生 ES Modules / Canvas / WebGL，无前端构建步骤
- Node.js 零依赖 HTTP：静态站、`/api` 代理、领养服务
- Python + RDKit：LOTUS 数据清洗与压缩分片

## 许可与致谢

- **LOTUS** 数据：CC0，<https://lotus.naturalproducts.net/>；请同时引用其论文与数据快照。
- **RDKit.js / RDKit**：BSD 许可，见 `vendor/rdkit/README.md`。
- **Three.js**：MIT 许可。
- 华中农业大学校徽版权归华中农业大学所有，本项目仅用于展示性、非商业性的校园科学传播；如需商用请获得学校授权。
- 本项目不提供医学、药学或用药建议。
