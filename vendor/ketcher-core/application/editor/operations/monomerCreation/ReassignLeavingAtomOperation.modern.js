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

class ReassignLeavingAtomOperation extends BaseOperation {
  monomerCreationState;
  attachmentPointName;
  attachmentAtomId;
  newLeavingAtomId;
  previousLeavingAtomId;
  constructor(monomerCreationState, attachmentPointName, attachmentAtomId, newLeavingAtomId, previousLeavingAtomId) {
    super(OperationType.MONOMER_CREATION_REASSIGN_LGA);
    this.monomerCreationState = monomerCreationState;
    this.attachmentPointName = attachmentPointName;
    this.attachmentAtomId = attachmentAtomId;
    this.newLeavingAtomId = newLeavingAtomId;
    this.previousLeavingAtomId = previousLeavingAtomId;
  }
  execute(restruct) {
    assert(this.monomerCreationState);
    const newAtomPair = [this.attachmentAtomId, this.newLeavingAtomId];
    this.monomerCreationState.assignedAttachmentPoints.set(this.attachmentPointName, newAtomPair);
    this.monomerCreationState = {
      ...this.monomerCreationState
    };
    BaseOperation.invalidateAtom(restruct, this.attachmentAtomId);
    BaseOperation.invalidateAtom(restruct, this.newLeavingAtomId);
    BaseOperation.invalidateAtom(restruct, this.previousLeavingAtomId);
  }
  invert() {
    return new ReassignLeavingAtomOperation(this.monomerCreationState, this.attachmentPointName, this.attachmentAtomId, this.previousLeavingAtomId, this.newLeavingAtomId);
  }
  isDummy() {
    return this.newLeavingAtomId === this.previousLeavingAtomId;
  }
}

export { ReassignLeavingAtomOperation };
//# sourceMappingURL=ReassignLeavingAtomOperation.modern.js.map
