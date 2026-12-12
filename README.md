# 天然产物 · 世界树与 AI 科研工作台

一个把 **LOTUS 天然产物世界树**、**通用智能体**、**化学结构工作台**和**谱图分析工具**整合在一起的教学与科研演示项目。

世界树部分用 WebGL 点云呈现约 22.7 万个天然产物结构，每颗星关联一个结构、来源物种与生态层位；智能体部分提供可切换会话、附件解析、工具调用、化学结构分析、相似分子检索、论文匹配与离线谱图处理，不要求绑定世界树或某个项目目录。

**在线体验：** <http://play.simpfun.cn:41018/>

<p align="center">
  <img src="docs/preview-spring.png" width="32%" alt="春意盎然主题：绿色世界树与春日花瓣">
  <img src="docs/preview-winter.png" width="32%" alt="冬日雪境主题：雪冠世界树与全屏飘雪">
  <img src="docs/preview-newyear.png" width="32%" alt="岁序春灯主题：烟花、灯笼与节庆世界树">
</p>

<p align="center"><sub>春意盎然 · 冬日雪境 · 岁序春灯</sub></p>

<details>
<summary>更多界面预览</summary>

![闲置星点钟表](docs/preview-clock.png)

![待机 3D 分子](docs/preview-3d.png)

</details>

> 仅用于科学传播、教学和实验数据辅助分析，**不构成医学、药学或用药建议**。

---

## 主要功能

### 世界树

- **22.7 万结构星点**：按天空、冠层、树干、根际、土壤等生态层位分布。
- **自由观察**：旋转、缩放、惯性拖动、置景总览、冠层/根系快速定位和第一人称漫游。
- **二十四节气**：地面节气环、节气刻度与当前节气提示。
- **闲置钟表**：长时间无交互后，星点重组为表盘，节令纹理与校徽点阵参与构图。
- **分子详情**：名称、分子式、分子量、XLogP、TPSA、环数、氢键供体/受体、分类、来源物种、生态说明与数据来源。
- **结构展示**：RDKit.js 在本地计算属性并渲染 2D 结构，按需加载 3D 构象。
- **检索与探索**：名称/来源搜索、类群/层位/化学分类/来源科筛选、随机漫游、今日分子、附近分子、收藏、对比与分享链接。
- **统一顶部控制条**：搜索、探索、层位计数、视角切换、节气、隔空手势、帮助与“世界树 / 智能体”切换集中在同一区域，窄屏自动分行。

### 通用智能体

- **独立工作台**：左侧会话列表、中央对话流、底部输入区；支持多会话、会话搜索、归档、置顶与运行状态。
- **附件与多模态**：可上传或拖入图片、PPTX、DOCX、PDF、Excel、CSV、文本等文件；支持多附件连续添加和大图压缩；视觉模型可参与识图。
- **文档与数据提取**：从 PPT/Excel/CSV 中提取表格结构，识别缺失字段，生成可复核的数据说明。
- **工具调用**：思考过程、工具轨迹、结果卡片、状态和 todo 都显示在对话流中。
- **工作区可选**：默认无需绑定工作区即可聊天；也可以把任意本机目录登记为项目并绑定到某个会话，文件工具和代码工具只在该目录内工作。
- **图表输出**：可用 `render_chart` 生成折线图、柱状图等，并复制 SVG 或导出 PNG/SVG。
- **插件扩展**：内置插件与用户插件并存，Agent 可在工作区中写插件并通过 `plugin_manager` 安装和调用新工具。
- **主题同步**：春意盎然、雪境圣诞、岁序春灯等主题可同步影响世界树、智能体、化学工作台与已接入的模拟仪器；智能体另有暖砂、苔原、暮光等配色。
- **仪器主题适配**：三套模拟仪器共享 `vendor/instruments/theme-overrides.css`，支持 HUD、暖砂、苔原、暮光、雪境、岁序春灯六套内嵌主题。

### 持久化后台任务

