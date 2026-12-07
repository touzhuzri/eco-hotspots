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
require('../../../../domain/constants/elements.js');
require('../../../../domain/constants/element.types.js');
require('../../../../domain/constants/generics.js');
var multitailArrow = require('../../../../domain/constants/multitailArrow.js');
require('../../../../domain/constants/chains.js');
require('../../../../domain/constants/monomers.js');

class MultitailArrowResizeTailHead extends BaseOperation.BaseOperation {
  id;
  offset;
  isHead;
  constructor(id, offset, isHead) {
    super(OperationType.OperationType.MULTITAIL_ARROW_RESIZE_HEAD_TAIL);
    this.id = id;
    this.offset = offset;
    this.isHead = isHead;
  }
  execute(reStruct) {
    const multitailArrow$1 = reStruct.molecule.multitailArrows.get(this.id);
    if (!multitailArrow$1) {
      return;
    }
    this.offset = this.isHead ? multitailArrow$1.resizeHead(this.offset) : multitailArrow$1.resizeTails(this.offset);
    BaseOperation.BaseOperation.invalidateItem(reStruct, multitailArrow.MULTITAIL_ARROW_KEY, this.id, 1);
  }
  invert() {
    return new MultitailArrowResizeTailHead(this.id, -this.offset, this.isHead);
  }
}

exports.MultitailArrowResizeTailHead = MultitailArrowResizeTailHead;
//# sourceMappingURL=multitailArrowResizeTailHead.js.map
