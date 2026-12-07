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

var pathBuilder = require('../../pathBuilder.js');
var svgPath = require('svgpath');
var draw = require('../../draw.js');
var editorSettings = require('../../../editor/editorSettings.js');

function _interopDefaultLegacy (e) { return e && typeof e === 'object' && 'default' in e ? e : { 'default': e }; }

var svgPath__default = /*#__PURE__*/_interopDefaultLegacy(svgPath);

class OpenAngleArrowRenderer {
  static preparePaths(start, arrowLength, arrowAngle) {
    const macroModeScale = editorSettings.provideEditorSettings().macroModeScale;
    const pathBuilder$1 = new pathBuilder.PathBuilder().addOpenArrowPathParts(start, arrowLength, draw.ARROW_HEAD_LENGHT * macroModeScale, draw.ARROW_HEAD_ATTR * macroModeScale);
    const transformedPath = svgPath__default["default"](pathBuilder$1.build()).rotate(arrowAngle, start.x, start.y).toString();
    return [{
      d: transformedPath,
      attrs: {}
    }];
  }
}

exports.OpenAngleArrowRenderer = OpenAngleArrowRenderer;
//# sourceMappingURL=OpenAngleArrowRenderer.js.map
