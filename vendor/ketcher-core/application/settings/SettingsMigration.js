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
'use strict';

Object.defineProperty(exports, '__esModule', { value: true });

require('../../utilities/runAsyncAction.js');
var KetcherLogger = require('../../utilities/KetcherLogger.js');
require('../../utilities/keynorm.js');
require('react-device-detect');
require('../../utilities/clipboardUtils.js');

class SettingsMigration {
  static migrate(stored) {
    if (!stored || typeof stored !== 'object') {
      return {};
    }
    const storedRecord = stored;
    if (this.isFlatFormat(storedRecord)) {
      return storedRecord;
    }
    return this.migrateFromNamespacedFormat(storedRecord);
  }
  static isFlatFormat(stored) {
    const flatKeys = ['resetToSelect', 'rotationStep', 'atomColoring', 'bondLength'];
    const categoryKeys = ['editor', 'render', 'server', 'debug', 'miew', 'macromolecules'];
    const hasFlatKeys = flatKeys.some(key => key in stored);
    const hasCategoryKeys = categoryKeys.some(key => key in stored);
    return hasFlatKeys && !hasCategoryKeys;
  }
  static migrateFromNamespacedFormat(old) {
    const flat = {};
    if (old.editor && typeof old.editor === 'object') {
      Object.assign(flat, old.editor);
    }
    if (old.render && typeof old.render === 'object') {
      Object.assign(flat, old.render);
    }
    if (old.server && typeof old.server === 'object') {
      Object.assign(flat, old.server);
    }
    if (old.debug && typeof old.debug === 'object') {
      Object.assign(flat, old.debug);
    }
    if (old.miew && typeof old.miew === 'object') {
      Object.assign(flat, old.miew);
    }
    if (old.macromolecules && typeof old.macromolecules === 'object') {
      Object.assign(flat, old.macromolecules);
    }
    return flat;
  }
  static loadFromLegacyStorage() {
    const keys = ['ketcher-opts', 'ketcher_editor_saved_settings'];
    for (const key of keys) {
      try {
        if (typeof localStorage === 'undefined') {
          continue;
        }
        const item = localStorage.getItem(key);
        if (item) {
          const parsed = JSON.parse(item);
          return this.migrate(parsed);
        }
      } catch (error) {
        KetcherLogger.KetcherLogger.warn(`Failed to load from legacy key ${key}:`, error);
      }
    }
    return null;
  }
}

exports.SettingsMigration = SettingsMigration;
//# sourceMappingURL=SettingsMigration.js.map
