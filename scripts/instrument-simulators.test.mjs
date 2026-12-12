import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { activate } from "../ai/plugins/instrument-simulators/index.mjs";

const ROOT = resolve(import.meta.dirname, "..");

test("instrument simulator plugin declares and returns all tools", async () => {
  const manifest = JSON.parse(readFileSync(resolve(ROOT, "ai/plugins/instrument-simulators/harness.plugin.json"), "utf8"));
  assert.equal(manifest.id, "instrument-simulators");
  assert.deepEqual(manifest.tools, ["open_uv_vis_simulator", "open_refractometer_simulator", "open_v5100_simulator"]);

  const output = activate({ log: () => {} });
  assert.equal(output.tools.length, 3);
  assert.deepEqual(output.tools.map((tool) => tool.name), manifest.tools);

  for (const tool of output.tools) {
    const result = await tool.execute({});
    assert.equal(result.ok, true);
    assert.ok(result.src.startsWith("/vendor/instruments/"));
    const presentation = tool.presentResult({}, result);
    assert.equal(presentation.events[0].type, "instrument_simulator");
    assert.equal(presentation.events[0].autoOpen, true);
  }
});

test("vendored simulator pages are relative and have state bridge", () => {
  const pages = [
    "vendor/instruments/uv-vis-lab/index.html",
    "vendor/instruments/wya3s-refractometer/index.html",
    "vendor/instruments/v5100-spectrophotometer/index.html",
  ];
  for (const page of pages) {
    const html = readFileSync(resolve(ROOT, page), "utf8");
    assert.match(html, /src="\.\/assets\//);
    assert.match(html, /src="\.\.\/bridge\.js(?:\?[^"]*)?"/);
    assert.doesNotMatch(html, /(?:src|href)="\/assets\//);
    assert.ok(existsSync(resolve(ROOT, page.split("/").slice(0, -1).join("/"))));
  }
  const bridge = readFileSync(resolve(ROOT, "vendor/instruments/bridge.js"), "utf8");
  assert.match(bridge, /eco-instrument-sim/);
  assert.match(bridge, /request-state/);
  assert.match(bridge, /absorbance/);
  assert.match(bridge, /resultValue/);
  assert.match(bridge, /instrument === "v5100"/);
  assert.match(bridge, /theme-overrides\.css/);
  assert.match(bridge, /applyTheme\(data\.theme\)/);
  assert.match(bridge, /dataset\.ecoEmbedded = "true"/);
});

test("agent UI exposes simulator menu, drawer, card and tool event", () => {
  const skeleton = readFileSync(resolve(ROOT, "src/agent/ui/skeleton.js"), "utf8");
  const thread = readFileSync(resolve(ROOT, "src/agent/ui/thread-view.js"), "utf8");
  const mount = readFileSync(resolve(ROOT, "src/agent/mountAgent.js"), "utf8");
  assert.match(skeleton, /plusUvVisLabBtn/);
  assert.match(skeleton, /plusRefractometerLabBtn/);
  assert.match(skeleton, /plusV5100LabBtn/);
  assert.match(skeleton, /instrumentDrawer/);
  assert.match(skeleton, /instrumentFrame/);
  assert.match(thread, /instrument_simulator/);
  assert.match(thread, /paintInstrumentCard/);
  assert.match(mount, /new InstrumentWorkbench/);

  const themeCss = readFileSync(resolve(ROOT, "vendor/instruments/theme-overrides.css"), "utf8");
  for (const theme of ["hud", "paper", "sage", "ink", "winter", "newyear"]) {
    assert.match(themeCss, new RegExp(`data-eco-theme="${theme}"`));
  }
  assert.match(themeCss, /data-eco-embedded="true".*\.hint-bar/s);
  const lab = readFileSync(resolve(ROOT, "src/agent/ui/instrument-lab.js"), "utf8");
  assert.match(lab, /this\.setTheme\(this\.theme\)/);
  assert.match(lab, /receiveState\(payload\)[\s\S]*this\.setTheme\(this\.theme\)/);
  assert.doesNotMatch(lab, /if \(this\.loading\) \{\s*this\.finishLoading\(\);\s*this\.setTheme/s);
});
