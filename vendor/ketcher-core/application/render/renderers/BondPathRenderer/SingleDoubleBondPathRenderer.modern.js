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
import { BondSpace, BondWidth, LinesOffset, BondDashArrayMap } from './constants.modern.js';
import { Vec2 } from '../../../../domain/entities/vec2.modern.js';
import { BondType } from '../../../../domain/entities/CoreBond.modern.js';

class SingleDoubleBondPathRenderer {
  static preparePaths(bondVectors) {
    const {
      startPosition,
      endPosition,
      firstHalfEdge
    } = bondVectors;
    let sectionsNumber = Vec2.dist(startPosition, endPosition) / Number((BondSpace + BondWidth).toFixed());
    if (!(sectionsNumber & 1)) {
      sectionsNumber += 1;
    }
    let path = '';
    let midLineStartPosition = startPosition;
    for (let i = 1; i <= sectionsNumber; ++i) {
      const midLineEndPosition = Vec2.lc2(startPosition, (sectionsNumber - i) / sectionsNumber, endPosition, i / sectionsNumber);
      if (i & 1) {
        path += `
          M${midLineStartPosition.x},${midLineStartPosition.y}
          L${midLineEndPosition.x},${midLineEndPosition.y}
        `;
      } else {
        const topLineStartPosition = midLineStartPosition.addScaled(firstHalfEdge.leftNormal, LinesOffset);
        const topLineEndPosition = midLineEndPosition.addScaled(firstHalfEdge.leftNormal, LinesOffset);
        const bottomLineStartPosition = midLineStartPosition.addScaled(firstHalfEdge.leftNormal, -LinesOffset);
        const bottomLineEndPosition = midLineEndPosition.addScaled(firstHalfEdge.leftNormal, -LinesOffset);
        path += `
          M${topLineStartPosition.x},${topLineStartPosition.y}
          L${topLineEndPosition.x},${topLineEndPosition.y}
          M${bottomLineStartPosition.x},${bottomLineStartPosition.y}
          L${bottomLineEndPosition.x},${bottomLineEndPosition.y}
        `;
      }
      midLineStartPosition = midLineEndPosition;
    }
    const svgPath = {
      d: path,
      attrs: {
        'stroke-dasharray': BondDashArrayMap[BondType.SingleDouble],
        'stroke-width': `${BondWidth}`
      }
    };
    return [svgPath];
  }
}

export { SingleDoubleBondPathRenderer as default };
//# sourceMappingURL=SingleDoubleBondPathRenderer.modern.js.map
