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

var editorSingleton = require('../../../editor/editorSingleton.js');
var FlexModePolymerBondRenderer = require('./FlexModePolymerBondRenderer.js');
var SnakeModePolymerBondRenderer = require('./SnakeModePolymerBondRenderer.js');
var HydrogenBond = require('../../../../domain/entities/HydrogenBond.js');

exports.LayoutMode = void 0;
(function (LayoutMode) {
  LayoutMode["Flex"] = "Flex";
  LayoutMode["Snake"] = "Snake";
})(exports.LayoutMode || (exports.LayoutMode = {}));
const polymerBondRendererMap = new Map([[exports.LayoutMode.Flex, FlexModePolymerBondRenderer.FlexModePolymerBondRenderer], [exports.LayoutMode.Snake, SnakeModePolymerBondRenderer.SnakeModePolymerBondRenderer]]);
class PolymerBondRendererFactory {
  static createInstance(polymerBond) {
    const mode = checkIfIsSnakeMode() ? exports.LayoutMode.Snake : exports.LayoutMode.Flex;
    return polymerBond instanceof HydrogenBond.HydrogenBond ? new SnakeModePolymerBondRenderer.SnakeModePolymerBondRenderer(polymerBond) : PolymerBondRendererFactory.createInstanceByMode(mode, polymerBond);
  }
  static createInstanceByMode(mode, polymerBond) {
    const RendererClass = polymerBondRendererMap.get(mode);
    if (!RendererClass) {
      throw new Error(`PolymerBondRenderer for the layout mode “${mode}” not found.`);
    }
    return new RendererClass(polymerBond);
  }
}
function checkIfIsSnakeMode() {
  const editor = editorSingleton.provideEditorInstance();
  return editor?.mode.modeName === 'snake-layout-mode';
}

exports.PolymerBondRendererFactory = PolymerBondRendererFactory;
//# sourceMappingURL=PolymerBondRendererFactory.js.map
