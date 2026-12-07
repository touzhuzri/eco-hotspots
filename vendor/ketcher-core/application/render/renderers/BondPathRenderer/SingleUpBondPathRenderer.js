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
require('../../../../domain/entities/atom.js');
require('../../../../domain/constants/elements.js');
require('../../../../domain/constants/element.types.js');
require('../../../../domain/constants/generics.js');
require('../../../../domain/constants/chains.js');
require('../../../../domain/constants/monomers.js');
require('../../../../domain/entities/bond.js');
require('../../../../domain/entities/fragment.js');
require('../../../../utilities/runAsyncAction.js');
require('../../../../utilities/KetcherLogger.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');
require('../../../../domain/helpers/attachmentPointCalculations.js');
require('../../../../domain/entities/sgroup.js');
var vec2 = require('../../../../domain/entities/vec2.js');
require('../../../../domain/entities/rxnArrow.js');
require('../../../../domain/entities/simpleObject.js');
require('lodash');
require('../../../../domain/entities/text.js');
require('../../../../domain/entities/Axis.js');
require('../../../formatters/types/ket.js');
require('../../../../domain/helpers/monomers.js');
require('../../../../domain/entities/multitailArrow.js');
require('../../../editor/tools/Zoom.js');
require('../../../../domain/types/monomers.js');
require('../../../../domain/types/entities.js');
require('../../../../domain/entities/AmbiguousMonomer.js');
require('../../../../domain/entities/monomer-chains/types.js');
require('../../../editor/tools/types.js');
require('../../../../domain/entities/CoreAtom.js');
var CoreBond = require('../../../../domain/entities/CoreBond.js');

function isSingleUpBond(bond) {
  return bond.type === CoreBond.BondType.Single && bond.stereo === CoreBond.BondStereo.Up;
}
function isBoldStereoBond(bond, viewModel) {
  const halfEdges = viewModel.bondsToHalfEdges.get(bond);
  if (!halfEdges) {
    return false;
  }
  const [firstHalfEdge, secondHalfEdge] = halfEdges;
  return Boolean(findIncomingStereoUpHalfEdge(firstHalfEdge, bond, false, viewModel)) && Boolean(findIncomingStereoUpHalfEdge(secondHalfEdge, bond, false, viewModel));
}
function findIncomingStereoUpHalfEdge(halfEdge, currentBond, includeBold, viewModel) {
  for (const neighbor of [halfEdge.leftNeighborHalfEdge, halfEdge.rightNeighborHalfEdge]) {
    if (!neighbor) {
      continue;
    }
    const neighborBond = neighbor.bond;
    if (neighborBond === currentBond || !isSingleUpBond(neighborBond)) {
      continue;
    }
    if (neighborBond.secondAtom === halfEdge.firstAtom || includeBold && isBoldStereoBond(neighborBond, viewModel)) {
      return neighbor;
    }
  }
  return undefined;
}
function getBoldStereoEndpoints(halfEdgeDir, neighborHalfEdgeDir, atomPos) {
  const cos = vec2.Vec2.dot(halfEdgeDir, neighborHalfEdgeDir);
  const sin = vec2.Vec2.cross(halfEdgeDir, neighborHalfEdgeDir);
  const cosHalf = Math.sqrt(0.5 * (1 - cos));
  const biss = neighborHalfEdgeDir.rotateSC((sin >= 0 ? -1 : 1) * cosHalf, Math.sqrt(0.5 * (1 + cos)));
  const denomAdd = 0.3;
  const scale = 0.7;
  const width = scale * constants.StereoBondWidth / (cosHalf + denomAdd);
  const p1 = atomPos.addScaled(biss, width);
  const p2 = atomPos.addScaled(biss.negated(), width);
  return sin > 0 ? [p1, p2] : [p2, p1];
}
class SingleUpBondPathRenderer {
  static preparePaths(bondVectors, viewModel) {
    const {
      startPosition,
      endPosition,
      firstHalfEdge,
      secondHalfEdge
    } = bondVectors;
    const currentBond = firstHalfEdge.bond;
    const startNeighbor = findIncomingStereoUpHalfEdge(firstHalfEdge, currentBond, true, viewModel);
    const endNeighbor = findIncomingStereoUpHalfEdge(secondHalfEdge, currentBond, true, viewModel);
    if (startNeighbor && endNeighbor && isBoldStereoBond(currentBond, viewModel)) {
      const [a1, a2] = getBoldStereoEndpoints(firstHalfEdge.direction, startNeighbor.direction, startPosition);
      const [a3, a4] = getBoldStereoEndpoints(secondHalfEdge.direction, endNeighbor.direction, endPosition);
      const svgPath = {
        d: `
          M${a1.x},${a1.y}
          L${a2.x},${a2.y}
          L${a3.x},${a3.y}
          L${a4.x},${a4.y}
          Z
        `,
        attrs: {
          'stroke-width': '2'
        }
      };
      return [svgPath];
    }
    let bondEndFirstPoint;
    let bondEndSecondPoint;
    if (endNeighbor) {
      [bondEndFirstPoint, bondEndSecondPoint] = getBoldStereoEndpoints(secondHalfEdge.direction, endNeighbor.direction, endPosition);
    } else {
      const halfOfBondEndWidth = 0.7 * constants.StereoBondWidth;
      bondEndFirstPoint = endPosition.addScaled(firstHalfEdge.leftNormal, halfOfBondEndWidth);
      bondEndSecondPoint = endPosition.addScaled(firstHalfEdge.leftNormal, -halfOfBondEndWidth);
    }
    const svgPath = {
      d: `
          M${startPosition.x},${startPosition.y}
          L${bondEndFirstPoint.x},${bondEndFirstPoint.y}
          L${bondEndSecondPoint.x},${bondEndSecondPoint.y}
          Z
        `,
      attrs: {
        'stroke-width': '2'
      }
    };
    return [svgPath];
  }
}

exports["default"] = SingleUpBondPathRenderer;
//# sourceMappingURL=SingleUpBondPathRenderer.js.map
