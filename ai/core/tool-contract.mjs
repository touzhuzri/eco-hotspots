/**
 * 工具契约与注册表（DSH 风格适配层）
 *
 * 每个工具只声明四件事：schema、权限、执行函数、前端呈现方式。
 * Agent Loop 不认识具体业务工具；新增能力时只需 defineTool 后注册。
 * 结果契约 {ok, error?, data?} 由 tool-result.mjs 归一，执行层不外抛异常。
 */
import { normalizeToolResult } from "./tool-result.mjs";
import { TOOL_ERROR_CODES, classifyToolError, isRetryableCode, retryLimitOf } from "./tool-errors.mjs";

function normalizeToolResultForContract(raw) {
  return normalizeToolResult(raw);
}

/** 给失败结果补 code（已有 code 不覆盖）；成功结果不带 code。 */
function withErrorCode(name, result) {
  if (!result || result.ok !== false) return result;
  if (result.code) return result;
  return { ...result, code: classifyToolError({ name, result }) };
}

/** 结果体积上限：序列化超限时截断为预览并标记 truncated（执行结果不外抛）。 */
const MAX_RESULT_CHARS = 200000;
function capResult(name, result) {
  let serialized;
  try {
    serialized = JSON.stringify(result);
  } catch (_) {
    return withErrorCode(name, { ok: false, error: "工具结果无法序列化" });
  }
  if (!serialized || serialized.length <= MAX_RESULT_CHARS) return result;
  const preview = serialized.slice(0, 2000);
  return {
    ok: result.ok !== false,
    ...(result.ok === false ? { error: String(result.error || "工具执行失败").slice(0, 300) } : {}),
    ...(result.code ? { code: result.code } : {}),
    data: null,
    truncated: true,
    preview,
    note: "结果过大已截断，仅保留预览",
  };
}

/** 模型回填压缩：大结果只保留契约字段 + 骨架 + 预览；任务类结果保留完整任务（判据/证据权威）。 */
export function compactModelResult(result, { maxChars = 8000 } = {}) {
  let serialized;
  try {
    serialized = JSON.stringify(result);
  } catch (_) {
    return { ok: false, error: "工具结果无法序列化" };
  }
  if (!serialized || serialized.length <= maxChars) return result;
  // task_get/task_set 的 task 本身带判据与证据，压缩时整任务保留（其体积上限已由状态机控制）
  const out = { ok: result?.ok };
  if (result?.code) out.code = result.code;
  if (result?.error) out.error = String(result.error).slice(0, 300);
  if (result?.task && typeof result.task === "object") out.task = result.task;
  if (result?.summary) out.summary = String(result.summary).slice(0, 500);
  for (const key of ["path", "count", "application", "attempts"]) {
    if (result?.[key] != null) out[key] = result[key];
  }
  for (const key of ["entries", "items"]) {
    if (Array.isArray(result?.[key])) out[key] = result[key].slice(0, 8);
  }
  if (typeof result?.content === "string") out.contentPreview = result.content.slice(0, 2000);
  if (typeof result?.stdout === "string") out.stdout = result.stdout.slice(0, 2000);
  if (typeof result?.stderr === "string" && result.stderr) out.stderr = result.stderr.slice(0, 1000);
  if (result?.echo != null) out.echo = result.echo;
  out.note = "结果已压缩，仅保留关键字段";
  return out;
}

export const RUN_CODE_NAME = "run_code";

export class ToolCompositionError extends Error {
  constructor(message) {
    super(message);
    this.name = "ToolCompositionError";
  }
}

export class ToolRegistryUnavailableError extends Error {
  constructor(message = "Tool registry is not available") {
    super(message);
    this.name = "ToolRegistryUnavailableError";
  }
}

