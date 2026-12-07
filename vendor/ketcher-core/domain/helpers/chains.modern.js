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
import '../constants/elements.modern.js';
import '../constants/element.types.modern.js';
import '../constants/generics.modern.js';
import { STRAND_TYPE } from '../constants/chains.modern.js';
import '../constants/monomers.modern.js';
import { PolymerBond } from '../entities/PolymerBond.modern.js';

const getNodeFromTwoStrandedNode = (twoStrandedNode, strandType) => {
  return strandType === STRAND_TYPE.SENSE ? twoStrandedNode.senseNode : twoStrandedNode.antisenseNode;
};
const getNextConnectedNode = (node, monomerToNode) => {
  const r2PolymerBondBetweenNodes = node.lastMonomerInNode.attachmentPointsToBonds.R2;
  const anotherMonomerConnectedToAntisenseNode = r2PolymerBondBetweenNodes instanceof PolymerBond && r2PolymerBondBetweenNodes?.getAnotherMonomer(node.lastMonomerInNode);
  const nextConnectedNode = anotherMonomerConnectedToAntisenseNode && monomerToNode.get(anotherMonomerConnectedToAntisenseNode) || undefined;
  return nextConnectedNode;
};
const getPreviousConnectedNode = (node, monomerToNode) => {
  const r1PolymerBondBetweenNodes = node.firstMonomerInNode.attachmentPointsToBonds.R1;
  const anotherMonomerConnectedToAntisenseNode = r1PolymerBondBetweenNodes instanceof PolymerBond && r1PolymerBondBetweenNodes?.getAnotherMonomer(node.firstMonomerInNode);
  const previousConnectedNode = anotherMonomerConnectedToAntisenseNode && monomerToNode.get(anotherMonomerConnectedToAntisenseNode) || undefined;
  return previousConnectedNode;
};

export { getNextConnectedNode, getNodeFromTwoStrandedNode, getPreviousConnectedNode };
//# sourceMappingURL=chains.modern.js.map
