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

var constants = require('./constants.js');

class DoubleCisTransBondPathRenderer {
  static preparePaths(bondVectors) {
    const {
      startPosition,
      endPosition,
      firstHalfEdge
    } = bondVectors;
    const normal = firstHalfEdge.leftNormal;
    const firstLineStart = startPosition.addScaled(normal, constants.BondWidth);
    const firstLineEnd = endPosition.addScaled(normal, -constants.BondWidth);
    const secondLineStart = startPosition.addScaled(normal, -constants.BondWidth);
    const secondLineEnd = endPosition.addScaled(normal, constants.BondWidth);
    const svgPath = {
      d: `
          M${firstLineStart.x},${firstLineStart.y}
          L${firstLineEnd.x},${firstLineEnd.y}
          M${secondLineStart.x},${secondLineStart.y}
          L${secondLineEnd.x},${secondLineEnd.y}
        `,
      attrs: {
        'stroke-width': `${constants.BondWidth}`
      }
    };
    return [svgPath];
  }
}

exports["default"] = DoubleCisTransBondPathRenderer;
//# sourceMappingURL=DoubleCisTransBondPathRenderer.js.map
