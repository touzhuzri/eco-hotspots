/**
 * Claude Code skill 兼容层。
 *
 * Claude Code skill 不是 harness 插件：它通常由 SKILL.md、模板、脚本和资源组成，
 * 通过渐进披露向模型提供工作流，而不是导出 registerTool()。本模块识别这种目录形态，
 * 让任意工作区里的 skill 可以被列出、按需读取，并把模板安全地展开到当前工作区。
 */
import {
  cpSync,
  existsSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
} from "node:fs";
import { spawn, spawnSync } from "node:child_process";
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from "node:path";
import { homedir } from "node:os";

const SKILL_FILENAME = "SKILL.md";
const MAX_SKILLS = 80;
const MAX_SCAN_DIRS = 1600;
const MAX_READ_BYTES = 256 * 1024;
const MAX_PREVIEW_FILES = 240;
const SKIP_DIRS = new Set([
  ".git", ".svn", ".hg", "node_modules", "out", "dist", "build", "coverage",
  ".cache", ".next", ".nuxt", "vendor", "data",
]);
const TEXT_EXTS = new Set([
  ".md", ".txt", ".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx", ".json",
  ".css", ".html", ".htm", ".sh", ".bash", ".py", ".yml", ".yaml", ".toml", ".csv",
]);

function safeDirEntries(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true });
  } catch (_) {
    return [];
  }
}

function isInside(root, target) {
  const rel = relative(root, target);
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}

function normalizeRel(path) {
  const s = String(path || "").replace(/\\/g, "/").trim();
  if (!s) return SKILL_FILENAME;
  if (s.startsWith("/") || /^[a-zA-Z]:/.test(s)) throw new Error("skill 文件路径必须是相对路径");
  const parts = s.split("/").filter((part) => part && part !== ".");
  if (parts.some((part) => part === "..")) throw new Error("skill 文件路径越界");
  return parts.join("/");
}

function parseFrontmatter(text, fallbackName) {
  const source = String(text || "");
  const m = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  const meta = {};
  if (m) {
    for (const line of m[1].split(/\r?\n/)) {
      const hit = line.match(/^([A-Za-z0-9_.-]+)\s*:\s*(.*)$/);
      if (!hit) continue;
      let value = hit[2].trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      meta[hit[1]] = value;
    }
  }
  return {
    name: String(meta.name || fallbackName || "skill").trim() || "skill",
    description: String(meta.description || "").trim(),
    license: String(meta.license || "").trim(),
  };
}

function skillIdOf(name, used) {
  const base = String(name || "skill")
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64) || "skill";
  let id = base;
  let n = 2;
  while (used.has(id)) id = `${base}-${n++}`;
  used.add(id);
  return id;
}

function collectSkillFiles(root, maxDepth = 4) {
  const out = [];
  let visited = 0;
  const walk = (dir, depth) => {
    if (depth > maxDepth || visited++ > MAX_SCAN_DIRS) return;
    const entries = safeDirEntries(dir).sort((a, b) => a.name.localeCompare(b.name));
    for (const ent of entries) {
      if (SKIP_DIRS.has(ent.name)) continue;
      const abs = join(dir, ent.name);
      if (ent.isFile() && ent.name === SKILL_FILENAME) out.push(abs);
      else if (ent.isDirectory()) walk(abs, depth + 1);
    }
  };
  walk(root, 0);
  return out;
}

function listSkillFiles(root) {
  const files = [];
  const walk = (dir, depth) => {
    if (depth > 5 || files.length >= MAX_PREVIEW_FILES) return;
    const entries = safeDirEntries(dir).sort((a, b) => a.name.localeCompare(b.name));
    for (const ent of entries) {
      if (files.length >= MAX_PREVIEW_FILES || SKIP_DIRS.has(ent.name)) continue;
      const abs = join(dir, ent.name);
      if (ent.isDirectory()) walk(abs, depth + 1);
      else if (ent.isFile()) {
        let bytes = 0;
        try { bytes = statSync(abs).size; } catch (_) {}
        files.push({ path: relative(root, abs).replace(/\\/g, "/"), bytes });
      }
    }
  };
  walk(root, 0);
  return files;
}

