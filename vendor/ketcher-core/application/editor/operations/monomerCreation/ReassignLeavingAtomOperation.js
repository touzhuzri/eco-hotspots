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

class ReassignLeavingAtomOperation extends BaseOperation.BaseOperation {
  monomerCreationState;
  attachmentPointName;
  attachmentAtomId;
  newLeavingAtomId;
  previousLeavingAtomId;
  constructor(monomerCreationState, attachmentPointName, attachmentAtomId, newLeavingAtomId, previousLeavingAtomId) {
    super(OperationType.OperationType.MONOMER_CREATION_REASSIGN_LGA);
    this.monomerCreationState = monomerCreationState;
    this.attachmentPointName = attachmentPointName;
    this.attachmentAtomId = attachmentAtomId;
    this.newLeavingAtomId = newLeavingAtomId;
    this.previousLeavingAtomId = previousLeavingAtomId;
  }
  execute(restruct) {
    assert.assert(this.monomerCreationState);
    const newAtomPair = [this.attachmentAtomId, this.newLeavingAtomId];
    this.monomerCreationState.assignedAttachmentPoints.set(this.attachmentPointName, newAtomPair);
    this.monomerCreationState = {
      ...this.monomerCreationState
    };
    BaseOperation.BaseOperation.invalidateAtom(restruct, this.attachmentAtomId);
    BaseOperation.BaseOperation.invalidateAtom(restruct, this.newLeavingAtomId);
    BaseOperation.BaseOperation.invalidateAtom(restruct, this.previousLeavingAtomId);
  }
  invert() {
    return new ReassignLeavingAtomOperation(this.monomerCreationState, this.attachmentPointName, this.attachmentAtomId, this.previousLeavingAtomId, this.newLeavingAtomId);
  }
  isDummy() {
    return this.newLeavingAtomId === this.previousLeavingAtomId;
  }
}

exports.ReassignLeavingAtomOperation = ReassignLeavingAtomOperation;
//# sourceMappingURL=ReassignLeavingAtomOperation.js.map
