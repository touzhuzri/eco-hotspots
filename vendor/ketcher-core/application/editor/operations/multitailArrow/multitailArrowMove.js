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

var OperationType = require('../OperationType.js');
var scale = require('../../../../domain/helpers/scale.js');
require('../../../../domain/constants/generics.js');
require('../../../../domain/helpers/attachmentPointCalculations.js');
var BaseOperation = require('../BaseOperation.js');

class MultitailArrowMove extends BaseOperation.BaseOperation {
  id;
  offset;
  constructor(id, offset) {
    super(OperationType.OperationType.MULTITAIL_ARROW_MOVE);
    this.id = id;
    this.offset = offset;
  }
  execute(reStruct) {
    const renderItem = reStruct.multitailArrows.get(this.id);
    const item = reStruct.molecule.multitailArrows.get(this.id);
    if (!item || !renderItem) {
      return;
    }
    const scaledOffset = scale.Scale.modelToCanvas(this.offset, reStruct.render.options);
    renderItem.visel.translate(scaledOffset);
    item.move(this.offset);
  }
  invert() {
    return new MultitailArrowMove(this.id, this.offset.negated());
  }
  isDummy() {
    return this.offset.x === 0 && this.offset.y === 0;
  }
}

exports.MultitailArrowMove = MultitailArrowMove;
//# sourceMappingURL=multitailArrowMove.js.map
