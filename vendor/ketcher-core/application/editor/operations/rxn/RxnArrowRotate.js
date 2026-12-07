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

var utils = require('../../shared/utils.js');
var OperationType = require('../OperationType.js');
var BaseOperation = require('../BaseOperation.js');

class RxnArrowRotate extends BaseOperation.BaseOperation {
  data;
  constructor(id, angle, center, noinvalidate) {
    super(OperationType.OperationType.RXN_ARROW_ROTATE);
    this.data = {
      id,
      angle,
      center,
      noinvalidate
    };
  }
  execute(reStruct) {
    const degree = utils["default"].degrees(this.data.angle);
    const arrowId = this.data.id;
    const arrow = reStruct.molecule.rxnArrows.get(arrowId);
    if (arrow) {
      arrow.pos = arrow.pos.map(p => p.rotateAroundOrigin(degree, this.data.center));
    }
    const options = reStruct.render.options;
    const drawingCenter = this.data.center.scaled(options.microModeScale).add(options.offset);
    reStruct.rxnArrows.get(arrowId)?.visel.rotate(degree, drawingCenter);
    if (!this.data.noinvalidate) {
      BaseOperation.BaseOperation.invalidateItem(reStruct, 'rxnArrows', arrowId, 1);
    }
  }
  invert() {
    const move = new RxnArrowRotate(this.data.id, -this.data.angle, this.data.center, this.data.noinvalidate);
    return move;
  }
  isDummy() {
    return this.data.angle === 0;
  }
}

exports.RxnArrowRotate = RxnArrowRotate;
//# sourceMappingURL=RxnArrowRotate.js.map
