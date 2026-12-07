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

var BaseOperation = require('./BaseOperation.js');
var OperationType = require('./OperationType.js');

class RestoreDescriptorsPosition extends BaseOperation.BaseOperation {
  history;
  static InverseConstructor;
  constructor(history) {
    super(OperationType.OperationType.RESTORE_DESCRIPTORS_POSITION);
    this.history = history;
  }
  execute(restruct) {
    const struct = restruct.molecule;
    const sgroups = Array.from(struct.sgroups.values());
    sgroups.forEach(sgroup => {
      sgroup.pp = this.history[sgroup.id];
      struct.sgroups.set(sgroup.id, sgroup);
      BaseOperation.BaseOperation.invalidateItem(restruct, 'sgroupData', sgroup.id, 1);
    });
  }
  invert() {
    return new RestoreDescriptorsPosition.InverseConstructor();
  }
}

exports.RestoreDescriptorsPosition = RestoreDescriptorsPosition;
//# sourceMappingURL=RestoreDescriptorsPosition.js.map
