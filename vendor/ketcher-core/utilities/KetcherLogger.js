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

exports.LogLevel = void 0;
(function (LogLevel) {
  LogLevel[LogLevel["ERROR"] = 0] = "ERROR";
  LogLevel[LogLevel["WARN"] = 1] = "WARN";
  LogLevel[LogLevel["INFO"] = 2] = "INFO";
  LogLevel[LogLevel["LOG"] = 3] = "LOG";
})(exports.LogLevel || (exports.LogLevel = {}));
class KetcherLogger {
  static get settings() {
    if (typeof window === 'undefined') {
      return {};
    }
    return window.logging ?? {};
  }
  static set settings(newSettings) {
    for (const [settingName, settingValue] of Object.entries(newSettings)) {
      this.settings[settingName] = settingValue;
    }
  }
  static log(...messages) {
    if (!this.isMinimumLogLevel(exports.LogLevel.LOG)) {
      return;
    }
    const {
      showTrace
    } = this.settings;
    if (showTrace) {
      window.console.trace(messages);
    } else {
      window.console.log(messages);
    }
  }
  static info(...messages) {
    if (!this.isMinimumLogLevel(exports.LogLevel.INFO)) {
      return;
    }
    const {
      showTrace
    } = this.settings;
    if (showTrace) {
      window.console.trace(messages);
    } else {
      window.console.info(messages);
    }
  }
  static warn(...warnings) {
    if (!this.isMinimumLogLevel(exports.LogLevel.WARN)) {
      return;
    }
    window.console.warn(warnings);
  }
  static error(...errors) {
    if (!this.isMinimumLogLevel(exports.LogLevel.ERROR)) {
      return;
    }
    window.console.error(errors);
  }
  static isMinimumLogLevel(minimumLevel) {
    const {
      enabled,
      level
    } = this.settings;
    if (!enabled || level == null) {
      return false;
    }
    return level >= minimumLevel;
  }
}

exports.KetcherLogger = KetcherLogger;
//# sourceMappingURL=KetcherLogger.js.map
