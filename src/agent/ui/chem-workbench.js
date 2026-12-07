/**
 * 内置化学分子工作台（Ketcher 画布 + RDKit 预览 + LOTUS 检索/相似/论文）。
 * 与 workspace 解耦：状态只在本模块内存；相似/论文/检索走 /api/ai/chem/*。
 * Ketcher 以本地 vendor ESM + React 挂载；Indigo 经 RDKit.js WASM 适配（离线）。
 * 若 Ketcher/React 加载失败，SMILES 文本链路仍完整可用（降级提示）。
 */
import { renderSmilesToSvg } from "../../ui/smilesRender.js";
import { captureRect, animateExpand, animateCollapse } from "../../ui/morph.js?v=20261305";

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

const CHEM_VIEW_META = {
  molecule: {
    title: "⚗ 分子画布与分析",
    subtitle: "绘制、属性、结构检索与论文",
  },
  uv: {
    title: "📈 UV-Vis 紫外光谱分析",
    subtitle: "紫外可见吸收 · 本地基线、检峰、积分与绘图",
    tool: "uv",
  },
  ir: {
    title: "📈 IR 红外光谱分析",
    subtitle: "红外吸收带 · 本地检峰与峰形拟合",
    tool: "ir",
  },
  fluorescence: {
    title: "📈 荧光光谱分析",
    subtitle: "发射峰位、峰宽与相对强度",
    tool: "fluorescence",
  },
  nmr: {
    title: "📈 NMR 核磁谱图分析",
    subtitle: "¹H / ¹³C 一维谱检峰、积分与拟合",
    tool: "nmr",
  },
};

async function copyText(text, statusEl, okMsg) {
  try {
    await navigator.clipboard.writeText(text);
    if (statusEl) statusEl.textContent = okMsg || "已复制。";
  } catch (_) {
    if (statusEl) statusEl.textContent = "复制失败：浏览器未授权剪贴板，请手动选中复制。";
  }
}

/**
 * RDKit StructService 适配：实现 Ketcher 所需 info/convert/layout/clean/check/calculate 等，
 * 全部经本地 vendor/rdkit/RDKit_minimal.js（懒加载），无网络调用。
 */
function createRdkitStructService() {
  let rdkitPromise = null;
  async function load() {
    if (!rdkitPromise) {
      rdkitPromise = (async () => {
        const { getRdkit } = await import("../../ui/smilesRender.js");
        return getRdkit();
      })();
    }
    return rdkitPromise;
  }
  function molOf(struct) {
    // struct 约定为 SMILES 或 molblock 字符串（createApi 传入的 Struct 序列化形态）
    return { struct: String(struct || "") };
  }
  return {
    addKetcherId() {},
    async info() { return { version: "rdkit-js-local", buildDate: "vendor" }; },
    async convert(input = {}) {
      const RDKit = await load();
      const source = input.struct || input.smiles || "";
      const m = RDKit.get_mol(String(source));
      if (!m) throw new Error("结构解析失败");
      try {
        const outFormat = String(input.outputFormat || "smiles").toLowerCase();
        let struct = "";
        if (outFormat.includes("mol") || outFormat.includes("molfile")) struct = m.get_molblock();
        else struct = m.get_smiles();
        return { struct, format: input.outputFormat || "smiles" };
      } finally { try { m.delete(); } catch (_) {} }
    },
    async layout(input = {}) {
      const RDKit = await load();
      const m = RDKit.get_mol(String(input.struct || ""));
      if (!m) throw new Error("布局失败：结构无效");
      try { m.set_new_coords(); return { struct: m.get_molblock() }; }
      finally { try { m.delete(); } catch (_) {} }
    },
    async clean(input = {}) {
      const RDKit = await load();
      const m = RDKit.get_mol(String(input.struct || ""));
      if (!m) throw new Error("clean-up 失败：结构无效");
      try { m.set_new_coords(); return { struct: m.get_molblock() }; }
      finally { try { m.delete(); } catch (_) {} }
    },
    async aromatize(input = {}) {
      const RDKit = await load();
      const m = RDKit.get_mol(String(input.struct || ""));
      if (!m) throw new Error("芳香化失败");
      try { m.convert_to_aromatic_form(); return { struct: m.get_smiles() }; }
      finally { try { m.delete(); } catch (_) {} }
    },
    async dearomatize(input = {}) {
      const RDKit = await load();
      const m = RDKit.get_mol(String(input.struct || ""));
      if (!m) throw new Error("去芳香化失败");
      try { m.convert_to_kekule_form(); return { struct: m.get_smiles() }; }
      finally { try { m.delete(); } catch (_) {} }
    },
    async calculateCip(input = {}) { return { struct: input.struct || "" }; },
    async automap(input = {}) { return { struct: input.struct || "" }; },
    async check(input = {}) {
      const RDKit = await load();
      const m = RDKit.get_mol(String(input.struct || ""));
      const valid = !!m;
      try { m?.delete(); } catch (_) {}
      return { valid, errors: valid ? [] : ["结构无法解析"] };
    },
    async calculate(input = {}) {
      const RDKit = await load();
      const m = RDKit.get_mol(String(input.struct || ""));
      if (!m) throw new Error("计算失败：结构无效");
      try {
        const d = JSON.parse(m.get_descriptors());
        const num = (v) => (typeof v === "number" ? Number(v.toFixed(4)) : null);
        return {
          properties: {
            "Molecular Weight": num(d.amw),
            "Exact Mass": num(d.exactmw),
            "LogP": num(d.MolLogP),
            "TPSA": num(d.TPSA),
            "HBD": num(d.lipinskiHBD),
            "HBA": num(d.lipinskiHBA),
            "Rotatable Bonds": num(d.NumRotatableBonds),
          },
        };
      } finally { try { m.delete(); } catch (_) {} }
    },
    async recognize() { throw new Error("本地 RDKit 不支持图片识别（OSRA 未集成）"); },
    async generateImageAsBase64(input = {}) {
      const RDKit = await load();
      const m = RDKit.get_mol(String(input.struct || ""));
      if (!m) throw new Error("生成图片失败");
      try { return m.get_svg(); }
      finally { try { m.delete(); } catch (_) {} }
    },
    async getInChIKey(input = {}) {
      const RDKit = await load();
      const m = RDKit.get_mol(String(input.struct || ""));
      if (!m) return "";
      try {
        const inchi = m.get_inchi?.();
        return inchi ? RDKit.get_inchikey_for_inchi(inchi) || "" : "";
      } catch (_) { return ""; }
      finally { try { m.delete(); } catch (_) {} }
    },
    async toggleExplicitHydrogens(input = {}) { return { struct: input.struct || "" }; },
    async calculateMacromoleculeProperties() { return {}; },
    destroy() {},
  };
}

