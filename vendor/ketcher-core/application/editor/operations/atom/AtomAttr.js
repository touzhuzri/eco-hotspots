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

class AtomAttr extends BaseOperation.BaseOperation {
  data;
  data2;
  constructor(atomId, attribute, value) {
    super(OperationType.OperationType.ATOM_ATTR, OperationType.OperationPriority.ATOM_ATTR);
    this.data = {
      aid: atomId,
      attribute,
      value
    };
    this.data2 = null;
  }
  execute(restruct) {
    if (this.data) {
      const {
        aid,
        attribute,
        value
      } = this.data;
      if (aid === undefined || attribute === undefined) {
        return;
      }
      const atom = restruct.molecule.atoms.get(aid);
      if (!atom) return;
      this.data2 ??= {
        aid,
        attribute,
        value: Reflect.get(atom, attribute)
      };
      Reflect.set(atom, attribute, value);
      BaseOperation.BaseOperation.invalidateAtom(restruct, aid);
    }
  }
  invert() {
    const inverted = new AtomAttr();
    inverted.data = this.data2;
    inverted.data2 = this.data;
    return inverted;
  }
  isDummy(restruct) {
    const data = this.data;
    if (!data) {
      return false;
    }
    const {
      aid,
      attribute,
      value
    } = data;
    if (aid === undefined || attribute === undefined) {
      return false;
    }
    const atom = restruct.molecule.atoms.get(aid);
    if (!atom) {
      return false;
    }
    return Reflect.get(atom, attribute) === value;
  }
}

exports.AtomAttr = AtomAttr;
//# sourceMappingURL=AtomAttr.js.map
