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

class ReassignAttachmentPointOperation extends BaseOperation.BaseOperation {
  monomerCreationState;
  currentName;
  newName;
  constructor(monomerCreationState, currentName, newName) {
    super(OperationType.OperationType.MONOMER_CREATION_REASSIGN_AP);
    this.monomerCreationState = monomerCreationState;
    this.currentName = currentName;
    this.newName = newName;
    assert.assert(this.monomerCreationState);
  }
  execute(restruct) {
    assert.assert(this.monomerCreationState);
    const {
      assignedAttachmentPoints,
      problematicAttachmentPoints
    } = this.monomerCreationState;
    problematicAttachmentPoints.delete(this.currentName);
    const atomPair = assignedAttachmentPoints.get(this.currentName);
    assert.assert(atomPair);
    if (assignedAttachmentPoints.has(this.newName)) {
      const existingAtomPair = assignedAttachmentPoints.get(this.newName);
      assert.assert(existingAtomPair);
      assignedAttachmentPoints.set(this.newName, atomPair);
      assignedAttachmentPoints.set(this.currentName, existingAtomPair);
      BaseOperation.BaseOperation.invalidateAtom(restruct, atomPair[0]);
      BaseOperation.BaseOperation.invalidateAtom(restruct, atomPair[1]);
      BaseOperation.BaseOperation.invalidateAtom(restruct, existingAtomPair[0]);
      BaseOperation.BaseOperation.invalidateAtom(restruct, existingAtomPair[1]);
    } else {
      assignedAttachmentPoints.set(this.newName, atomPair);
      assignedAttachmentPoints.delete(this.currentName);
      BaseOperation.BaseOperation.invalidateAtom(restruct, atomPair[0]);
      BaseOperation.BaseOperation.invalidateAtom(restruct, atomPair[1]);
    }
  }
  invert() {
    return new ReassignAttachmentPointOperation(this.monomerCreationState, this.newName, this.currentName);
  }
  isDummy() {
    return this.currentName === this.newName;
  }
}

exports.ReassignAttachmentPointOperation = ReassignAttachmentPointOperation;
//# sourceMappingURL=ReassignAttachmentPointOperation.js.map
