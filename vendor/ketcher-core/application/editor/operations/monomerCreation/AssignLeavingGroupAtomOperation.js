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

var BaseOperation = require('../BaseOperation.js');
var OperationType = require('../OperationType.js');
require('../../../../utilities/runAsyncAction.js');
require('../../../../utilities/KetcherLogger.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');
var assert = require('../../../../utilities/assert.js');
require('../../../../domain/constants/generics.js');
var attachmentPointCalculations = require('../../../../domain/helpers/attachmentPointCalculations.js');

class RemoveAttachmentPointOperation extends BaseOperation.BaseOperation {
  monomerCreationState;
  attachmentPointName;
  potentialLeavingAtoms;
  _assignedAttachmentPoints;
  atomPair;
  assignedAttachmentPoints = new Map();
  constructor(monomerCreationState, attachmentPointName, potentialLeavingAtoms, _assignedAttachmentPoints) {
    super(OperationType.OperationType.MONOMER_CREATION_REMOVE_AP);
    this.monomerCreationState = monomerCreationState;
    this.attachmentPointName = attachmentPointName;
    this.potentialLeavingAtoms = potentialLeavingAtoms;
    this._assignedAttachmentPoints = _assignedAttachmentPoints;
    assert.assert(this.monomerCreationState);
    this.assignedAttachmentPoints = this._assignedAttachmentPoints || this.monomerCreationState.assignedAttachmentPoints;
    const atomPair = this.assignedAttachmentPoints.get(this.attachmentPointName);
    assert.assert(atomPair);
    this.atomPair = atomPair;
  }
  execute(restruct) {
    assert.assert(this.monomerCreationState);
    const {
      potentialAttachmentPoints
    } = this.monomerCreationState;
    const [attachmentAtomId, leavingAtomId] = this.atomPair;
    this.assignedAttachmentPoints.delete(this.attachmentPointName);
    if (this.potentialLeavingAtoms) potentialAttachmentPoints.set(attachmentAtomId, this.potentialLeavingAtoms);
    BaseOperation.BaseOperation.invalidateAtom(restruct, attachmentAtomId);
    BaseOperation.BaseOperation.invalidateAtom(restruct, leavingAtomId);
  }
  invert() {
    const leavingAtomId = this.atomPair[1];
    return new AssignLeavingGroupAtomOperation(this.monomerCreationState, leavingAtomId);
  }
}
class AssignLeavingGroupAtomOperation extends BaseOperation.BaseOperation {
  monomerCreationState;
  atomId;
  attachmentPointName = null;
  potentialLeavingAtoms = new Set();
  constructor(monomerCreationState, atomId) {
    super(OperationType.OperationType.MONOMER_CREATION_ASSIGN_LGA);
    this.monomerCreationState = monomerCreationState;
    this.atomId = atomId;
  }
  execute(restruct) {
    assert.assert(this.monomerCreationState);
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
    const attachmentPointName = attachmentPointCalculations.getNextFreeAttachmentPoint(Array.from(assignedAttachmentPoints.keys()));
    this.attachmentPointName = attachmentPointName;
    assignedAttachmentPoints.set(attachmentPointName, atomPairForLeavingGroup);
    const potentialAttachmentAtoms = potentialAttachmentPoints.get(attachmentAtomId);
    assert.assert(potentialAttachmentAtoms);
    this.potentialLeavingAtoms = potentialAttachmentAtoms;
    potentialAttachmentPoints.delete(attachmentAtomId);
    BaseOperation.BaseOperation.invalidateAtom(restruct, leavingAtomId);
    BaseOperation.BaseOperation.invalidateAtom(restruct, attachmentAtomId);
  }
  invert() {
    assert.assert(this.attachmentPointName !== null);
    return new RemoveAttachmentPointOperation(this.monomerCreationState, this.attachmentPointName, this.potentialLeavingAtoms);
  }
}

exports.AssignLeavingGroupAtomOperation = AssignLeavingGroupAtomOperation;
exports.RemoveAttachmentPointOperation = RemoveAttachmentPointOperation;
//# sourceMappingURL=AssignLeavingGroupAtomOperation.js.map
