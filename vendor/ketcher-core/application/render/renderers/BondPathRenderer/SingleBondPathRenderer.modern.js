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
import { BondWidth, BondDashArrayMap } from './constants.modern.js';
import { BondType } from '../../../../domain/entities/CoreBond.modern.js';

class SingleBondPathRenderer {
  static preparePaths(bondVectors, type) {
    const {
      startPosition,
      endPosition
    } = bondVectors;
    const strokeDasharray = type === undefined ? 'none' : BondDashArrayMap[type];
    const svgPath = {
      d: `
          M${startPosition.x},${startPosition.y}
          L${endPosition.x},${endPosition.y}
        `,
      attrs: {
        'marker-end': type === BondType.Dative ? 'url(#arrow-marker)' : 'none',
        'stroke-dasharray': strokeDasharray,
        'stroke-width': `${BondWidth}`
      }
    };
    return [svgPath];
  }
}

export { SingleBondPathRenderer as default };
//# sourceMappingURL=SingleBondPathRenderer.modern.js.map
