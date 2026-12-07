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
var rebond = require('../../restruct/rebond.js');
var CoreBond = require('../../../../domain/entities/CoreBond.js');

class DoubleBondPathRenderer {
  static preparePaths(bondVectors, shift, type) {
    const {
      startPosition,
      endPosition,
      firstHalfEdge,
      secondHalfEdge
    } = bondVectors;
    const firstLinePartShift = constants.LinesOffset + shift * constants.LinesOffset;
    const secondLinePartShift = -constants.LinesOffset + shift * constants.LinesOffset;
    let firstLineStartPosition = startPosition.addScaled(firstHalfEdge.leftNormal, firstLinePartShift);
    let firstLineEndPosition = endPosition.addScaled(firstHalfEdge.leftNormal, firstLinePartShift);
    let secondLineStartPosition = startPosition.addScaled(firstHalfEdge.leftNormal, secondLinePartShift);
    let secondLineEndPosition = endPosition.addScaled(firstHalfEdge.leftNormal, secondLinePartShift);
    if (shift > 0) {
      firstLineStartPosition = firstHalfEdge.firstAtom.renderer?.isLabelVisible ? firstLineStartPosition : firstLineStartPosition.addScaled(firstHalfEdge.direction, constants.BondSpace * rebond.getBondLineShift(firstHalfEdge.cosToRightNeighborHalfEdge, firstHalfEdge.sinToRightNeighborHalfEdge));
      firstLineEndPosition = firstHalfEdge.secondAtom.renderer?.isLabelVisible ? firstLineEndPosition : firstLineEndPosition.addScaled(firstHalfEdge.direction, -constants.BondSpace * rebond.getBondLineShift(secondHalfEdge.cosToLeftNeighborHalfEdge, secondHalfEdge.sinToLeftNeighborHalfEdge));
    } else if (shift < 0) {
      secondLineStartPosition = firstHalfEdge.firstAtom.renderer?.isLabelVisible ? secondLineStartPosition : secondLineStartPosition.addScaled(firstHalfEdge.direction, constants.BondSpace * rebond.getBondLineShift(firstHalfEdge.cosToLeftNeighborHalfEdge, firstHalfEdge.sinToLeftNeighborHalfEdge));
      secondLineEndPosition = firstHalfEdge.secondAtom.renderer?.isLabelVisible ? secondLineEndPosition : secondLineEndPosition.addScaled(firstHalfEdge.direction, -constants.BondSpace * rebond.getBondLineShift(secondHalfEdge.cosToRightNeighborHalfEdge, secondHalfEdge.sinToRightNeighborHalfEdge));
    }
    const strokeDasharray = type === undefined ? 'none' : constants.BondDashArrayMap[type];
    if (type === CoreBond.BondType.Double || type === CoreBond.BondType.DoubleAromatic) {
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
          'stroke-width': `${constants.BondWidth}`
        }
      };
      return [svgPath];
    } else {
      const solidAttrs = {
        stroke: 'black',
        'stroke-width': `${constants.BondWidth}`
      };
      const dashedAttrs = {
        'stroke-dasharray': strokeDasharray,
        'stroke-width': `${constants.BondWidth}`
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

exports["default"] = DoubleBondPathRenderer;
//# sourceMappingURL=DoubleBondPathRenderer.js.map
