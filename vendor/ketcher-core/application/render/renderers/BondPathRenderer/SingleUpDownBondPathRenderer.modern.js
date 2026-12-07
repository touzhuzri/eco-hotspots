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
import { BondWidth, StereoBondWidth } from './constants.modern.js';

class SingleUpDownBondPathRenderer {
  static preparePaths(bondVectors) {
    const {
      startPosition,
      endPosition,
      firstHalfEdge
    } = bondVectors;
    let d = endPosition.sub(startPosition);
    const len = d.length();
    d = d.normalized();
    const interval = 0.6 * BondWidth;
    const linesNumber = Math.max(Math.floor((len - BondWidth) / (BondWidth + interval)), 0) + 2;
    const step = len / (linesNumber - 0.5);
    const bsp = 0.7 * StereoBondWidth;
    let path = `M${startPosition.x},${startPosition.y}`;
    let sectionStartPosition;
    for (let i = 0; i < linesNumber; ++i) {
      sectionStartPosition = startPosition.addScaled(d, step * (i + 0.5)).addScaled(firstHalfEdge.leftNormal, (i & 1 ? -1 : +1) * bsp * (i + 0.5) / (linesNumber - 0.5));
      path += `L${sectionStartPosition.x},${sectionStartPosition.y}`;
    }
    const svgPath = {
      d: path,
      attrs: {
        fill: 'none',
        'stroke-width': `${BondWidth}`
      }
    };
    return [svgPath];
  }
}

export { SingleUpDownBondPathRenderer as default };
//# sourceMappingURL=SingleUpDownBondPathRenderer.modern.js.map
