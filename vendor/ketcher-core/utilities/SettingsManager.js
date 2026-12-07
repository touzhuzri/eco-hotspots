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

var KetcherLogger = require('./KetcherLogger.js');

const KETCHER_SAVED_SETTINGS_KEY = 'ketcher_editor_saved_settings';
const KETCHER_SAVED_OPTIONS_KEY = 'ketcher-opts';
const DefaultEditorLineLength = {
  'sequence-layout-mode': 30,
  'snake-layout-mode': 0
};
const SetEditorLineLengthAction = 'SetEditorLineLength';
class SettingsManager {
  static disableCustomQueryValue;
  static persistMonomerLibraryUpdatesValue = true;
  static getSettings() {
    try {
      const settings = JSON.parse(localStorage.getItem(KETCHER_SAVED_SETTINGS_KEY) ?? '{}');
      delete settings.selectionTool;
      return settings;
    } catch (e) {
      KetcherLogger.KetcherLogger.error('settingsManager.ts::SettingsManager::getSettings', e);
      return {};
    }
  }
  static saveSettings(settings) {
    if (!settings) {
      return;
    }
    localStorage.setItem(KETCHER_SAVED_SETTINGS_KEY, JSON.stringify(settings));
  }
  static getOptions() {
    try {
      const optionsFromLocalStorage = JSON.parse(localStorage.getItem(KETCHER_SAVED_OPTIONS_KEY) ?? '{}');
      if (optionsFromLocalStorage.bondLength === 2.1 && optionsFromLocalStorage.bondLengthUnit === 'px') {
        optionsFromLocalStorage.bondLength = 40;
      }
      return optionsFromLocalStorage;
    } catch (e) {
      KetcherLogger.KetcherLogger.error('SettingsManager.ts::SettingsManager::getOptions', e);
      return {};
    }
  }
  static saveOptions(options) {
    if (!options) {
      return;
    }
    localStorage.setItem(KETCHER_SAVED_OPTIONS_KEY, JSON.stringify(options));
  }
  static getSelectionTool(mode) {
    const settings = this.getSettings();
    const key = mode === 'macro' ? 'selectionToolMacro' : 'selectionToolMicro';
    return settings[key];
  }
  static setSelectionTool(mode, selectionTool) {
    const settings = this.getSettings();
    const key = mode === 'macro' ? 'selectionToolMacro' : 'selectionToolMicro';
    this.saveSettings({
      ...settings,
      [key]: selectionTool
    });
  }
  static get editorLineLength() {
    const {
      editorLineLength
    } = this.getSettings();
    return {
      ...DefaultEditorLineLength,
      ...editorLineLength
    };
  }
  static set editorLineLength(newEditorLineLength) {
    const settings = this.getSettings();
    const previousEditorLineLength = settings.editorLineLength ?? DefaultEditorLineLength;
    const editorLineLength = {
      ...previousEditorLineLength,
      ...newEditorLineLength
    };
    window.dispatchEvent(new CustomEvent(SetEditorLineLengthAction, {
      detail: editorLineLength
    }));
    this.saveSettings({
      ...settings,
      editorLineLength
    });
  }
  static get disableCustomQuery() {
    return this.disableCustomQueryValue;
  }
  static set disableCustomQuery(disableCustomQuery) {
    this.disableCustomQueryValue = disableCustomQuery;
  }
  static get ignoreChiralFlag() {
    const {
      ignoreChiralFlag
    } = this.getOptions();
    return ignoreChiralFlag;
  }
  static set ignoreChiralFlag(ignoreChiralFlag) {
    const options = this.getOptions();
    this.saveOptions({
      ...options,
      ignoreChiralFlag
    });
  }
  static get monomerLibraryUpdates() {
    const {
      monomerLibraryUpdates
    } = this.getSettings();
    return monomerLibraryUpdates ?? [];
  }
  static set monomerLibraryUpdates(monomerLibraryUpdates) {
    const settings = this.getSettings();
    this.saveSettings({
      ...settings,
      monomerLibraryUpdates
    });
  }
  static addMonomerLibraryUpdate(newUpdate) {
    const updates = this.monomerLibraryUpdates;
    if (!updates.includes(newUpdate)) {
      updates.push(newUpdate);
      this.monomerLibraryUpdates = updates;
    }
  }
  static get persistMonomerLibraryUpdates() {
    return this.persistMonomerLibraryUpdatesValue;
  }
  static set persistMonomerLibraryUpdates(value) {
    this.persistMonomerLibraryUpdatesValue = value ?? true;
  }
}

exports.KETCHER_SAVED_OPTIONS_KEY = KETCHER_SAVED_OPTIONS_KEY;
exports.KETCHER_SAVED_SETTINGS_KEY = KETCHER_SAVED_SETTINGS_KEY;
exports.SetEditorLineLengthAction = SetEditorLineLengthAction;
exports.SettingsManager = SettingsManager;
//# sourceMappingURL=SettingsManager.js.map
