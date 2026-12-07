/**
 * 本地 SVG 数据图：折线 / 散点 / 分组柱状 / 矩形树图。
 * 不加载外部图表库，也不在运行时访问 CDN；导出的 SVG/PNG 都是当前图表的完整快照。
 */

const NS = "http://www.w3.org/2000/svg";
const W = 960;
const H = 520;
const PALETTE = ["#5eead4", "#f0c86b", "#8fb8ff", "#f59ec4", "#a7f3a0", "#f19a68", "#c4b5fd"];
const themeObservers = new WeakMap();

function svgEl(tag, attrs = {}, text = "") {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value != null && value !== "") node.setAttribute(key, String(value));
  }
  if (text) node.textContent = text;
  return node;
}

function safeColor(input, fallback) {
  const s = String(input || "").trim();
  if (/^#[0-9a-f]{3,8}$/i.test(s)) return s;
  if (/^(rgb|rgba|hsl|hsla)\([0-9.,%+\-\s]+\)$/i.test(s)) return s;
  return fallback;
}

function finite(n) {
  const v = Number(n);
  return Number.isFinite(v) ? v : null;
}

function formatNumber(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return "—";
  const a = Math.abs(v);
  if (a === 0) return "0";
  if (a >= 10000 || a < 0.001) return v.toExponential(2);
  if (a >= 100) return v.toFixed(0);
  if (a >= 10) return v.toFixed(1);
  if (a >= 1) return v.toFixed(2);
  return v.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
}

function niceScale(min, max, count = 5) {
  let lo = finite(min);
  let hi = finite(max);
  if (lo == null || hi == null) return { min: 0, max: 1, step: 0.2, ticks: [0, 0.2, 0.4, 0.6, 0.8, 1] };
  if (lo > hi) [lo, hi] = [hi, lo];
  if (lo === hi) {
    const pad = Math.abs(lo) > 0 ? Math.abs(lo) * 0.12 : 1;
    lo -= pad;
    hi += pad;
  }
  const span = hi - lo;
  const rawStep = span / Math.max(1, count - 1);
  const pow = 10 ** Math.floor(Math.log10(rawStep || 1));
  const unit = rawStep / pow;
  const niceUnit = unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 2.5 ? 2.5 : unit <= 5 ? 5 : 10;
  const step = niceUnit * pow;
  const niceMin = Math.floor(lo / step) * step;
  const niceMax = Math.ceil(hi / step) * step;
  const ticks = [];
  const maxTicks = 12;
  for (let v = niceMin, guard = 0; v <= niceMax + step * 0.01 && guard < maxTicks; v += step, guard++) {
    ticks.push(Number(v.toFixed(12)));
  }
  return { min: niceMin, max: niceMax, step, ticks };
}

function normalizeSpec(input) {
  const spec = input && typeof input === "object" ? input : {};
  const type = ["line", "scatter", "bar", "treemap"].includes(spec.type) ? spec.type : "line";
  const series = Array.isArray(spec.series)
    ? spec.series
        .map((s, si) => ({
          name: String(s?.name || `系列 ${si + 1}`),
          color: safeColor(s?.color, PALETTE[si % PALETTE.length]),
          points: Array.isArray(s?.points)
            ? s.points
                .map((p) => ({ x: finite(p?.x), y: finite(p?.y), label: p?.label ? String(p.label) : "" }))
                .filter((p) => p.x != null && p.y != null)
            : [],
        }))
        .filter((s) => s.points.length)
    : [];
  let data = Array.isArray(spec.data)
    ? spec.data
        .map((d, i) => ({ label: String(d?.label || `项目 ${i + 1}`), value: finite(d?.value) }))
        .filter((d) => d.value != null)
    : [];
  if (!data.length && series.length) {
    data = series.flatMap((s) => s.points.map((p) => ({ label: p.label || `${s.name} ${formatNumber(p.x)}`, value: p.y })));
  }
  if (!series.length && data.length && (type === "line" || type === "scatter")) {
    series.push({
      name: "数据",
      color: PALETTE[0],
      points: data.map((d, i) => ({ x: i, y: d.value, label: d.label })),
    });
  }
  return {
    type,
    title: String(spec.title || "数据图"),
    subtitle: String(spec.subtitle || ""),
    x_label: String(spec.x_label || ""),
    y_label: String(spec.y_label || ""),
    source: String(spec.source || ""),
    series,
    data,
  };
}

function paletteFrom(host) {
  const view = host?.closest?.(".agent-view") || document.querySelector(".agent-view") || document.documentElement;
  const cs = getComputedStyle(view);
  const read = (name, fallback) => cs.getPropertyValue(name).trim() || fallback;
  return {
    bg: read("--agent-chart-bg", "#0b1218"),
    panel: read("--agent-chart-panel", "#111c22"),
    text: read("--agent-chart-text", "#cfe3df"),
    strong: read("--agent-chart-strong", "#f1fbf7"),
    muted: read("--agent-chart-muted", "#829a9e"),
    grid: read("--agent-chart-grid", "rgba(150,190,185,.18)"),
    axis: read("--agent-chart-axis", "rgba(170,205,198,.42)"),
    accent: read("--agent-accent-strong", "#8ce8d6"),
  };
}

function textNode(svg, x, y, text, attrs = {}) {
  const node = svgEl("text", { x, y, ...attrs }, text);
  svg.appendChild(node);
  return node;
}

function addAxes(svg, p, box, xScale, yScale, spec, palette) {
  const { left, top, width, height } = box;
  for (const value of xScale.ticks) {
    const x = left + ((value - xScale.min) / (xScale.max - xScale.min || 1)) * width;
    svg.appendChild(svgEl("line", { x1: x, y1: top, x2: x, y2: top + height, stroke: palette.grid, "stroke-width": 1 }));
    textNode(svg, x, top + height + 23, formatNumber(value), {
      fill: palette.muted, "font-size": 12, "text-anchor": "middle", "font-family": "ui-monospace, monospace",
    });
  }
  for (const value of yScale.ticks) {
    const y = top + height - ((value - yScale.min) / (yScale.max - yScale.min || 1)) * height;
    svg.appendChild(svgEl("line", { x1: left, y1: y, x2: left + width, y2: y, stroke: palette.grid, "stroke-width": 1 }));
    textNode(svg, left - 13, y + 4, formatNumber(value), {
      fill: palette.muted, "font-size": 12, "text-anchor": "end", "font-family": "ui-monospace, monospace",
    });
  }
  svg.appendChild(svgEl("line", { x1: left, y1: top + height, x2: left + width, y2: top + height, stroke: palette.axis, "stroke-width": 1.2 }));
  svg.appendChild(svgEl("line", { x1: left, y1: top, x2: left, y2: top + height, stroke: palette.axis, "stroke-width": 1.2 }));
  if (spec.x_label) textNode(svg, left + width / 2, top + height + 48, spec.x_label, { fill: palette.text, "font-size": 13, "text-anchor": "middle" });
  if (spec.y_label) {
    const label = textNode(svg, 22, top + height / 2, spec.y_label, { fill: palette.text, "font-size": 13, "text-anchor": "middle", transform: `rotate(-90 22 ${top + height / 2})` });
    label.setAttribute("dominant-baseline", "middle");
  }
  if (p) {
    svg.appendChild(svgEl("rect", { x: box.left, y: box.top, width: box.width, height: box.height, fill: "none", stroke: p.axis, "stroke-width": 0.7, rx: 3 }));
  }
}

function makeLineChart(spec, palette) {
  const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": spec.title });
  const points = spec.series.flatMap((s) => s.points);
  const xScale = niceScale(Math.min(...points.map((p) => p.x)), Math.max(...points.map((p) => p.x)));
  const yScale = niceScale(Math.min(...points.map((p) => p.y)), Math.max(...points.map((p) => p.y)));
  const box = { left: 78, top: 82, width: 848, height: 338 };
  addAxes(svg, palette, box, xScale, yScale, spec, palette);
  const px = (x) => box.left + ((x - xScale.min) / (xScale.max - xScale.min || 1)) * box.width;
  const py = (y) => box.top + box.height - ((y - yScale.min) / (yScale.max - yScale.min || 1)) * box.height;
  spec.series.forEach((s, si) => {
    if (spec.type === "line") {
      const ordered = [...s.points].sort((a, b) => a.x - b.x);
      const d = ordered.map((p, i) => `${i ? "L" : "M"} ${px(p.x).toFixed(2)} ${py(p.y).toFixed(2)}`).join(" ");
      svg.appendChild(svgEl("path", { d, fill: "none", stroke: s.color, "stroke-width": 2.5, "stroke-linejoin": "round", "stroke-linecap": "round" }));
    }
    for (const point of s.points) {
      const circle = svgEl("circle", { cx: px(point.x), cy: py(point.y), r: spec.type === "line" ? 3.4 : 4.5, fill: s.color, stroke: palette.bg, "stroke-width": 1.5 });
      circle.appendChild(svgEl("title", {}, `${s.name} · x ${formatNumber(point.x)}, y ${formatNumber(point.y)}${point.label ? ` · ${point.label}` : ""}`));
      svg.appendChild(circle);
    }
  });
  // 图例
  let lx = 82;
  spec.series.forEach((s) => {
    svg.appendChild(svgEl("circle", { cx: lx, cy: 53, r: 4, fill: s.color }));
    textNode(svg, lx + 10, 57, s.name, { fill: palette.text, "font-size": 12 });
    lx += Math.min(185, 24 + s.name.length * 13);
  });
  return svg;
}

function makeBarChart(spec, palette) {
  const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": spec.title });
  const data = spec.data.length ? spec.data : spec.series.flatMap((s) => s.points.map((p) => ({ label: p.label || `${s.name} ${formatNumber(p.x)}`, value: p.y })));
  const yScale = niceScale(Math.min(0, ...data.map((d) => d.value)), Math.max(0, ...data.map((d) => d.value)));
  const box = { left: 78, top: 82, width: 848, height: 338 };
  addAxes(svg, palette, box, { min: 0, max: Math.max(1, data.length), ticks: [] }, yScale, spec, palette);
  const band = box.width / Math.max(1, data.length);
  const zeroY = box.top + box.height - ((0 - yScale.min) / (yScale.max - yScale.min || 1)) * box.height;
  data.forEach((d, i) => {
    const valueY = box.top + box.height - ((d.value - yScale.min) / (yScale.max - yScale.min || 1)) * box.height;
    const y = Math.min(zeroY, valueY);
    const h = Math.max(2, Math.abs(zeroY - valueY));
    const barW = Math.max(10, Math.min(64, band * 0.58));
    const rect = svgEl("rect", { x: box.left + i * band + (band - barW) / 2, y, width: barW, height: h, rx: 4, fill: safeColor(spec.series[i]?.color, PALETTE[i % PALETTE.length]) });
    rect.appendChild(svgEl("title", {}, `${d.label} · ${formatNumber(d.value)}`));
    svg.appendChild(rect);
    if (data.length <= 24) textNode(svg, box.left + i * band + band / 2, box.top + box.height + 24, d.label.length > 10 ? `${d.label.slice(0, 9)}…` : d.label, { fill: palette.muted, "font-size": 11, "text-anchor": "middle" });
  });
  return svg;
}

function treemapRects(data, width, height) {
  const items = data.filter((d) => d.value > 0).sort((a, b) => b.value - a.value);
  const total = items.reduce((sum, d) => sum + d.value, 0);
  const out = [];
  function worst(row, length, area) {
    if (!row.length) return Infinity;
    const sum = row.reduce((s, d) => s + d.value, 0) * area / total;
    const max = Math.max(...row.map((d) => d.value * area / total));
    const min = Math.min(...row.map((d) => d.value * area / total));
    return Math.max((length * length * max) / (sum * sum), (sum * sum) / (length * length * min));
  }
  function layout(list, x, y, w, h) {
    if (!list.length) return;
    if (list.length === 1) {
      out.push({ ...list[0], x, y, w, h });
      return;
    }
    const short = Math.min(w, h);
    let row = [list[0]];
    let best = worst(row, short, w * h);
    let i = 1;
    while (i < list.length) {
      const next = [...row, list[i]];
      const score = worst(next, short, w * h);
      if (score > best) break;
      row = next;
      best = score;
      i += 1;
    }
    const rowArea = row.reduce((s, d) => s + d.value, 0) / total * w * h;
    if (w >= h) {
      const rw = rowArea / h;
      let cy = y;
      for (const d of row) {
        const rh = d.value / row.reduce((s, x) => s + x.value, 0) * h;
        out.push({ ...d, x, y: cy, w: rw, h: rh });
        cy += rh;
      }
      layout(list.slice(row.length), x + rw, y, w - rw, h);
    } else {
      const rh = rowArea / w;
      let cx = x;
      for (const d of row) {
        const rw = d.value / row.reduce((s, x) => s + x.value, 0) * w;
        out.push({ ...d, x: cx, y, w: rw, h: rh });
        cx += rw;
      }
      layout(list.slice(row.length), x, y + rh, w, h - rh);
    }
  }
  layout(items, 0, 0, width, height);
  return out;
}

function makeTreemap(spec, palette) {
  const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": spec.title });
  const box = { left: 78, top: 82, width: 848, height: 338 };
  const rects = treemapRects(spec.data, box.width, box.height);
  for (const [i, r] of rects.entries()) {
    const rect = svgEl("rect", { x: box.left + r.x, y: box.top + r.y, width: Math.max(1, r.w - 2), height: Math.max(1, r.h - 2), rx: 5, fill: safeColor(spec.series[i]?.color, PALETTE[i % PALETTE.length]), opacity: 0.86 });
    rect.appendChild(svgEl("title", {}, `${r.label} · ${formatNumber(r.value)}`));
    svg.appendChild(rect);
    if (r.w > 46 && r.h > 26) textNode(svg, box.left + r.x + 10, box.top + r.y + 23, r.label.slice(0, Math.max(4, Math.floor(r.w / 12))), { fill: "#061413", "font-size": 12, "font-weight": 650 });
    if (r.w > 46 && r.h > 42) textNode(svg, box.left + r.x + 10, box.top + r.y + 41, formatNumber(r.value), { fill: "#061413", "font-size": 11, "font-family": "ui-monospace, monospace" });
  }
  if (!rects.length) textNode(svg, W / 2, H / 2, "没有可绘制的正数数据", { fill: palette.muted, "font-size": 14, "text-anchor": "middle" });
  return svg;
}

function buildSvg(spec, palette) {
  let svg;
  if (spec.type === "bar") svg = makeBarChart(spec, palette);
  else if (spec.type === "treemap") svg = makeTreemap(spec, palette);
  else svg = makeLineChart(spec, palette);
  svg.setAttribute("width", "100%");
  svg.setAttribute("height", "auto");
  svg.classList.add("agent-chart-svg");
  return svg;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function fileBase(spec) {
  return String(spec.title || "数据图").replace(/[\\/:*?"<>|]+/g, "_").slice(0, 80) || "数据图";
}

function svgString(svg, palette) {
  const clone = svg.cloneNode(true);
  clone.setAttribute("xmlns", NS);
  clone.setAttribute("width", String(W));
  clone.setAttribute("height", String(H));
  const style = document.createElementNS(NS, "style");
  style.textContent = `text{font-family:Inter,"Noto Sans SC",sans-serif}.agent-chart-svg{background:${palette.bg}}`;
  clone.insertBefore(style, clone.firstChild);
  clone.insertBefore(svgEl("rect", { x: 0, y: 0, width: W, height: H, fill: palette.bg }), clone.firstChild);
  return new XMLSerializer().serializeToString(clone);
}

async function copySvg(svg, palette, button) {
  const text = svgString(svg, palette);
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = "已复制";
  } catch (_) {
    button.textContent = "复制失败";
  }
  setTimeout(() => (button.textContent = "复制 SVG"), 1200);
}

function downloadSvg(svg, spec, palette) {
  downloadBlob(new Blob([svgString(svg, palette)], { type: "image/svg+xml;charset=utf-8" }), `${fileBase(spec)}.svg`);
}

async function downloadPng(svg, spec, palette) {
  const text = svgString(svg, palette);
  const img = new Image();
  const url = URL.createObjectURL(new Blob([text], { type: "image/svg+xml;charset=utf-8" }));
  try {
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = W * 2;
    canvas.height = H * 2;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => blob && downloadBlob(blob, `${fileBase(spec)}.png`), "image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function renderChartCard(host, rawSpec) {
  if (!host) return;
  host.__chartSpec = rawSpec;
  themeObservers.get(host)?.disconnect();
  host.innerHTML = "";
  const spec = normalizeSpec(rawSpec);
  const palette = paletteFrom(host.closest(".agent-view"));
  const card = document.createElement("section");
  card.className = "agent-chart-card";
  const head = document.createElement("div");
  head.className = "agent-chart-card-head";
  const meta = document.createElement("div");
  const kicker = document.createElement("span");
  kicker.className = "agent-chart-kicker";
  kicker.textContent = ({ line: "LINE CHART", scatter: "SCATTER PLOT", bar: "BAR CHART", treemap: "TREEMAP" })[spec.type];
  const title = document.createElement("h3");
  title.textContent = spec.title;
  meta.append(kicker, title);
  if (spec.subtitle) {
    const sub = document.createElement("p");
    sub.textContent = spec.subtitle;
    meta.appendChild(sub);
  }
  const actions = document.createElement("div");
  actions.className = "agent-chart-actions";
  const svg = buildSvg(spec, palette);
  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.textContent = "复制 SVG";
  copyBtn.addEventListener("click", () => copySvg(svg, palette, copyBtn));
  const svgBtn = document.createElement("button");
  svgBtn.type = "button";
  svgBtn.textContent = "下载 SVG";
  svgBtn.addEventListener("click", () => downloadSvg(svg, spec, palette));
  const pngBtn = document.createElement("button");
  pngBtn.type = "button";
  pngBtn.textContent = "下载 PNG";
  pngBtn.addEventListener("click", () => downloadPng(svg, spec, palette).catch(() => { pngBtn.textContent = "导出失败"; setTimeout(() => (pngBtn.textContent = "下载 PNG"), 1400); }));
  actions.append(copyBtn, svgBtn, pngBtn);
  head.append(meta, actions);
  const canvas = document.createElement("div");
  canvas.className = "agent-chart-canvas";
  canvas.appendChild(svg);
  card.append(head, canvas);
  if (spec.source) {
    const source = document.createElement("div");
    source.className = "agent-chart-source";
    source.textContent = `数据来源：${spec.source}`;
    card.appendChild(source);
  }
  host.appendChild(card);
  const view = host.closest?.(".agent-view") || document.querySelector(".agent-view");
  if (view) {
    const observer = new MutationObserver(() => renderChartCard(host, host.__chartSpec));
    observer.observe(view, { attributes: true, attributeFilter: ["data-agent-theme"] });
    themeObservers.set(host, observer);
  }
}

export const __chartInternals = { normalizeSpec, niceScale, treemapRects };