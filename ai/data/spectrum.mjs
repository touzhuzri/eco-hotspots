/**
 * 光谱分析服务（离线，本地）：UV-Vis / IR / 荧光 / NMR(1H,13C) 两列 x/y 数据。
 *
 * - 平滑/基线/积分：ml-spectra-processing (MIT, 14.35.1) 的 xyRolling / xyIntegration；
 * - 峰检出与拟合/反卷积：ml-gsd (MIT, 14.3.0) 的 gsd / optimizePeaks。
 * - 仅本机计算，不联网、不调用外部模型；峰“归属提示”只是经验范围参考，非定论。
 * 输入：{ technique, text?|x?+y?|points?, smoothingWindow?, baseline?, polarity?, fit?, minMaxRatio?, maxPlotPoints? }
 */
import { xRolling, xyIntegration } from "ml-spectra-processing";
import { gsd, optimizePeaks } from "ml-gsd";

export const TECHNIQUES = {
  uv: {
    label: "UV-Vis 紫外可见",
    xLabel: "波长", xUnit: "nm", yLabel: "吸光度", yUnit: "AU",
    defaultPolarity: "maxima", fitShape: "gaussian", minMaxRatio: 0.02,
  },
  ir: {
    label: "IR 红外",
    xLabel: "波数", xUnit: "cm⁻¹", yLabel: "强度（吸光度或透过率）", yUnit: "a.u.",
    defaultPolarity: "maxima", fitShape: "lorentzian", minMaxRatio: 0.02,
  },
  fluorescence: {
    label: "荧光发射",
    xLabel: "波长", xUnit: "nm", yLabel: "荧光强度", yUnit: "a.u.",
    defaultPolarity: "maxima", fitShape: "gaussian", minMaxRatio: 0.02,
  },
  "nmr-1h": {
    label: "NMR ¹H",
    xLabel: "化学位移", xUnit: "ppm", yLabel: "强度", yUnit: "a.u.",
    defaultPolarity: "maxima", fitShape: "lorentzian", minMaxRatio: 0.01,
  },
  "nmr-13c": {
    label: "NMR ¹³C",
    xLabel: "化学位移", xUnit: "ppm", yLabel: "强度", yUnit: "a.u.",
    defaultPolarity: "maxima", fitShape: "lorentzian", minMaxRatio: 0.01,
  },
};

const MAX_POINTS = 50000;
const MAX_TEXT_CHARS = 3000000;
const MAX_FIT_PEAKS = 40;

const r4 = (v) => (typeof v === "number" && Number.isFinite(v) ? Number(v.toFixed(4)) : null);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function fail(error, code = "invalid_args") {
  return { ok: false, error, code };
}

function oddWindow(v, n) {
  let w = Math.round(Number(v) || 0);
  if (!Number.isFinite(w) || w < 3) return 0;
  w = clamp(w, 3, 51);
  if (w % 2 === 0) w += 1;
  return Math.min(w, n % 2 === 1 ? n : n - 1);
}

/** 简单的 JCAMP-DX 解析：支持 ##XYDATA= (X++(Y..Y)) 与 ##XYPOINTS=。 */
function parseJcampText(src) {
  const x = [];
  const y = [];
  let mode = "";
  let deltaX = 1;
  let xFactor = 1;
  let yFactor = 1;
  let startX = null;
  let seenStart = false;
  for (const rawLine of src.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const meta = line.match(/^##([^=]+)=(.*)$/);
    if (meta) {
      const key = meta[1].trim().toUpperCase();
      const value = meta[2].trim();
      if (key === "XYDATA") mode = "xydata";
      else if (key === "XYPOINTS") mode = "xypoints";
      else if (key === "DELTAX") deltaX = Number(value) || 1;
      else if (key === "XFACTOR") xFactor = Number(value) || 1;
      else if (key === "YFACTOR") yFactor = Number(value) || 1;
      else if (key === "END") break;
      continue;
    }
    if (!mode) continue;
    const nums = line.split(/[\s,;]+/).map(Number).filter(Number.isFinite);
    if (!nums.length) continue;
    if (mode === "xypoints") {
      for (let i = 0; i + 1 < nums.length; i += 2) {
        x.push(nums[i] * xFactor);
        y.push(nums[i + 1] * yFactor);
      }
      continue;
    }
    let begin = 0;
    if (!seenStart) {
      startX = nums[0] * xFactor;
      seenStart = true;
      begin = 1;
    }
    for (let i = begin; i < nums.length; i++) {
      x.push(startX);
      y.push(nums[i] * yFactor);
      startX += deltaX;
    }
  }
  return { x, y };
}
/** 解析两列文本（逗号/制表/分号/空格分隔，跳过表头与 # 注释行）。返回 {x:[], y:[]}（保持输入顺序）。 */
export function parseSpectrumText(text) {
  const src = String(text || "");
  if (src.length > MAX_TEXT_CHARS) throw new Error(`数据文本过长（上限 ${MAX_TEXT_CHARS} 字符），请截取需要的区间。`);
  if (/##\s*XY(?:DATA|POINTS)\s*=/i.test(src)) {
    const jcamp = parseJcampText(src);
    if (jcamp.x.length >= 2) return jcamp;
  }
  const x = [];
  const y = [];
  for (const rawLine of src.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || line.startsWith("//")) continue;
    const parts = line.split(/[,\t; ]+/).filter(Boolean);
    if (parts.length < 2) continue;
    const xv = Number(parts[0]);
    const yv = Number(parts[1]);
    if (!Number.isFinite(xv) || !Number.isFinite(yv)) continue; // 表头等非数值行跳过
    x.push(xv);
    y.push(yv);
  }
  return { x, y };
}

