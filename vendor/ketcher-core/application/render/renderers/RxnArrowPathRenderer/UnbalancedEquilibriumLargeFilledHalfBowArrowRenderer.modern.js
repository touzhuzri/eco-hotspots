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
import svgPath from 'svgpath';
import { ARROW_HEAD_LENGHT, ARROW_HEAD_ATTR, ARROW_OFFSET, ARROW_UNBALANCED_OFFSET, ARROW_HEAD_WIDTH } from '../../draw.modern.js';
import { provideEditorSettings } from '../../../editor/editorSettings.modern.js';
import { toFixed } from '../../../../utilities/toFixed.modern.js';
import '../../../../utilities/runAsyncAction.modern.js';
import '../../../../utilities/KetcherLogger.modern.js';
import '../../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../../utilities/clipboardUtils.modern.js';

class UnbalancedEquilibriumLargeFilledHalfBowArrowRenderer {
  static preparePaths(start, arrowLength, arrowAngle) {
    const macroModeScale = provideEditorSettings().macroModeScale;
    const arrowHeadLength = ARROW_HEAD_LENGHT * macroModeScale;
    const arrowHeadAttr = ARROW_HEAD_ATTR * macroModeScale;
    const arrowHeadWidthNormal = ARROW_HEAD_WIDTH * macroModeScale;
    const arrowOffset = ARROW_OFFSET * macroModeScale;
    const unbalanceVal = ARROW_UNBALANCED_OFFSET * macroModeScale;
    const arrowHeadWidth = arrowHeadWidthNormal * 1.5;
    const endX = start.x + arrowLength;
    const pathParts = [];
    pathParts.push(`M${toFixed(start.x)},${toFixed(start.y - arrowOffset)}` + `L${toFixed(endX)},${toFixed(start.y - arrowOffset)}` + `L${toFixed(endX - arrowHeadLength)},${toFixed(start.y - arrowHeadWidth - arrowOffset)}` + `L${toFixed(endX - arrowHeadLength + arrowHeadAttr)},${toFixed(start.y - arrowOffset)}Z`);
    pathParts.push(`M${toFixed(start.x + unbalanceVal)},${toFixed(start.y + arrowOffset)}` + `L${toFixed(endX - unbalanceVal)},${toFixed(start.y + arrowOffset)}` + `M${toFixed(start.x + unbalanceVal)},${toFixed(start.y + arrowOffset)}` + `L${toFixed(start.x + arrowHeadLength + unbalanceVal)},${toFixed(start.y + arrowHeadWidth + arrowOffset)}` + `L${toFixed(start.x + arrowHeadLength - arrowHeadAttr + unbalanceVal)},${start.y + arrowOffset}Z`);
    const transformedPath = svgPath(pathParts.join('')).rotate(arrowAngle, start.x, start.y).toString();
    return [{
      d: transformedPath,
      attrs: {
        fill: '#000'
      }
    }];
  }
}

export { UnbalancedEquilibriumLargeFilledHalfBowArrowRenderer };
//# sourceMappingURL=UnbalancedEquilibriumLargeFilledHalfBowArrowRenderer.modern.js.map
