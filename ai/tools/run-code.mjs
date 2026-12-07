/**
 * run_code 工具：把 agent 写的 JavaScript 代码放进独立子进程执行。
 * 边界：独立进程 + 工作区 cwd + 超时 + 输出截断；子进程无网络权限要求由系统决定，
 * 本服务只保证文件读写不越出工作区由 workspace 层负责，脚本本身以当前用户身份运行，
 * 因此该工具归在 permission: run 受预设管控（local-only/locked 下禁用）。
 */
import { spawn } from "node:child_process";
import { defineTool } from "../core/tool-contract.mjs";

const MAX_CODE_BYTES = 64 * 1024;
const MAX_OUTPUT_CHARS = 8000;

function runNode(code, { cwd, timeoutMs }) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ["-e", code], {
      cwd,
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      try { child.kill("SIGKILL"); } catch (_) {}
    }, Math.max(1000, timeoutMs));
    child.stdout.on("data", (d) => { stdout += d.toString("utf8"); });
    child.stderr.on("data", (d) => { stderr += d.toString("utf8"); });
    child.on("error", (err) => {
      clearTimeout(timer);
      resolve({ ok: false, error: String(err?.message || err), stdout, stderr, timedOut });
    });
    child.on("close", (codeNum) => {
      clearTimeout(timer);
      resolve({
        ok: codeNum === 0 && !timedOut,
        exitCode: codeNum,
        timedOut,
        stdout: stdout.slice(0, MAX_OUTPUT_CHARS),
        stderr: stderr.slice(0, MAX_OUTPUT_CHARS),
      });
    });
  });
}

export function createRunCodeTools(workspace) {
  return [
    defineTool({
      name: "run_code",
      kind: "run",
      description:
        "运行一段 JavaScript 代码（Node 子进程，cwd 为工作区根，超时 30 秒，输出截断）。适合验证想法、处理工作区内数据、生成结果文件。代码里不要读写工作区之外的路径。",
      parameters: {
        type: "object",
        properties: {
          code: { type: "string", description: "要执行的 JavaScript 代码（可用 console.log 输出）" },
        },
        required: ["code"],
      },
      permission: "run",
      timeoutMs: 35000,
      isConcurrencySafe: false,
      execute: async (args, ctx) => {
        const code = String(args?.code || "");
        if (!code.trim()) return { ok: false, error: "code 不能为空" };
        if (Buffer.byteLength(code, "utf8") > MAX_CODE_BYTES) {
          return { ok: false, error: `代码过长（上限 ${MAX_CODE_BYTES} 字节）` };
        }
        const cwd = ctx?.workspaceRoot || workspace.root;
        const r = await runNode(code, { cwd, timeoutMs: 30000 });
        if (r.ok) return { ok: true, stdout: r.stdout, stderr: r.stderr, exitCode: r.exitCode };
        return {
          ok: false,
          error: r.error || (r.timedOut ? "代码执行超时（30 秒）" : `代码退出码 ${r.exitCode}`),
          stdout: r.stdout,
          stderr: r.stderr,
        };
      },
    }),
  ];
}
