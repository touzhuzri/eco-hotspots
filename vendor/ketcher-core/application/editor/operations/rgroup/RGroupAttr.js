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

class RGroupAttr extends BaseOperation.BaseOperation {
  data;
  data2;
  constructor(rgroupId, attribute, value) {
    super(OperationType.OperationType.R_GROUP_ATTR);
    this.data = {
      rgid: rgroupId,
      attribute,
      value
    };
    this.data2 = null;
  }
  execute(restruct) {
    if (!this.data) {
      return;
    }
    const {
      rgid,
      attribute,
      value
    } = this.data;
    if (rgid === undefined || attribute === undefined || value === undefined) {
      return;
    }
    const rgp = restruct.molecule.rgroups.get(rgid);
    if (!rgp) {
      return;
    }
    this.data2 ??= {
      rgid,
      attribute,
      value: rgp[attribute]
    };
    rgp[attribute] = value;
    BaseOperation.BaseOperation.invalidateItem(restruct, 'rgroups', rgid);
  }
  invert() {
    const inverted = new RGroupAttr();
    inverted.data = this.data2;
    inverted.data2 = this.data;
    return inverted;
  }
  isDummy(restruct) {
    if (!this.data) {
      return false;
    }
    const {
      rgid,
      attribute,
      value
    } = this.data;
    if (rgid === undefined || attribute === undefined) {
      return false;
    }
    const rgroup = restruct.molecule.rgroups.get(rgid);
    return rgroup ? rgroup[attribute] === value : false;
  }
}

exports.RGroupAttr = RGroupAttr;
//# sourceMappingURL=RGroupAttr.js.map
