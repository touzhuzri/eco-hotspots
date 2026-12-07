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
var customEvents = require('../../shared/customEvents.js');
require('../../../../utilities/runAsyncAction.js');
require('../../../../utilities/KetcherLogger.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');
var assert = require('../../../../utilities/assert.js');

class MarkAsRnaComponentOperation extends BaseOperation.BaseOperation {
  monomerCreationState;
  componentKey;
  newAtomIds;
  newBondIds;
  prevAtomIds;
  prevBondIds;
  constructor(monomerCreationState, componentKey, newAtomIds, newBondIds, prevAtomIds, prevBondIds) {
    super(OperationType.OperationType.MONOMER_CREATION_MARK_RNA_COMPONENT);
    this.monomerCreationState = monomerCreationState;
    this.componentKey = componentKey;
    this.newAtomIds = newAtomIds;
    this.newBondIds = newBondIds;
    this.prevAtomIds = prevAtomIds;
    this.prevBondIds = prevBondIds;
  }
  execute(_restruct) {
    assert.assert(this.monomerCreationState);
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
    window.dispatchEvent(new CustomEvent(customEvents.MonomerCreationComponentStructureUpdateEvent, {
      detail: eventData
    }));
  }
  invert() {
    return new MarkAsRnaComponentOperation(this.monomerCreationState, this.componentKey, this.prevAtomIds, this.prevBondIds, this.newAtomIds, this.newBondIds);
  }
}

exports.MarkAsRnaComponentOperation = MarkAsRnaComponentOperation;
//# sourceMappingURL=MarkAsRnaComponentOperation.js.map