function realContained(workspaceRoot, targetPath) {
  const rootReal = realpathSync(workspaceRoot);
  let probe = dirname(targetPath);
  while (!existsSync(probe) && dirname(probe) !== probe) probe = dirname(probe);
  const probeReal = realpathSync(probe);
  return isInside(rootReal, probeReal);
}

function detectPython3() {
  const p3 = commandPath("python3");
  if (p3) return { ok: true, path: p3 };
  const candidates = [[commandPath("python"), ["--version"]], [commandPath("py"), ["-3", "--version"]]];
  for (const [cmd, args] of candidates) {
    if (!cmd) continue;
    const r = spawnSync(cmd, args, { encoding: "utf8", windowsHide: true, timeout: 3000 });
    const version = String(r.stdout || r.stderr || "").trim();
    if (r.status === 0 && /^Python 3\./i.test(version)) return { ok: true, path: cmd, version };
  }
  return { ok: false, path: null };
}

function commandPath(name) {
  const cmd = process.platform === "win32" ? "where" : "which";
  const r = spawnSync(cmd, [name], { encoding: "utf8", windowsHide: true, timeout: 3000 });
  if (r.status !== 0) return null;
  return String(r.stdout || "").split(/\r?\n/).map((s) => s.trim()).find(Boolean) || null;
}

function findNpmCli() {
  const npmCmd = commandPath("npm.cmd") || commandPath("npm");
  if (!npmCmd) return null;
  const candidates = [
    join(dirname(npmCmd), "node_modules", "npm", "bin", "npm-cli.js"),
    join(dirname(npmCmd), "..", "node_modules", "npm", "bin", "npm-cli.js"),
    join(dirname(npmCmd), "node_modules", "npm", "bin", "npm-cli.js"),
  ];
  return candidates.find((p) => existsSync(p)) || null;
}

function findBash() {
  const candidates = [
    "C:/Program Files/Git/bin/bash.exe",
    "C:/Program Files/Git/usr/bin/bash.exe",
    "C:/Windows/System32/bash.exe",
    "/bin/bash",
    "/usr/bin/bash",
  ];
  return candidates.find((p) => existsSync(p)) || commandPath("bash");
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  return candidates.find((p) => p && existsSync(p)) || null;
}

function runCommand(command, args, { cwd, timeoutMs = 180000, env = null } = {}) {
  return new Promise((done) => {
    const child = spawn(command, args, {
      cwd,
      env: env ? { ...process.env, ...env } : process.env,
      windowsHide: true,
      shell: process.platform === "win32" && /\.cmd$/i.test(command),
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      try { child.kill("SIGKILL"); } catch (_) {}
    }, timeoutMs);
    child.stdout.on("data", (d) => { stdout += d.toString("utf8"); });
    child.stderr.on("data", (d) => { stderr += d.toString("utf8"); });
    child.on("error", (err) => {
      clearTimeout(timer);
      done({ ok: false, error: String(err?.message || err), stdout, stderr, timedOut });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      done({ ok: code === 0 && !timedOut, code, timedOut, stdout: stdout.slice(-12000), stderr: stderr.slice(-8000) });
    });
  });
}

export class ClaudeSkillService {
  constructor({ homeDir = homedir(), builtinRoot = null } = {}) {
    this.homeDir = homeDir;
    this.builtinRoot = builtinRoot ? resolve(builtinRoot) : null;
  }

  _roots(workspaceRoot) {
    const roots = [];
    const add = (dir, source) => {
      if (!dir) return;
      const abs = resolve(dir);
      if (!roots.some((x) => x.dir === abs)) roots.push({ dir: abs, source });
    };
    if (this.builtinRoot) add(this.builtinRoot, "builtin");
    if (workspaceRoot) {
      add(join(workspaceRoot, ".claude", "skills"), "workspace");
      add(join(workspaceRoot, "skills"), "workspace");
      for (const ent of safeDirEntries(workspaceRoot)) {
        if (!ent.isDirectory() || SKIP_DIRS.has(ent.name)) continue;
        const child = join(workspaceRoot, ent.name);
        add(join(child, "skills"), "workspace");
        add(join(child, ".claude", "skills"), "workspace");
      }
    }
    add(join(this.homeDir, ".claude", "skills"), "user");
    return roots;
  }

