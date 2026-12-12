/**
 * 内置 Claude MV 工具：语音/音频 + 时间戳 → 可运行的手绘 MV 工程。
 * 不要求歌词或 LRC；文字仅作为可选语义提示。
 */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { extname, isAbsolute, join, relative, resolve } from "node:path";
import { spawn } from "node:child_process";
import { defineTool } from "../core/tool-contract.mjs";
import { workspaceArtifact } from "../core/artifacts.mjs";

const MAX_CUES = 240;
const MV_SKILL_ID = "claude-mv";

function safeTarget(workspaceRoot, value) {
  const target = String(value || "claude-mv-project").replace(/\\/g, "/").trim();
  const relativePath = target.replace(/^\/+/, "");
  if (!relativePath || isAbsolute(relativePath) || /^[a-zA-Z]:/.test(relativePath)) {
    throw new Error("target 必须是工作区内的相对路径");
  }
  const parts = relativePath.split("/").filter(Boolean);
  if (parts.some((part) => part === "..")) throw new Error("target 不能越出工作区");
  const absolute = resolve(workspaceRoot, ...parts);
  const rel = relative(workspaceRoot, absolute);
  if (rel.startsWith("..") || isAbsolute(rel)) throw new Error("target 越出工作区");
  return { relative: parts.join("/"), absolute };
}

function resolveWorkspaceFile(workspaceRoot, value, label) {
  const raw = String(value || "").replace(/\\/g, "/").trim();
  if (!raw || isAbsolute(raw) || /^[a-zA-Z]:/.test(raw)) {
    throw new Error(`${label} 必须是工作区内的相对路径`);
  }
  const absolute = resolve(workspaceRoot, raw);
  const rel = relative(workspaceRoot, absolute);
  if (rel.startsWith("..") || isAbsolute(rel)) throw new Error(`${label} 越出工作区`);
  if (!existsSync(absolute) || !statSync(absolute).isFile()) throw new Error(`${label} 文件不存在：${raw}`);
  return { relative: rel.replace(/\\/g, "/"), absolute };
}

function parseTime(value) {
  const source = String(value ?? "").trim().replace(",", ".");
  if (!source) return null;
  if (/^\d+(?:\.\d+)?$/.test(source)) return Number(source);
  const segments = source.split(":").map(Number);
  if (segments.some((segment) => !Number.isFinite(segment))) return null;
  if (segments.length === 2) return segments[0] * 60 + segments[1];
  if (segments.length === 3) return segments[0] * 3600 + segments[1] * 60 + segments[2];
  return null;
}

function parseCueLines(raw) {
  const lines = String(raw || "").split(/\r?\n/).map((line) => line.trim());
  const cues = [];
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    if (!line || /^#/.test(line)) continue;
    const srt = line.match(/^(\d{1,2}:\d{2}:\d{2}[.,]\d{3})\s*-->\s*(\d{1,2}:\d{2}:\d{2}[.,]\d{3})(?:\s+.*)?$/);
    if (srt) {
      const text = String(lines[index + 1] || "").replace(/<[^>]+>/g, "").trim();
      if (text) index++;
      cues.push({ start: parseTime(srt[1]), end: parseTime(srt[2]), text });
      continue;
    }
    const range = line.match(/^\[?(\d{1,3}(?::\d{1,2}){0,2}(?:\.\d+)?)\]?\s*(?:[-–—~]\s*(\d{1,3}(?::\d{1,2}){0,2}(?:\.\d+)?))?\s*(?:(?:[:|,，]\s*)?(.*))?$/);
    if (!range) continue;
    const start = parseTime(range[1]);
    if (start == null) continue;
    const end = range[2] ? parseTime(range[2]) : null;
    cues.push({ start, end, text: String(range[3] || "").trim() });
  }
  return cues;
}

function normalizeCues(input) {
  let source = input;
  if (typeof source === "string") {
    const trimmed = source.trim();
    if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
      try { source = JSON.parse(trimmed); } catch (_) {}
    }
  }
  if (source && !Array.isArray(source) && typeof source === "object" && Array.isArray(source.cues)) source = source.cues;
  let cues = [];
  if (Array.isArray(source)) {
    cues = source.map((item) => {
      if (typeof item === "number") return { start: item };
      if (typeof item === "string") {
        const parsed = parseCueLines(item);
        return parsed[0] || null;
      }
      if (!item || typeof item !== "object") return null;
      return {
        start: parseTime(item.start ?? item.at ?? item.time),
        end: parseTime(item.end ?? item.to),
        text: String(item.text ?? item.label ?? item.narration ?? "").trim(),
        visual: String(item.visual ?? item.action ?? "").trim(),
        emotion: String(item.emotion ?? item.mood ?? "").trim(),
      };
    }).filter(Boolean);
  } else {
    cues = parseCueLines(source);
  }
  cues = cues
    .map((cue) => ({ ...cue, start: Number(cue.start), end: cue.end == null ? null : Number(cue.end) }))
    .filter((cue) => Number.isFinite(cue.start) && cue.start >= 0)
    .sort((left, right) => left.start - right.start)
    .slice(0, MAX_CUES);
  if (!cues.length) {
    throw new Error("没有识别到时间戳。请使用 00:00、0:08-0:15 或 JSON 数组格式。");
  }
  return cues;
}