export class ChemWorkbench {
  constructor({ rootEl, backdropEl, api, onFocusInput, onAskAgent }) {
    this.rootEl = rootEl;
    this.backdropEl = backdropEl;
    this.api = api;
    this.onFocusInput = onFocusInput || null;
    this.onAskAgent = onAskAgent || null;
    this.view = "molecule";
    this.lastSpectrumResult = null;
    this.lastSpectrumText = "";
    this.ketcher = null;
    this.jsmeFrame = null;
    this.jsmePending = new Map();
    this.jsmeSeq = 0;
    this._jsmeMessageBound = false;
    this._jsmePoll = null;
    this.reactRoot = null;
    this.bound = false;
    this.smilesEl = rootEl?.querySelector("#chemSmiles") || null;
    this.statusEl = rootEl?.querySelector("#chemStatus") || null;
    this.theme = localStorage.getItem("eco.chem.theme.v2") || "hud";
    this.setTheme(this.theme);
  }

  setTheme(theme) {
    const known = new Set(["hud", "paper", "sage", "ink", "winter", "newyear"]); this.theme = known.has(theme) ? theme : "hud"; if (this.theme === "sage" || this.theme === "ink" || this.theme === "winter") this.theme = "hud";
    if (this.rootEl) this.rootEl.dataset.theme = this.theme;
    const btn = this.rootEl?.querySelector("#chemThemeBtn");
    if (btn) btn.textContent = this.theme === "paper" ? "◐ 浅色" : this.theme === "newyear" ? "🏮 岁序春灯" : "◐ HUD";
    try { this.jsmeFrame?.contentWindow?.postMessage({ type: "jsme-theme", theme: this.theme }, "*"); } catch (_) {}
    try { localStorage.setItem("eco.chem.theme.v2", this.theme); } catch (_) {}
  }

  paintStatus(text, kind = "") {
    if (!this.statusEl) return;
    this.statusEl.textContent = text;
    this.statusEl.className = `agent-setting-status${kind ? ` is-${kind}` : ""}`;
  }

  open(originEl = null, options = {}) {
    if (!this.rootEl) return;
    this._originRect = captureRect(originEl) || this._originRect;
    document.body.classList.add("chem-open");
    this.rootEl.hidden = false;
    this.backdropEl && (this.backdropEl.hidden = false);
    this.bind();
    this.setView(options?.view || "molecule");
    if (this.view === "molecule") {
      this.mountJsme(this.rootEl?.querySelector("#ketcherNote"), this.rootEl?.querySelector("#ketcherHost"));
      this.refreshPreviewFromInput();
    }
    animateExpand(this.rootEl, this._originRect, { duration: 520 });
  }

  setView(view = "molecule") {
    const next = CHEM_VIEW_META[view] ? view : "molecule";
    this.view = next;
    if (!this.rootEl) return;
    this.rootEl.dataset.chemView = next;
    const meta = CHEM_VIEW_META[next];
    const titleEl = this.rootEl.querySelector("#chemDrawerTitle");
    const subEl = this.rootEl.querySelector("#chemDrawerSub");
    const spectrumTitle = this.rootEl.querySelector("#chemSpectrumTitle");
    if (titleEl) titleEl.textContent = meta.title;
    if (subEl) subEl.textContent = meta.subtitle;
    if (spectrumTitle) spectrumTitle.textContent = meta.title.replace(/^📈\s*/, "");
    if (meta.tool) {
      const btn = this.rootEl.querySelector(`[data-spec-tool="${meta.tool}"]`);
      btn?.click();
    } else if (this.isOpen()) {
      this.mountJsme(this.rootEl.querySelector("#ketcherNote"), this.rootEl.querySelector("#ketcherHost"));
    }
  }

  async close() {
    if (!this.rootEl || this._closing) return;
    this._closing = true;
    await animateCollapse(this.rootEl, this._originRect, { duration: 390 });
    this.rootEl.hidden = true;
    document.body.classList.remove("chem-open");
    this.backdropEl && (this.backdropEl.hidden = true);
    this._closing = false;
  }

  isOpen() { return !!(this.rootEl && !this.rootEl.hidden); }

