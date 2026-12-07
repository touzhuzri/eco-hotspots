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
var monomerMicromolecule = require('../../../../domain/entities/monomerMicromolecule.js');

class ShiftMonomerOperation extends BaseOperation.BaseOperation {
  data;
  previousValue = null;
  constructor(data) {
    super(OperationType.OperationType.SHIFT_MONOMER);
    this.data = data;
  }
  execute(restruct) {
    const monomerSGroup = restruct.molecule.sgroups.get(this.data.id);
    if (!monomerSGroup || !(monomerSGroup instanceof monomerMicromolecule.MonomerMicromolecule)) {
      return;
    }
    const monomerTransformation = monomerSGroup.monomer.monomerItem.transformation ||= {};
    this.previousValue = monomerTransformation.shift ?? null;
    if (this.data.value === null) {
      delete monomerTransformation.shift;
      return;
    }
    if (this.data.value) {
      monomerTransformation.shift = {
        x: (this.previousValue?.x ?? 0) + (this.data.value.x ?? 0),
        y: (this.previousValue?.y ?? 0) + (this.data.value.y ?? 0)
      };
    }
  }
  invert() {
    return new ShiftMonomerOperation({
      id: this.data.id,
      value: this.previousValue
    });
  }
  isDummy() {
    const {
      value
    } = this.data;
    if (value === null) return false;
    return (value.x ?? 0) === 0 && (value.y ?? 0) === 0;
  }
}

exports.ShiftMonomerOperation = ShiftMonomerOperation;
//# sourceMappingURL=ShiftMonomerOperation.js.map