- 每次聊天请求先进入持久化 Job Queue，HTTP/SSE 只负责投递和观察，不再拥有任务生命周期。
- Job、事件和检查点落盘到 `.run/chat-jobs/`；服务重启后，未完成任务会从最后一次检查点重新排队。
- AgentLoop 每轮工具执行后自动生成 `step_check`，失败工具会提示模型重试或修正，不允许直接宣称完成。
- 网络、超时、服务繁忙类错误自动退避重试；模型长时间无输出由看门狗中止并按检查点恢复。
- 工具轮次用尽但任务仍未完成时自动开启下一段预算，Job 层也会在没有用户输入的情况下继续从检查点续跑。
- 权限、审批或必要的用户决策进入 `waiting_user` 并暂停；任务真实失败才进入 `failed`。
- 页面刷新、切换聊天或关闭当前查看连接不会终止后台任务；切回会话时会从已接收事件序号继续订阅。
- 产物通过聊天文件卡直接交付：视频/图片/音频可预览，所有文件都可下载；下载接口支持视频 Range 分段播放。
- 左侧会话栏显示排队、运行、自检、自动续跑、重试和等待授权状态；文档阶段、完成判据与证据仍由 `task_set` 状态机维护。
- 每条 Agent 回复提供复制、重新生成、删除和“从此处分支”操作；分支会复制当前节点之前的上下文到新会话，不修改原会话。
- 可配置：`AI_JOB_CONCURRENCY`（默认 2）、`AI_JOB_MAX_ATTEMPTS`（默认 3）、`AI_JOB_STALL_MS`（默认 180000）、`AI_JOB_MAX_CONTINUATIONS`（默认 4）、`AI_JOB_CONTINUATION_DELAY_MS`（默认 800）、`AI_JOB_MAX_MODEL_CALLS`（默认 30）、`AI_JOB_MAX_NO_PROGRESS`（默认 2）。
- 工具轮次默认 10，每轮自动续跑默认 1 次；相同工具与相同参数最多执行 2 次，第 3 次会被拦截。任务连续多轮检查点没有推进时，后台会自动暂停而不是继续消耗额度。

### Claude MV 讲解动画

内置的 `claude-mv` 技能把原来的歌词 MV 流程调整为更适合讲解、科普和口播配画：

- **一段文字即可生成完整 MV 时间轴**：`mv_plan` 自动拆段、估算时长，并返回每段起止时间。
- **语音可选**：可附加音频，也可不提供音频直接生成静音画面；显式时间戳同样可选。
- **不要求歌词、LRC 或逐字时间**；只有用户明确需要卡拉 OK/歌词字幕时才启用歌词同步。
- 输入框「＋ → 创作」提供 Claude MV 入口；文字稿可直接使用，音频附件会保存到当前工作区并自动传入。
- 工具 `mv_prepare` 创建可运行工程、可选复制音频、生成 `mv/timeline.json`、`mv/brief.json` 和手绘占位场景。
- 从文字/语音到工程、分镜和预览会连续自动推进，不需要反复发送“继续”。
- 工具 `mv_render` 支持 contact sheet、短视频、逐帧渲染和 MP4 编码；完整渲染默认本地执行；只有本地依赖、Chrome、ffmpeg 或编码失败时才询问是否改用云端。
- `mv_prepare` 会把 `voice_timeline.js` 写成真正生效的脚本标签，避免模板注释导致渲染器误用占位场景。
- 预览图、短视频和最终 MP4 成功后会自动生成聊天文件卡，不再只返回工作区路径。
- 通用 `deliver_file` 工具可把任意工作区产物（视频、图片、音频、PDF、ZIP、CSV 等）直接交付到聊天。

### 模拟仪器插件

从输入框「＋ → 模拟仪器」可直接打开三套全屏三维教学仿真：

- **紫外-可见分光光度计**：18 步标准流程、260 nm 测量、石英比色皿与 Auto Zero，教学终点读数 `A = 0.412`、`T = 38.7 %T`。
- **WYA-3S 数字阿贝折射仪**：12 步流程、目镜视野、手轮对准、屏幕测试/单位/保存，20% 葡萄糖溶液教学读数 `nD = 1.36394`、`Brix = 24.8%`。
- **METASH V-5100 可见分光光度计**：六视角结构模型、样品盖开合、四槽比色架换样与部件说明，用于结构认知和课堂观察，不提供测量读数。
- 插件注册 `open_uv_vis_simulator`、`open_refractometer_simulator`、`open_v5100_simulator`，聊天中也可直接调用。
- 仿真页不依赖工作区或运行期 CDN；操作步骤、目镜状态、测量读数或结构视角会实时回传到工作台，并可一键交给智能体做教学式解读。

### 化学结构工作台

通过智能体输入框旁的 `＋` 菜单分别进入独立功能，不挤在同一页面：

