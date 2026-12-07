/****************************************************************************
 * Copyright 2021 EPAM Systems
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *    http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 ***************************************************************************/
import { EventEmitter } from 'events';
import { SettingsValidationError } from './types.modern.js';
import { PRESETS, getDefaultSettings } from './schema.modern.js';
import { LocalStorageAdapter } from './LocalStorageAdapter.modern.js';
import { SchemaValidator } from './SchemaValidator.modern.js';
import { SettingsMigration } from './SettingsMigration.modern.js';
import '../../utilities/runAsyncAction.modern.js';
import { KetcherLogger } from '../../utilities/KetcherLogger.modern.js';
import '../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../utilities/clipboardUtils.modern.js';

const DEFAULT_STORAGE_KEY = 'ketcher-opts';
class SettingsService {
  static instance = null;
  settings;
  storage;
  validator;
  emitter;
  storageKey;
  autoSave;
  initialized = false;
  static async getInstance(options = {}) {
    if (!SettingsService.instance) {
      SettingsService.instance = new SettingsService(options);
      await SettingsService.instance.init();
    }
    return SettingsService.instance;
  }
  static resetInstance() {
    SettingsService.instance = null;
  }
  constructor(options = {}) {
    this.storage = options.storage || new LocalStorageAdapter();
    this.validator = options.validator || new SchemaValidator();
    this.storageKey = options.storageKey || DEFAULT_STORAGE_KEY;
    this.autoSave = options.autoSave ?? true;
    this.emitter = new EventEmitter();
    this.settings = this.mergeWithDefaults(options.defaults || {});
  }
  async init() {
    if (this.initialized) {
      return;
    }
    try {
      const stored = await this.storage.load(this.storageKey);
      if (stored) {
        const migrated = SettingsMigration.migrate(stored);
        const merged = this.mergeWithDefaults(migrated);
        const validation = this.validator.validate(merged);
        if (!validation.valid) {
          KetcherLogger.warn('Invalid settings in storage, using defaults', validation.errors);
        } else {
          this.settings = merged;
        }
      }
      if (this.autoSave) {
        await this.storage.save(this.storageKey, this.settings);
      }
      this.initialized = true;
    } catch (error) {
      KetcherLogger.error('[SettingsService] Failed to initialize settings:', error);
      this.initialized = true;
    }
  }
  getSettings() {
    this.assertInitialized();
    return this.freeze(this.settings);
  }
  async updateSettings(partial) {
    this.assertInitialized();
    const validation = this.validator.validatePartial(partial);
    if (!validation.valid) {
      throw new SettingsValidationError(validation.errors || []);
    }
    const updated = this.deepMerge(this.settings, partial);
    const fullValidation = this.validator.validate(updated);
    if (!fullValidation.valid) {
      throw new SettingsValidationError(fullValidation.errors || []);
    }
    this.settings = updated;
    if (this.autoSave) {
      try {
        await this.storage.save(this.storageKey, this.settings);
      } catch (error) {
        KetcherLogger.error('[SettingsService] Failed to persist settings:', error);
      }
    }
    this.emitter.emit('settings:changed', this.freeze(this.settings));
    return this.getSettings();
  }
  async resetToDefaults() {
    this.assertInitialized();
    const defaults = getDefaultSettings();
    return this.updateSettings(defaults);
  }
  async loadPreset(name) {
    this.assertInitialized();
    const preset = PRESETS[name];
    if (!preset) {
      throw new Error(`Unknown preset: ${name}`);
    }
    return this.updateSettings(preset);
  }
  getAvailablePresets() {
    return Object.keys(PRESETS);
  }
  validateSettings(settings) {
    return this.validator.validate(settings);
  }
  exportSettings() {
    this.assertInitialized();
    return JSON.stringify(this.settings, null, 2);
  }
  async importSettings(json) {
    this.assertInitialized();
    try {
      const parsed = JSON.parse(json);
      return this.updateSettings(parsed);
    } catch (error) {
      throw new Error(`Failed to import settings: ${error.message}`, {
        cause: error
      });
    }
  }
  subscribe(listener) {
    this.emitter.on('settings:changed', listener);
    return () => {
      this.emitter.off('settings:changed', listener);
    };
  }
  getSchema() {
    return PRESETS;
  }
  deepMerge(target, source) {
    if (!source || typeof source !== 'object') {
      return target;
    }
    const result = {
      ...target
    };
    for (const key in source) {
      if (Object.hasOwn(source, key)) {
        const sourceValue = source[key];
        const targetValue = result[key];
        if (sourceValue === undefined) {
          continue;
        }
        if (sourceValue && typeof sourceValue === 'object' && !Array.isArray(sourceValue) && targetValue && typeof targetValue === 'object' && !Array.isArray(targetValue)) {
          result[key] = this.deepMerge(targetValue, sourceValue);
        } else {
          result[key] = sourceValue;
        }
      }
    }
    return result;
  }
  mergeWithDefaults(partial) {
    const defaults = getDefaultSettings();
    return this.deepMerge(defaults, partial);
  }
  freeze(obj) {
    return JSON.parse(JSON.stringify(obj));
  }
  assertInitialized() {
    if (!this.initialized) {
      throw new Error('SettingsService not initialized. Call init() first.');
    }
  }
}

export { SettingsService };
//# sourceMappingURL=SettingsService.modern.js.map