  bind() {
    if (this.bound || !this.rootEl) return;
    this.bound = true;
    const q = (s) => this.rootEl.querySelector(s);
    const specToolButtons = [...this.rootEl.querySelectorAll("[data-spec-tool]")];
    const specToolHint = q("#specToolHint");
    const specNmrWrap = q("#specNmrNucleusWrap");
    const specNmrNucleus = q("#specNmrNucleus");
    const specTechnique = q("#specTechnique");
    const specToolMeta = {
      uv: { hint: "UV-Vis：分析 λmax、峰形与相对积分；基线默认线性端点扣除。", polarity: "maxima" },
      ir: { hint: "IR：按波数分析吸收带；透过率谱通常选负峰 minima，吸光度谱选正峰。", polarity: "minima" },
      fluorescence: { hint: "荧光：读取发射峰位、峰宽和相对强度；建议先核对激发波长与仪器校正。", polarity: "maxima" },
      nmr: { hint: "NMR：¹H/¹³C 一维谱检峰、积分和峰形拟合；复杂多重峰需进一步人工解析。", polarity: "maxima" },
    };
    let activeSpecTool = "uv";
    const clearSpecView = () => {
      q("#specPlot")?.replaceChildren();
      q("#specPeaks")?.replaceChildren();
      q("#specSummary")?.replaceChildren();
    };
    const activateSpecTool = (tool) => {
      activeSpecTool = specToolMeta[tool] ? tool : "uv";
      const meta = specToolMeta[activeSpecTool];
      specToolButtons.forEach((btn) => {
        const active = btn.dataset.specTool === activeSpecTool;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", active ? "true" : "false");
      });
      if (specNmrWrap) specNmrWrap.hidden = activeSpecTool !== "nmr";
      if (specTechnique) specTechnique.value = activeSpecTool === "nmr"
        ? (specNmrNucleus?.value || "nmr-1h")
        : activeSpecTool;
      if (specToolHint) specToolHint.textContent = meta.hint;
      const polarityEl = q("#specPolarity");
      if (polarityEl) polarityEl.value = meta.polarity;
      clearSpecView();
      this.paintSpecStatus("");
    };
    q("#chemClose")?.addEventListener("click", () => this.close());
    q("#chemThemeBtn")?.addEventListener("click", () => this.setTheme(this.theme === "hud" ? "paper" : "hud"));
    q("#chemClearBtn")?.addEventListener("click", () => this.clearAll());
    q("#chemLoadBtn")?.addEventListener("click", () => this.loadFromInput());
    q("#chemCopySmilesBtn")?.addEventListener("click", async () => {
      const smi = await this.readSmilesFromCanvas().catch(() => this.smilesEl?.value || "");
      copyText(smi, this.statusEl, "SMILES 已复制。");
    });
    q("#chemCopySvgBtn")?.addEventListener("click", async () => {
      const smi = this.smilesEl?.value.trim();
      if (!smi) { this.paintStatus("画布为空，先绘制或输入 SMILES。", "err"); return; }
      try {
        const svg = await renderSmilesToSvg(smi);
        copyText(svg, this.statusEl, "SVG 已复制。");
      } catch (e) { this.paintStatus(`生成 SVG 失败：${e?.message || e}`, "err"); }
    });
    q("#chemCopyPngBtn")?.addEventListener("click", async () => {
      const smi = this.smilesEl?.value.trim();
      if (!smi) { this.paintStatus("画布为空，先绘制或输入 SMILES。", "err"); return; }
      try {
        const svg = await renderSmilesToSvg(smi);
        const blob = await svgToPng(svg);
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        this.paintStatus("PNG 已复制。", "ok");
      } catch (e) { this.paintStatus(`复制 PNG 失败：${e?.message || e}`, "err"); }
    });
    q("#chemDownloadSvgBtn")?.addEventListener("click", async () => {
      const smi = this.smilesEl?.value.trim();
      if (!smi) { this.paintStatus("画布为空，先绘制或输入 SMILES。", "err"); return; }
      try {
        const svg = await renderSmilesToSvg(smi);
        downloadText(svg, "molecule.svg", "image/svg+xml;charset=utf-8");
        this.paintStatus("SVG 已下载。", "ok");
      } catch (e) { this.paintStatus(`下载 SVG 失败：${e?.message || e}`, "err"); }
    });
    q("#chemDownloadPngBtn")?.addEventListener("click", async () => {
      const smi = this.smilesEl?.value.trim();
      if (!smi) { this.paintStatus("画布为空，先绘制或输入 SMILES。", "err"); return; }
      try {
        const svg = await renderSmilesToSvg(smi);
        const blob = await svgToPng(svg);
        downloadBlob(blob, "molecule.png");
        this.paintStatus("PNG 已下载。", "ok");
      } catch (e) { this.paintStatus(`下载 PNG 失败：${e?.message || e}`, "err"); }
    });
    q("#chemDownloadBtn")?.addEventListener("click", async () => {
      const smi = await this.readSmilesFromCanvas().catch(() => this.smilesEl?.value || "");
      if (!smi) { this.paintStatus("没有可导出的结构。", "err"); return; }
      try {
        const { getRdkit } = await import("../../ui/smilesRender.js");
        const RDKit = await getRdkit();
        const m = RDKit.get_mol(smi);
        if (!m) throw new Error("SMILES 解析失败");
        const mol = m.get_molblock();
        try { m.delete(); } catch (_) {}
        downloadText(mol, "molecule.mol", "chemical/x-mdl-molfile");
        this.paintStatus("MOL 已导出。", "ok");
      } catch (e) { this.paintStatus(`导出 MOL 失败：${e?.message || e}`, "err"); }
    });
    q("#chemSimilarBtn")?.addEventListener("click", () => this.runSimilar());
    q("#chemSearchBtn")?.addEventListener("click", () => this.runSearch());
    q("#chemSubBtn")?.addEventListener("click", () => this.runSubstructure());
    // 对话内检索结果的「载入」经此事件进画布（bind 只执行一次，不会重复注册）
    if (!this._loadEventBound) {
      this._loadEventBound = true;
      document.addEventListener("agent-chem-load", (ev) => {
        const smi = String(ev?.detail?.smiles || "").trim();
        if (!smi) return;
        if (this.smilesEl) this.smilesEl.value = smi;
        this.loadFromInput();
      });
    }
    q("#specAnalyzeBtn")?.addEventListener("click", () => this.runSpectrumAnalysis());
    q("#specAskAiBtn")?.addEventListener("click", () => this.askSpectrumAi());
    specToolButtons.forEach((btn) => btn.addEventListener("click", () => activateSpecTool(btn.dataset.specTool)));
    specNmrNucleus?.addEventListener("change", () => {
      if (activeSpecTool === "nmr" && specTechnique) specTechnique.value = specNmrNucleus.value;
    });
    if (specToolButtons.length) activateSpecTool("uv");
    q("#specUploadBtn")?.addEventListener("click", () => q("#specFile")?.click());
    q("#specFile")?.addEventListener("change", async (ev) => {
      const file = ev.target.files?.[0];
      ev.target.value = "";
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) { this.paintSpecStatus("文件超过 2MB，请截取需要的区间后重试。", "err"); return; }
      try {
        const text = await file.text();
        const ta = q("#specText");
        if (ta) ta.value = text;
        const nameEl = q("#specFileName");
        if (nameEl) nameEl.textContent = `已载入 ${file.name}（${file.size} 字节）`;
        await this.runSpectrumAnalysis();
      } catch (e) {
        this.paintSpecStatus(`读取文件失败：${e?.message || e}`, "err");
      }
    });
    this.smilesEl?.addEventListener("change", () => this.refreshPreviewFromInput());
    this.smilesEl?.addEventListener("blur", () => this.refreshPreviewFromInput());
  }

  clearAll() {
    if (this.smilesEl) this.smilesEl.value = "";
    if (this.ketcher?.setMolecule) this.ketcher.setMolecule("").catch(() => {});
    if (this.jsmeFrame?.contentWindow?.jsmeApplet?.setMolecule) {
      this.jsmeFrame.contentWindow.jsmeApplet.setMolecule("");
    }
    const preview = this.rootEl?.querySelector("#chemPreview");
    const props = this.rootEl?.querySelector("#chemProps");
    if (preview) preview.innerHTML = "";
    if (props) props.innerHTML = "";
    this.paintStatus("画布已清空。");
  }

  jsmeCall(kind, payload = {}) {
    const win = this.jsmeFrame?.contentWindow;
    if (!win) return Promise.reject(new Error("JSME 画布尚未就绪"));
    const id = ++this.jsmeSeq;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.jsmePending.delete(id);
        reject(new Error("JSME 画布响应超时"));
      }, 4000);
      this.jsmePending.set(id, { resolve, reject, timer });
      win.postMessage({ type: kind, id, ...payload }, "*");
    });
  }

  async readSmilesFromCanvas() {
    try {
      const applet = this.jsmeFrame?.contentWindow?.jsmeApplet;
      const direct = applet ? (typeof applet.smiles === "function" ? applet.smiles() : applet.getSmiles?.()) : "";
      if (direct) { if (this.smilesEl) this.smilesEl.value = String(direct); return String(direct).trim(); }
    } catch (_) {}
    if (this.jsmeFrame) {
      try {
        const r = await this.jsmeCall("jsme-get-smiles");
        const s = String(r.smiles || "").trim();
        if (s && this.smilesEl) this.smilesEl.value = s;
        if (s) return s;
      } catch (_) {}
    }
    if (this.ketcher?.getSmiles) {
      const s = await this.ketcher.getSmiles();
      if (s) { if (this.smilesEl) this.smilesEl.value = s; return s; }
    }
    return this.smilesEl?.value.trim() || "";
  }

  async loadFromInput() {
    const smi = this.smilesEl?.value.trim();
    if (!smi) { this.paintStatus("请先输入 SMILES 再载入画布。", "err"); return; }
    if (this.jsmeFrame) {
      try {
        const { getRdkit } = await import("../../ui/smilesRender.js");
        const RDKit = await getRdkit();
        const mol = RDKit.get_mol(smi);
        if (!mol) throw new Error("SMILES 解析失败");
        let molblock = "";
        try { molblock = mol.get_molblock(); } finally { try { mol.delete(); } catch (_) {} }
        await this.jsmeCall("jsme-set-mol", { molblock });
        this.paintStatus("已载入 JSME 画布。", "ok");
      } catch (e) {
        this.paintStatus(`载入 JSME 失败（保留文本链路）：${e?.message || e}`, "err");
      }
    } else if (this.ketcher?.setMolecule) {
      try {
        await this.ketcher.setMolecule(smi);
        this.paintStatus("已载入画布。", "ok");
      } catch (e) {
        this.paintStatus(`载入失败（已保留文本链路）：${e?.message || e}`, "err");
      }
    } else {
      this.paintStatus("画布正在加载，文本链路可用：预览/相似/检索不受影响。");
    }
    await this.refreshPreviewFromInput();
  }

  async refreshPreviewFromInput() {
    const smi = this.smilesEl?.value.trim();
    const preview = this.rootEl?.querySelector("#chemPreview");
    const props = this.rootEl?.querySelector("#chemProps");
    if (!preview || !props) return;
    if (!smi) { preview.innerHTML = ""; props.innerHTML = ""; return; }
    try {
      const svg = await renderSmilesToSvg(smi);
      preview.innerHTML = svg;
    } catch (e) {
      preview.innerHTML = "";
      this.paintStatus(`结构预览失败：${e?.message || e}`, "err");
      return;
    }
    try {
      const data = await this.api.chemAnalyze(smi);
      const d = data.descriptors || {};
      const rows = [
        ["规范 SMILES", data.canonical || smi],
        ["精确质量", d.exactmw != null ? d.exactmw : "—"],
        ["分子量", d.molWt != null ? d.molWt : "—"],
        ["LogP", d.logp != null ? d.logp : "—"],
        ["TPSA", d.tpsa != null ? d.tpsa : "—"],
        ["HBD / HBA", `${d.hbd ?? "—"} / ${d.hba ?? "—"}`],
        ["可旋转键", d.rotatableBonds != null ? d.rotatableBonds : "—"],
      ];
      props.innerHTML = rows.map(([k, v]) => `<div class="agent-chem-prop"><span>${escHtml(k)}</span><b>${escHtml(String(v))}</b></div>`).join("");
    } catch (e) {
      props.textContent = `属性获取失败：${e?.message || e}`;
    }
  }

  async mountKetcher() {
    const host = this.rootEl?.querySelector("#ketcherHost");
    const note = this.rootEl?.querySelector("#ketcherNote");
    if (!host || this.ketcher || host.dataset.mounted === "1") return;
    host.dataset.mounted = "1";
    // react-contexify 样式以本地 <link> 注入（Ketcher bundle 不再 import CSS 模块）
    if (!document.querySelector('link[data-chem-css="contexify"]')) {
      const cssLink = document.createElement("link");
      cssLink.rel = "stylesheet";
      cssLink.dataset.chemCss = "contexify";
      cssLink.href = "/vendor/react-contexify/ReactContexify.css";
      document.head.appendChild(cssLink);
    }
    try {
      const React = (await import("react")).default || (await import("react"));
      const ReactDOMClient = await import("react-dom/client");
      const KetcherReact = await import("ketcher-react");
      const Editor = KetcherReact.Editor || KetcherReact.MicromoleculesEditor || KetcherReact.default;
      if (!Editor || !ReactDOMClient.createRoot) throw new Error("Ketcher 组件不可用");
      if (note) note.textContent = "Ketcher 已加载（本地 vendor）；Indigo 经 RDKit.js 离线适配。工具栏含原子/键/链/环/模板/电荷/立体化学/橡皮擦/缩放/选择移动。";
      const structService = createRdkitStructService();
      // Ketcher 需要 StructServiceProvider 形状 {createStructService}；此处直接喂适配对象经由 IndigoProvider 桥
      const providerShim = { createStructService: () => structService };
      void providerShim;
      KetcherReact.IndigoProvider?.setIndigo?.(structService);
      const root = ReactDOMClient.createRoot(host);
      this.reactRoot = root;
      const element = React.createElement(Editor, {
        staticResourcesUrl: "/vendor/ketcher/",
        onInit: (ketcher) => {
          this.ketcher = ketcher;
          if (note) note.textContent = "Ketcher 就绪；在画布上绘制后点「找相似分子（含论文）」即可。";
          const initial = this.smilesEl?.value.trim();
          if (initial && ketcher?.setMolecule) ketcher.setMolecule(initial).catch(() => {});
          if (ketcher?.changeEvent?.subscribe) {
            ketcher.changeEvent.subscribe(() => {
              this.readSmilesFromCanvas().catch(() => {}).then((s) => {
                if (s && this.smilesEl) this.smilesEl.value = s;
              });
            });
          }
        },
        errorHandler: (msg) => { if (note) note.textContent = `Ketcher 提示：${msg}`; },
      });
      root.render(element);
    } catch (e) {
      this.mountJsme(note, host, e);
    }
  }

  mountJsme(note, host, ketcherError = null) {
    if (!host || this.jsmeFrame) return;
    host.innerHTML = "";
    host.dataset.mounted = "jsme";
    const frame = document.createElement("iframe");
    frame.className = "agent-jsme-frame";
    frame.title = "JSME 分子编辑器";
    frame.src = "/vendor/jsme/standalone.html?v=16";
    frame.setAttribute("allow", "clipboard-write");
    host.appendChild(frame);
    this.jsmeFrame = frame;
    if (!this._jsmeMessageBound) {
      this._jsmeMessageBound = true;
      window.addEventListener("message", (event) => {
        if (event.source !== this.jsmeFrame?.contentWindow) return;
        const data = event.data || {};
        if (data.type === "jsme-change") {
          const smi = String(data.smiles || "").trim();
          if (this.smilesEl) this.smilesEl.value = smi;
          this.paintStatus(smi ? "画布已更新，SMILES 与结构属性已同步。" : "画布为空，可以开始绘制。", smi ? "ok" : "");
          this.refreshPreviewFromInput().catch(() => {});
          return;
        }
        if (data.type !== "jsme-response" || data.id == null) return;
        const pending = this.jsmePending.get(data.id);
        if (!pending) return;
        clearTimeout(pending.timer);
        this.jsmePending.delete(data.id);
        data.ok ? pending.resolve(data) : pending.reject(new Error(data.error || "JSME 操作失败"));
      });
    }
    const initial = this.smilesEl?.value.trim() || "";
    const applyInitial = () => {
      const app = frame.contentWindow?.jsmeApplet;
      if (app && initial && typeof app.setMolecule === "function") {
        try { app.setMolecule(initial); } catch (_) {}
      }
    };
    frame.addEventListener("load", () => {
      frame.contentWindow?.postMessage({ type: "jsme-theme", theme: this.theme }, "*");
      frame.contentWindow?.addEventListener("jsme-ready", applyInitial, { once: true });
      setTimeout(() => {
        frame.contentWindow?.postMessage({ type: "jsme-theme", theme: this.theme }, "*");
        applyInitial();
      }, 1200);
    }, { once: true });
    if (!this._jsmePoll) {
      this._jsmePoll = setInterval(async () => {
        if (!this.isOpen() || !this.jsmeFrame) return;
        try {
          const smi = await this.readSmilesFromCanvas();
          if (smi && this.smilesEl && smi !== this.smilesEl.value.trim()) {
            this.smilesEl.value = smi;
            this.paintStatus("画布已更新，SMILES 与结构属性已同步。", "ok");
            this.refreshPreviewFromInput().catch(() => {});
          }
        } catch (_) {}
      }, 800);
    }
    if (note) note.textContent = "JSME 开源画布已加载（BSD-3-Clause，本地离线）。支持原子/键/环/模板/立体化学/撤销/缩放/选择移动，并可进行 SMILES、相似度和论文检索。";
    this.paintStatus(ketcherError ? `Ketcher 不可用，已启用 JSME 开源画布：${ketcherError?.message || ketcherError}` : "JSME 开源画布已就绪（BSD-3-Clause，本地离线）。", ketcherError ? "warn" : "ok");
  }
  async runSimilar() {
    const smi = await this.readSmilesFromCanvas().catch(() => this.smilesEl?.value.trim() || "");
    const mode = this.rootEl?.querySelector("#chemSimilarMode")?.value || "similar";
    const limit = Math.min(50, Math.max(1, Number(this.rootEl?.querySelector("#chemSimilarLimit")?.value) || 24));
    const fragment = this.rootEl?.querySelector("#chemSubPattern")?.value.trim() || "";
    const listEl = this.rootEl?.querySelector("#chemSimilarList");
    const papersEl = this.rootEl?.querySelector("#chemPapers");
    const pattern = mode === "substructure" ? (fragment || smi) : smi;
    if (!pattern) { this.paintStatus("请先绘制或输入 SMILES / 片段再检索。", "err"); return; }
    const label = mode === "substructure" ? "片段子结构" : mode === "expanded" ? "扩展类比" : "整体相似";
    if (listEl) listEl.innerHTML = `<div class="agent-tool-empty">正在做${label}检索（LOTUS 227k，最多 ${limit} 条）…</div>`;
    if (papersEl) papersEl.innerHTML = "";
    try {
      const data = await this.api.chemSimilar({
        smiles: pattern,
        mode,
        limit,
        expandSeeds: 4,
        includePapers: true,
      });
      renderSimilarList(listEl, data);
      renderPaperCards(papersEl, data.papers || []);
      this.paintStatus(`${label}完成：${(data.results || []).length} 个分子，${(data.papers || []).length} 篇论文。`, "ok");
    } catch (e) {
      if (listEl) listEl.innerHTML = "";
      this.paintStatus(`${label}检索失败：${e?.message || e}`, "err");
    }
  }

  async runSearch() {
    const name = this.rootEl?.querySelector("#chemSearchName")?.value.trim() || "";
    const formula = this.rootEl?.querySelector("#chemSearchFormula")?.value.trim() || "";
    const classes = this.rootEl?.querySelector("#chemSearchClass")?.value.trim() || "";
    const family = this.rootEl?.querySelector("#chemSearchFamily")?.value.trim() || "";
    const statusEl = this.rootEl?.querySelector("#chemSearchStatus");
    const listEl = this.rootEl?.querySelector("#chemSearchList");
    const paint = (t, kind = "") => {
      if (!statusEl) return;
      statusEl.textContent = t;
      statusEl.className = `agent-setting-status${kind ? ` is-${kind}` : ""}`;
    };
    paint("正在检索 LOTUS 分子库…");
    try {
      const data = await this.api.chemSearch({ name, formula, classes, family, limit: 20 });
      renderSearchList(listEl, data, (item) => {
        if (this.smilesEl) this.smilesEl.value = item.smiles || "";
        this.loadFromInput();
      });
      const shown = (data.results || []).length;
      paint(`找到 ${shown} 条（共 ${data.total ?? shown} 条，LOTUS CC0）。`, "ok");
    } catch (e) {
      paint(`检索失败：${e?.message || e}`, "err");
    }
  }

  async runSubstructure() {
    const pattern = this.rootEl?.querySelector("#chemSubPattern")?.value.trim() || "";
    const statusEl = this.rootEl?.querySelector("#chemSubStatus");
    const listEl = this.rootEl?.querySelector("#chemSubList");
    const paint = (t, kind = "") => {
      if (!statusEl) return;
      statusEl.textContent = t;
      statusEl.className = `agent-setting-status${kind ? ` is-${kind}` : ""}`;
    };
    if (!pattern) { paint("请先输入结构片段（SMILES 或 SMARTS）。", "err"); return; }
    paint("正在做子结构检索（默认收集满 20 条即停，可能不完整）…");
    try {
      const data = await this.api.chemSubstructure({ smiles: pattern, limit: 20 });
      renderSearchList(listEl, data, (item) => {
        if (this.smilesEl) this.smilesEl.value = item.smiles || "";
        this.loadFromInput();
      });
      paint(
        data.complete
          ? `找到 ${data.matched} 个含该片段的分子（已穷尽全库，LOTUS CC0）。`
          : `已收集 ${data.matched} 个（结果不完整，可能还有更多；可用对话中的 chem_substructure exact_total 全量计数）。`,
        "ok",
      );
    } catch (e) {
      paint(`子结构检索失败：${e?.message || e}`, "err");
    }
  }

  paintSpecStatus(text, kind = "") {
    const statusEl = this.rootEl?.querySelector("#specStatus");
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.className = `agent-setting-status${kind ? ` is-${kind}` : ""}`;
  }

  async runSpectrumAnalysis() {
    const q = (s) => this.rootEl?.querySelector(s);
    const text = q("#specText")?.value || "";
    if (!text.trim()) { this.paintSpecStatus("请先粘贴或上传两列谱图数据（x y 两列）。", "err"); return; }
    if (text.length > 500000) { this.paintSpecStatus("数据过长，请截取需要的区间（上限约 50 万字符）后重试。", "err"); return; }
    const body = {
      technique: q("#specTechnique")?.value || "uv",
      text,
      baseline: q("#specBaseline")?.value || "linear",
      smoothingWindow: Number(q("#specSmooth")?.value || 5),
      polarity: q("#specPolarity")?.value || "maxima",
      fit: q("#specFit")?.checked !== false,
    };
    this.view = "molecule";
    this.lastSpectrumResult = null;
    this.lastSpectrumText = text;
    const aiBtn = this.rootEl?.querySelector("#specAskAiBtn");
    if (aiBtn) aiBtn.hidden = true;
    this.paintSpecStatus("正在本机分析光谱（平滑/基线/检峰/积分/拟合）…");
    try {
      const data = await this.api.chemSpectrumAnalyze(body);
      renderSpectrumPlot(q("#specPlot"), data);
      renderSpectrumPeaks(q("#specPeaks"), q("#specSummary"), data);
      this.lastSpectrumResult = data;
      if (aiBtn) { aiBtn.hidden = false; aiBtn.textContent = "让 AI 解读"; }
      this.paintSpecStatus(`分析完成：检出 ${(data.peaks || []).length} 个峰（全程本地计算）。`, "ok");
    } catch (e) {
      if (aiBtn) { aiBtn.hidden = false; aiBtn.textContent = "让 AI 修正格式"; }
      this.paintSpecStatus(`光谱分析失败：${e?.message || e}`, "err");
    }
  }

  async askSpectrumAi() {
    const q = (s) => this.rootEl?.querySelector(s);
    const raw = (q("#specText")?.value || this.lastSpectrumText || "").trim();
    const technique = q("#specTechnique")?.value || "uv";
    const result = this.lastSpectrumResult;
    const fileName = q("#specFileName")?.textContent?.trim() || "导入文件";
    const clipped = raw.length > 24000 ? `${raw.slice(0, 24000)}\n…（数据已截断）` : raw;
    const peaks = (result?.peaks || []).slice(0, 12).map((p) =>
      `${p.rank ?? ""}: ${p.x} ${result?.meta?.xUnit || ""} 高=${p.height} FWHM=${p.fwhm ?? p.width ?? "—"} 面积=${p.area ?? "—"} 提示=${p.suggestion || "—"}`
    ).join("\n");
    const prompt = result?.ok
      ? `请作为化学谱图分析助手，严格基于以下本地计算结果做解读：类型=${result.label || technique}，文件=${fileName}，统计=${result.summary || "—"}。峰表：\n${peaks || "（无峰）"}。本地结果已完整提供，不要读取工作区文件。请说明可支持的候选结构片段或验证方向，但所有归属必须标注为非定论，不要编造未检出的峰，也不要替代本地计算结果。`
      : `我刚导入的谱图文件格式可能不规范，本地分析没有成功。文件=${fileName}，类型=${technique}。原始内容已在消息中提供，不要尝试读取工作区文件。请先尝试把下面内容整理成严格的 x,y 两列（CSV）；整理后调用对应的 uv_analyze / ir_analyze / fluorescence_analyze / nmr_analyze 工具重新分析。不要编造缺失数据。\n\n原始内容：\n${clipped}`;
    await this.close();
    if (this.onAskAgent) this.onAskAgent(prompt);
    else this.onFocusInput?.();
  }
  /** 供装配层在流中同步当前 SMILES（用户点「在对话中分析」时）。 */
  async currentSmiles() {
    return this.readSmilesFromCanvas().catch(() => this.smilesEl?.value.trim() || "");
  }
}

function escHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function downloadText(text, filename, type) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function svgToPng(svg) {
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
    img.src = url;
  });
  const canvas = document.createElement("canvas");
  canvas.width = 800;
  canvas.height = 600;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  URL.revokeObjectURL(url);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG 生成失败"))), "image/png"));
}

function renderMiniStructure(hostEl, smiles) {
  if (!hostEl) return;
  hostEl.innerHTML = `<span class="agent-chem-structure-placeholder">2D 结构…</span>`;
  const smi = String(smiles || "").trim();
  if (!smi) {
    hostEl.innerHTML = `<span class="agent-chem-structure-placeholder">结构不可用</span>`;
    return;
  }
  renderSmilesToSvg(smi)
    .then((svg) => {
      if (!hostEl.isConnected) return;
      hostEl.innerHTML = svg;
      hostEl.querySelector("svg")?.classList.add("agent-chem-mini-svg");
    })
    .catch(() => {
      if (hostEl.isConnected) hostEl.innerHTML = `<span class="agent-chem-structure-placeholder">结构不可用</span>`;
    });
}

export function renderSimilarList(hostEl, data) {
  if (!hostEl) return;
  hostEl.innerHTML = "";
  const results = data?.results || [];
  if (!results.length) {
    hostEl.appendChild(el("div", "agent-tool-empty", "没有找到相似分子。片段检索可换更小的官能团；扩展检索可提高返回数量。"));
    return;
  }
  const metric = data.metric || "";
  const headText = /^(LOTUS|RDKit)/.test(metric) ? metric : `结构候选 · ${metric || "Morgan + Tanimoto"}`;
  hostEl.appendChild(el("div", "agent-chem-sec-head", headText));
  for (const r of results) {
    const row = el("div", "agent-chem-hit agent-chem-hit-with-structure");
    const structure = el("div", "agent-chem-hit-structure");
    const detail = el("div", "agent-chem-hit-detail");
    const main = el("div", "agent-chem-hit-main");
    main.append(
      el("b", null, r.name || r.inchikey || "未命名分子"),
      el("em", null, `${r.formula || "—"} · ${(r.classes || []).join(" / ") || "—"} · ${r.family || "—"}`)
    );
    const side = el("div", "agent-chem-hit-side");
    if (r.similarity != null && Number.isFinite(Number(r.similarity))) {
      side.append(el("span", "agent-badge", `相似度 ${(Number(r.similarity) * 100).toFixed(1)}%`));
    }
    if (r.matchType === "analog") {
      side.append(el("span", "agent-badge agent-badge-analog", `类比 · ${r.seedName || "扩展种子"}`));
    } else if (r.matchType === "direct") {
      side.append(el("span", "agent-badge agent-badge-direct", "直接相似"));
    } else if (r.smiles && data?.mode === "substructure") {
      side.append(el("span", "agent-badge agent-badge-direct", "片段命中"));
    }
    if (r.inchikey) {
      const btn = el("button", "agent-mini-btn");
      btn.type = "button";
      btn.textContent = "载入";
      btn.disabled = !r.smiles;
      btn.addEventListener("click", () => {
        if (!r.smiles) return;
        const smiEl = document.querySelector("#chemSmiles");
        if (smiEl) smiEl.value = r.smiles;
        document.dispatchEvent(new CustomEvent("agent-chem-load", { detail: { smiles: r.smiles } }));
      });
      side.appendChild(btn);
    }
    detail.append(main, side);
    if (r.doi) detail.appendChild(el("div", "agent-chem-hit-doi", `DOI ${r.doi}`));
    row.append(structure, detail);
    hostEl.appendChild(row);
    renderMiniStructure(structure, r.smiles);
  }
}

