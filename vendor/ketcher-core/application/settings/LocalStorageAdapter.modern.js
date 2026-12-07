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
import '../../utilities/runAsyncAction.modern.js';
import { KetcherLogger } from '../../utilities/KetcherLogger.modern.js';
import '../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../utilities/clipboardUtils.modern.js';

class LocalStorageAdapter {
  async load(key) {
    if (!this.isAvailable()) {
      KetcherLogger.warn('localStorage is not available');
      return null;
    }
    try {
      const item = localStorage.getItem(key);
      if (!item) {
        return null;
      }
      return JSON.parse(item);
    } catch (error) {
      KetcherLogger.error(`Failed to load settings from localStorage (key: ${key}):`, error);
      return null;
    }
  }
  async save(key, settings) {
    if (!this.isAvailable()) {
      throw new Error('localStorage is not available');
    }
    try {
      const json = JSON.stringify(settings);
      localStorage.setItem(key, json);
    } catch (error) {
      KetcherLogger.error(`Failed to save settings to localStorage (key: ${key}):`, error);
      throw error;
    }
  }
  async clear(key) {
    if (!this.isAvailable()) {
      return;
    }
    try {
      localStorage.removeItem(key);
    } catch (error) {
      KetcherLogger.error(`Failed to clear settings from localStorage (key: ${key}):`, error);
    }
  }
  isAvailable() {
    try {
      const test = '__storage_test__';
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
      return true;
    } catch {
      return false;
    }
  }
}

export { LocalStorageAdapter };
//# sourceMappingURL=LocalStorageAdapter.modern.js.map
