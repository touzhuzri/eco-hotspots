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

var reactDeviceDetect = require('react-device-detect');

const shortcutAliasMap = {
  Escape: 'Esc',
  Delete: 'Del',
  Mod: reactDeviceDetect.isMacOs ? '⌘' : 'Ctrl',
  Alt: reactDeviceDetect.isMacOs ? 'Option' : 'Alt'
};
function shortcutStr(shortcut) {
  if (!shortcut) {
    return '';
  }
  const shortcutKey = Array.isArray(shortcut) ? shortcut[0] : shortcut;
  return shortcutKey.replace(/(\b[a-z]\b$|Mod|Escape|Delete|Alt)/g, key => shortcutAliasMap[key] || key.toUpperCase());
}
const generateMenuShortcuts = obj => Object.keys(obj).reduce((acc, key) => {
  if (obj[key]?.shortcut) {
    const shortcut = obj[key].shortcut;
    const processedShortcut = shortcutStr(shortcut);
    acc[key] = processedShortcut;
  }
  return acc;
}, {});

exports.generateMenuShortcuts = generateMenuShortcuts;
exports.shortcutStr = shortcutStr;
//# sourceMappingURL=shortcutsUtil.js.map
