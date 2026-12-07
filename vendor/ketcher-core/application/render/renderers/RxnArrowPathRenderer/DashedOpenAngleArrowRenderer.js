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

var svgPath = require('svgpath');
var draw = require('../../draw.js');
var editorSettings = require('../../../editor/editorSettings.js');
var toFixed = require('../../../../utilities/toFixed.js');
require('../../../../utilities/runAsyncAction.js');
require('../../../../utilities/KetcherLogger.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');

function _interopDefaultLegacy (e) { return e && typeof e === 'object' && 'default' in e ? e : { 'default': e }; }

var svgPath__default = /*#__PURE__*/_interopDefaultLegacy(svgPath);

class DashedOpenAngleArrowRenderer {
  static preparePaths(start, arrowLength, arrowAngle) {
    const macroModeScale = editorSettings.provideEditorSettings().macroModeScale;
    const arrowHeadLength = draw.ARROW_HEAD_LENGHT * macroModeScale;
    const arrowHeadWidth = draw.ARROW_HEAD_WIDTH * macroModeScale;
    const endX = start.x + arrowLength;
    const dashInterval = draw.ARROW_DASH_INTERVAL * macroModeScale;
    const pathParts = [];
    for (let i = 0; i < arrowLength / dashInterval; i++) {
      if (i % 2) {
        pathParts.push(`L${toFixed.toFixed(start.x + i * dashInterval)},${toFixed.toFixed(start.y)}`);
      } else {
        pathParts.push(`M${toFixed.toFixed(start.x + i * dashInterval)},${toFixed.toFixed(start.y)}`);
      }
    }
    pathParts.push(`M${toFixed.toFixed(endX)},${toFixed.toFixed(start.y)}` + `L${toFixed.toFixed(endX - arrowHeadLength)},${toFixed.toFixed(start.y + arrowHeadWidth)}` + `M${toFixed.toFixed(endX)},${toFixed.toFixed(start.y)}` + `L${toFixed.toFixed(endX - arrowHeadLength)},${toFixed.toFixed(start.y - arrowHeadWidth)}`);
    const transformedPath = svgPath__default["default"](pathParts.join('')).rotate(arrowAngle, start.x, start.y).toString();
    return [{
      d: transformedPath,
      attrs: {
        fill: '#000'
      }
    }];
  }
}

exports.DashedOpenAngleArrowRenderer = DashedOpenAngleArrowRenderer;
//# sourceMappingURL=DashedOpenAngleArrowRenderer.js.map