function isPlainObject(value) {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function sameValue(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function validateValue(value, schema, path, errors) {
  if (!schema || typeof schema !== "object") return;

  if (Array.isArray(schema.enum) && !schema.enum.some((x) => sameValue(x, value))) {
    errors.push(`${path} 不在允许值内`);
    return;
  }

  const type = schema.type;
  if (type === "string" && typeof value !== "string") errors.push(`${path} 应为字符串`);
  if (type === "number" && (typeof value !== "number" || !Number.isFinite(value))) {
    errors.push(`${path} 应为数字`);
  }
  if (type === "integer" && !Number.isInteger(value)) errors.push(`${path} 应为整数`);
  if (type === "boolean" && typeof value !== "boolean") errors.push(`${path} 应为布尔值`);
  if (type === "array" && !Array.isArray(value)) errors.push(`${path} 应为数组`);
  if (type === "object" && !isPlainObject(value)) errors.push(`${path} 应为对象`);

  if (typeof value === "string") {
    if (schema.minLength != null && value.length < schema.minLength) errors.push(`${path} 过短`);
    if (schema.maxLength != null && value.length > schema.maxLength) errors.push(`${path} 过长`);
  }
  if (typeof value === "number") {
    if (schema.minimum != null && value < schema.minimum) errors.push(`${path} 小于最小值`);
    if (schema.maximum != null && value > schema.maximum) errors.push(`${path} 大于最大值`);
  }
  if (Array.isArray(value) && schema.items) {
    value.forEach((item, i) => validateValue(item, schema.items, `${path}[${i}]`, errors));
  }
  if (isPlainObject(value) && (type === "object" || schema.properties)) {
    for (const key of schema.required || []) {
      if (!(key in value)) errors.push(`${path}.${key} 为必填字段`);
    }
    const props = schema.properties || {};
    // 严格模式：additionalProperties=false 时拒绝未声明字段（默认宽松，兼容插件）
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value)) {
        if (!(key in props)) errors.push(`${path}.${key} 为未声明字段`);
      }
    }
    for (const [key, propSchema] of Object.entries(props)) {
      if (key in value) validateValue(value[key], propSchema, `${path}.${key}`, errors);
    }
  }
}

/** 轻量零依赖参数校验；覆盖当前工具 schema 使用的子集。 */
export function validateToolArgs(tool, args = {}) {
  const errors = [];
  const value = args == null ? {} : args;
  if (!isPlainObject(value)) {
    errors.push("工具参数必须是对象");
  } else {
    validateValue(value, tool?.parameters || { type: "object" }, "args", errors);
  }
  return { ok: errors.length === 0, errors };
}

export function defineTool(definition) {
  if (!definition || typeof definition !== "object") {
    throw new ToolCompositionError("Tool definition must be an object");
  }
  const name = String(definition.name || definition.function?.name || "").trim();
  if (!name) throw new ToolCompositionError("Tool definition requires a name");
  if (typeof definition.execute !== "function") {
    throw new ToolCompositionError(`Tool ${name} requires execute(args, ctx)`);
  }
  const parameters =
    definition.parameters ||
    definition.inputSchema ||
    definition.function?.parameters ||
    { type: "object", properties: {} };
  const description = definition.description || definition.function?.description || "";

  const tool = {
    ...definition,
    name,
    description,
    parameters,
    kind: definition.kind || "workspace",
    permission: definition.permission || "read",
    environment: definition.environment || "independent",
    timeoutMs: definition.timeoutMs ?? 0,
    guidance: definition.guidance || description,
    isConcurrencySafe:
      typeof definition.isConcurrencySafe === "function"
        ? definition.isConcurrencySafe
        : () => false,
    toOpenAI() {
      return {
        type: "function",
        function: {
          name: this.name,
          description: this.description,
          parameters: this.parameters,
        },
      };
    },
  };
  Object.defineProperty(tool, "__tinselTool", { value: true });
  return Object.freeze(tool);
}

function withTimeout(promise, timeoutMs, name) {
  if (!timeoutMs || timeoutMs <= 0) return Promise.resolve(promise);
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`工具 ${name} 执行超时（${timeoutMs}ms）`)),
      timeoutMs
    );
  });
  return Promise.race([Promise.resolve(promise), timeout]).finally(() => clearTimeout(timer));
}

const MAX_ERROR_CHARS = 300;
function errTextOf(err) {
  return String(err?.message || err || "未知错误").slice(0, MAX_ERROR_CHARS);
}

export class ToolRegistry {
  constructor(tools = []) {
    this._tools = new Map();
    for (const tool of tools) this.register(tool);
  }

  get size() {
    return this._tools.size;
  }

  has(name) {
    return this._tools.has(String(name));
  }

  get(name) {
    return this._tools.get(String(name));
  }

  getAll(scope) {
    const all = [...this._tools.values()];
    if (!scope) return all;
    if (typeof scope === "string") {
      return all.filter((t) => t.permission === scope || t.environment === scope);
    }
    return all.filter((t) =>
      Object.entries(scope).every(([key, value]) => value == null || t[key] === value)
    );
  }

  listOpenAI(scope) {
    return this.getAll(scope).map((tool) => tool.toOpenAI());
  }

