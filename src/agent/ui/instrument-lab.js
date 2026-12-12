/** 全屏模拟仪器工作台：本地 iframe + 页面读数回传 + 交给智能体继续解读。 */
import { captureRect, animateExpand, animateCollapse } from "../../ui/morph.js?v=20261305";

export const INSTRUMENTS = Object.freeze({
  "uv-vis": {
    title: "紫外-可见分光光度计",
    subtitle: "260 nm 吸光度测量 · 18 步标准操作",
    src: "/vendor/instruments/uv-vis-lab/index.html",
  },
  v5100: {
    title: "METASH V-5100 可见分光光度计",
    subtitle: "六视角结构模型 · 样品盖与四槽比色架",
    src: "/vendor/instruments/v5100-spectrophotometer/index.html",
  },
  refractometer: {
    title: "WYA-3S 数字阿贝折射仪",
    subtitle: "20% 葡萄糖溶液 · 12 步标准操作",
    src: "/vendor/instruments/wya3s-refractometer/index.html",
  },
});

function stateLine(label, value) {
  return value && value !== "—" ? `${label}：${value}` : "";
}

export class InstrumentWorkbench {
  constructor({ rootEl, backdropEl, onAskAgent }) {
    this.rootEl = rootEl;
    this.backdropEl = backdropEl;
    this.onAskAgent = onAskAgent || null;
    this.instrument = "uv-vis";
    this.lastState = null;
    this.theme = "hud";
    this.bound = false;
    this.loading = false;
    this._originRect = null;
    this.iframe = rootEl?.querySelector("#instrumentFrame") || null;
    this.aiBtn = rootEl?.querySelector("#instrumentAiBtn") || null;
    this.liveEl = rootEl?.querySelector("#instrumentLive") || null;
    this.loadingEl = rootEl?.querySelector("#instrumentLoading") || null;
  }

  setTheme(theme) {
    this.theme = String(theme || "hud");
    if (this.rootEl) this.rootEl.dataset.theme = this.theme;
    try {
      this.iframe?.contentWindow?.postMessage(
        { source: "eco-instrument-sim", type: "theme", theme: this.theme },
        window.location.origin
      );
    } catch (_) {}
  }

  paintLive(text, kind = "") {
    if (!this.liveEl) return;
    this.liveEl.textContent = text;
    this.liveEl.className = `agent-instrument-live${kind ? ` is-${kind}` : ""}`;
  }

  finishLoading() {
    this.loading = false;
    if (this.loadingEl) this.loadingEl.hidden = true;
  }

  open(originEl = null, { instrument = "uv-vis" } = {}) {
    if (!this.rootEl) return;
    this._originRect = captureRect(originEl) || this._originRect;
    this.bind();
    document.body.classList.add("chem-open");
    this.rootEl.hidden = false;
    this.backdropEl && (this.backdropEl.hidden = false);
    this.selectInstrument(instrument, { force: !this.iframe?.src || this.iframe.src === "about:blank" });
    animateExpand(this.rootEl, this._originRect, { duration: 520 });
    this.setTheme(this.theme);
  }

