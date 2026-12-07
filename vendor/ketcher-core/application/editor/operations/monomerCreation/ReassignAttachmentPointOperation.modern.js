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

class ReassignAttachmentPointOperation extends BaseOperation {
  monomerCreationState;
  currentName;
  newName;
  constructor(monomerCreationState, currentName, newName) {
    super(OperationType.MONOMER_CREATION_REASSIGN_AP);
    this.monomerCreationState = monomerCreationState;
    this.currentName = currentName;
    this.newName = newName;
    assert(this.monomerCreationState);
  }
  execute(restruct) {
    assert(this.monomerCreationState);
    const {
      assignedAttachmentPoints,
      problematicAttachmentPoints
    } = this.monomerCreationState;
    problematicAttachmentPoints.delete(this.currentName);
    const atomPair = assignedAttachmentPoints.get(this.currentName);
    assert(atomPair);
    if (assignedAttachmentPoints.has(this.newName)) {
      const existingAtomPair = assignedAttachmentPoints.get(this.newName);
      assert(existingAtomPair);
      assignedAttachmentPoints.set(this.newName, atomPair);
      assignedAttachmentPoints.set(this.currentName, existingAtomPair);
      BaseOperation.invalidateAtom(restruct, atomPair[0]);
      BaseOperation.invalidateAtom(restruct, atomPair[1]);
      BaseOperation.invalidateAtom(restruct, existingAtomPair[0]);
      BaseOperation.invalidateAtom(restruct, existingAtomPair[1]);
    } else {
      assignedAttachmentPoints.set(this.newName, atomPair);
      assignedAttachmentPoints.delete(this.currentName);
      BaseOperation.invalidateAtom(restruct, atomPair[0]);
      BaseOperation.invalidateAtom(restruct, atomPair[1]);
    }
  }
  invert() {
    return new ReassignAttachmentPointOperation(this.monomerCreationState, this.newName, this.currentName);
  }
  isDummy() {
    return this.currentName === this.newName;
  }
}

export { ReassignAttachmentPointOperation };
//# sourceMappingURL=ReassignAttachmentPointOperation.modern.js.map
