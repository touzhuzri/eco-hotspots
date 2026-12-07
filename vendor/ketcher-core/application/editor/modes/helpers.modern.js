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
import { BackBoneSequenceNode } from '../../../domain/entities/BackBoneSequenceNode.modern.js';
import { EmptySequenceNode } from '../../../domain/entities/EmptySequenceNode.modern.js';
import { LinkerSequenceNode } from '../../../domain/entities/LinkerSequenceNode.modern.js';

function isNodeRestrictedForHydrogenBondCreation(node) {
  return !node || node instanceof LinkerSequenceNode && node.monomers.length > 1 || node instanceof BackBoneSequenceNode || node instanceof EmptySequenceNode;
}
function isTwoStrandedNodeRestrictedForHydrogenBondCreation(twoStrandedNode) {
  const senseNodeHydrogenBonds = twoStrandedNode?.senseNode?.monomers.reduce((acc, monomer) => {
    return acc.concat(monomer.hydrogenBonds);
  }, []) || [];
  return Boolean(isNodeRestrictedForHydrogenBondCreation(twoStrandedNode?.senseNode) || isNodeRestrictedForHydrogenBondCreation(twoStrandedNode?.antisenseNode) || twoStrandedNode?.antisenseNode?.monomers.some(monomer => monomer.hydrogenBonds.some(hydrogenBond => {
    return senseNodeHydrogenBonds.includes(hydrogenBond);
  })));
}

export { isNodeRestrictedForHydrogenBondCreation, isTwoStrandedNodeRestrictedForHydrogenBondCreation };
//# sourceMappingURL=helpers.modern.js.map
