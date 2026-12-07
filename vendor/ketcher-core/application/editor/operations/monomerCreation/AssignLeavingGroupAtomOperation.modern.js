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
import { BaseOperation } from '../BaseOperation.modern.js';
import { OperationType } from '../OperationType.modern.js';
import '../../../../utilities/runAsyncAction.modern.js';
import '../../../../utilities/KetcherLogger.modern.js';
import '../../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../../utilities/clipboardUtils.modern.js';
import { assert } from '../../../../utilities/assert.modern.js';
import '../../../../domain/constants/generics.modern.js';
import { getNextFreeAttachmentPoint } from '../../../../domain/helpers/attachmentPointCalculations.modern.js';

class RemoveAttachmentPointOperation extends BaseOperation {
  monomerCreationState;
  attachmentPointName;
  potentialLeavingAtoms;
  _assignedAttachmentPoints;
  atomPair;
  assignedAttachmentPoints = new Map();
  constructor(monomerCreationState, attachmentPointName, potentialLeavingAtoms, _assignedAttachmentPoints) {
    super(OperationType.MONOMER_CREATION_REMOVE_AP);
    this.monomerCreationState = monomerCreationState;
    this.attachmentPointName = attachmentPointName;
    this.potentialLeavingAtoms = potentialLeavingAtoms;
    this._assignedAttachmentPoints = _assignedAttachmentPoints;
    assert(this.monomerCreationState);
    this.assignedAttachmentPoints = this._assignedAttachmentPoints || this.monomerCreationState.assignedAttachmentPoints;
    const atomPair = this.assignedAttachmentPoints.get(this.attachmentPointName);
    assert(atomPair);
    this.atomPair = atomPair;
  }
  execute(restruct) {
    assert(this.monomerCreationState);
    const {
      potentialAttachmentPoints
    } = this.monomerCreationState;
    const [attachmentAtomId, leavingAtomId] = this.atomPair;
    this.assignedAttachmentPoints.delete(this.attachmentPointName);
    if (this.potentialLeavingAtoms) potentialAttachmentPoints.set(attachmentAtomId, this.potentialLeavingAtoms);
    BaseOperation.invalidateAtom(restruct, attachmentAtomId);
    BaseOperation.invalidateAtom(restruct, leavingAtomId);
  }
  invert() {
    const leavingAtomId = this.atomPair[1];
    return new AssignLeavingGroupAtomOperation(this.monomerCreationState, leavingAtomId);
  }
}
class AssignLeavingGroupAtomOperation extends BaseOperation {
  monomerCreationState;
  atomId;
  attachmentPointName = null;
  potentialLeavingAtoms = new Set();
  constructor(monomerCreationState, atomId) {
    super(OperationType.MONOMER_CREATION_ASSIGN_LGA);
    this.monomerCreationState = monomerCreationState;
    this.atomId = atomId;
  }
  execute(restruct) {
    assert(this.monomerCreationState);
    const {
      assignedAttachmentPoints,
      potentialAttachmentPoints
    } = this.monomerCreationState;
    let atomPairForLeavingGroup = null;
    for (const attachmentPointAtoms of potentialAttachmentPoints.entries()) {
      const [attachmentAtomId, leavingAtomIds] = attachmentPointAtoms;
      if (leavingAtomIds.has(this.atomId)) {
        atomPairForLeavingGroup = [attachmentAtomId, this.atomId];
        break;
      }
    }
    if (!atomPairForLeavingGroup) {
      return;
    }
    const [attachmentAtomId, leavingAtomId] = atomPairForLeavingGroup;
    const attachmentPointName = getNextFreeAttachmentPoint(Array.from(assignedAttachmentPoints.keys()));
    this.attachmentPointName = attachmentPointName;
    assignedAttachmentPoints.set(attachmentPointName, atomPairForLeavingGroup);
    const potentialAttachmentAtoms = potentialAttachmentPoints.get(attachmentAtomId);
    assert(potentialAttachmentAtoms);
    this.potentialLeavingAtoms = potentialAttachmentAtoms;
    potentialAttachmentPoints.delete(attachmentAtomId);
    BaseOperation.invalidateAtom(restruct, leavingAtomId);
    BaseOperation.invalidateAtom(restruct, attachmentAtomId);
  }
  invert() {
    assert(this.attachmentPointName !== null);
    return new RemoveAttachmentPointOperation(this.monomerCreationState, this.attachmentPointName, this.potentialLeavingAtoms);
  }
}

export { AssignLeavingGroupAtomOperation, RemoveAttachmentPointOperation };
//# sourceMappingURL=AssignLeavingGroupAtomOperation.modern.js.map
