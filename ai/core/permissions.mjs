/**
 * 权限预设（DSH permission presets 的服务端适配）
 *
 * 工具按 permission 分级：
 *   read     只读：列文件/读文件/记忆读/todo 读
 *   write    写入工作区：写文件/编辑/todo 记账/memory 写（会话级）
 *   run      代码执行：run_code 沙箱子进程
 *   external 外部访问：预留给后续联网等外部工具
 *
 * 预设：
 *   standard  只读 + 写入 + 执行，禁 external（默认，适合本机工作区）
 *   local-only 仅只读 + 写入，禁执行与 external
 *   locked    仅只读
 * 可用启动环境变量 AI_PERMISSION_PRESET 覆盖。
 */

export const PERMISSION_PRESETS = Object.freeze({
  standard: Object.freeze({
    name: "standard",
    description: "标准模式：允许只读、写入与代码执行（工作区内）；禁止外部访问工具。",
    allow: (tool) => tool.permission !== "external",
  }),
  "local-only": Object.freeze({
    name: "local-only",
    description: "本地模式：禁用代码执行与联网工具，其余工具可执行。",
    allow: (tool) => tool.permission !== "external" && tool.permission !== "run",
  }),
  locked: Object.freeze({
    name: "locked",
    description: "锁定模式：仅只读工具可执行。",
    allow: (tool) => tool.permission === "read",
  }),
});

export function normalizePermissionPreset(value, fallback = "standard") {
  const name = String(value || "").trim();
  return PERMISSION_PRESETS[name] ? name : fallback;
}

export class PermissionPolicy {
  constructor(preset = "standard") {
    this.setPreset(preset);
  }

  setPreset(preset) {
    this._preset = normalizePermissionPreset(preset);
    return this._preset;
  }

  get preset() {
    return this._preset;
  }

  evaluate(tool) {
    if (!tool) return { allowed: false, preset: this._preset, reason: "未知工具" };
    const allowed = PERMISSION_PRESETS[this._preset].allow(tool);
    return {
      allowed,
      preset: this._preset,
      reason: allowed
        ? undefined
        : `当前权限预设 ${this._preset} 不允许执行 ${tool.permission} 类工具 ${tool.name}`,
    };
  }
}