function cueEnds(cues, duration) {
  return cues.map((cue, index) => {
    const fallback = index + 1 < cues.length ? cues[index + 1].start : duration;
    const end = Number.isFinite(cue.end) && cue.end > cue.start ? cue.end : fallback;
    return { ...cue, end };
  });
}

function splitNarration(text) {
  const source = String(text || "").replace(/\r\n?/g, "\n").trim();
  if (!source) return [];
  const raw = source.match(/[^。！？!?；;\n]+[。！？!?；;]?/g) || [source];
  const parts = [];
  for (const item of raw) {
    const clean = item.replace(/\s+/g, " ").trim();
    if (!clean) continue;
    if (clean.length <= 78) {
      parts.push(clean);
      continue;
    }
    const commas = clean.split(/(?<=[，,、：:])\s*/).filter(Boolean);
    let buffer = "";
    for (const piece of commas.length > 1 ? commas : clean.match(/.{1,56}/g) || [clean]) {
      if (buffer && buffer.length + piece.length > 72) {
        parts.push(buffer.trim());
        buffer = "";
      }
      buffer += piece;
    }
    if (buffer.trim()) parts.push(buffer.trim());
  }
  return parts;
}

function estimateSpeechSeconds(text, readingSpeed = 4.2) {
  const source = String(text || "");
  const cjk = (source.match(/[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
  const words = (source.match(/[A-Za-z0-9]+(?:['-][A-Za-z0-9]+)*/g) || []).length;
  const wordChars = (source.match(/[A-Za-z0-9]+(?:['-][A-Za-z0-9]+)*/g) || []).join("").length;
  const remainder = Math.max(0, source.replace(/\s/g, "").length - cjk - wordChars);
  const pauseMarks = (source.match(/[。！？!?；;，,、：:]/g) || []).length;
  const cps = Math.max(1.5, Math.min(8, Number(readingSpeed) || 4.2));
  return Math.max(1.2, cjk / cps + words / Math.max(1.2, cps / 1.8) + remainder / 12 + Math.min(1.2, pauseMarks * 0.08));
}

export function planNarrationTimeline(text, options = {}) {
  const sentences = splitNarration(text);
  if (!sentences.length) throw new Error("text 不能为空");
  const minCue = Math.max(1.5, Math.min(8, Number(options.minCueSeconds) || 3));
  const maxCue = Math.max(minCue, Math.min(20, Number(options.maxCueSeconds) || 8));
  const pause = Math.max(0, Math.min(2, Number(options.pauseSeconds) || 0.35));
  const readingSpeed = Number(options.readingSpeed) || 4.2;
  const groups = [];
  let group = "";
  for (const sentence of sentences) {
    const candidate = group ? group + sentence : sentence;
    const candidateSeconds = estimateSpeechSeconds(candidate, readingSpeed);
    if (group && candidateSeconds > maxCue) {
      groups.push(group.trim());
      group = sentence;
    } else {
      group = candidate;
      if (estimateSpeechSeconds(group, readingSpeed) >= minCue) {
        groups.push(group.trim());
        group = "";
      }
    }
  }
  if (group.trim()) groups.push(group.trim());

  let cursor = 0;
  const cues = groups.slice(0, MAX_CUES).map((segment, index) => {
    const rawSeconds = estimateSpeechSeconds(segment, readingSpeed);
    const seconds = Math.max(minCue, Math.min(maxCue, rawSeconds));
    const start = Number(cursor.toFixed(2));
    const end = Number((cursor + seconds).toFixed(2));
    cursor = end + pause;
    return { start, end, text: segment, plannedSeconds: Number(rawSeconds.toFixed(2)), index };
  });
  const duration = Number(Math.max(3, cursor - pause + 0.5).toFixed(2));
  return {
    mode: "text-auto-plan",
    text,
    readingSpeed,
    minCueSeconds: minCue,
    maxCueSeconds: maxCue,
    pauseSeconds: pause,
    duration,
    cues,
    summary: `${cues.length} 个镜头段落，预计 ${duration.toFixed(1)} 秒`,
  };
}
function sceneSource(cues) {
  return `// 由内置 Claude MV 工具生成的可运行占位场景。\n// 用语音时间戳驱动镜头，不要求歌词；可继续替换为正式分镜。\n(() => {\n  const CUES = ${JSON.stringify(cues, null, 2)};\n  const MOODS = ['curious', 'happy', 'excited', 'content'];\n  const COLORS = [PAL.indigo, PAL.teal, PAL.ochre, PAL.rose];\n  shots(CUES.map((cue, index) => [cue.start, (time, localTime, shotDuration) => {\n    const base = COLORS[index % COLORS.length];\n    const pulse = .5 + .5 * Math.sin(time * 1.7 + index);\n    paint(rectPts(-120, -80, W + 240, H + 160), { wash: mixCol(base, PAL.paper, .58), fill: mixCol(base, PAL.paper, .38), fillOp: 42, ink: null });\n    paint(ellPts(W * .5 + Math.sin(time * .8) * 90, H * .82, W * .32, H * .16, 32, 2), { wash: mixCol(base, PAL.night, .35), fillOp: 110, ink: null });\n    for (let star = 0; star < 12; star++) {\n      const x = (hash(star + index * 17) - .5) * W;\n      const y = (hash(star * 7 + index * 13) - .5) * H;\n      paint(ellPts(x, y, 4 + 7 * pulse, 4 + 7 * pulse, 12), { wash: PAL.cream, washOp: 150, ink: null });\n    }\n    clawd(W * .5, H * .7, 26 + 2 * Math.sin(time * 3), feel(cue.emotion || MOODS[index % MOODS.length], time));\n    if (localTime < .24) brushWipe(.5 + localTime / .48, [base, PAL.cream]);\n    if (shotDuration - localTime < .28) brushWipe((localTime - (shotDuration - .28)) / .56, [base, PAL.cream]);\n  }]));\n})();\n`;
}

function audioExtension(path) {
  return extname(path).slice(1).toLowerCase();
}

function runRender(targetDir, args, timeoutMs) {
  return new Promise((done) => {
    const child = spawn(process.execPath, [join(targetDir, "render.mjs"), ...args], {
      cwd: targetDir,
      windowsHide: true,
      env: {
        ...process.env,
        FFMPEG_PATH: existsSync(join(targetDir, "node_modules", "ffmpeg-static", process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg"))
          ? join(targetDir, "node_modules", "ffmpeg-static", process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg")
          : process.env.FFMPEG_PATH,
      },
    });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      done({ ok: false, error: `渲染超时（${timeoutMs}ms）`, stdout, stderr });
    }, Math.max(1000, Math.min(900000, Number(timeoutMs) || 120000)));
    child.stdout.on("data", (chunk) => { stdout += chunk.toString("utf8"); });
    child.stderr.on("data", (chunk) => { stderr += chunk.toString("utf8"); });
    child.on("error", (error) => {
      clearTimeout(timer);
      done({ ok: false, error: String(error?.message || error), stdout, stderr });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      done({ ok: code === 0, code, stdout: stdout.slice(-12000), stderr: stderr.slice(-8000) });
    });
  });
}

function checkNodeSyntax(filePath, timeoutMs = 15000) {
  return new Promise((done) => {
    const child = spawn(process.execPath, ["--check", filePath], { windowsHide: true });
    let stderr = "";
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      done({ ok: false, error: "语法检查超时", stderr });
    }, Math.max(1000, Math.min(60000, Number(timeoutMs) || 15000)));
    child.stderr.on("data", (chunk) => { stderr += chunk.toString("utf8"); });
    child.on("error", (error) => { clearTimeout(timer); done({ ok: false, error: String(error?.message || error), stderr }); });
    child.on("close", (code) => { clearTimeout(timer); done({ ok: code === 0, code, stderr: stderr.slice(-4000), error: code ? stderr.trim().split("\n").slice(-2).join(" ") : undefined }); });
  });
}

export function createMvTools({ skills } = {}) {
  if (!skills) return [];
  return [
    defineTool({
      name: "mv_plan",
      kind: "media",
      permission: "read",
      timeoutMs: 10000,
      isConcurrencySafe: () => true,
      description:
        "把一段讲解文字自动拆成镜头段落并估算时长。按中文语速、英文词速和标点停顿规划，不要求语音、歌词或 LRC。返回值可直接交给 mv_prepare。",
      parameters: {
        type: "object",
        properties: {
          text: { type: "string", description: "讲解稿或任何要影视化的文字" },
          readingSpeed: { type: "number", description: "中文朗读速度（字/秒），默认 4.2" },
          minCueSeconds: { type: "number", description: "单镜头最短秒数，默认 3" },
          maxCueSeconds: { type: "number", description: "单镜头最长秒数，默认 8" },
          pauseSeconds: { type: "number", description: "段落间停顿秒数，默认 0.35" },
        },
        required: ["text"],
      },
      execute: async (args, ctx) => {
        const plan = planNarrationTimeline(String(args?.text || ""), {
          readingSpeed: args?.readingSpeed,
          minCueSeconds: args?.minCueSeconds,
          maxCueSeconds: args?.maxCueSeconds,
          pauseSeconds: args?.pauseSeconds,
        });
        if (ctx?.state?.workflow?.id === "claude-mv") ctx.state.workflow.stage = "prepare";
        return { ok: true, ...plan };
      },
    }),
    defineTool({
      name: "mv_prepare",
      kind: "media",
      permission: "write",
      timeoutMs: 300000,
      isConcurrencySafe: false,
      description:
        "内置 Claude MV：可由一段文字自动规划时长与镜头段，也可使用语音/音频 + 时间戳。文字、语音都不是强制输入；歌词和 LRC 完全可选。会生成 config、mv/timeline.json、mv/brief.json 和可运行手绘占位场景。",
      parameters: {
        type: "object",
        properties: {
          target: { type: "string", description: "工作区内的目标工程目录，默认 claude-mv-project" },
          text: { type: "string", description: "讲解稿或文字；未给 timestamps 时自动拆段和估时" },
          audioPath: { type: "string", description: "可选：工作区内音频相对路径；没有音频也能生成静音画面工程" },
          timestamps: { description: "可选：字符串时间戳、JSON 字符串或对象数组 [{start,end,text}]；存在时优先于自动规划" },
          duration: { type: "number", description: "可选总时长；缺省时按规划或最后时间戳推断" },
          title: { type: "string", description: "标题，可选" },
          visualDirection: { type: "string", description: "一句话创作方向，可选" },
          readingSpeed: { type: "number", description: "文字自动规划时的中文语速，默认 4.2 字/秒" },
          minCueSeconds: { type: "number", description: "自动规划的单镜头最短秒数，默认 3" },
          maxCueSeconds: { type: "number", description: "自动规划的单镜头最长秒数，默认 8" },
          pauseSeconds: { type: "number", description: "自动规划的段落停顿，默认 0.35 秒" },
          bpm: { type: "number", description: "视觉节奏 BPM，默认 96" },
          offset: { type: "number", description: "首拍偏移秒数，默认 0" },
          installDeps: { type: "boolean", description: "是否在工程内 npm install，缺省 true；离线时可显式 false" },
        },
        required: [],
      },
      execute: async (args, ctx) => {
        const workspaceRoot = ctx?.workspaceRoot;
        if (!workspaceRoot) return { ok: false, error: "当前会话未绑定工作区，无法创建 MV 工程。" };
        const inputText = String(args?.text || "").trim();
        const timestampInput = args?.timestamps;
        const audioInput = String(args?.audioPath || "").trim();
        let sourceMode = "";
        let plan = null;
        let cues = [];
        let duration = Number(args?.duration) || 0;
        if (timestampInput != null && String(timestampInput).trim()) {
          sourceMode = audioInput ? "audio-timeline" : "timestamp-plan";
          cues = normalizeCues(timestampInput);
          if (!(duration > 0)) duration = Math.max(3, cues[cues.length - 1].start + 6);
        } else if (inputText) {
          sourceMode = audioInput ? "text-with-audio" : "text-auto-plan";
          plan = planNarrationTimeline(inputText, {
            readingSpeed: args?.readingSpeed,
            minCueSeconds: args?.minCueSeconds,
            maxCueSeconds: args?.maxCueSeconds,
            pauseSeconds: args?.pauseSeconds,
          });
          cues = plan.cues;
          if (!(duration > 0)) duration = plan.duration;
        } else {
          return { ok: false, error: "请提供 text 或 timestamps；音频与歌词都不是必需项。" };
        }
        const normalizedCues = cueEnds(cues, duration);
        const audio = audioInput ? resolveWorkspaceFile(workspaceRoot, audioInput, "audioPath") : null;
        const targetRoot = ctx?.sessionRoot || workspaceRoot;
        const target = safeTarget(targetRoot, args?.target);
        const targetDir = target.absolute;
        const projectRelative = relative(workspaceRoot, targetDir).replace(/\\/g, "/");
        const reusable = existsSync(join(targetDir, "studio.html")) && existsSync(join(targetDir, "render.mjs")) && existsSync(join(targetDir, "src", "config.js"));
        let prepared;
        if (reusable) {
          const env = typeof skills.checkEnvironment === "function" ? skills.checkEnvironment() : {};
          prepared = { ok: true, application: "reused", checks: env, readyForPreview: !!env.previewReady, readyForEncode: !!env.encodeReady };
        } else {
          prepared = await skills.prepare(MV_SKILL_ID, {
            target: projectRelative,
            keepDemo: false,
            installDeps: args?.installDeps !== false,
          }, workspaceRoot);
        }
        if (prepared?.ok === false) return { ok: false, error: prepared.error || "Claude MV 工程准备失败" };
        let copiedAudioName = "";
        if (audio) {
          const assetsDir = join(targetDir, "assets");
          mkdirSync(assetsDir, { recursive: true });
          copiedAudioName = "voice." + audioExtension(audio.absolute);
          copyFileSync(audio.absolute, join(assetsDir, copiedAudioName));
        }
        const audioConfig = copiedAudioName ? `, audio: "assets/${copiedAudioName}"` : "";
        const config = `// 由内置 Claude MV 工具生成：文字自动规划 / 语音 + 时间戳均可。\nconst PROJECT = { duration: ${duration}, bpm: ${Number(args?.bpm) || 96}, offset: ${Number(args?.offset) || 0}${audioConfig} };\n`;
        writeFileSync(join(targetDir, "src", "config.js"), config, "utf8");
        mkdirSync(join(targetDir, "mv"), { recursive: true });
        if (inputText) writeFileSync(join(targetDir, "mv", "transcript.txt"), inputText + "\n", "utf8");
        const brief = {
          version: 2,
          mode: sourceMode,
          title: String(args?.title || "Claude MV"),
          visualDirection: String(args?.visualDirection || ""),
          sourceText: inputText || null,
          audio: audio ? { source: audio.relative, projectPath: `assets/${copiedAudioName}`, bytes: statSync(audio.absolute).size } : null,
          duration,
          bpm: Number(args?.bpm) || 96,
          offset: Number(args?.offset) || 0,
          cueFormat: "start/end seconds; text/visual/emotion optional; lyrics and audio are optional",
          cues: normalizedCues,
        };
        writeFileSync(join(targetDir, "mv", "brief.json"), JSON.stringify(brief, null, 2) + "\n", "utf8");
        writeFileSync(join(targetDir, "mv", "timeline.json"), JSON.stringify({ duration, mode: sourceMode, cues: normalizedCues }, null, 2) + "\n", "utf8");
        writeFileSync(join(targetDir, "src", "scenes", "voice_timeline.js"), sceneSource(normalizedCues), "utf8");
        const studioPath = join(targetDir, "studio.html");
        let studio = readFileSync(studioPath, "utf8");
        // 模板里的示例脚本可能以 HTML 注释存在；只有真正生效的 <script> 才算已挂载。
        studio = studio.replace(/<!--\s*<script\s+src="src\/scenes\/voice_timeline\.js"><\/script>[\s\S]*?-->\s*/gi, "");
        studio = studio.replace(/<script\s+src="src\/scenes\/demo\.js"><\/script>/g, '<script src="src/scenes/voice_timeline.js"></script>');
        if (!/<script\s+src="src\/scenes\/voice_timeline\.js"><\/script>/.test(studio)) {
          studio = studio.replace('</body>', '  <script src="src/scenes/voice_timeline.js"></script>\n</body>');
        }
        writeFileSync(studioPath, studio, "utf8");
        const depsReady = existsSync(join(targetDir, "node_modules", "p5")) && existsSync(join(targetDir, "node_modules", "puppeteer-core"));
        const previewReady = !!prepared?.readyForPreview && depsReady;
        const encodeReady = !!prepared?.readyForEncode && depsReady;
if (ctx?.state) {
          ctx.state.workflow = {
            id: "claude-mv",
            stage: "scene_write",
            project: projectRelative,
            inspections: 0,
            verifyCalls: 0,
            writes: 0,
            renders: 0,
            startedAt: new Date().toISOString(),
          };
        }

        return {
          ok: true,
          project: projectRelative,
          mode: sourceMode,
          audio: copiedAudioName ? `assets/${copiedAudioName}` : null,
          duration,
          cues: normalizedCues.length,
          plan: plan ? { summary: plan.summary, readingSpeed: plan.readingSpeed } : null,
          files: ["src/config.js", "mv/brief.json", "mv/timeline.json", "src/scenes/voice_timeline.js", "studio.html", ...(inputText ? ["mv/transcript.txt"] : [])],
          checks: { ...(prepared?.checks || {}), dependenciesInstalled: depsReady, previewReady, encodeReady },
          nextSteps: [
            "先按 STORYBOARD.md 把每个时间段转成明确画面事件，再替换 voice_timeline.js。",
            previewReady ? "可先用 mv_render mode=preview 检查静帧。" : depsReady ? "预览前需补 Chrome。" : "先在工程内执行 npm install，安装 p5、p5.brush 与 puppeteer-core。",
            encodeReady ? "可进行视频编码。" : "完整 MP4 前需工程依赖与 ffmpeg；可开启 installDeps 或使用 ffmpeg-static。",
            copiedAudioName ? "音频已复制到工程 assets。" : "当前为无音频模式，可直接渲染静音画面。",
            "歌词、LRC、逐字卡拉OK均可选，不是制作前置条件。",
          ],
        };
      },
    }),
    defineTool({
      name: "mv_render",
      kind: "media",
      permission: "run",
      timeoutMs: 900000,
      isConcurrencySafe: false,
      description:
        "渲染内置 Claude MV 工程。mode=preview 生成 contact sheet；clip 渲染短视频；frames 渲染全部帧；encode 编码 MP4。无音频工程按静音视频处理。完整渲染默认直接本地执行；只有本地依赖、Chrome、ffmpeg 或编码实际失败时，才报告原因并询问是否改用云端。",
      parameters: {
        type: "object",
        properties: {
          project: { type: "string", description: "工作区内 MV 工程目录" },
          mode: { type: "string", enum: ["preview", "clip", "frames", "encode"], description: "渲染模式" },
          times: { type: "string", description: "preview 模式的时间点，逗号分隔，默认 0,2,4" },
          workers: { type: "number", description: "frames 模式的并行 worker 数，默认 2" },
          out: { type: "string", description: "相对工程目录的输出路径" },
          timeoutMs: { type: "number", description: "最长执行时间，最多 900000ms" },
        },
        required: ["project", "mode"],
      },
      execute: async (args, ctx) => {
        const workspaceRoot = ctx?.workspaceRoot;
        if (!workspaceRoot) return { ok: false, error: "当前会话未绑定工作区。" };
        const target = safeTarget(workspaceRoot, args?.project);
        const artifactProjectRelative = relative(ctx?.projectRoot || workspaceRoot, target.absolute).replace(/\\/g, "/");
        if (!existsSync(join(target.absolute, "render.mjs"))) return { ok: false, error: "不是有效的 Claude MV 工程：缺少 render.mjs" };
const mode = String(args?.mode || "preview");
        const requestedOutput = String(args?.out || (mode === "preview" ? "out/check/sheet.jpg" : "out/video.mp4")).replace(/\\/g, "/");
        const outputAbs = resolve(target.absolute, requestedOutput);
        const outputRel = relative(target.absolute, outputAbs);
        if (!outputRel || outputRel.startsWith("..") || isAbsolute(outputRel)) {
          return { ok: false, error: "out 必须是工程目录内的相对路径", code: "invalid_args" };
        }
        const output = outputRel.replace(/\\/g, "/");
        const command = mode === "preview"
          ? [`--sheet=${String(args?.times || "0,2,4")}`, "--cols=4", "--w=480", `--out=${output}`]
          : mode === "clip"
            ? ["--clip", `--out=${output}`]
            : mode === "frames"
              ? ["--frames", `--workers=${Math.max(1, Math.min(8, Number(args?.workers) || 2))}`]
              : ["--encode", `--out=${output}`];
        const result = await runRender(target.absolute, command, args?.timeoutMs);
        let file = null;
        let deliveryError = null;
        if (result.ok) {
          try {
            file = workspaceArtifact({
              workspaceRoot: ctx?.projectRoot || workspaceRoot,
              workspaceId: ctx?.workspaceId,
              path: `${artifactProjectRelative}/${output}`,
              title: mode === "preview" ? "MV 预览图" : mode === "encode" ? "Claude MV 视频" : "Claude MV 产物",
              caption: `Claude MV · ${mode}`,
            });
          } catch (error) {
            deliveryError = String(error?.message || error);
          }
        }
        if (result.ok && ctx?.state?.workflow?.id === "claude-mv") {
          ctx.state.workflow.renders = Number(ctx.state.workflow.renders || 0) + 1;
          if (mode === "preview") ctx.state.workflow.stage = "preview_done";
          else if (mode === "encode") ctx.state.workflow.stage = "complete";
        }
        return {
          ok: result.ok,
          project: target.relative,
          mode,
          output,
          file,
          deliveryError,
          command: ["node", "render.mjs", ...command].join(" "),
          stdout: result.stdout,
          stderr: result.stderr,
          error: result.ok ? undefined : result.error || `render 退出码 ${result.code}`,
        };
      },
      presentResult: (_args, result) =>
        result?.ok && result?.file ? { events: [{ type: "file", file: result.file }] } : { events: [] },
    }),
    defineTool({
      name: "mv_build",
      kind: "media",
      permission: "write",
      timeoutMs: 900000,
      isConcurrencySafe: () => false,
      description:
        "Claude MV 原子工作流：一次调用完成时间轴规划、创建或复用工程、写入完整场景代码、语法检查、渲染 preview 并交付预览文件。sceneCode 必须提供；不要再拆分调用 mv_plan/mv_prepare/mv_render。",
      parameters: {
        type: "object",
        properties: {
          target: { type: "string", description: "工作区内工程目录，默认 claude-mv-project" },
          text: { type: "string", description: "讲解稿；timestamps 缺省时自动规划" },
          sceneCode: { type: "string", description: "完整的 src/scenes/voice_timeline.js 场景代码" },
          timestamps: { description: "可选：时间戳文本、JSON 字符串或 [{start,end,text}] 数组" },
          duration: { type: "number", description: "可选总时长" },
          title: { type: "string", description: "标题" },
          visualDirection: { type: "string", description: "视觉方向" },
          audioPath: { type: "string", description: "可选工作区音频路径" },
          bpm: { type: "number", description: "视觉节奏 BPM" },
          offset: { type: "number", description: "首拍偏移" },
          previewTimes: { type: "string", description: "预览取样时间，默认 0.2,2,4,6,8" },
          installDeps: { type: "boolean", description: "新工程是否安装依赖，默认 true" },
        },
        required: ["sceneCode"],
      },
      execute: async (args, ctx) => {
        const workspaceRoot = ctx?.workspaceRoot;
        if (!workspaceRoot) return { ok: false, error: "当前会话未绑定工作区，无法构建 Claude MV。" };
        const inputText = String(args?.text || "").trim();
        const sceneCode = String(args?.sceneCode || "").trim();
        if (!sceneCode) return { ok: false, error: "sceneCode 不能为空：请提供完整场景代码。" };
        const timestampInput = args?.timestamps;
        const audioInput = String(args?.audioPath || "").trim();
        let sourceMode = "";
        let plan = null;
        let cues = [];
        let duration = Number(args?.duration) || 0;
        if (timestampInput != null && String(timestampInput).trim()) {
          sourceMode = audioInput ? "audio-timeline" : "timestamp-plan";
          cues = normalizeCues(timestampInput);
          if (!(duration > 0)) duration = Math.max(3, cues[cues.length - 1].start + 6);
        } else if (inputText) {
          sourceMode = audioInput ? "text-with-audio" : "text-auto-plan";
          plan = planNarrationTimeline(inputText, {
            readingSpeed: args?.readingSpeed,
            minCueSeconds: args?.minCueSeconds,
            maxCueSeconds: args?.maxCueSeconds,
            pauseSeconds: args?.pauseSeconds,
          });
          cues = plan.cues;
          if (!(duration > 0)) duration = plan.duration;
        } else {
          return { ok: false, error: "请提供 text 或 timestamps。" };
        }
        const normalizedCues = cueEnds(cues, duration);
        const targetRoot = ctx?.sessionRoot || workspaceRoot;
        const target = safeTarget(targetRoot, args?.target);
        const targetDir = target.absolute;
        const projectRelative = target.relative;
        const artifactProjectRelative = relative(ctx?.projectRoot || workspaceRoot, targetDir).replace(/\\/g, "/");
        const audio = audioInput ? resolveWorkspaceFile(workspaceRoot, audioInput, "audioPath") : null;
        const reusable = existsSync(join(targetDir, "studio.html")) && existsSync(join(targetDir, "render.mjs")) && existsSync(join(targetDir, "src", "config.js"));
        let prepared;
        if (reusable) {
          const env = typeof skills.checkEnvironment === "function" ? skills.checkEnvironment() : {};
          prepared = { ok: true, application: "reused", checks: env, readyForPreview: !!env.previewReady, readyForEncode: !!env.encodeReady };
        } else {
          prepared = await skills.prepare(MV_SKILL_ID, {
            target: projectRelative,
            keepDemo: false,
            installDeps: args?.installDeps !== false,
          }, workspaceRoot);
        }
        if (prepared?.ok === false) return { ok: false, error: prepared.error || "Claude MV 工程准备失败" };
        mkdirSync(join(targetDir, "src", "scenes"), { recursive: true });
        mkdirSync(join(targetDir, "mv"), { recursive: true });
        let copiedAudioName = "";
        if (audio) {
          const assetsDir = join(targetDir, "assets");
          mkdirSync(assetsDir, { recursive: true });
          copiedAudioName = "voice." + audioExtension(audio.absolute);
          copyFileSync(audio.absolute, join(assetsDir, copiedAudioName));
        }
        const audioConfig = copiedAudioName ? `, audio: "assets/${copiedAudioName}"` : "";
        writeFileSync(join(targetDir, "src", "config.js"), `const PROJECT = { duration: ${duration}, bpm: ${Number(args?.bpm) || 96}, offset: ${Number(args?.offset) || 0}${audioConfig} };\n`, "utf8");
        if (inputText) writeFileSync(join(targetDir, "mv", "transcript.txt"), inputText + "\n", "utf8");
        const brief = {
          version: 2,
          mode: sourceMode,
          title: String(args?.title || "Claude MV"),
          visualDirection: String(args?.visualDirection || ""),
          sourceText: inputText || null,
          audio: audio ? { source: audio.relative, projectPath: `assets/${copiedAudioName}`, bytes: statSync(audio.absolute).size } : null,
          duration,
          bpm: Number(args?.bpm) || 96,
          offset: Number(args?.offset) || 0,
          cues: normalizedCues,
        };
        writeFileSync(join(targetDir, "mv", "brief.json"), JSON.stringify(brief, null, 2) + "\n", "utf8");
        writeFileSync(join(targetDir, "mv", "timeline.json"), JSON.stringify({ duration, mode: sourceMode, cues: normalizedCues }, null, 2) + "\n", "utf8");
        const scenePath = join(targetDir, "src", "scenes", "voice_timeline.js");
        writeFileSync(scenePath, sceneCode + (sceneCode.endsWith("\n") ? "" : "\n"), "utf8");
        const studioPath = join(targetDir, "studio.html");
        let studio = readFileSync(studioPath, "utf8");
        studio = studio.replace(/<!--\s*<script\s+src="src\/scenes\/voice_timeline\.js"><\/script>[\s\S]*?-->\s*/gi, "");
        studio = studio.replace(/<script\s+src="src\/scenes\/demo\.js"><\/script>/g, '<script src="src/scenes/voice_timeline.js"></script>');
        if (!/<script\s+src="src\/scenes\/voice_timeline\.js"><\/script>/.test(studio)) studio = studio.replace('</body>', '  <script src="src/scenes/voice_timeline.js"></script>\n</body>');
        writeFileSync(studioPath, studio, "utf8");
        const syntax = await checkNodeSyntax(scenePath);
        if (!syntax.ok) return { ok: false, error: `场景语法检查失败：${syntax.error || "invalid syntax"}`, stderr: syntax.stderr, project: target.relative };
        const previewOutput = "out/check/sheet.jpg";
        const preview = await runRender(targetDir, [`--sheet=${String(args?.previewTimes || "0.2,2,4,6,8")}`, "--cols=5", "--w=480", `--out=${previewOutput}`], 300000);
        if (!preview.ok) return { ok: false, error: preview.error || "preview 渲染失败", stderr: preview.stderr, project: target.relative };
        const file = workspaceArtifact({ workspaceRoot: ctx?.projectRoot || workspaceRoot, workspaceId: ctx?.workspaceId, path: `${artifactProjectRelative}/${previewOutput}`, title: String(args?.title || "Claude MV 预览"), caption: "Claude MV 原子工作流" });
        if (ctx?.state) ctx.state.workflow = { id: "claude-mv", stage: "preview_done", project: projectRelative, inspections: 0, skillReads: Number(ctx.state.workflow?.skillReads || 0), verifyCalls: 1, writes: 1, renders: 1, completedAt: new Date().toISOString() };
        return { ok: true, project: target.relative, duration, cues: normalizedCues.length, output: previewOutput, file, application: reusable ? "updated" : "created", stdout: preview.stdout };
      },
      presentResult: (_args, result) => result?.ok && result?.file ? { events: [{ type: "file", file: result.file }] } : { events: [] },
    }),
  ];
}

export const MV_SKILL_NAME = MV_SKILL_ID;
