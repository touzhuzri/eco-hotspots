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

var scale = require('../../../../domain/helpers/scale.js');
require('../../../../domain/constants/generics.js');
require('../../../../domain/helpers/attachmentPointCalculations.js');
var BaseOperation = require('../BaseOperation.js');
var OperationType = require('../OperationType.js');

class RxnArrowMove extends BaseOperation.BaseOperation {
  data;
  constructor(id, d, noinvalidate) {
    super(OperationType.OperationType.RXN_ARROW_MOVE);
    this.data = {
      id,
      d,
      noinvalidate
    };
  }
  execute(restruct) {
    const struct = restruct.molecule;
    const id = this.data.id;
    const d = this.data.d;
    if (id === undefined || d === undefined) return;
    const item = struct.rxnArrows.get(id);
    if (!item) return;
    item.pos.forEach(p => p.add_(d));
    const reItem = restruct.rxnArrows.get(id);
    if (!reItem) return;
    reItem.visel.translate(scale.Scale.modelToCanvas(d, restruct.render.options));
    this.data.d = d.negated();
    if (!this.data.noinvalidate) {
      BaseOperation.BaseOperation.invalidateItem(restruct, 'rxnArrows', id, 1);
    }
  }
  invert() {
    const move = new RxnArrowMove(this.data.id, this.data.d, this.data.noinvalidate);
    move.data = this.data;
    return move;
  }
  isDummy() {
    const {
      d
    } = this.data;
    return d?.x === 0 && d?.y === 0;
  }
}

exports.RxnArrowMove = RxnArrowMove;
//# sourceMappingURL=RxnArrowMove.js.map
