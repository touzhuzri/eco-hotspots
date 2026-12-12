/** harness 工作台静态骨架。与 css/agent.css 与 mountAgent.js 保持 ID/类名契约。 */

export const SKELETON = `
<div class="agent-app">
  <aside class="agent-side">
    <div class="agent-brand">
      <span class="agent-brand-mark" aria-hidden="true">⌗</span>
      <span>Agent 工作台<small>通用智能体 · harness</small></span>
    </div>
    <button type="button" class="agent-new-btn" id="newSessionBtn">＋ 新建会话</button>
    <div class="agent-session-tools">
      <input type="search" id="sessionSearch" class="agent-session-search" placeholder="搜索会话标题…" aria-label="搜索会话">
      <button type="button" id="toggleArchivedBtn" class="agent-session-arch-toggle" title="显示已归档会话" aria-pressed="false">🗄 已归档</button>
    </div>
    <nav class="agent-sessions" id="sessionList" aria-label="历史会话"></nav>
    <div class="agent-side-foot">
      <button type="button" class="agent-side-btn" id="toolsBtn">⌗ <span class="agent-side-btn-label">工具与工作区</span><em id="toolsCount">–</em></button>
      <button type="button" class="agent-side-btn" id="settingsBtn">⚙ <span class="agent-side-btn-label">模型设置</span></button>
      <div class="agent-health" id="health"><i></i><span>正在连接 AI 服务…</span></div>
    </div>
  </aside>

  <section class="agent-main" id="mainCol">
    <header class="agent-head">
      <div class="agent-head-title" id="headTitle">智能体工作台</div>
      <span class="agent-pill" id="runtimePill">harness</span>
      <label class="agent-ws-select-wrap" id="wsSelectWrap" title="当前会话的工作区：本会话的文件工具、run_code 与抽屉浏览都以此为根">
        <span class="agent-ws-select-label" aria-hidden="true">📁</span>
        <select class="agent-ws-select" id="wsSelect" aria-label="当前会话工作区">
          <option value="default">默认工作区</option>
        </select>
      </label>
      <span class="agent-head-spacer"></span>
      <div class="agent-theme-wrap" id="agentThemeWrap">
        <button type="button" class="agent-theme-btn" id="agentThemeBtn" aria-haspopup="menu" aria-expanded="false" title="切换智能体主题">
          <span class="agent-theme-swatch" aria-hidden="true"></span>
          <span class="agent-theme-label" id="agentThemeLabel">春意盎然</span>
          <span class="agent-theme-caret" aria-hidden="true">⌄</span>
        </button>
        <div class="agent-theme-menu" id="agentThemeMenu" hidden role="menu" aria-label="智能体主题">
          <div class="agent-theme-menu-title">界面主题</div>
          <button type="button" class="agent-theme-option" data-theme-opt="hud" role="menuitemradio" aria-checked="true">
            <span class="agent-theme-dot" aria-hidden="true"></span><span><b>春意盎然</b><small>春日 · 花影流光</small></span>
          </button>
          <button type="button" class="agent-theme-option" data-theme-opt="paper" role="menuitemradio" aria-checked="false">
            <span class="agent-theme-dot" aria-hidden="true"></span><span><b>暖砂</b><small>浅色 · 米白高对比</small></span>
          </button>
          <button type="button" class="agent-theme-option" data-theme-opt="sage" role="menuitemradio" aria-checked="false">
            <span class="agent-theme-dot" aria-hidden="true"></span><span><b>苔原</b><small>浅色 · 雾绿纸感</small></span>
          </button>
          <button type="button" class="agent-theme-option" data-theme-opt="ink" role="menuitemradio" aria-checked="false">
            <span class="agent-theme-dot" aria-hidden="true"></span><span><b>暮光</b><small>深色 · 靛蓝紫调</small></span>
          </button>
          <button type="button" class="agent-theme-option" data-theme-opt="winter" role="menuitemradio" aria-checked="false">
            <span class="agent-theme-dot" aria-hidden="true"></span><span><b>雪境圣诞</b><small>世界树同步 · 树冠积雪</small></span>
          </button>
          <button type="button" class="agent-theme-option" data-theme-opt="newyear" role="menuitemradio" aria-checked="false">
            <span class="agent-theme-dot" aria-hidden="true"></span><span><b>岁序春灯</b><small>灯笼梅花 · 星火跨年</small></span>
          </button>
        </div>
      </div>

      <div class="agent-mode-slot" id="agentModeSlot"></div>
    </header>

    <div class="agent-thread" id="thread">
      <div class="agent-thread-inner" id="threadInner"></div>
    </div>

    <button type="button" class="agent-jump" id="jumpBottomBtn" hidden>↓ 回到底部</button>

    <div class="agent-composer-wrap">
      <div class="agent-composer" id="composer">
        <div class="agent-attach" id="attachBar" aria-label="待发送附件" hidden></div>
        <div class="agent-composer-row">
          <div class="agent-plus-wrap" id="plusWrap">
            <button type="button" class="agent-icon-btn agent-plus-btn" id="plusBtn" title="添加（附件 / 工作区 / 工具）" aria-label="添加菜单" aria-haspopup="menu" aria-expanded="false">＋</button>
            <div class="agent-plus-menu" id="plusMenu" hidden role="menu" aria-label="添加菜单">
              <button type="button" class="agent-plus-item" id="plusAttachBtn" role="menuitem">📎 添加图片、语音或文档（可多选）</button>
              <div class="agent-plus-sep">工作区（本会话）</div>
              <div class="agent-plus-ws" id="plusWsList"></div>
              <button type="button" class="agent-plus-item" id="plusAddDirBtn" role="menuitem">📁 添加本机目录…</button>
              <div class="agent-plus-sep">工具</div>
              <button type="button" class="agent-plus-item" id="plusToolsBtn" role="menuitem">⌗ 工具与文件面板</button>
              <button type="button" class="agent-plus-item" id="plusInspectorBtn" role="menuitem">🔍 Inspector（任务/文件/日志）</button>
              <div class="agent-plus-sep">化学</div>
              <button type="button" class="agent-plus-item" id="plusChemBtn" role="menuitem">⚗ 分子画布与分析</button>
              <button type="button" class="agent-plus-item" id="plusUvBtn" role="menuitem">📈 UV-Vis 紫外光谱</button>
              <button type="button" class="agent-plus-item" id="plusIrBtn" role="menuitem">📈 IR 红外光谱</button>
              <button type="button" class="agent-plus-item" id="plusFluorBtn" role="menuitem">📈 荧光光谱</button>
              <button type="button" class="agent-plus-item" id="plusNmrBtn" role="menuitem">📈 NMR 核磁谱图</button>
              <div class="agent-plus-sep">创作</div>
              <button type="button" class="agent-plus-item" id="plusMvBtn" role="menuitem">🎬 Claude MV（文字 / 语音）</button>
              <div class="agent-plus-sep">模拟仪器</div>
              <button type="button" class="agent-plus-item" id="plusUvVisLabBtn" role="menuitem">🔬 紫外-可见分光光度计</button>
              <button type="button" class="agent-plus-item" id="plusRefractometerLabBtn" role="menuitem">🔬 WYA-3S 阿贝折射仪</button>
              <button type="button" class="agent-plus-item" id="plusV5100LabBtn" role="menuitem">🔬 METASH V-5100 结构模型</button>
            </div>
          </div>
          <textarea class="agent-input" id="input" rows="1" placeholder="描述你想完成的事…（Enter 发送，Shift+Enter 换行）"></textarea>
          <button type="button" class="agent-send-btn" id="sendBtn" disabled>发送</button>
        </div>
        <input type="file" id="fileInput" hidden multiple accept="image/*,audio/*,.mp3,.wav,.m4a,.aac,.ogg,.opus,.flac,.webm,.txt,.md,.markdown,.csv,.json,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx">
      </div>
      <p class="agent-composer-hint" id="composerHint">点 ＋ 可添加多个附件 · 同一会话可连续补充文件 · 工具轨迹会逐步展示</p>
    </div>

    <div class="agent-drop" id="dropOverlay">
      <div class="agent-drop-card">松开添加附件<span>图片可直接识图，文档会先解析文本</span></div>
    </div>

    <div class="agent-drawer-backdrop" id="drawerBackdrop" hidden></div>

    <aside class="agent-drawer" id="toolsDrawer" hidden aria-label="工具与工作区">
      <div class="agent-drawer-head"><h3>工具与工作区</h3><button type="button" class="agent-drawer-close" data-close aria-label="关闭">✕</button></div>
      <div class="agent-drawer-body">
        <p class="agent-drawer-desc">以下工具由 harness 工具注册表提供。文件读写被限制在工作区目录内，运行代码在子进程沙箱中执行；权限预设决定哪些工具对模型可见。插件（ai/plugins 内置 + 仓库根 plugins/ 用户目录）在启动时按 .run/plugins.json 的启停状态装配，激活即注册工具，停用立即注销。</p>
        <div class="agent-ws-root">工作区：<span id="wsRoot">workspace</span></div>
        <div id="toolsList"></div>
        <p class="agent-setting-status" id="toolsStatus"></p>
        <div class="agent-settings-sep">插件扩展</div>
        <p class="agent-drawer-desc">插件是本机可信代码（与 run_code 同信任级）：内置插件来自 ai/plugins/（不可覆盖、不可删），用户插件来自仓库根 plugins/（可装可删）。在工作区写好含 harness.plugin.json 的插件目录后，填路径即可安装并启用。</p>
        <div id="pluginsList"></div>
        <label class="agent-field"><span>从工作区安装插件（目录相对路径）</span><input id="pluginWsPath" type="text" placeholder="如 my-plugin"></label>
        <div class="agent-settings-actions">
          <button type="button" class="agent-setting-btn" id="pluginInstallWsBtn">安装并启用</button>
          <button type="button" class="agent-setting-btn" id="pluginImportZipBtn">导入 zip 包安装</button>
        </div>
        <input type="file" id="pluginZipInput" accept=".zip,application/zip" hidden>
        <p class="agent-setting-status" id="pluginStatus"></p>
        <div class="agent-settings-sep">工作区项目</div>
        <p class="agent-drawer-desc">默认工作区是仓库内的沙箱目录。也可以把本机任意文件夹添加为项目工作区（工具文件操作与 run_code 的 cwd 会随之切换；删除项目只移除登记，不删除磁盘文件）。</p>
        <div id="wsProjectsList"></div>
        <label class="agent-field"><span>添加项目文件夹路径（本机绝对路径，如 D:\work\demo）</span><input id="wsProjectPath" type="text" placeholder="D:\path\to\project"></label>
        <label class="agent-field"><span>项目显示名（可选）</span><input id="wsProjectName" type="text" placeholder="留空则用文件夹名"></label>
        <div class="agent-settings-actions"><button type="button" class="agent-setting-btn" id="wsProjectAddBtn">添加并切换到该项目</button></div>
        <p class="agent-setting-status" id="wsProjectStatus"></p>
        <div class="agent-settings-sep">工作区文件</div>
        <div class="agent-ws-root">当前目录：<span id="wsCurPath">.</span></div>
        <div id="wsFilesList"></div>
        <div class="agent-settings-actions">
          <button type="button" class="agent-setting-btn" id="wsRefreshBtn">刷新文件列表</button>
          <button type="button" class="agent-setting-btn" id="wsUploadBtn">添加文件</button>
          <button type="button" class="agent-setting-btn" id="wsUploadDirBtn">添加文件夹</button>
        </div>
        <input type="file" id="wsUploadInput" multiple hidden>
        <input type="file" id="wsUploadDirInput" webkitdirectory directory multiple hidden>
        <p class="agent-setting-status" id="wsUploadStatus"></p>
      </div>
    </aside>

    <aside class="agent-inspector" id="inspector" hidden aria-label="Inspector">
      <div class="agent-inspector-head">
        <strong>Inspector</strong>
        <span class="agent-inspector-sub" id="inspectorSub">当前会话</span>
        <button type="button" class="agent-icon-btn" id="inspectorClose" title="关闭 Inspector" aria-label="关闭 Inspector">✕</button>
      </div>
      <div class="agent-inspector-tabs" role="tablist" aria-label="Inspector 面板">
        <button type="button" role="tab" data-insp-tab="task" class="is-active">任务</button>
        <button type="button" role="tab" data-insp-tab="files">文件</button>
        <button type="button" role="tab" data-insp-tab="tools">工具</button>
        <button type="button" role="tab" data-insp-tab="logs">日志</button>
      </div>
      <div class="agent-inspector-body">
        <section data-insp-pane="task">
          <div id="inspTask"></div>
          <div id="inspTree"></div>
        </section>
        <section data-insp-pane="files" hidden>
          <div id="inspFiles"></div>
        </section>
        <section data-insp-pane="tools" hidden>
          <div id="inspTools"></div>
        </section>
        <section data-insp-pane="logs" hidden>
          <div class="agent-inspector-actions">
            <button type="button" class="agent-mini-btn" id="inspRefresh">刷新事件</button>
            <button type="button" class="agent-mini-btn" id="inspRebuild">由事件重建状态</button>
          </div>
          <div id="inspLogs"></div>
        </section>
      </div>
    </aside>

    <aside class="agent-chem-drawer" id="chemDrawer" data-chem-view="molecule" hidden aria-label="分子工作台">
      <div class="agent-chem-head">
        <div>
          <strong id="chemDrawerTitle">⚗ 分子画布与分析</strong>
          <span class="agent-chem-sub" id="chemDrawerSub">绘制、属性、结构检索与论文</span>
        </div>
        <div class="agent-chem-head-actions">
          <button type="button" class="agent-chem-theme-btn" id="chemThemeBtn" title="切换 HUD / 浅色画风">◐ 画风</button>
          <button type="button" class="agent-icon-btn" id="chemClose" title="关闭分子工作台" aria-label="关闭分子工作台">✕</button>
        </div>
      </div>
      <div class="agent-chem-body">
        <div class="agent-chem-editor-wrap">
          <div id="ketcherHost" class="agent-ketcher-host"></div>
          <p class="agent-chem-editor-note" id="ketcherNote">分子画布正在本地加载（JSME / BSD-3-Clause）；也可用下方 SMILES 文本框继续工作。</p>
        </div>
        <div class="agent-chem-panel">
          <div class="agent-chem-view agent-chem-molecule-view">
          <div class="agent-settings-sep">SMILES / MOL 结构</div>
          <label class="agent-field"><span>当前结构 SMILES（可编辑导入）</span><textarea id="chemSmiles" class="agent-chem-smiles" rows="2" placeholder="如 CCO、c1ccccc1O"></textarea></label>
          <div class="agent-settings-actions">
            <button type="button" class="agent-setting-btn" id="chemLoadBtn">载入画布</button>
            <button type="button" class="agent-setting-btn" id="chemCopySmilesBtn">复制 SMILES</button>
            <button type="button" class="agent-setting-btn" id="chemCopySvgBtn">复制 SVG</button>
            <button type="button" class="agent-setting-btn" id="chemCopyPngBtn">复制 PNG</button>
            <button type="button" class="agent-setting-btn" id="chemDownloadSvgBtn">下载 SVG</button>
            <button type="button" class="agent-setting-btn" id="chemDownloadPngBtn">下载 PNG</button>
            <button type="button" class="agent-setting-btn" id="chemDownloadBtn">下载 MOL</button>
            <button type="button" class="agent-setting-btn" id="chemClearBtn">清空</button>
          </div>
          <p class="agent-setting-status" id="chemStatus"></p>
          <div class="agent-settings-sep">结构预览与属性（RDKit.js）</div>
          <div id="chemPreview" class="agent-chem-preview"></div>
          <div id="chemProps" class="agent-chem-props"></div>
          <div class="agent-settings-sep">相似检索（任意 SMILES / 片段）</div>
          <div class="agent-chem-search-grid">
            <label class="agent-field"><span>检索模式</span>
              <select id="chemSimilarMode">
                <option value="similar">整体相似分子</option>
                <option value="substructure">片段 / 子结构</option>
                <option value="expanded">扩展类比检索</option>
              </select>
            </label>
            <label class="agent-field"><span>返回数量</span>
              <select id="chemSimilarLimit">
                <option value="12">12 条</option>
                <option value="24" selected>24 条</option>
                <option value="40">40 条</option>
              </select>
            </label>
          </div>
          <div class="agent-settings-actions">
            <button type="button" class="agent-setting-btn is-primary" id="chemSimilarBtn">开始结构检索（含论文）</button>
          </div>
          <div id="chemSimilarList"></div>
          <div id="chemPapers"></div>
          <div class="agent-settings-sep">LOTUS 分子库检索</div>
          <div class="agent-chem-search-grid">
            <label class="agent-field"><span>名称包含</span><input id="chemSearchName" type="text" placeholder="如 quercetin"></label>
            <label class="agent-field"><span>分子式包含</span><input id="chemSearchFormula" type="text" placeholder="如 C15H10O7"></label>
            <label class="agent-field"><span>类别包含</span><input id="chemSearchClass" type="text" placeholder="Flavonoids"></label>
            <label class="agent-field"><span>来源科包含</span><input id="chemSearchFamily" type="text" placeholder="Fabaceae"></label>
          </div>
          <div class="agent-settings-actions"><button type="button" class="agent-setting-btn" id="chemSearchBtn">检索分子库</button></div>
          <p class="agent-setting-status" id="chemSearchStatus"></p>
          <div id="chemSearchList"></div>
          <div class="agent-settings-sep">子结构检索（含指定片段的分子）</div>
          <label class="agent-field"><span>结构片段（SMILES 或 SMARTS）</span><input id="chemSubPattern" type="text" placeholder="如 c1ccccc1O 或 c1ccccc1[OH]"></label>
          <div class="agent-settings-actions"><button type="button" class="agent-setting-btn" id="chemSubBtn">子结构检索</button></div>
          <p class="agent-setting-status" id="chemSubStatus"></p>
          <div id="chemSubList"></div>
          </div>
          <div class="agent-chem-view agent-chem-spectrum-view">
          <div class="agent-chem-spectrum-heading"><span id="chemSpectrumTitle">光谱分析</span><small>本地离线 · 导入后自动分析</small></div>
          <div class="agent-spectrum-tools" role="tablist" aria-label="光谱分析工具">
            <button type="button" class="agent-spectrum-tool is-active" data-spec-tool="uv" role="tab" aria-selected="true">
              <b>UV-Vis</b><small>紫外可见 · 波长 / 吸光度</small>
            </button>
            <button type="button" class="agent-spectrum-tool" data-spec-tool="ir" role="tab" aria-selected="false">
              <b>IR</b><small>红外 · 波数 / 透过率或吸光度</small>
            </button>
            <button type="button" class="agent-spectrum-tool" data-spec-tool="fluorescence" role="tab" aria-selected="false">
              <b>荧光</b><small>发射谱 · 峰位 / 强度</small>
            </button>
            <button type="button" class="agent-spectrum-tool" data-spec-tool="nmr" role="tab" aria-selected="false">
              <b>NMR</b><small>核磁 · ¹H / ¹³C 一维谱</small>
            </button>
          </div>
          <input type="hidden" id="specTechnique" value="uv">
          <p class="agent-spectrum-hint" id="specToolHint">UV-Vis：分析 λmax、峰形与相对积分；基线默认按线性端点扣除。</p>
          <div class="agent-spectrum-import-row">
            <button type="button" class="agent-setting-btn is-primary" id="specUploadBtn">导入谱图文件</button>
            <div class="agent-spectrum-file-meta">
              <b>CSV / TSV / TXT / XY / DAT / JCAMP-DX</b>
              <small id="specFileName">尚未选择文件；导入后自动进行本地分析。</small>
            </div>
            <input type="file" id="specFile" accept=".csv,.tsv,.txt,.dat,.xy,.asc,.jdx,.dx,.jcamp,text/plain,text/csv" hidden>
          </div>
          <details class="agent-spectrum-paste">
            <summary>或粘贴两列数据 / 手工修正格式</summary>
            <p class="agent-chem-editor-note">第一列 x、第二列 y；支持逗号、制表符、分号或空格分隔，也能识别简单 JCAMP-DX。计算在本机完成，不上传。</p>
            <label class="agent-field"><span>谱图数据（两列 x y）</span><textarea id="specText" class="agent-chem-smiles agent-spectrum-data" rows="5" placeholder="如：&#10;280,0.12&#10;282,0.35&#10;284,0.80"></textarea></label>
          </details>
          <label class="agent-field agent-spectrum-nmr-only" id="specNmrNucleusWrap" hidden><span>核磁核种</span>
            <select id="specNmrNucleus">
              <option value="nmr-1h">¹H NMR</option>
              <option value="nmr-13c">¹³C NMR</option>
            </select>
          </label>
          <div class="agent-chem-search-grid agent-spectrum-grid">
            <label class="agent-field"><span>基线扣除</span>
              <select id="specBaseline">
                <option value="linear">线性端点 (linear)</option>
                <option value="rolling">滚动分位 (rolling)</option>
                <option value="none">不扣基线 (none)</option>
              </select>
            </label>
            <label class="agent-field"><span>平滑窗口</span>
              <select id="specSmooth">
                <option value="0">关 (0)</option>
                <option value="5" selected>5 点</option>
                <option value="11">11 点</option>
                <option value="21">21 点</option>
              </select>
            </label>
            <label class="agent-field"><span>峰方向</span>
              <select id="specPolarity">
                <option value="maxima">正峰 maxima</option>
                <option value="minima">负峰 minima (IR透过率)</option>
              </select>
            </label>
          </div>
          <label class="agent-spectrum-fit"><input type="checkbox" id="specFit" checked> <span>峰形拟合/反卷积 (ml-gsd，输出 FWHM)</span></label>
          <div class="agent-settings-actions">
            <button type="button" class="agent-setting-btn" id="specAnalyzeBtn">重新分析当前数据</button>
            <button type="button" class="agent-setting-btn" id="specAskAiBtn" hidden>AI 解读 / 修正格式</button>
          </div>
          <p class="agent-setting-status" id="specStatus"></p>
          <div id="specPlot" class="agent-spectrum-plot"></div>
          <div id="specSummary" class="agent-spectrum-summary"></div>
          <div id="specPeaks"></div>
          </div>
        </div>
      </div>
    </aside>

    <aside class="agent-instrument-drawer" id="instrumentDrawer" data-instrument="uv-vis" hidden aria-label="模拟仪器工作台">
      <div class="agent-instrument-head">
        <div>
          <strong id="instrumentTitle">紫外-可见分光光度计</strong>
          <span class="agent-instrument-sub" id="instrumentSub">260 nm 吸光度测量 · 18 步标准操作</span>
        </div>
        <div class="agent-instrument-actions">
          <span class="agent-instrument-live" id="instrumentLive">正在载入本地仿真…</span>
          <button type="button" class="agent-setting-btn" id="instrumentAiBtn" disabled>请智能体解读当前操作</button>
          <button type="button" class="agent-setting-btn" id="instrumentRefreshBtn">重新载入</button>
          <a class="agent-setting-btn agent-instrument-external" id="instrumentExternal" href="/vendor/instruments/uv-vis-lab/index.html" target="_blank" rel="noopener">新标签页打开</a>
          <button type="button" class="agent-icon-btn" id="instrumentClose" title="关闭模拟仪器" aria-label="关闭模拟仪器">✕</button>
        </div>
      </div>
      <div class="agent-instrument-stage">
        <div class="agent-instrument-loading" id="instrumentLoading"><span></span><b>正在启动本地三维仪器仿真…</b></div>
        <iframe id="instrumentFrame" title="模拟仪器教学仿真" src="about:blank" allow="fullscreen; clipboard-write"></iframe>
      </div>
      <div class="agent-instrument-foot">
        <span id="instrumentFootNote">操作步骤与读数会自动回传。这里展示的是教学仿真，不是原厂软件，也不等于真实测量。</span>
        <span id="instrumentPath">vendor/instruments/uv-vis-lab</span>
      </div>
    </aside>

    <aside class="agent-drawer" id="setDrawer" hidden aria-label="模型设置">
      <div class="agent-drawer-head"><h3>模型设置</h3><button type="button" class="agent-drawer-close" data-close aria-label="关闭">✕</button></div>
      <div class="agent-drawer-body">
        <p class="agent-drawer-desc">配置对话模型（智谱 GLM / DeepSeek / 小米 MiMo / 自定义 OpenAI 兼容接口）。API Key 只保存在本机 AI 代理，不会写入浏览器。</p>
        <label class="agent-field"><span>服务商</span>
          <select id="setProvider">
            <option value="glm">智谱 GLM</option>
            <option value="deepseek">DeepSeek</option>
            <option value="mimo">小米 MiMo</option>
            <option value="custom">自定义</option>
          </select>
        </label>
        <label class="agent-field"><span>接口地址</span><input id="setBase" type="text" placeholder="https://…"></label>
        <label class="agent-field"><span>模型</span><input id="setModel" type="text" placeholder="模型名"></label>
        <label class="agent-field"><span>API Key</span><input id="setKey" type="password" autocomplete="off" placeholder="填入 API Key"></label>
        <div class="agent-settings-actions">
          <button type="button" class="agent-setting-btn is-primary" id="setSave">保存配置</button>
          <button type="button" class="agent-setting-btn" id="setTest">测试连接</button>
        </div>
        <p class="agent-setting-status" id="setStatus"></p>
        <div class="agent-settings-sep">视觉模型（识图，可选）</div>
        <p class="agent-drawer-desc">留空复用上面的对话服务商；纯文本模型无法识图。</p>
        <label class="agent-field"><span>视觉接口地址</span><input id="visionBase" type="text" placeholder="留空复用对话服务"></label>
        <label class="agent-field"><span>视觉模型</span><input id="visionModel" type="text" placeholder="如 glm-4v-plus"></label>
        <label class="agent-field"><span>视觉 API Key</span><input id="visionKey" type="password" autocomplete="off" placeholder="填入视觉服务 Key"></label>
        <div class="agent-settings-actions">
          <button type="button" class="agent-setting-btn" id="visionTest">测试识图</button>
          <button type="button" class="agent-setting-btn" id="visionClear">清除视觉 Key</button>
        </div>
        <p class="agent-setting-status" id="visionStatus"></p>
      </div>
    </aside>
  </section>
</div>`;
