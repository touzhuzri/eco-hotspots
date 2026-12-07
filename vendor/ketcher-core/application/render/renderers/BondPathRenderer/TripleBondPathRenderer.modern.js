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
import { BondSpace, BondWidth } from './constants.modern.js';

class TripleBondPathRenderer {
  static preparePaths(bondVectors) {
    const {
      startPosition,
      endPosition,
      firstHalfEdge
    } = bondVectors;
    const topLineStartPosition = startPosition.addScaled(firstHalfEdge.leftNormal, BondSpace);
    const topLineEndPosition = endPosition.addScaled(firstHalfEdge.leftNormal, BondSpace);
    const bottomLineStartPosition = startPosition.addScaled(firstHalfEdge.leftNormal, -BondSpace);
    const bottomLineEndPosition = endPosition.addScaled(firstHalfEdge.leftNormal, -BondSpace);
    const svgPath = {
      d: `
          M${topLineStartPosition.x},${topLineStartPosition.y}
          L${topLineEndPosition.x},${topLineEndPosition.y}
          M${startPosition.x},${startPosition.y}
          L${endPosition.x},${endPosition.y}
          M${bottomLineStartPosition.x},${bottomLineStartPosition.y}
          L${bottomLineEndPosition.x},${bottomLineEndPosition.y}
        `,
      attrs: {
        'stroke-width': `${BondWidth}`
      }
    };
    return [svgPath];
  }
}

export { TripleBondPathRenderer as default };
//# sourceMappingURL=TripleBondPathRenderer.modern.js.map