- **分子画布与分析**：绘制原子、键、链、环、模板、官能团、电荷、自由基、同位素、顺反/楔形立体，支持选择移动、擦除、撤销重做、缩放，以及 SMILES/MOL 导入导出、SVG/PNG 复制与下载。
- **结构校验**：RDKit.js 在本地解析 SMILES/MOL、规范化结构并计算分子式、分子量、XLogP、TPSA、HBD/HBA、可旋转键、环数、sp³ 比例等属性。
- **LOTUS 检索**：在约 22.7 万条 LOTUS 有机分子中按名称、分子式、类别或来源科检索。
- **结构相似检索**：对任意绘制或输入的 SMILES 使用 Morgan 指纹与 Tanimoto 相似度检索整体相似分子、子结构和扩展类比分子；结果附带 2D 结构预览。
- **论文匹配**：根据结构或 DOI 自动匹配论文元数据，优先使用 OpenAlex/Crossref；网络失败、超时或离线时保留缓存并明确降级状态。
- **画布兼容策略**：Ketcher 与 Indigo 已按 Apache-2.0 本地 vendor；当前静态部署中 Ketcher 的 ESM 加载仍存在兼容问题，因此实际画布回退到 **JSME（BSD-3-Clause）**，Indigo/RDKit 仍负责结构转换、校验和属性计算。该回退不依赖运行期 CDN。

### 离线谱图分析

`＋` 菜单中分别提供：

- **UV-Vis 紫外可见**
- **IR 红外**
- **荧光光谱**
- **NMR 核磁**

支持导入 CSV/TSV、文本或 JCAMP-DX 等数据，进行平滑、基线、峰位与峰面积等本地计算，并把计算结果交给智能体解释。格式异常时可先由本地清洗，再让模型协助定位和修正数据格式。

### 常用 Agent 工具

| 工具 | 用途 |
| --- | --- |
| `chem_analyze` | SMILES/MOL 结构规范化、属性与结构卡 |
| `chem_similar` | Morgan1024 + Tanimoto 相似分子检索 |
| `chem_papers` | DOI 论文与 OpenAlex/Crossref 元数据 |
| `chem_search` | LOTUS 名称、分子式、分类、来源科检索 |
| `chem_lookup` | 按 InChIKey 或名称获取结构详情 |
| `chem_substructure` | SMARTS/子结构检索 |
| `uv_analyze` / `ir_analyze` / `fluorescence_analyze` / `nmr_analyze` | 离线谱图分析 |
| `render_chart` | 将结构化数据渲染为对话内图表 |
| `list_files` / `read_file` / `write_file` / `edit_file` | 会话工作区文件操作 |
| `run_code` | 在会话工作区内运行 Node 代码 |
| `plugin_manager` | 插件安装、启停与卸载 |

## 本地运行

需要 **Node.js 20.12+**（推荐 22）。完整启动会同时拉起静态站、内部领养服务和 AI 代理。

```bash
./start.sh daemon
./start.sh status
./start.sh stop
```

Windows 使用：

```bat
start-windows.cmd
```

默认地址：

| 用途 | 地址 |
| --- | --- |
| 站点 | <http://127.0.0.1:5173/> |
| AI 健康检查 | <http://127.0.0.1:5173/api/ai/health> |
| 领养健康检查 | <http://127.0.0.1:5173/api/claim/health> |

只调试前端也可以运行 `python -m http.server 5173`；只调试 AI 使用 `./start-ai.sh`（Windows：`start-ai.cmd`）。

### 模型配置

API Key 可以写入本机 `ai/.env`，也可以在智能体工作台的「模型设置」中填写。配置和用户密钥只保存在本机 `.run/`，不会进入仓库。

默认 AI 代理只监听 `127.0.0.1:8790`，由站点通过同源 `/api/ai` 代理访问。不要把 AI 端口直接暴露到公网。

## 离线与供应商依赖

- 前端依赖全部放在 `vendor/`，不使用运行期 CDN。
- 版本、来源、许可证与关键校验信息记录在 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)。
- 主要组件：Three.js、RDKit.js、JSME、Ketcher、Indigo、MediaPipe、React/MUI 及化学工作台所需依赖。
- 化学数据：LOTUS（CC0）；论文元数据：OpenAlex / Crossref。
- 不包含商业 ChemDraw 或闭源化学 SDK。

## 数据