export function renderPaperCards(hostEl, papers) {
  if (!hostEl) return;
  hostEl.innerHTML = "";
  const list = Array.isArray(papers) ? papers : [];
  if (!list.length) return;
  hostEl.appendChild(el("div", "agent-chem-sec-head", `对应论文（OpenAlex/Crossref，${list.length} 篇）`));
  for (const p of list) {
    const card = el("div", "agent-chem-paper");
    const title = el("b", null, p.title || p.doi || "论文");
    card.appendChild(title);
    const molecules = Array.isArray(p.molecules) ? p.molecules.slice(0, 3) : [];
    if (molecules.length) {
      const moleculeRow = el("div", "agent-chem-paper-molecules");
      for (const m of molecules) {
        const mCard = el("div", "agent-chem-paper-molecule");
        const structure = el("div", "agent-chem-paper-molecule-structure");
        const meta = el("div", "agent-chem-paper-molecule-meta");
        meta.append(
          el("span", null, m.name || m.inchikey || "未命名分子"),
          el("em", null, m.similarity != null ? `相似度 ${(Number(m.similarity) * 100).toFixed(1)}%` : "关联结构")
        );
        mCard.append(structure, meta);
        moleculeRow.appendChild(mCard);
        renderMiniStructure(structure, m.smiles);
      }
      card.appendChild(moleculeRow);
    }
    const meta = el("div", "agent-chem-paper-meta", `${(p.authors || []).slice(0, 4).join(", ")}${p.year ? ` · ${p.year}` : ""}${p.journal ? ` · ${p.journal}` : ""}`);
    card.appendChild(meta);
    const linkRow = el("div", "agent-chem-paper-links");
    const a = document.createElement("a");
    a.href = p.url || `https://doi.org/${p.doi}`;
    a.target = "_blank";
    a.rel = "noreferrer noopener";
    a.textContent = `DOI ${p.doi} ↗`;
    linkRow.appendChild(a);
    if (p.note) linkRow.appendChild(el("span", "agent-chem-paper-note", p.note));
    card.appendChild(linkRow);
    hostEl.appendChild(card);
  }
}

