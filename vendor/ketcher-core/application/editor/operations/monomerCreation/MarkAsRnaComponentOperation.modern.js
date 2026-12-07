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
import { MonomerCreationComponentStructureUpdateEvent } from '../../shared/customEvents.modern.js';
import '../../../../utilities/runAsyncAction.modern.js';
import '../../../../utilities/KetcherLogger.modern.js';
import '../../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../../utilities/clipboardUtils.modern.js';
import { assert } from '../../../../utilities/assert.modern.js';

class MarkAsRnaComponentOperation extends BaseOperation {
  monomerCreationState;
  componentKey;
  newAtomIds;
  newBondIds;
  prevAtomIds;
  prevBondIds;
  constructor(monomerCreationState, componentKey, newAtomIds, newBondIds, prevAtomIds, prevBondIds) {
    super(OperationType.MONOMER_CREATION_MARK_RNA_COMPONENT);
    this.monomerCreationState = monomerCreationState;
    this.componentKey = componentKey;
    this.newAtomIds = newAtomIds;
    this.newBondIds = newBondIds;
    this.prevAtomIds = prevAtomIds;
    this.prevBondIds = prevBondIds;
  }
  execute(_restruct) {
    assert(this.monomerCreationState);
    this.monomerCreationState.rnaComponentAtoms ??= new Map();
    this.monomerCreationState.rnaComponentAtoms.set(this.componentKey, {
      atoms: [...this.newAtomIds],
      bonds: [...this.newBondIds]
    });
    const eventData = {
      componentKey: this.componentKey,
      atomIds: this.newAtomIds,
      bondIds: this.newBondIds
    };
    window.dispatchEvent(new CustomEvent(MonomerCreationComponentStructureUpdateEvent, {
      detail: eventData
    }));
  }
  invert() {
    return new MarkAsRnaComponentOperation(this.monomerCreationState, this.componentKey, this.prevAtomIds, this.prevBondIds, this.newAtomIds, this.newBondIds);
  }
}

export { MarkAsRnaComponentOperation };
//# sourceMappingURL=MarkAsRnaComponentOperation.modern.js.map
