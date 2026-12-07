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

class SGroupDataMove extends BaseOperation.BaseOperation {
  data;
  constructor(id, d) {
    super(OperationType.OperationType.S_GROUP_DATA_MOVE);
    this.data = {
      id,
      d
    };
  }
  execute(restruct) {
    const {
      d,
      id
    } = this.data;
    if (id === undefined || d === undefined) return;
    const {
      sgroups
    } = restruct.molecule;
    const sgroup = sgroups.get(id);
    if (!sgroup) return;
    sgroup.pp?.add_(d);
    this.data.d = d.negated();
    BaseOperation.BaseOperation.invalidateItem(restruct, 'sgroupData', id, 1);
  }
  invert() {
    const inverted = new SGroupDataMove();
    inverted.data = this.data;
    return inverted;
  }
  isDummy() {
    const {
      d
    } = this.data;
    return d?.x === 0 && d?.y === 0;
  }
}

exports.SGroupDataMove = SGroupDataMove;
//# sourceMappingURL=SGroupDataMove.js.map
