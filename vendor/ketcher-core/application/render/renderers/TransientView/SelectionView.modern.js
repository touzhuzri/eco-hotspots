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
import { SELECTION_OUTLINE_COLOR } from '../constants.modern.js';
import { line, curveLinearClosed } from 'd3';

class SelectionView {
  static show(transientLayer, params) {
    if (params.type === 'rectangle') {
      const {
        start: [x, y],
        width,
        height
      } = params;
      transientLayer.append('rect').attr('x', x).attr('y', y).attr('width', width).attr('height', height).attr('fill', 'none').attr('stroke', SELECTION_OUTLINE_COLOR).attr('style', 'pointer-events: none');
      return;
    }
    if (params.type === 'lasso') {
      const line$1 = line().x(d => d[0]).y(d => d[1]).curve(curveLinearClosed);
      transientLayer.append('path').datum(params.path).attr('d', line$1).attr('fill', 'none').attr('stroke', SELECTION_OUTLINE_COLOR).attr('style', 'pointer-events: none');
    }
  }
  static viewName = 'SelectionView';
}

export { SelectionView };
//# sourceMappingURL=SelectionView.modern.js.map
