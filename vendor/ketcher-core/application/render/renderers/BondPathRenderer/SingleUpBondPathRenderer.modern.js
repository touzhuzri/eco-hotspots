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
import { StereoBondWidth } from './constants.modern.js';
import '../../../../domain/entities/atom.modern.js';
import '../../../../domain/constants/elements.modern.js';
import '../../../../domain/constants/element.types.modern.js';
import '../../../../domain/constants/generics.modern.js';
import '../../../../domain/constants/chains.modern.js';
import '../../../../domain/constants/monomers.modern.js';
import '../../../../domain/entities/bond.modern.js';
import '../../../../domain/entities/fragment.modern.js';
import '../../../../utilities/runAsyncAction.modern.js';
import '../../../../utilities/KetcherLogger.modern.js';
import '../../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../../utilities/clipboardUtils.modern.js';
import '../../../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../../../domain/entities/sgroup.modern.js';
import { Vec2 } from '../../../../domain/entities/vec2.modern.js';
import '../../../../domain/entities/rxnArrow.modern.js';
import '../../../../domain/entities/simpleObject.modern.js';
import 'lodash';
import '../../../../domain/entities/text.modern.js';
import '../../../../domain/entities/Axis.modern.js';
import '../../../formatters/types/ket.modern.js';
import '../../../../domain/helpers/monomers.modern.js';
import '../../../../domain/entities/multitailArrow.modern.js';
import '../../../editor/tools/Zoom.modern.js';
import '../../../../domain/types/monomers.modern.js';
import '../../../../domain/types/entities.modern.js';
import '../../../../domain/entities/AmbiguousMonomer.modern.js';
import '../../../../domain/entities/monomer-chains/types.modern.js';
import '../../../editor/tools/types.modern.js';
import '../../../../domain/entities/CoreAtom.modern.js';
import { BondType, BondStereo } from '../../../../domain/entities/CoreBond.modern.js';

function isSingleUpBond(bond) {
  return bond.type === BondType.Single && bond.stereo === BondStereo.Up;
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
  const cos = Vec2.dot(halfEdgeDir, neighborHalfEdgeDir);
  const sin = Vec2.cross(halfEdgeDir, neighborHalfEdgeDir);
  const cosHalf = Math.sqrt(0.5 * (1 - cos));
  const biss = neighborHalfEdgeDir.rotateSC((sin >= 0 ? -1 : 1) * cosHalf, Math.sqrt(0.5 * (1 + cos)));
  const denomAdd = 0.3;
  const scale = 0.7;
  const width = scale * StereoBondWidth / (cosHalf + denomAdd);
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
      const halfOfBondEndWidth = 0.7 * StereoBondWidth;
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

export { SingleUpBondPathRenderer as default };
//# sourceMappingURL=SingleUpBondPathRenderer.modern.js.map
