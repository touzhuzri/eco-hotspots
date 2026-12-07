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

class SGroupAttr extends BaseOperation.BaseOperation {
  data;
  constructor(sgroupId, attribute, value) {
    super(OperationType.OperationType.S_GROUP_ATTR, OperationType.OperationPriority.S_GROUP_ATTR);
    this.data = {
      sgid: sgroupId,
      attr: attribute,
      value
    };
  }
  execute(restruct) {
    const struct = restruct.molecule;
    const {
      sgid,
      attr,
      value
    } = this.data;
    if (sgid === undefined || attr === undefined) {
      return;
    }
    const sgroup = struct.sgroups.get(sgid);
    if (!sgroup) {
      return;
    }
    const sgroupData = restruct.sgroupData.get(sgid);
    if (sgroup.type === 'DAT' && sgroupData) {
      restruct.clearVisel(sgroupData.visel);
      restruct.sgroupData.delete(sgid);
    }
    if (attr === 'expanded' && sgroup instanceof monomerMicromolecule.MonomerMicromolecule) {
      if (typeof value === 'boolean') {
        sgroup.setExpanded(value);
      }
    }
    this.data.value = sgroup.setAttr(attr, value);
  }
  invert() {
    const inverted = new SGroupAttr();
    inverted.data = this.data;
    return inverted;
  }
  isDummy(restruct) {
    if (!restruct) return false;
    const {
      sgid,
      attr,
      value
    } = this.data;
    if (sgid === undefined || attr === undefined) {
      return false;
    }
    const sgroup = restruct.molecule.sgroups.get(sgid);
    if (!sgroup) return false;
    return sgroup.checkAttr(attr, value);
  }
}

exports.SGroupAttr = SGroupAttr;
//# sourceMappingURL=SGroupAttr.js.map
