import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export const PRESETS = Object.freeze({
  glm: Object.freeze({
    baseURL: "https://open.bigmodel.cn/api/paas/v4",
    model: "glm-4.6",
  }),
  deepseek: Object.freeze({
    baseURL: "https://api.deepseek.com/v1",
    model: "deepseek-chat",
  }),
  mimo: Object.freeze({
    baseURL: "https://api.xiaomimimo.com/v1",
    model: "mimo-v2-flash",
  }),
  custom: Object.freeze({ baseURL: "", model: "" }),
});

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (_) {
    return null;
  }
}

/**
 * 服务端配置存储。
 * API Key 只存在于进程与 .run/ai-config.json，公开接口永远只返回 hasKey。
 */
export class ConfigStore {
  constructor({ root, env = process.env } = {}) {
    if (!root) throw new Error("ConfigStore requires root");
    this.root = root;
    this.env = env;
    this.file = join(root, ".run", "ai-config.json");
    this._config = this._load();
  }

  _load() {
    const file = readJson(this.file) || {};
    const env = this.env;
    const provider = file.provider || env.AI_PROVIDER || "glm";
    const preset = PRESETS[provider] || PRESETS.custom;
    return {
      provider,
      baseURL: file.baseURL || env.AI_BASE_URL || preset.baseURL,
      model: file.model || env.AI_MODEL || preset.model,
      apiKey: file.apiKey || env.AI_API_KEY || "",
      visionBaseURL: file.visionBaseURL || env.AI_VISION_BASE_URL || "",
      visionModel: file.visionModel || env.AI_VISION_MODEL || "",
      visionApiKey: file.visionApiKey || env.AI_VISION_API_KEY || "",
    };
  }

  get() {
    return this._config;
  }

  get provider() {
    return this._config.provider;
  }

  get model() {
    return this._config.model;
  }

  get baseURL() {
    return this._config.baseURL;
  }

  get apiKey() {
    return this._config.apiKey;
  }

  visionConfig() {
    const config = this._config;
    const env = this.env;
    const separate = !!(
      config.visionBaseURL ||
      config.visionModel ||
      env.AI_VISION_BASE_URL ||
      env.AI_VISION_MODEL
    );
    return {
      baseURL: config.visionBaseURL || env.AI_VISION_BASE_URL || config.baseURL,
      model: config.visionModel || env.AI_VISION_MODEL || config.model,
      apiKey:
        config.visionApiKey ||
        env.AI_VISION_API_KEY ||
        (separate ? env.AI_API_KEY : "") ||
        config.apiKey,
    };
  }

  visionReady() {
    const config = this._config;
    const explicit = config.visionModel || this.env.AI_VISION_MODEL || "";
    if (explicit) return !!this.visionConfig().apiKey;
    return (
      /(?:vl|vision|4v|4o|omni)/i.test(String(config.model || "")) &&
      !!config.apiKey
    );
  }

  publicConfig() {
    const config = this._config;
    return {
      provider: config.provider,
      baseURL: config.baseURL,
      model: config.model,
      hasKey: !!config.apiKey,
      ready: !!(config.apiKey && config.baseURL && config.model),
      presets: PRESETS,
      visionBaseURL: config.visionBaseURL || "",
      visionModel: config.visionModel || "",
      hasVisionKey: !!config.visionApiKey,
      visionReady: this.visionReady(),
    };
  }

  saveConfig(patch = {}) {
    const next = { ...this._config };
    if (patch.provider && PRESETS[patch.provider]) {
      next.provider = patch.provider;
      next.baseURL = patch.baseURL || PRESETS[patch.provider].baseURL;
      next.model = patch.model || PRESETS[patch.provider].model;
    } else {
      if (patch.baseURL != null) next.baseURL = String(patch.baseURL);
      if (patch.model != null) next.model = String(patch.model);
    }
    if (typeof patch.apiKey === "string" && patch.apiKey.trim()) {
      next.apiKey = patch.apiKey.trim();
    }
    if (patch.clearKey) next.apiKey = "";
    if (patch.visionBaseURL != null) {
      next.visionBaseURL = String(patch.visionBaseURL).trim();
    }
    if (patch.visionModel != null) {
      next.visionModel = String(patch.visionModel).trim();
    }
    if (typeof patch.visionApiKey === "string" && patch.visionApiKey.trim()) {
      next.visionApiKey = patch.visionApiKey.trim();
    }
    if (patch.clearVisionKey) next.visionApiKey = "";

    this._config = next;
    try {
      mkdirSync(dirname(this.file), { recursive: true });
      writeFileSync(this.file, JSON.stringify(next, null, 2), { mode: 0o600 });
    } catch (err) {
      console.error("[ai] save config failed:", err.message);
    }
    return this.publicConfig();
  }
}

export function clampMaxTokens(value) {
  const n = Number(value ?? 2048);
  return Number.isFinite(n) ? Math.max(1, Math.min(98304, Math.round(n))) : 2048;
}

export function configFileExists(root) {
  return existsSync(join(root, ".run", "ai-config.json"));
}
