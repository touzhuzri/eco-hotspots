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
import { BondWidth } from './constants.modern.js';

class DoubleCisTransBondPathRenderer {
  static preparePaths(bondVectors) {
    const {
      startPosition,
      endPosition,
      firstHalfEdge
    } = bondVectors;
    const normal = firstHalfEdge.leftNormal;
    const firstLineStart = startPosition.addScaled(normal, BondWidth);
    const firstLineEnd = endPosition.addScaled(normal, -BondWidth);
    const secondLineStart = startPosition.addScaled(normal, -BondWidth);
    const secondLineEnd = endPosition.addScaled(normal, BondWidth);
    const svgPath = {
      d: `
          M${firstLineStart.x},${firstLineStart.y}
          L${firstLineEnd.x},${firstLineEnd.y}
          M${secondLineStart.x},${secondLineStart.y}
          L${secondLineEnd.x},${secondLineEnd.y}
        `,
      attrs: {
        'stroke-width': `${BondWidth}`
      }
    };
    return [svgPath];
  }
}

export { DoubleCisTransBondPathRenderer as default };
//# sourceMappingURL=DoubleCisTransBondPathRenderer.modern.js.map
