/**
 * 组合根（harness）：只负责装配配置、Provider、工作区服务、注册表、插件管理器和 AgentLoop。
 * HTTP 与具体工具策略不在这里，新增工具包时改 tools/build.mjs；
 * 插件（ai/plugins 内置 + 仓库根 plugins/ 用户目录）经 PluginManager 动态装配，
 * 激活即注册进同一个 ToolRegistry，createRuntime 返回前已完成启用插件的加载。
 */
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ConfigStore, clampMaxTokens } from "../llm/config.mjs";
import { OpenAICompatibleProvider } from "../llm/provider.mjs";
import { WorkspaceService } from "../data/workspace.mjs";
import { AgentLoop } from "../core/agent-loop.mjs";
import { createPluginManager } from "../core/plugin-manager.mjs";
import { createSessionStateStore } from "../core/session-state.mjs";
import { createPluginManagerTools } from "../tools/plugin-manager.mjs";
import { createSkillTools } from "../tools/skills.mjs";
import { createMvTools } from "../tools/mv.mjs";
import { createClaudeSkillService } from "../core/claude-skills.mjs";
import { PermissionPolicy, normalizePermissionPreset } from "../core/permissions.mjs";
import { buildToolRegistry } from "../tools/build.mjs";
import { installConsoleLogger } from "./logger.mjs";
import { clampTokenBudget, clampRecentMessages } from "../core/context-budget.mjs";
import { createSessionEventLog } from "../core/session-events.mjs";
import { createChatJobQueue } from "../core/job-queue.mjs";
import { runChat } from "./run-chat.mjs";
import { ChemService } from "../data/chem.mjs";
import { SpectrumService } from "../data/spectrum.mjs";