  discover(workspaceRoot = null) {
    const used = new Set();
    const found = [];
    const seenRoots = new Set();
    for (const sourceRoot of this._roots(workspaceRoot)) {
      if (!existsSync(sourceRoot.dir)) continue;
      const files = collectSkillFiles(sourceRoot.dir);
      for (const skillFile of files) {
        const root = dirname(skillFile);
        let realRoot = root;
        try { realRoot = realpathSync(root); } catch (_) {}
        if (seenRoots.has(realRoot)) continue;
        seenRoots.add(realRoot);
        let text = "";
        try { text = readFileSync(skillFile, "utf8"); } catch (_) { continue; }
        const meta = parseFrontmatter(text, basename(root));
        const id = skillIdOf(meta.name, used);
        found.push({
          id,
          name: meta.name,
          description: meta.description,
          license: meta.license || null,
          source: sourceRoot.source,
          root: realRoot,
          entry: "SKILL.md",
          hasTemplate: existsSync(join(realRoot, "template")),
          hasScripts: existsSync(join(realRoot, "scripts")),
        });
        if (found.length >= MAX_SKILLS) return found;
      }
    }
    const priority = { builtin: 0, workspace: 1, user: 2 };
    return found.sort((a, b) => {
      const bySource = (priority[a.source] ?? 9) - (priority[b.source] ?? 9);
      return bySource || a.name.localeCompare(b.name);
    });
  }

  get(id, workspaceRoot = null) {
    const skill = this.discover(workspaceRoot).find((x) => x.id === String(id || ""));
    if (!skill) throw new Error(`未找到兼容技能：${id || "(空)"}`);
    return skill;
  }

  summary(workspaceRoot = null) {
    const skills = this.discover(workspaceRoot);
    return { total: skills.length, ids: skills.map((s) => s.id) };
  }

  checkEnvironment() {
    const chrome = findChrome();
    const ffmpeg = commandPath("ffmpeg");
    const py3 = detectPython3();
    const bash = findBash();
    const rsync = commandPath("rsync");
    const npm = commandPath("npm") || commandPath("npm.cmd");
    const npmCli = findNpmCli();
    return {
      node: { ok: true, version: process.version },
      npm: { ok: !!(npm || npmCli), path: npmCli || npm },
      chrome: { ok: !!chrome, path: chrome },
      ffmpeg: { ok: !!ffmpeg, path: ffmpeg },
      python3: py3,
      bash: { ok: !!bash, path: bash },
      rsync: { ok: !!rsync, path: rsync },
      previewReady: !!(chrome),
      encodeReady: !!(chrome && ffmpeg),
    };
  }

  read(id, path = null, workspaceRoot = null) {
    const skill = this.get(id, workspaceRoot);
    const rel = normalizeRel(path || SKILL_FILENAME);
    const rootReal = realpathSync(skill.root);
    const abs = resolve(skill.root, ...rel.split("/"));
    if (!isInside(skill.root, abs)) throw new Error("skill 文件路径越界");
    if (!existsSync(abs)) throw new Error(`skill 内不存在文件：${rel}`);
    const real = realpathSync(abs);
    if (!isInside(rootReal, real)) throw new Error("skill 文件经符号链接越界");
    const stat = statSync(real);
    if (!stat.isFile()) throw new Error(`不是文件：${rel}`);
    if (stat.size > MAX_READ_BYTES) throw new Error(`文件过大（${stat.size} 字节，上限 ${MAX_READ_BYTES}）`);
    const ext = extname(real).toLowerCase();
    const binary = !TEXT_EXTS.has(ext);
    const content = binary ? "" : readFileSync(real, "utf8");
    return {
      ok: true,
      skill: {
        id: skill.id,
        name: skill.name,
        description: skill.description,
        source: skill.source,
        root: skill.root,
      },
      path: rel,
      bytes: stat.size,
      binary,
      content: binary ? null : content,
      note: binary ? "这是二进制资源；模型侧只返回元数据，可由本地脚本使用。" : undefined,
      files: listSkillFiles(skill.root),
    };
  }

