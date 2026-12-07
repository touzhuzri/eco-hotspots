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
import { getBondLineShift } from '../../restruct/rebond.modern.js';
import { BondType } from '../../../../domain/entities/CoreBond.modern.js';

class DoubleBondPathRenderer {
  static preparePaths(bondVectors, shift, type) {
    const {
      startPosition,
      endPosition,
      firstHalfEdge,
      secondHalfEdge
    } = bondVectors;
    const firstLinePartShift = LinesOffset + shift * LinesOffset;
    const secondLinePartShift = -LinesOffset + shift * LinesOffset;
    let firstLineStartPosition = startPosition.addScaled(firstHalfEdge.leftNormal, firstLinePartShift);
    let firstLineEndPosition = endPosition.addScaled(firstHalfEdge.leftNormal, firstLinePartShift);
    let secondLineStartPosition = startPosition.addScaled(firstHalfEdge.leftNormal, secondLinePartShift);
    let secondLineEndPosition = endPosition.addScaled(firstHalfEdge.leftNormal, secondLinePartShift);
    if (shift > 0) {
      firstLineStartPosition = firstHalfEdge.firstAtom.renderer?.isLabelVisible ? firstLineStartPosition : firstLineStartPosition.addScaled(firstHalfEdge.direction, BondSpace * getBondLineShift(firstHalfEdge.cosToRightNeighborHalfEdge, firstHalfEdge.sinToRightNeighborHalfEdge));
      firstLineEndPosition = firstHalfEdge.secondAtom.renderer?.isLabelVisible ? firstLineEndPosition : firstLineEndPosition.addScaled(firstHalfEdge.direction, -BondSpace * getBondLineShift(secondHalfEdge.cosToLeftNeighborHalfEdge, secondHalfEdge.sinToLeftNeighborHalfEdge));
    } else if (shift < 0) {
      secondLineStartPosition = firstHalfEdge.firstAtom.renderer?.isLabelVisible ? secondLineStartPosition : secondLineStartPosition.addScaled(firstHalfEdge.direction, BondSpace * getBondLineShift(firstHalfEdge.cosToLeftNeighborHalfEdge, firstHalfEdge.sinToLeftNeighborHalfEdge));
      secondLineEndPosition = firstHalfEdge.secondAtom.renderer?.isLabelVisible ? secondLineEndPosition : secondLineEndPosition.addScaled(firstHalfEdge.direction, -BondSpace * getBondLineShift(secondHalfEdge.cosToRightNeighborHalfEdge, secondHalfEdge.sinToRightNeighborHalfEdge));
    }
    const strokeDasharray = type === undefined ? 'none' : BondDashArrayMap[type];
    if (type === BondType.Double || type === BondType.DoubleAromatic) {
      const svgPath = {
        d: `
          M${firstLineStartPosition.x},${firstLineStartPosition.y}
          L${firstLineEndPosition.x},${firstLineEndPosition.y}
          M${secondLineStartPosition.x},${secondLineStartPosition.y}
          L${secondLineEndPosition.x},${secondLineEndPosition.y}
        `,
        attrs: {
          stroke: 'black',
          'stroke-dasharray': strokeDasharray,
          'stroke-width': `${BondWidth}`
        }
      };
      return [svgPath];
    } else {
      const solidAttrs = {
        stroke: 'black',
        'stroke-width': `${BondWidth}`
      };
      const dashedAttrs = {
        'stroke-dasharray': strokeDasharray,
        'stroke-width': `${BondWidth}`
      };
      const firstSvgPath = {
        d: `
          M${firstLineStartPosition.x},${firstLineStartPosition.y}
          L${firstLineEndPosition.x},${firstLineEndPosition.y}
        `,
        attrs: shift > 0 ? dashedAttrs : solidAttrs
      };
      const secondSvgPath = {
        d: `
          M${secondLineStartPosition.x},${secondLineStartPosition.y}
          L${secondLineEndPosition.x},${secondLineEndPosition.y}
        `,
        attrs: shift > 0 ? solidAttrs : dashedAttrs
      };
      return shift > 0 ? [firstSvgPath, secondSvgPath] : [secondSvgPath, firstSvgPath];
    }
  }
}

export { DoubleBondPathRenderer as default };
//# sourceMappingURL=DoubleBondPathRenderer.modern.js.map