/** 经验范围归属提示（仅供参考，非定论；需结合样品、溶剂、文献与其它谱图确认）。 */
export function suggestAssignment(technique, xv) {
  const v = Number(xv);
  if (!Number.isFinite(v)) return "";
  const T = TECHNIQUES[technique];
  const inRange = (ranges) => ranges.find(([lo, hi]) => v >= lo && v <= hi);
  let hit;
  switch (technique) {
    case "ir":
      hit = inRange([
        [3200, 3700, "O–H / N–H 伸缩振动区（醇、酚、胺、水峰常见于此）"],
        [3000, 3100, "=C–H 伸缩（烯烃/芳烃）"],
        [2800, 3000, "C–H 伸缩（烷基）"],
        [2100, 2300, "炔烃 C≡C / 腈 C≡N 三键伸缩区"],
        [1680, 1760, "C=O 伸缩（醛/酮/酯/羧酸，酯与酮位置略有差别）"],
        [1600, 1680, "C=C 伸缩或酰胺 I 带（Amide I）"],
        [1450, 1500, "CH₂/CH₃ 变角振动"],
        [1000, 1300, "C–O 伸缩（醚/酯/醇）或 C–N 伸缩"],
        [700, 900, "芳烃 C–H 面外弯曲（取代方式提示）"],
      ]);
      break;
    case "uv":
      hit = inRange([
        [190, 220, "短波区：大量有机发色团末端吸收，许多溶剂在此截止"],
        [220, 280, "芳香环 / 共轭二烯的 π→π* 吸收区"],
        [280, 320, "酚类、芳香醚等（含 n→π* 或取代芳环）吸收区"],
        [320, 400, "酮/醛 n→π* 或较长共轭体系吸收区"],
        [400, 800, "可见区：高度共轭/染料类发色团吸收区"],
      ]);
      break;
    case "fluorescence":
      hit = inRange([
        [300, 400, "紫外发射区"],
        [400, 500, "蓝光发射区"],
        [500, 600, "绿-黄光发射区"],
        [600, 800, "红光/近红外发射区"],
      ]);
      break;
    case "nmr-1h":
      hit = inRange([
        [-0.5, 1.5, "烷基 CH₃/CH₂（链端、脂肪链）"],
        [1.5, 2.5, "烯丙位或羰基 α 位质子"],
        [2.5, 3.5, "与 S/N 等杂原子邻近的质子（区间较宽）"],
        [3.5, 4.5, "O/N–CH（醚、酯、糖环质子常见）"],
        [4.5, 5.5, "烯烃 =CH– 或端基/邻氧质子"],
        [5.5, 6.5, "烯烃质子"],
        [6.5, 8.5, "芳香质子"],
        [9, 11, "醛质子（约 9–10 ppm）或酚羟基等活泼氢（受溶剂/浓度影响大）"],
      ]);
      break;
    case "nmr-13c":
      hit = inRange([
        [-10, 40, "烷基碳（甲基/亚甲基）"],
        [40, 60, "与 N/S 邻近的碳或甲氧基附近"],
        [60, 90, "连氧碳（醇、醚、糖环碳）"],
        [90, 110, "炔碳或芳香邻位/杂芳环碳"],
        [110, 160, "sp² 碳（烯烃/芳香环）"],
        [160, 185, "酯/羧酸羰基碳"],
        [185, 220, "酮/醛羰基碳"],
      ]);
      break;
    default:
      hit = null;
  }
  if (!hit) return "";
  const unit = T ? T.xUnit : "";
  return `提示（非定论）：${hit[0]}–${hit[1]} ${unit} 附近常见「${hit[2]}」，请结合样品与文献确认。`;
}