  async prepare(id, { target, keepDemo = false, installDeps = true } = {}, workspaceRoot = null) {
    if (!workspaceRoot) throw new Error("当前会话未绑定工作区，无法展开技能模板");
    const skill = this.get(id, workspaceRoot);
    const templateDir = join(skill.root, "template");
    if (!existsSync(templateDir)) throw new Error(`技能 ${skill.id} 没有 template/ 目录`);
    const relTarget = normalizeRel(target || `${skill.id}-project`);
    const targetDir = resolve(workspaceRoot, ...relTarget.split("/"));
    if (!isInside(workspaceRoot, targetDir)) throw new Error("目标目录越界");
    if (!realContained(workspaceRoot, targetDir)) throw new Error("目标目录经符号链接越界");
    if (existsSync(join(targetDir, "studio.html"))) throw new Error(`目标已有 studio.html：${relTarget}`);
    if (existsSync(targetDir) && readdirSync(targetDir).length) throw new Error(`目标目录非空：${relTarget}`);
    cpSync(templateDir, targetDir, { recursive: true, force: false, errorOnExist: false });
    if (!keepDemo) {
      const studio = join(targetDir, "studio.html");
      if (existsSync(studio)) {
        const html = readFileSync(studio, "utf8");
        const patched = html.replace(
          '<script src="src/scenes/demo.js"></script>',
          '<!-- <script src="src/scenes/demo.js"></script>  (example only) -->'
        );
        if (patched !== html) {
          const { writeFileSync } = await import("node:fs");
          writeFileSync(studio, patched, "utf8");
        }
      }
    }
    // Windows/本地静态文件兼容补丁：file:// 页面不使用 networkidle0，ffmpeg 可由环境变量指定。
    const renderFile = join(targetDir, "render.mjs");
    if (existsSync(renderFile)) {
      const renderSrc = readFileSync(renderFile, "utf8");
      const renderPatched = renderSrc
        .replace("const sandbox = process.platform === 'linux' ? ['--no-sandbox'] : [];", "const sandbox = ['--no-sandbox', '--disable-setuid-sandbox'];")
        .replace("waitUntil: 'networkidle0'", "waitUntil: 'load'")
        .replace("run('ffmpeg'", "run(process.env.FFMPEG_PATH || 'ffmpeg'")
        .replace("spawn('ffmpeg'", "spawn(process.env.FFMPEG_PATH || 'ffmpeg'");
      if (renderPatched !== renderSrc) {
        const { writeFileSync } = await import("node:fs");
        writeFileSync(renderFile, renderPatched, "utf8");
      }
    }
    let install = { ok: true, skipped: true };
    if (installDeps) {
      const npmCli = findNpmCli();
      const npmEnv = {
        npm_config_cache: join(targetDir, ".npm-cache"),
        npm_config_update_notifier: "false",
      };
      install = npmCli
        ? await runCommand(process.execPath, [npmCli, "install", "--silent", "--no-audit", "--no-fund"], {
            cwd: targetDir,
            timeoutMs: 180000,
            env: npmEnv,
          })
        : await runCommand(process.platform === "win32" ? "npm.cmd" : "npm", ["install", "--silent", "--no-audit", "--no-fund"], {
            cwd: targetDir,
            timeoutMs: 180000,
            env: npmEnv,
          });
    }
    if (existsSync(join(targetDir, ".npm-cache"))) rmSync(join(targetDir, ".npm-cache"), { recursive: true, force: true });
    const env = this.checkEnvironment();
    const localFfmpeg = join(targetDir, "node_modules", "ffmpeg-static", process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg");
    if (existsSync(localFfmpeg)) env.ffmpeg = { ok: true, path: localFfmpeg };
    const checks = { ...env, npmInstall: install };
    return {
      ok: install.ok !== false,
      application: "applied",
      skill: { id: skill.id, name: skill.name },
      target: relTarget.replace(/\\/g, "/"),
      checks,
      readyForPreview: checks.previewReady,
      readyForEncode: checks.encodeReady,
      nextSteps: [
        install.ok === false ? "npm install 失败，先查看 stderr 修复依赖。" : null,
        !checks.ffmpeg.ok ? "生成 MP4 前需安装 ffmpeg；静帧/contact sheet 可先直接用 Chrome 预览。" : null,
        !checks.python3.ok ? "音乐节拍分析需要 Python 3 + numpy；无音乐视频时可不装。" : null,
        `随后按 skill_read(${skill.id}) 返回的 SKILL.md 工作流执行。`,
      ].filter(Boolean),
    };
  }
}

export function createClaudeSkillService(opts = {}) {
  return new ClaudeSkillService(opts);
}

export const CLAUDE_SKILL_FILENAME = SKILL_FILENAME;
