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
import { ARROW_HEAD_LENGHT, ARROW_HEAD_WIDTH, ARROW_HEAD_ATTR } from '../../draw.modern.js';
import { provideEditorSettings } from '../../../editor/editorSettings.modern.js';
import { toFixed } from '../../../../utilities/toFixed.modern.js';
import '../../../../utilities/runAsyncAction.modern.js';
import '../../../../utilities/KetcherLogger.modern.js';
import '../../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../../utilities/clipboardUtils.modern.js';

class EllipticalArcFilledBowArrowRenderer {
  static preparePaths(start, arrowLength, arrowAngle, height) {
    const macroModeScale = provideEditorSettings().macroModeScale;
    const arrowHeadLength = ARROW_HEAD_LENGHT * macroModeScale;
    const arrowHeadWidth = ARROW_HEAD_WIDTH * macroModeScale;
    const arrowHeadAttr = ARROW_HEAD_ATTR * macroModeScale;
    const direction = height >= 0 ? 1 : -1;
    const length = direction * arrowHeadLength;
    const width = direction * arrowHeadWidth;
    const attr = direction * arrowHeadAttr;
    const endX = start.x + arrowLength;
    const path = `M${toFixed(start.x)},${toFixed(start.y)}` + `A${arrowLength / 2},${height},${0},${0},${direction > 0 ? 1 : 0},${toFixed(endX)},${toFixed(start.y)}` + `L${toFixed(endX - width)},${toFixed(start.y - length)}` + `l${toFixed(width)},${toFixed(attr)}` + `l${toFixed(width)},${toFixed(-attr)}` + `l${toFixed(-width)},${length}`;
    const transformedPath = svgPath(path).rotate(arrowAngle, start.x, start.y).toString();
    return [{
      d: transformedPath,
      attrs: {}
    }];
  }
}

export { EllipticalArcFilledBowArrowRenderer };
//# sourceMappingURL=EllipticalArcFilledBowArrowRenderer.modern.js.map
