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
var AssignLeavingGroupAtomOperation = require('./AssignLeavingGroupAtomOperation.js');
require('../../../../utilities/runAsyncAction.js');
require('../../../../utilities/KetcherLogger.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');
var assert = require('../../../../utilities/assert.js');
require('../../../../domain/constants/generics.js');
var attachmentPointCalculations = require('../../../../domain/helpers/attachmentPointCalculations.js');

class AssignAttachmentAtomOperation extends BaseOperation.BaseOperation {
  monomerCreationState;
  attachmentAtomId;
  leavingAtomId;
  _attachmentPointName;
  _assignedAttachmentPoints;
  attachmentPointName = null;
  assignedAttachmentPoints = new Map();
  constructor(monomerCreationState, attachmentAtomId, leavingAtomId, _attachmentPointName, _assignedAttachmentPoints) {
    super(OperationType.OperationType.MONOMER_CREATION_ASSIGN_AA);
    this.monomerCreationState = monomerCreationState;
    this.attachmentAtomId = attachmentAtomId;
    this.leavingAtomId = leavingAtomId;
    this._attachmentPointName = _attachmentPointName;
    this._assignedAttachmentPoints = _assignedAttachmentPoints;
  }
  execute(restruct) {
    assert.assert(this.monomerCreationState);
    const {
      potentialAttachmentPoints
    } = this.monomerCreationState;
    this.assignedAttachmentPoints = this._assignedAttachmentPoints ?? this.monomerCreationState.assignedAttachmentPoints;
    this.attachmentPointName = this._attachmentPointName ?? attachmentPointCalculations.getNextFreeAttachmentPoint(Array.from(this.assignedAttachmentPoints.keys()));
    this.assignedAttachmentPoints.set(this.attachmentPointName, [this.attachmentAtomId, this.leavingAtomId]);
    potentialAttachmentPoints.delete(this.attachmentAtomId);
    BaseOperation.BaseOperation.invalidateAtom(restruct, this.attachmentAtomId);
    BaseOperation.BaseOperation.invalidateAtom(restruct, this.leavingAtomId);
  }
  invert() {
    assert.assert(this.attachmentPointName !== null);
    return new AssignLeavingGroupAtomOperation.RemoveAttachmentPointOperation(this.monomerCreationState, this.attachmentPointName, undefined, this.assignedAttachmentPoints);
  }
}

exports.AssignAttachmentAtomOperation = AssignAttachmentAtomOperation;
//# sourceMappingURL=AssignAttachmentAtomOperation.js.map
