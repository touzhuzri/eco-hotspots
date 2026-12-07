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
var sgroup = require('../../../../domain/entities/sgroup.js');
require('../../../../utilities/runAsyncAction.js');
require('../../../../utilities/KetcherLogger.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');
var assert = require('../../../../utilities/assert.js');

class SGroupAtomAdd extends BaseOperation.BaseOperation {
  data;
  constructor(sgroupId, aid) {
    super(OperationType.OperationType.S_GROUP_ATOM_ADD, OperationType.OperationPriority.S_GROUP_ATOM_ADD);
    this.data = {
      sgid: sgroupId,
      aid
    };
  }
  execute(restruct) {
    const {
      aid,
      sgid
    } = this.data;
    if (aid === undefined || sgid === undefined) {
      return;
    }
    const struct = restruct.molecule;
    const atom = struct.atoms.get(aid);
    const sgroup = struct.sgroups.get(sgid);
    assert.assert(atom, `OpSGroupAtomAdd: Atom ${aid} not found`);
    assert.assert(sgroup, `OpSGroupAtomAdd: S-Group ${sgid} not found`);
    if (sgroup.atoms.indexOf(aid) >= 0) {
      return;
    }
    struct.atomAddToSGroup(sgid, aid);
    BaseOperation.BaseOperation.invalidateAtom(restruct, aid);
  }
}
class SGroupAtomRemove extends BaseOperation.BaseOperation {
  data;
  constructor(sgroupId, aid) {
    super(OperationType.OperationType.S_GROUP_ATOM_REMOVE, OperationType.OperationPriority.S_GROUP_ATOM_REMOVE);
    this.data = {
      sgid: sgroupId,
      aid
    };
  }
  execute(restruct) {
    const {
      aid,
      sgid
    } = this.data;
    if (aid === undefined || sgid === undefined) {
      return;
    }
    const struct = restruct.molecule;
    const atom = struct.atoms.get(aid);
    const sgroup$1 = struct.sgroups.get(sgid);
    if (!atom || !sgroup$1) {
      return;
    }
    sgroup.SGroup.removeAtom(sgroup$1, aid);
    atom.sgs.delete(sgid);
    BaseOperation.BaseOperation.invalidateAtom(restruct, aid);
  }
}
SGroupAtomAdd.InverseConstructor = SGroupAtomRemove;
SGroupAtomRemove.InverseConstructor = SGroupAtomAdd;

exports.SGroupAtomAdd = SGroupAtomAdd;
exports.SGroupAtomRemove = SGroupAtomRemove;
//# sourceMappingURL=sgroupAtom.js.map