  selectInstrument(instrument = "uv-vis", { force = false } = {}) {
    const id = INSTRUMENTS[instrument] ? instrument : "uv-vis";
    const meta = INSTRUMENTS[id];
    const changed = this.instrument !== id || force;
    this.instrument = id;
    if (this.rootEl) this.rootEl.dataset.instrument = id;
    const title = this.rootEl?.querySelector("#instrumentTitle");
    const sub = this.rootEl?.querySelector("#instrumentSub");
    const external = this.rootEl?.querySelector("#instrumentExternal");
    if (title) title.textContent = meta.title;
    if (sub) sub.textContent = meta.subtitle;
    const path = this.rootEl?.querySelector("#instrumentPath");
    const footNote = this.rootEl?.querySelector("#instrumentFootNote");
    if (external) external.href = meta.src;
    if (path) path.textContent = meta.src.replace(/^\//, "").replace(/\/index\.html$/, "");
    if (footNote) footNote.textContent = id === "v5100"
      ? "视角、样品盖与四槽比色架状态会自动回传。这是结构示意，不是原厂工程图，也不提供真实测量数据。"
      : "操作步骤与读数会自动回传。这里展示的是教学仿真，不是原厂软件，也不等于真实测量。";
    if (this.iframe) {
      this.iframe.title = `${meta.title}教学仿真`;
      if (changed) {
        this.lastState = null;
        this.loading = true;
        this.aiBtn && (this.aiBtn.disabled = true);
        this.paintLive("正在载入本地仿真…");
        if (this.loadingEl) this.loadingEl.hidden = false;
        this.iframe.src = `${meta.src}?v=20261320`;
      }
    }
  }

  requestState() {
    try {
      this.iframe?.contentWindow?.postMessage(
        { source: "eco-instrument-sim", type: "request-state" },
        window.location.origin
      );
    } catch (_) {}
  }

  refresh() {
    this.lastState = null;
    this.loading = true;
    this.aiBtn && (this.aiBtn.disabled = true);
    this.paintLive("正在重新载入本地仿真…");
    if (this.loadingEl) this.loadingEl.hidden = false;
    try {
      this.iframe?.contentWindow?.location.reload();
    } catch (_) {
      if (this.iframe && INSTRUMENTS[this.instrument]) {
        this.iframe.src = `${INSTRUMENTS[this.instrument].src}?v=${Date.now()}`;
      }
    }
  }

  receiveState(payload) {
    if (!payload || payload.instrument !== this.instrument) return;
    const wasLoading = this.loading;
    this.finishLoading();
    if (wasLoading) this.setTheme(this.theme);
    this.lastState = payload.state || null;
    const state = this.lastState || {};
    const hasRefractometerReading = state.resultValue && state.resultValue !== "—";
    const isStructureModel = this.instrument === "v5100";
    const readout = this.instrument === "uv-vis"
      ? [stateLine("A", state.absorbance), stateLine("T", state.transmittance)].filter(Boolean).join(" · ")
      : !isStructureModel && hasRefractometerReading ? `${state.resultValue} ${state.resultUnit || ""}`.trim() : "";
    const structure = [state.status ? `样品盖${state.status}` : "", state.step ? `${state.step}视角` : "", state.activePart ? `部件：${state.activePart}` : ""].filter(Boolean).join(" · ");
    const step = state.step || state.stepTitle || "";
    this.paintLive(readout ? `实时读数：${readout}` : isStructureModel && structure ? `结构状态：${structure}` : step ? `当前：${step}` : "仿真已就绪", "ok");
    if (this.aiBtn) this.aiBtn.disabled = false;
  }

  buildAiPrompt() {
    const state = this.lastState || {};
    const meta = INSTRUMENTS[this.instrument];
    const isStructure = this.instrument === "v5100";
    const common = [
      `仪器：${meta.title}`,
      state.step ? `${isStructure ? "视角" : "流程"}：${state.step}` : "",
      state.stepTitle && !isStructure ? `当前步骤：${state.stepTitle}` : "",
      state.instruction ? `${isStructure ? "视角说明" : "操作说明"}：${state.instruction}` : "",
      state.hint ? `页面提示：${state.hint}` : "",
      state.resultState ? `状态：${state.resultState}` : "",
      state.activePart ? `当前部件：${state.activePart}` : "",
    ];
    const reading = this.instrument === "uv-vis"
      ? [
          state.wavelength ? `波长：${state.wavelength}` : "",
          state.absorbance && state.absorbance !== "—" ? `吸光度：${state.absorbance} A` : "",
          state.transmittance && state.transmittance !== "—" ? `透光率：${state.transmittance}` : "",
          state.resultNote ? `读数说明：${state.resultNote}` : "",
        ]
      : this.instrument === "v5100"
      ? [
          state.status ? `样品盖：${state.status}` : "",
          state.step ? `当前视角：${state.step}` : "",
          state.sample ? `比色架/换样：${state.sample}` : "",
          state.resultMeta ? `视角说明：${state.resultMeta}` : "",
        ]
      : [
          state.sample ? `样品：${state.sample}` : "",
          state.resultValue && state.resultValue !== "—" ? `读数：${state.resultValue} ${state.resultUnit || ""}` : "",
          state.eyeCaption ? `目镜：${state.eyeCaption}` : "",
          state.resultMeta ? `读数说明：${state.resultMeta}` : "",
          state.history ? `会话历史：${state.history}` : "",
        ];
    return [
      this.instrument === "v5100" ? "请解读我正在查看的模拟仪器结构，并帮助我完成课堂观察。" : "请解读我刚完成的模拟仪器操作，并帮助我理解实验结果。",
      "",
      ...common.filter(Boolean),
      ...reading.filter(Boolean),
      "",
      this.instrument === "v5100"
        ? "请分别说明：1）当前看到的是哪一部分结构；2）样品盖、比色架和视角状态说明什么；3）这个结构模型不能证明什么；4）课堂观察还建议切换到哪些视角或部件。请明确这是结构示意，不是原厂工程图，也不提供真实测量数据。"
        : "请分别说明：1）当前操作是否已经完成；2）这个教学读数能说明什么；3）不能据此证明什么；4）如果这是真实实验，下一项应补测或核对什么。请明确这是教学仿真数据，不可当作真实实验报告。",
    ].join("\n");
  }

  askAgent() {
    if (!this.lastState) return;
    const prompt = this.buildAiPrompt();
    this.close().finally(() => this.onAskAgent?.(prompt));
  }

  bind() {
    if (this.bound || !this.rootEl) return;
    this.bound = true;
    this.rootEl.querySelector("#instrumentClose")?.addEventListener("click", () => this.close());
    this.rootEl.querySelector("#instrumentRefreshBtn")?.addEventListener("click", () => this.refresh());
    this.aiBtn?.addEventListener("click", () => this.askAgent());
    this.iframe?.addEventListener("load", () => {
      this.finishLoading();
      this.setTheme(this.theme);
      this.requestState();
    });
    window.addEventListener("message", (event) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== this.iframe?.contentWindow) return;
      if (event.data?.source !== "eco-instrument-sim" || event.data?.type !== "state") return;
      this.receiveState(event.data);
    });
  }

  async close() {
    if (!this.rootEl || this.rootEl.hidden || this._closing) return;
    this._closing = true;
    await animateCollapse(this.rootEl, this._originRect, { duration: 390 });
    this.rootEl.hidden = true;
    document.body.classList.remove("chem-open");
    this.backdropEl && (this.backdropEl.hidden = true);
    this._closing = false;
  }
}