function rollMean(data, window) {
  const y = data.y;
  if (!window || window < 3 || y.length < 3) return { x: [...data.x], y: [...y] };
  // xRolling 返回长度为 n-window+1；两侧边缘填充 half 个点后结果恰与原 x 对齐
  const half = Math.floor(window / 2);
  const padded = new Array(y.length + half * 2);
  for (let i = 0; i < padded.length; i++) {
    padded[i] = y[clamp(i - half, 0, y.length - 1)];
  }
  const rolled = xRolling(padded, (arr) => {
    let s = 0;
    for (const v of arr) s += v;
    return s / arr.length;
  }, { window });
  const outY = rolled.length === y.length
    ? [...rolled]
    : y.map((_, i) => rolled[clamp(i, 0, rolled.length - 1)] ?? y[i]);
  return { x: [...data.x], y: outY };
}

function rollingWindow(arr, window, fn) {
  const half = Math.floor(window / 2);
  const out = new Array(arr.length);
  for (let i = 0; i < arr.length; i++) {
    const a = Math.max(0, i - half);
    const b = Math.min(arr.length, i + half + 1);
    out[i] = fn(arr.slice(a, b));
  }
  return out;
}

function quantile(sorted, q) {
  if (!sorted.length) return 0;
  const idx = clamp(Math.round(q * (sorted.length - 1)), 0, sorted.length - 1);
  return sorted[idx];
}

function computeBaseline(x, y, mode) {
  const n = y.length;
  if (mode === "none") return new Array(n).fill(0);
  if (mode === "linear") {
    const edge = Math.max(2, Math.round(n * 0.05));
    const med = (arr) => quantile([...arr].sort((a, b) => a - b), 0.5);
    const y0 = med(y.slice(0, edge));
    const y1 = med(y.slice(n - edge));
    const x0 = x[0];
    const x1 = x[n - 1];
    if (x1 === x0) return new Array(n).fill(y0);
    return x.map((xv) => y0 + ((y1 - y0) * (xv - x0)) / (x1 - x0));
  }
  // rolling：大窗口（约 25% 点宽，避免啃食宽峰）滚动 10% 分位，再滚动均值平滑
  let w = Math.max(21, Math.round(n * 0.25));
  if (w % 2 === 0) w += 1;
  w = Math.min(w, n % 2 === 1 ? n : n - 1);
  let base = rollingWindow(y, w, (chunk) => quantile([...chunk].sort((a, b) => a - b), 0.1));
  const sw = Math.max(5, Math.round(w / 3));
  base = rollingWindow(base, sw % 2 === 0 ? sw + 1 : sw, (chunk) => chunk.reduce((s, v) => s + v, 0) / chunk.length);
  return base;
}

function decimateIndices(n, maxPoints) {
  const max = clamp(Math.round(Number(maxPoints) || 600), 50, 5000);
  if (n <= max) return Array.from({ length: n }, (_, i) => i);
  const stride = Math.ceil(n / max);
  const idx = [];
  for (let i = 0; i < n; i += stride) idx.push(i);
  if (idx[idx.length - 1] !== n - 1) idx.push(n - 1);
  return idx;
}

export class SpectrumService {
  constructor() {
    this.libraries = [
      { name: "ml-spectra-processing", version: "14.35.1", license: "MIT" },
      { name: "ml-gsd", version: "14.3.0", license: "MIT" },
    ];
  }

