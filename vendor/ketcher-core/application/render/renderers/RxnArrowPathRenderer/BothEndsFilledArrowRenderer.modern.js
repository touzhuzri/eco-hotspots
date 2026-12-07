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
import { ARROW_HEAD_LENGHT, ARROW_HEAD_WIDTH } from '../../draw.modern.js';
import { provideEditorSettings } from '../../../editor/editorSettings.modern.js';
import { toFixed } from '../../../../utilities/toFixed.modern.js';
import '../../../../utilities/runAsyncAction.modern.js';
import '../../../../utilities/KetcherLogger.modern.js';
import '../../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../../utilities/clipboardUtils.modern.js';

class BothEndsFilledArrowRenderer {
  static preparePaths(start, arrowLength, arrowAngle) {
    const macroModeScale = provideEditorSettings().macroModeScale;
    const arrowHeadLength = ARROW_HEAD_LENGHT * macroModeScale;
    const arrowHeadWidth = ARROW_HEAD_WIDTH * macroModeScale;
    const endX = start.x + arrowLength;
    const path = `M${toFixed(start.x)},${toFixed(start.y)}` + `L${toFixed(endX)},${toFixed(start.y)}` + `L${toFixed(endX - arrowHeadLength)},${toFixed(start.y + arrowHeadWidth)}` + `L${toFixed(endX - arrowHeadLength)},${toFixed(start.y - arrowHeadWidth)}` + `L${toFixed(endX)},${toFixed(start.y)}` + `M${toFixed(start.x)},${toFixed(start.y)}` + `L${toFixed(start.x + arrowHeadLength)},${toFixed(start.y - arrowHeadWidth)}` + `L${toFixed(start.x + arrowHeadLength)},${toFixed(start.y + arrowHeadWidth)}` + `L${toFixed(start.x)},${toFixed(start.y)}`;
    const transformedPath = svgPath(path).rotate(arrowAngle, start.x, start.y).toString();
    return [{
      d: transformedPath,
      attrs: {
        fill: '#000'
      }
    }];
  }
}

export { BothEndsFilledArrowRenderer };
//# sourceMappingURL=BothEndsFilledArrowRenderer.modern.js.map