const AI_DIR = join(dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = join(AI_DIR, "..");

export function clampToolRounds(value) {
  const n = Number(value ?? 10);
  return Number.isFinite(n) ? Math.max(1, Math.min(50, Math.round(n))) : 10;
}

export function clampAutoContinue(value) {
  const n = Number(value ?? 1);
  return Number.isFinite(n) ? Math.max(0, Math.min(10, Math.round(n))) : 1;
}

export async function createRuntime(env = process.env) {
  try {
    process.loadEnvFile(join(AI_DIR, ".env"));
  } catch (_) {
    // 没有 .env 时使用进程环境与 .run/ai-config.json
  }

  installConsoleLogger(ROOT);
  const configStore = new ConfigStore({ root: ROOT, env });

  const provider = new OpenAICompatibleProvider(configStore, {
    maxTokens: clampMaxTokens(env.AI_MAX_TOKENS || 2048),
    env,
  });
  const workspace = new WorkspaceService({
    root: join(ROOT, "workspace"),
    projectsStatePath: join(ROOT, ".run", "workspace-projects.json"),
  });

  // 会话状态存储：todo/memory 按 sessionId 跨请求保留，落盘 .run/session-state.json
  const sessionStates = createSessionStateStore({
    statePath: join(ROOT, ".run", "session-state.json"),
  });

  // P1 事件日志：append-only JSONL（.run/session-events/<id>.jsonl），供恢复/回放/重建
  const sessionEvents = createSessionEventLog({
    root: join(ROOT, ".run", "session-events"),
  });

  // 化学服务（与 workspace 解耦）：LOTUS 库 + Morgan 相似 + 论文元数据
  const chem = new ChemService({ root: ROOT });
  // 光谱服务（离线本地计算）：ml-spectra-processing + ml-gsd
  const spectrum = new SpectrumService();
  // Claude Code skill 兼容层：识别 SKILL.md + template + scripts，不要求 harness.plugin.json
  const skills = createClaudeSkillService({ builtinRoot: join(AI_DIR, "skills") });

  const registry = buildToolRegistry({ workspace, chem, spectrum });
  registry.include(createSkillTools({ skills }));
  registry.include(createMvTools({ skills }));

  // 插件管理器：内置插件 ai/plugins/（不可删），用户插件 <仓库>/plugins/（可装可删）；
  // 启停状态持久化到 .run/plugins.json，loadEnabled 在返回前完成启用插件的激活。
  const plugins = createPluginManager({
    registry,
    workspace,
    roots: [
      { dir: join(AI_DIR, "plugins"), builtin: true },
      { dir: join(ROOT, "plugins"), builtin: false },
    ],
    userRoot: join(ROOT, "plugins"),
    statePath: join(ROOT, ".run", "plugins.json"),
  });
  // plugin_manager 工具：注册表 ↔ 插件管理器互补装配（先建管理器再 include 工具，最后 loadEnabled）
  registry.include(createPluginManagerTools({ plugins, workspace }));
  await plugins.loadEnabled();

  const permissionPreset = normalizePermissionPreset(env.AI_PERMISSION_PRESET || "standard");
  const permissions = new PermissionPolicy(permissionPreset);
  const loop = new AgentLoop({
    provider,
    registry,
    permissions,
    maxToolRounds: clampToolRounds(env.AI_MAX_TOOL_ROUNDS || 10),
    maxAutoContinue: clampAutoContinue(env.AI_MAX_AUTO_CONTINUE || 1),
    maxRepeatedToolCalls: Number(env.AI_MAX_REPEATED_TOOL_CALLS || 5),
    warnRepeatedToolCalls: Number(env.AI_WARN_REPEATED_TOOL_CALLS || 2),
    sessionSoftModelCalls: Number(env.AI_SESSION_SOFT_MODEL_CALLS || 40),
    sessionHardModelCalls: Number(env.AI_SESSION_HARD_MODEL_CALLS || 80),
    sessionSoftToolCalls: Number(env.AI_SESSION_SOFT_TOOL_CALLS || 100),
    sessionHardToolCalls: Number(env.AI_SESSION_HARD_TOOL_CALLS || 300),
    contextBudget: clampTokenBudget(env.AI_CONTEXT_TOKEN_BUDGET || 32000),
    recentMessages: clampRecentMessages(env.AI_CONTEXT_RECENT_MESSAGES || 12),
  });

  const jobs = createChatJobQueue({
    root: join(ROOT, ".run", "chat-jobs"),
    concurrency: Number(env.AI_JOB_CONCURRENCY || 2),
    maxAttempts: Number(env.AI_JOB_MAX_ATTEMPTS || 3),
    stallMs: Number(env.AI_JOB_STALL_MS || 180000),
    maxContinuations: Number(env.AI_JOB_MAX_CONTINUATIONS || 4),
    continuationDelayMs: Number(env.AI_JOB_CONTINUATION_DELAY_MS || 800),
    maxModelCalls: Number(env.AI_JOB_MAX_MODEL_CALLS || 0),
    maxNoProgressContinuations: Number(env.AI_JOB_MAX_NO_PROGRESS || 2),
    runner: async ({ job, body, emit, checkpoint, signal }) =>
      runChat({
        emit,
        body,
        configStore,
        provider,
        loop,
        workspace,
        plugins,
        skills,
        sessionStates,
        sessionEvents,
        signal,
        onCheckpoint: checkpoint,
      }),
  });
  jobs.start();

  return {
    root: ROOT,
    aiDir: AI_DIR,
    configStore,
    provider,
    workspace,
    registry,
    plugins,
    pluginManager: plugins,
    chem,
    spectrum,
    skills,
    sessionStates,
    sessionEvents,
    permissions,
    permissionPreset,
    loop,
    jobs,
    maxToolRounds: loop.maxToolRounds,
    maxAutoContinue: loop.maxAutoContinue,
    maxRepeatedToolCalls: loop.maxRepeatedToolCalls,
    warnRepeatedToolCalls: loop.warnRepeatedToolCalls,
    sessionSoftModelCalls: loop.sessionSoftModelCalls,
    sessionHardModelCalls: loop.sessionHardModelCalls,
    sessionSoftToolCalls: loop.sessionSoftToolCalls,
    sessionHardToolCalls: loop.sessionHardToolCalls,
    maxJobContinuations: jobs.maxContinuations,
    maxJobModelCalls: jobs.maxModelCalls,
    maxJobNoProgress: jobs.maxNoProgressContinuations,
    jobContinuationDelayMs: jobs.continuationDelayMs,
    contextBudget: loop.contextBudget,
    contextRecentMessages: loop.recentMessages,
  };
}
