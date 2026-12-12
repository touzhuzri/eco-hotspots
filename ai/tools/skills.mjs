/**
 * Claude Code skill 工具包：列出、按需读取、展开模板。
 * 与 harness 插件工具分离，避免把 SKILL.md 误判为 harness.plugin.json。
 */
import { relative } from "node:path";
import { defineTool } from "../core/tool-contract.mjs";

function workspaceRootOf(ctx) {
  return ctx?.workspaceRoot || null;
}

function publicSkill(skill, workspaceRoot) {
  const root = skill.root;
  let relRoot = null;
  try {
    relRoot = workspaceRoot ? relative(workspaceRoot, root).replace(/\\/g, "/") : null;
  } catch (_) {}
  return {
    id: skill.id,
    name: skill.name,
    description: skill.description,
    source: skill.source,
    root: relRoot && !relRoot.startsWith("..") ? relRoot : root,
    hasTemplate: skill.hasTemplate,
    hasScripts: skill.hasScripts,
  };
}

export function createSkillTools({ skills } = {}) {
  if (!skills) return [];
  return [
    defineTool({
      name: "skill_list",
      kind: "skill",
      permission: "read",
      timeoutMs: 15000,
      isConcurrencySafe: () => true,
      description:
        "列出当前工作区和用户 ~/.claude/skills 中可用的 Claude Code 兼容技能（SKILL.md 目录）。当用户请求可能匹配某个技能时，先列出并用 skill_read 读取完整 SKILL.md；不要把技能误判成需要 harness.plugin.json 的插件。",
      parameters: { type: "object", properties: {} },
      execute: async (_args, ctx) => {
        const workspaceRoot = workspaceRootOf(ctx);
        const list = skills.discover(workspaceRoot).map((s) => publicSkill(s, workspaceRoot));
        return { ok: true, count: list.length, skills: list };
      },
    }),
    defineTool({
      name: "skill_read",
      kind: "skill",
      permission: "read",
      timeoutMs: 15000,
      isConcurrencySafe: () => true,
      description:
        "读取 Claude Code 兼容技能的文本文件。skill 填 skill_list 返回的 id；path 缺省读取 SKILL.md，也可读取 skill 目录内的 references、template、scripts、README 等相对路径。图片等二进制资源只返回元数据。",
      parameters: {
        type: "object",
        properties: {
          skill: { type: "string", description: "技能 id，如 painted-animation" },
          path: { type: "string", description: "技能目录内的相对文件路径，缺省 SKILL.md" },
        },
        required: ["skill"],
      },
      execute: async (args, ctx) => {
        const skillId = String(args?.skill || "");
        const result = skills.read(skillId, args?.path ? String(args.path) : null, workspaceRootOf(ctx));
        if (result?.ok && skillId === "claude-mv" && ctx?.state && !ctx.state.workflow) {
          ctx.state.workflow = { id: "claude-mv", stage: "build", project: "", inspections: 0, skillReads: 0, verifyCalls: 0, writes: 0, renders: 0, startedAt: new Date().toISOString() };
        }
        return result;
      },
    }),
    defineTool({
      name: "skill_check",
      kind: "skill",
      permission: "read",
      timeoutMs: 15000,
      isConcurrencySafe: () => true,
      description:
        "检查 Claude Code 技能的实际运行环境：Node/npm、Chrome/Edge、ffmpeg、Python3、bash、rsync。会识别 Windows 上 Chrome/Edge 的已知安装路径，不要只靠命令名判断。回答技能依赖是否齐全前先调用。",
      parameters: { type: "object", properties: {} },
      execute: async (_args, ctx) => {
        void ctx;
        return { ok: true, environment: skills.checkEnvironment() };
      },
    }),
    defineTool({
      name: "skill_prepare",
      kind: "skill",
      permission: "run",
      timeoutMs: 240000,
      isConcurrencySafe: false,
      description:
        "把 Claude Code 技能的 template/ 原子展开到当前工作区的目标目录，并检查 Node/Chrome/ffmpeg/Python3 与 npm 依赖。适合 painted-animation 这类带 template + scripts 的技能；会自动应用 Windows 本地 file://、无头 Chrome 与 ffmpeg 路径兼容补丁。失败时不要声称已展开；成功后再按 SKILL.md 工作流继续。",
      parameters: {
        type: "object",
        properties: {
          skill: { type: "string", description: "技能 id，先由 skill_list 取得" },
          target: { type: "string", description: "当前工作区内的目标目录，如 my-animation" },
          keepDemo: { type: "boolean", description: "是否保留模板 demo 场景，缺省 false" },
          installDeps: { type: "boolean", description: "是否执行 npm install，缺省 true" },
        },
        required: ["skill", "target"],
      },
      execute: async (args, ctx) =>
        skills.prepare(
          String(args?.skill || ""),
          {
            target: String(args?.target || ""),
            keepDemo: args?.keepDemo === true,
            installDeps: args?.installDeps !== false,
          },
          workspaceRootOf(ctx)
        ),
    }),
  ];
}
