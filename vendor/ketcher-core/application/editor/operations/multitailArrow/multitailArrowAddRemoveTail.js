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

class MultitailArrowAddTail extends BaseOperation.BaseOperation {
  itemId;
  tailId;
  coordinate;
  constructor(itemId, tailId, coordinate) {
    super(OperationType.OperationType.MULTITAIL_ARROW_ADD_TAIL);
    this.itemId = itemId;
    this.tailId = tailId;
    this.coordinate = coordinate;
  }
  execute(reStruct) {
    const reMultitailArrow = reStruct.multitailArrows.get(this.itemId);
    const multitailArrow = reStruct.molecule.multitailArrows.get(this.itemId);
    if (!reMultitailArrow || !multitailArrow) {
      return;
    }
    this.tailId = multitailArrow.addTail(this.tailId, this.coordinate);
    BaseOperation.BaseOperation.invalidateItem(reStruct, 'multitailArrows', this.itemId, 1);
  }
  invert() {
    if (this.tailId === undefined) {
      throw new Error('MultitailArrowAddTail.invert() called before execute()');
    }
    return new MultitailArrowRemoveTail(this.itemId, this.tailId);
  }
}
class MultitailArrowRemoveTail extends BaseOperation.BaseOperation {
  itemId;
  tailId;
  coordinate;
  constructor(itemId, tailId) {
    super(OperationType.OperationType.MULTITAIL_ARROW_REMOVE_TAIL);
    this.itemId = itemId;
    this.tailId = tailId;
  }
  execute(reStruct) {
    const reMultitailArrow = reStruct.multitailArrows.get(this.itemId);
    const multitailArrow = reStruct.molecule.multitailArrows.get(this.itemId);
    this.coordinate = multitailArrow?.getTailCoordinate(this.tailId);
    if (!reMultitailArrow || !multitailArrow || !this.coordinate) {
      return;
    }
    multitailArrow.removeTail(this.tailId);
    BaseOperation.BaseOperation.invalidateItem(reStruct, 'multitailArrows', this.itemId, 1);
  }
  invert() {
    return new MultitailArrowAddTail(this.itemId, this.tailId, this.coordinate);
  }
}

exports.MultitailArrowAddTail = MultitailArrowAddTail;
exports.MultitailArrowRemoveTail = MultitailArrowRemoveTail;
//# sourceMappingURL=multitailArrowAddRemoveTail.js.map
