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

class FragmentDelete extends BaseOperation.BaseOperation {
  frid;
  static InverseConstructor;
  constructor(fragmentId) {
    super(OperationType.OperationType.FRAGMENT_DELETE, 100);
    this.frid = fragmentId;
  }
  execute(restruct) {
    const struct = restruct.molecule;
    if (!struct.frags.get(this.frid)) {
      return;
    }
    BaseOperation.BaseOperation.invalidateItem(restruct, 'frags', this.frid, 1);
    restruct.frags.delete(this.frid);
    restruct.markItemRemoved();
    struct.frags.delete(this.frid);
    const enhancedFalg = restruct.enhancedFlags.get(this.frid);
    if (!enhancedFalg) return;
    restruct.clearVisel(enhancedFalg.visel);
    restruct.enhancedFlags.delete(this.frid);
  }
  invert() {
    return new FragmentDelete.InverseConstructor(this.frid);
  }
}

exports.FragmentDelete = FragmentDelete;
//# sourceMappingURL=FragmentDelete.js.map