function fmtNum(v, digits = 3) {
  const n = Number(v);
  if (!Number.isFinite(n)) return "—";
  return String(Number(n.toFixed(digits)));
}

export function renderSpectrumPlot(hostEl, data) {
  if (!hostEl) return;
  hostEl.innerHTML = "";
  const pts = data?.points || {};
  const xs = pts.x || [];
  const ysCorr = pts.yCorrected || [];
  const ysRaw = pts.y || [];
  if (!xs.length || xs.length !== ysCorr.length) {
    hostEl.appendChild(el("div", "agent-tool-empty", "没有可绘制的谱图数据。"));
    return;
  }
  const W = 560;
  const H = 220;
  const mL = 52;
  const mR = 12;
  const mT = 16;
  const mB = 28;
  let yMin = Infinity;
  let yMax = -Infinity;
  for (const v of ysCorr) { if (v < yMin) yMin = v; if (v > yMax) yMax = v; }
  for (const v of ysRaw) { if (v < yMin) yMin = v; if (v > yMax) yMax = v; }
  if (!Number.isFinite(yMin)) { yMin = 0; yMax = 1; }
  yMin = Math.min(yMin, 0);
  yMax = Math.max(yMax, 0);
  if (yMax - yMin < 1e-12) yMax = yMin + 1;
  const padY = (yMax - yMin) * 0.08;
  yMin -= padY;
  yMax += padY;
  const x0 = xs[0];
  const x1 = xs[xs.length - 1];
  const X = (v) => mL + ((Number(v) - x0) / (x1 === x0 ? 1 : x1 - x0)) * (W - mL - mR);
  const Y = (v) => mT + (1 - (Number(v) - yMin) / (yMax - yMin)) * (H - mT - mB);
  const line = (arr) => arr.map((v, i) => `${X(xs[i]).toFixed(1)},${Y(v).toFixed(1)}`).join(" ");
  const meta = data.meta || {};
  const xLabel = `${meta.xLabel || "x"} (${meta.xUnit || ""})`;
  const yLabel = `${meta.yLabel || "y"}${meta.yUnit ? ` (${meta.yUnit})` : ""}`;
  const zeroY = Y(0);
  let peaksSvg = "";
  for (const p of data.peaks || []) {
    const cx = X(p.x);
    const cy = Y(p.y);
    peaksSvg += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.2" class="agent-spectrum-peak-dot"><title>峰 ${escHtml(fmtNum(p.x))} ${escHtml(meta.xUnit || "")}</title></circle>`;
    peaksSvg += `<text x="${cx.toFixed(1)}" y="${(cy - 7).toFixed(1)}" class="agent-spectrum-peak-label" text-anchor="middle">${escHtml(fmtNum(p.x))}</text>`;
  }
  hostEl.innerHTML =
    `<svg viewBox="0 0 ${W} ${H}" class="agent-spectrum-svg" role="img" aria-label="光谱图">` +
    `<line x1="${mL}" y1="${mT}" x2="${mL}" y2="${H - mB}" class="agent-spectrum-axis"/>` +
    `<line x1="${mL}" y1="${zeroY.toFixed(1)}" x2="${W - mR}" y2="${zeroY.toFixed(1)}" class="agent-spectrum-axis"/>` +
    `<line x1="${mL}" y1="${H - mB}" x2="${W - mR}" y2="${H - mB}" class="agent-spectrum-axis"/>` +
    `<text x="${mL - 4}" y="${(mT + 4).toFixed(1)}" class="agent-spectrum-tick" text-anchor="end">${escHtml(fmtNum(yMax, 2))}</text>` +
    `<text x="${mL - 4}" y="${zeroY.toFixed(1)}" class="agent-spectrum-tick" text-anchor="end">0</text>` +
    `<text x="${mL}" y="${H - 8}" class="agent-spectrum-tick">${escHtml(fmtNum(x0))}</text>` +
    `<text x="${W - mR}" y="${H - 8}" class="agent-spectrum-tick" text-anchor="end">${escHtml(fmtNum(x1))}</text>` +
    `<text x="${W - mR}" y="${mT - 4}" class="agent-spectrum-axis-title" text-anchor="end">${escHtml(yLabel)}</text>` +
    `<text x="${W - mR}" y="${H - 1}" class="agent-spectrum-axis-title" text-anchor="end">${escHtml(xLabel)}</text>` +
    `<polyline points="${line(ysRaw)}" class="agent-spectrum-line-raw"/>` +
    `<polyline points="${line(ysCorr)}" class="agent-spectrum-line"/>` +
    peaksSvg +
    `</svg>`;
}