- LOTUS frozen export 260413（CC0）：约 **227,319** 条结构记录、**1,602** 个物种节点、**2,038** 个精选分子。
- 元数据按 InChIKey 前两位分片压缩存放于 `data/molecules/`。
- 3D 构象存放于 `data/molecules3d/`，由 LOTUS SMILES 经 RDKit ETKDG 离线生成，缺失时回退 2D。
- 分类与来源科 facets 位于 `data/molecules/facets.json.gz`。
- 相似分子预计算索引位于 `data/similarity/`，该目录本机生成，不进入仓库。

重建工具位于 `pipeline/`，需要 Python 3.10+ 与 RDKit。

## 项目结构

```text
index.html                    页面骨架、加载页与模块入口
css/styles.css                世界树与共享界面样式
css/agent.css                 智能体、化学工作台、谱图与主题样式
src/main.js                   世界树启动、模式切换、主题与 UI 装配
src/scene/TreeScene.js        WebGL 点云树、相机、节气、花瓣、钟表
src/agent/                    智能体会话、API 客户端、对话流与工具卡片
src/ui/                       详情卡、探索栏、搜索、底栏、3D 分子、冬季效果
ai/agent/                     Agent HTTP、运行时、策略与系统提示
ai/core/                      工具契约、AgentLoop、上下文、权限、插件与会话状态
ai/data/                      LOTUS、相似度、论文、谱图与工作区数据服务
ai/tools/                     化学、谱图、图表、文件、代码和插件工具
vendor/                       前端离线依赖与 WASM
data/                         LOTUS 元数据、facets 与 3D 分片
deploy/                       静态站、领养服务与部署说明
pipeline/                     数据构建脚本
THIRD_PARTY_NOTICES.md        第三方版本、来源与许可证清单
```

## 显示适配

- 以 **1920×1080** 为主要设计基准。
- WebGL 场景始终按真实视口渲染，不做整页拉伸，保证文字与分子结构清晰。
- UI 浮层使用 `min(视口宽/1920, 视口高/1080)` 做有限缩放，并限制在 `1–1.5` 倍。
- WebGL 渲染倍率按视口面积、设备像素比和像素预算自适应，见 `src/display.js`。
- 窄屏保留响应式布局；2560×1600 等高分辨率屏幕使用响应式尺寸，而不是把 1920×1080 整张画面强行放大。

## 隐私与安全

- AI Key 只保存在本机 `.env` 或 `.run/ai-config.json`。
- `workspace/`、用户插件、会话状态、日志和上传的知识数据默认不进入 Git。
- 文件工具和 `run_code` 以当前会话绑定的工作区为根，不允许自动越界写入仓库根目录。
- `run_code` 与插件是本机可信代码，与普通沙箱不同；只安装来源可信的插件。
- 领养服务不保存 IP、UA 或邮箱，只保存分子 key、公开显示名、时间和 visitor token 的哈希。

## 许可与致谢

- **LOTUS**：CC0，<https://lotus.naturalproducts.net/>
- **RDKit / RDKit.js**：BSD
- **JSME**：BSD-3-Clause
- **Ketcher / Indigo**：Apache-2.0
- **Three.js**：MIT
- 其他依赖与许可证见 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) 与 [`NOTICE.md`](NOTICE.md)
- 项目代码以 **MIT License** 发布，见 [`LICENSE`](LICENSE)
- 站点徽标、加载动画和世界树造型自制或程序化生成，不包含其他学校、机构或商业品牌标识。

## 参赛与评测材料

随发布同步的材料与评测脚本：

- [`docs/TECHNICAL-REPORT.md`](docs/TECHNICAL-REPORT.md)：技术文档索引与重新生成方式（PDF 见 `docs/technical-report.pdf`）
- [`docs/COMPETITION-CHECKLIST.md`](docs/COMPETITION-CHECKLIST.md)：提交要求逐项对照
- [`docs/DEMO-SCRIPTS.md`](docs/DEMO-SCRIPTS.md)：演示视频脚本
- [`docs/ENVIRONMENT.md`](docs/ENVIRONMENT.md)、[`docs/PERFORMANCE.md`](docs/PERFORMANCE.md)、[`docs/PUBLISH.md`](docs/PUBLISH.md)、[`docs/AI-ARCHITECTURE.md`](docs/AI-ARCHITECTURE.md)：环境、性能、发布与 AI 架构说明
- 评测脚本 `scripts/agent-eval.mjs`、`scripts/rag-eval.mjs`、`scripts/citation-eval.mjs`，题集 `data/agent-eval/`、`data/kb-eval/`；`npm test` 运行 `scripts/*.test.mjs`