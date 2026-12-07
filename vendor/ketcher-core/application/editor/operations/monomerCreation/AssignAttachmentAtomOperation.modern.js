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
import { RemoveAttachmentPointOperation } from './AssignLeavingGroupAtomOperation.modern.js';
import '../../../../utilities/runAsyncAction.modern.js';
import '../../../../utilities/KetcherLogger.modern.js';
import '../../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../../utilities/clipboardUtils.modern.js';
import { assert } from '../../../../utilities/assert.modern.js';
import '../../../../domain/constants/generics.modern.js';
import { getNextFreeAttachmentPoint } from '../../../../domain/helpers/attachmentPointCalculations.modern.js';

class AssignAttachmentAtomOperation extends BaseOperation {
  monomerCreationState;
  attachmentAtomId;
  leavingAtomId;
  _attachmentPointName;
  _assignedAttachmentPoints;
  attachmentPointName = null;
  assignedAttachmentPoints = new Map();
  constructor(monomerCreationState, attachmentAtomId, leavingAtomId, _attachmentPointName, _assignedAttachmentPoints) {
    super(OperationType.MONOMER_CREATION_ASSIGN_AA);
    this.monomerCreationState = monomerCreationState;
    this.attachmentAtomId = attachmentAtomId;
    this.leavingAtomId = leavingAtomId;
    this._attachmentPointName = _attachmentPointName;
    this._assignedAttachmentPoints = _assignedAttachmentPoints;
  }
  execute(restruct) {
    assert(this.monomerCreationState);
    const {
      potentialAttachmentPoints
    } = this.monomerCreationState;
    this.assignedAttachmentPoints = this._assignedAttachmentPoints ?? this.monomerCreationState.assignedAttachmentPoints;
    this.attachmentPointName = this._attachmentPointName ?? getNextFreeAttachmentPoint(Array.from(this.assignedAttachmentPoints.keys()));
    this.assignedAttachmentPoints.set(this.attachmentPointName, [this.attachmentAtomId, this.leavingAtomId]);
    potentialAttachmentPoints.delete(this.attachmentAtomId);
    BaseOperation.invalidateAtom(restruct, this.attachmentAtomId);
    BaseOperation.invalidateAtom(restruct, this.leavingAtomId);
  }
  invert() {
    assert(this.attachmentPointName !== null);
    return new RemoveAttachmentPointOperation(this.monomerCreationState, this.attachmentPointName, undefined, this.assignedAttachmentPoints);
  }
}

export { AssignAttachmentAtomOperation };
//# sourceMappingURL=AssignAttachmentAtomOperation.modern.js.map
