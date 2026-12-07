/**
 * 光谱服务合成谱图测试（node:test，无网络）。
 * 运行：node --test ai/data/spectrum.test.mjs
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { SpectrumService, parseSpectrumText, suggestAssignment } from "./spectrum.mjs";

const svc = new SpectrumService();
const gauss = (x, c, s, h) => h * Math.exp(-((x - c) ** 2) / (2 * s * s));

test("parseSpectrumText: 表头/注释/制表与逗号混排", () => {
  const { x, y } = parseSpectrumText("wavelength,absorbance\n# comment\n270\t1.0\n280,0.5\n290 0.25\nfoo,bar\n");
  assert.deepEqual(x, [270, 280, 290]);
  assert.deepEqual(y, [1, 0.5, 0.25]);
});

test("parseSpectrumText: JCAMP-DX XYDATA", () => {
  const jcamp = "##TITLE=test\n##XYDATA=(X++(Y..Y))\n##DELTAX=1\n4000\n0.1 0.2 0.3\n0.4 0.5\n##END=";
  const { x, y } = parseSpectrumText(jcamp);
  assert.deepEqual(x, [4000, 4001, 4002, 4003, 4004]);
  assert.deepEqual(y, [0.1, 0.2, 0.3, 0.4, 0.5]);
});
test("UV: 双峰合成谱检出、积分与拟合", () => {
  const x = [];
  const y = [];
  for (let xv = 200; xv <= 400; xv += 1) {
    x.push(xv);
    y.push(gauss(xv, 270, 8, 1) + gauss(xv, 330, 12, 0.6) + 0.05 + 0.0002 * (xv - 200) + 0.004 * Math.sin(xv * 1.7));
  }
  const r = svc.analyze({ technique: "uv", x, y, baseline: "rolling", smoothingWindow: 5, fit: true });
  assert.equal(r.ok, true, r.error);
  assert.ok(r.peaks.length >= 2, `峰数不足: ${r.peaks.length}`);
  const strong = r.peaks[0];
  assert.ok(Math.abs(strong.x - 270) <= 4, `主峰 x=${strong.x}`);
  assert.ok(strong.area > 0 && strong.relativeArea > 0);
  assert.ok(strong.fwhm != null, "应有拟合 FWHM");
  assert.ok(r.peaks.some((p) => Math.abs(p.x - 330) <= 5), "应检出 330 峰");
  assert.match(r.summary, /不是定论|参考|c99/);
  assert.equal(r.points.count, 201);
  assert.ok(r.points.yCorrected.length <= 600);
});

test("IR: 降序波数与透过率负峰(minima)可检出", () => {
  const x = [];
  const y = [];
  for (let xv = 4000; xv >= 600; xv -= 2) {
    x.push(xv);
    // 透过率基线 0.9，两处吸收凹陷
    y.push(0.9 - gauss(xv, 1710, 18, 0.5) - gauss(xv, 1240, 25, 0.35));
  }
  const r = svc.analyze({ technique: "ir", x, y, polarity: "minima", baseline: "linear", smoothingWindow: 5 });
  assert.equal(r.ok, true, r.error);
  assert.ok(r.peaks.some((p) => Math.abs(p.x - 1710) <= 12), JSON.stringify(r.peaks.map((p) => p.x)));
  const p1710 = r.peaks.find((p) => Math.abs(p.x - 1710) <= 12);
  assert.ok(p1710.area > 0);
  assert.match(p1710.suggestion, /提示（非定论）/);
});

test("NMR-1H: 降序 ppm 数组检出芳香区与氧邻峰，归属为提示", () => {
  const x = [];
  const y = [];
  for (let xv = 12; xv >= 0; xv -= 0.02) {
    x.push(Number(xv.toFixed(4)));
    y.push(gauss(xv, 7.3, 0.03, 1) + gauss(xv, 3.6, 0.03, 1.4) + gauss(xv, 1.2, 0.03, 2) + 0.01);
  }
  const r = svc.analyze({ technique: "nmr-1h", x, y, baseline: "rolling", smoothingWindow: 3 });
  assert.equal(r.ok, true, r.error);
  assert.ok(r.peaks.length >= 3, JSON.stringify(r.peaks.map((p) => p.x)));
  const arom = r.peaks.find((p) => Math.abs(p.x - 7.3) <= 0.15);
  assert.ok(arom, "应有 7.3 ppm 芳香峰");
  assert.match(arom.suggestion, /芳香/);
});

test("text 输入与错误处理", () => {
  const lines = ["nm,intensity"];
  for (let xv = 300; xv <= 600; xv += 2) lines.push(`${xv},${gauss(xv, 450, 15, 1) + 0.02}`);
  const r = svc.analyze({ technique: "fluorescence", text: lines.join("\n"), baseline: "linear" });
  assert.equal(r.ok, true, r.error);
  assert.ok(r.peaks.some((p) => Math.abs(p.x - 450) <= 6));

  const badTech = svc.analyze({ technique: "raman", x: [1, 2, 3], y: [1, 2, 3] });
  assert.equal(badTech.ok, false);
  const badData = svc.analyze({ technique: "uv", text: "200,1\n201,2\n" });
  assert.equal(badData.ok, false);
  const empty = svc.analyze({ technique: "uv" });
  assert.equal(empty.ok, false);
});

test("suggestAssignment: 经验提示且标注非定论", () => {
  assert.match(suggestAssignment("ir", 1710), /非定论/);
  assert.match(suggestAssignment("nmr-13c", 175), /非定论/);
  assert.equal(suggestAssignment("nope", 100), "");
});