  /**
   * 分析两列谱图。校验失败返回 {ok:false,error,code}，不抛异常。
   * @param {object} input { technique, text?|x?|y|points?, smoothingWindow?, baseline?, polarity?, fit?, minMaxRatio?, maxPlotPoints? }
   */
  analyze(input = {}) {
    try {
      const technique = String(input?.technique || "uv").trim().toLowerCase();
      const meta0 = TECHNIQUES[technique];
      if (!meta0) {
        return fail(`不支持的光谱类型：${technique}（支持 ${Object.keys(TECHNIQUES).join("、")}）`);
      }

      let x = [];
      let y = [];
      if (typeof input?.text === "string" && input.text.trim()) {
        ({ x, y } = parseSpectrumText(input.text));
      } else if (typeof input?.csv === "string" && input.csv.trim()) {
        ({ x, y } = parseSpectrumText(input.csv));
      } else if (Array.isArray(input?.points) && input.points.length) {
        for (const p of input.points) {
          const px = Array.isArray(p) ? Number(p[0]) : Number(p?.x);
          const py = Array.isArray(p) ? Number(p[1]) : Number(p?.y);
          if (Number.isFinite(px) && Number.isFinite(py)) { x.push(px); y.push(py); }
        }
      } else if (Array.isArray(input?.x) && Array.isArray(input?.y)) {
        const m = Math.min(input.x.length, input.y.length);
        for (let i = 0; i < m; i++) {
          const xv = Number(input.x[i]);
          const yv = Number(input.y[i]);
          if (Number.isFinite(xv) && Number.isFinite(yv)) { x.push(xv); y.push(yv); }
        }
      }
      if (x.length < 9) return fail("有效数据点太少：需要至少 9 个数值点（两列 x/y），请检查文本格式（CSV/TSV/空格分隔、两列）。");
      if (x.length > MAX_POINTS) return fail(`数据点过多（${x.length}，上限 ${MAX_POINTS}），请截取需要的区间后重试。`);

      // 按 x 升序配对排序并合并重复 x（取均值），兼容 IR/NMR 常见的降序输入
      const pairs = x.map((xv, i) => [xv, y[i]]).sort((a, b) => a[0] - b[0]);
      const mx = [];
      const my = [];
      {
        const sums = [];
        const counts = [];
        for (const [xv, yv] of pairs) {
          if (mx.length && mx[mx.length - 1] === xv) {
            sums[sums.length - 1] += yv;
            counts[counts.length - 1] += 1;
            my[my.length - 1] = sums[sums.length - 1] / counts[counts.length - 1];
          } else {
            mx.push(xv);
            my.push(yv);
            sums.push(yv);
            counts.push(1);
          }
        }
      }
      x = mx;
      y = my;
      if (x.length < 9) return fail("按 x 去重后有效数据点不足 9 个，请检查数据。");

      const baselineMode = ["none", "linear", "rolling"].includes(String(input?.baseline || "linear"))
        ? String(input.baseline || "linear")
        : "linear";
      const polarity = input?.polarity === "minima" || input?.polarity === "maxima"
        ? input.polarity
        : meta0.defaultPolarity;
      const sign = polarity === "minima" ? -1 : 1;

      const baseline = computeBaseline(x, y, baselineMode);
      const correctedRaw = y.map((yv, i) => yv - baseline[i]);
      const smoothWin = oddWindow(input?.smoothingWindow ?? input?.smoothWindow ?? 5, x.length);
      const smoothed = smoothWin ? rollMean({ x, y: correctedRaw }, smoothWin) : { x: [...x], y: correctedRaw };
      const workY = smoothed.y.map((v) => v * sign); // 峰检出/积分用的正向工作曲线

      const minMaxRatio = clamp(Number(input?.minMaxRatio) || meta0.minMaxRatio, 0.0001, 0.5);
      let rawPeaks = [];
      let gsdNote = "";
      try {
        const sgWin = Math.min(7, x.length % 2 === 1 ? x.length : x.length - 1);
        rawPeaks = gsd(
          { x, y: workY },
          {
            minMaxRatio,
            maxCriteria: true,
            realTopDetection: true,
            smoothY: false,
            ids: false,
            sgOptions: { windowSize: Math.max(3, sgWin), polynomial: 3 },
          }
        ) || [];
      } catch (err) {
        gsdNote = `ml-gsd 峰检出未完成（${String(err?.message || err).slice(0, 120)}），本次无峰表。`;
      }

      // 积分（ml-spectra-processing xyIntegration，按 inflection 区间）
      let totalArea = 0;
      const peaks = rawPeaks.map((p, i) => {
        const from = p.inflectionPoints?.from?.x ?? p.x - (p.width || 0) / 2;
        const to = p.inflectionPoints?.to?.x ?? p.x + (p.width || 0) / 2;
        let area = 0;
        try {
          area = xyIntegration({ x, y: workY }, { from: clamp(from, x[0], x[x.length - 1]), to: clamp(to, x[0], x[x.length - 1]) });
        } catch (_) { area = 0; }
        if (!Number.isFinite(area) || area < 0) area = Math.abs(area || 0);
        return {
          id: i + 1,
          x: r4(p.x),
          y: r4(smoothed.y[Math.round(p.index)] ?? p.y * sign),
          height: r4(Math.abs(p.y)),
          width: r4(p.width),
          fwhm: null,
          fittedX: null,
          fittedY: null,
          shape: null,
          mu: null,
          area: r4(area),
          relativeArea: null,
          from: r4(from),
          to: r4(to),
          suggestion: suggestAssignment(technique, p.x),
        };
      });
      totalArea = peaks.reduce((s, p) => s + (p.area || 0), 0);
      for (const p of peaks) p.relativeArea = totalArea > 0 ? r4((p.area / totalArea) * 100) : null;
      peaks.sort((a, b) => b.height - a.height);
      peaks.forEach((p, i) => { p.rank = i + 1; });

      // 拟合/反卷积（ml-gsd optimizePeaks），失败不影响峰表
      const fitRequested = input?.fit !== false;
      let fitted = false;
      let fitNote = "";
      if (fitRequested && rawPeaks.length) {
        try {
          const toFit = [...rawPeaks].sort((a, b) => b.y - a.y).slice(0, MAX_FIT_PEAKS);
          const optimized = optimizePeaks({ x, y: workY }, toFit, { shape: { kind: meta0.fitShape } }) || [];
          for (const op of optimized) {
            let best = null;
            let bestD = Infinity;
            for (const p of peaks) {
              const d = Math.abs(p.x - op.x);
              if (d < bestD) { bestD = d; best = p; }
            }
            if (best && bestD <= Math.max(best.width || 0, Math.abs(op.x) * 0.02, 1e-9)) {
              best.fittedX = r4(op.x);
              best.fittedY = r4((op.y || 0) * sign);
              best.shape = op.shape?.kind || meta0.fitShape;
              best.fwhm = r4(op.shape?.fwhm);
              if (typeof op.shape?.mu === "number") best.mu = r4(op.shape.mu);
            }
          }
          fitted = peaks.some((p) => p.fwhm != null);
          if (rawPeaks.length > MAX_FIT_PEAKS) fitNote = `仅对最高的 ${MAX_FIT_PEAKS} 个峰做拟合，其余峰保留检出参数。`;
        } catch (err) {
          fitNote = `ml-gsd 拟合未完成（${String(err?.message || err).slice(0, 120)}），峰表保留检出结果。`;
        }
      }

      const idx = decimateIndices(x.length, input?.maxPlotPoints ?? 600);
      const pick = (arr) => idx.map((i) => r4(arr[i]));
      const strongest = peaks[0] || null;
      const summaryText =
        `${meta0.label}：共 ${x.length} 个数据点（${meta0.xLabel} ${r4(x[0])}–${r4(x[x.length - 1])} ${meta0.xUnit}），` +
        `检出 ${peaks.length} 个峰${strongest ? `，最强峰在 ${strongest.x} ${meta0.xUnit}（高 ${strongest.height}）` : ""}，` +
        `总积分 ${r4(totalArea)}。` +
        `处理：平滑窗口 ${smoothWin || 0}、基线 ${baselineMode}、峰方向 ${polarity === "minima" ? "负峰(minima)" : "正峰(maxima)"}` +
        `${fitted ? `，已用 ${meta0.fitShape} 模型拟合（FWHM 见峰表）` : ""}。` +
        `峰的归属提示仅为经验范围参考，不是定论，请结合样品与文献确认。`;

      return {
        ok: true,
        technique,
        label: meta0.label,
        meta: { xLabel: meta0.xLabel, xUnit: meta0.xUnit, yLabel: meta0.yLabel, yUnit: meta0.yUnit },
        points: {
          count: x.length,
          x: pick(x),
          y: pick(y),
          yCorrected: pick(smoothed.y),
          baseline: pick(baseline),
        },
        peaks: peaks.slice(0, 100),
        summary: summaryText,
        stats: {
          count: x.length,
          xMin: r4(x[0]),
          xMax: r4(x[x.length - 1]),
          peakCount: peaks.length,
          strongestPeakX: strongest ? strongest.x : null,
          strongestPeakHeight: strongest ? strongest.height : null,
          totalArea: r4(totalArea),
        },
        processing: {
          smoothingWindow: smoothWin,
          baseline: baselineMode,
          polarity,
          fit: fitted,
          fitShape: meta0.fitShape,
          libraries: this.libraries,
          notes: [gsdNote, fitNote].filter(Boolean),
        },
      };
    } catch (err) {
      return fail(`光谱分析失败：${String(err?.message || err).slice(0, 300)}`, "internal_error");
    }
  }

  analyzeText(text, options = {}) {
    return this.analyze({ ...options, text });
  }
}