  /** 注册工具并返回注销函数；重名注册会显式抛错，避免静默覆盖。 */
  register(toolDefinition) {
    const tool = toolDefinition?.__tinselTool ? toolDefinition : defineTool(toolDefinition);
    if (this._tools.has(tool.name)) {
      throw new ToolCompositionError(`Duplicate tool registration: ${tool.name}`);
    }
    this._tools.set(tool.name, tool);
    return () => {
      if (this._tools.get(tool.name) === tool) this._tools.delete(tool.name);
    };
  }

  /**
   * 原子组合另一个注册表或工具数组：先全量检查重名，再统一注册。
   * 返回注销函数，适合测试和模块卸载。
   */
  include(source) {
    let tools;
    if (Array.isArray(source)) tools = source;
    else if (source instanceof ToolRegistry) tools = source.getAll();
    else if (typeof source?.getAll === "function") tools = source.getAll();
    else if (Array.isArray(source?.tools)) tools = source.tools;
    else throw new ToolCompositionError("ToolRegistry.include requires a registry or tool array");

    const defined = tools.map((t) => (t?.__tinselTool ? t : defineTool(t)));
    const seen = new Set();
    for (const tool of defined) {
      if (seen.has(tool.name) || this._tools.has(tool.name)) {
        throw new ToolCompositionError(`Duplicate tool registration: ${tool.name}`);
      }
      seen.add(tool.name);
    }
    const disposers = defined.map((tool) => this.register(tool));
    return () => {
      for (let i = disposers.length - 1; i >= 0; i--) disposers[i]();
    };
  }

  /**
   * 执行工具并产出统一结果。
   * presentResult 可把业务结果投影为：模型结果 / 前端结果 / 额外 SSE 事件。
   * 结果统一经 normalizeToolResult 收敛为 { ok, error?, data? }；执行异常/超时不外抛。
   */
  async execute(name, args = {}, ctx = {}) {
    const tool = this.get(name);
    const started = Date.now();
    if (!tool) {
      return {
        tool: null,
        result: { ok: false, error: `未知工具 ${name}`, code: TOOL_ERROR_CODES.UNKNOWN_TOOL },
        presentation: {},
        durationMs: 0,
      };
    }

    const input = args == null ? {} : args;
    const validation = validateToolArgs(tool, input);
    if (!validation.ok) {
      return {
        tool,
        result: withErrorCode(name, {
          ok: false,
          error: `工具 ${name} 参数校验失败：${validation.errors.join("；")}`,
          errors: validation.errors,
        }),
        presentation: {},
        durationMs: 0,
      };
    }

    const maxAttempts = retryLimitOf(tool);
    let lastErr = null;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const raw = await withTimeout(
          tool.execute(input, { ...ctx, toolName: name, attempt }),
          tool.timeoutMs,
          name
        );
        const result = capResult(name, withErrorCode(name, normalizeToolResultForContract(raw)));
        if (result.ok !== false || attempt >= maxAttempts || !isRetryableCode(result.code, tool)) {
          let presentation = {};
          try {
            presentation = tool.presentResult?.(input, result) || {};
          } catch (err) {
            console.warn(`[ai] presentResult failed for ${name}:`, errTextOf(err));
          }
          return {
            tool,
            result: attempt > 1 ? { ...result, attempts: attempt } : result,
            presentation,
            durationMs: Date.now() - started,
            attempts: attempt,
          };
        }
        lastErr = new Error(result.error || "工具执行失败");
      } catch (err) {
        lastErr = err;
        const code = classifyToolError({ name, error: err });
        if (attempt >= maxAttempts || !isRetryableCode(code, tool)) {
          return {
            tool,
            result: withErrorCode(name, {
              ok: false,
              error: `工具 ${name} 执行失败：${errTextOf(err)}`,
              code,
              attempts: attempt,
            }),
            presentation: {},
            durationMs: Date.now() - started,
            error: err,
            attempts: attempt,
          };
        }
        console.warn(`[ai] tool ${name} retry ${attempt}/${maxAttempts} after ${code}:`, errTextOf(err));
      }
    }
    return {
      tool,
      result: withErrorCode(name, {
        ok: false,
        error: `工具 ${name} 执行失败：${errTextOf(lastErr)}`,
        attempts: maxAttempts,
      }),
      presentation: {},
      durationMs: Date.now() - started,
      attempts: maxAttempts,
    };
  }
}