export function renderSpectrumPeaks(hostEl, summaryEl, data) {
  if (summaryEl) {
    summaryEl.textContent = data?.summary || "";
  }
  if (!hostEl) return;
  hostEl.innerHTML = "";
  const peaks = data?.peaks || [];
  const unit = data?.meta?.xUnit || "";
  if (!peaks.length) {
    hostEl.appendChild(el("div", "agent-tool-empty", "未检出峰：可降低平滑/换基线方式，或确认峰方向（正峰/负峰）后重试。"));
    return;
  }
  hostEl.appendChild(el("div", "agent-chem-sec-head", `检出峰 · ${peaks.length}（按高度排序；FWHM 为拟合值，缺失时为检出宽）`));
  for (const p of peaks) {
    const row = el("div", "agent-chem-hit");
    const main = el("div", "agent-chem-hit-main");
    main.append(
      el("b", null, `峰 ${p.rank ?? ""} · ${fmtNum(p.x)} ${unit} · 高 ${fmtNum(p.height)}`),
      el("em", null, `宽 ${fmtNum(p.fwhm ?? p.width)}${p.fwhm != null ? " (FWHM拟合)" : ""} · 面积 ${fmtNum(p.area)}${p.relativeArea != null ? ` · ${fmtNum(p.relativeArea, 1)}%` : ""}${p.shape ? ` · ${p.shape}` : ""}`)
    );
    row.appendChild(main);
    if (p.suggestion) row.appendChild(el("div", "agent-chem-hit-doi", p.suggestion));
    hostEl.appendChild(row);
  }
}

export function renderSearchList(hostEl, data, onPick) {
  if (!hostEl) return;
  hostEl.innerHTML = "";
  const results = data?.results || [];
  if (!results.length) {
    hostEl.appendChild(el("div", "agent-tool-empty", "没有匹配的分子，试试放宽名称/分子式/类别。"));
    return;
  }
  for (const r of results) {
    const row = el("div", "agent-chem-hit");
    const main = el("div", "agent-chem-hit-main");
    main.append(
      el("b", null, r.name || r.inchikey),
      el("em", null, `${r.formula || "—"} · ${(r.classes || []).join(" / ") || "—"} · ${r.family || "—"}`)
    );
    const side = el("div", "agent-chem-hit-side");
    const btn = el("button", "agent-mini-btn");
    btn.type = "button";
    btn.textContent = "载入画布";
    btn.disabled = !r.smiles;
    btn.addEventListener("click", () => onPick?.(r));
    side.appendChild(btn);
    row.append(main, side);
    hostEl.appendChild(row);
  }
}
