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

class RxnArrowAddOperation {
  addArrowChangeModel;
  deleteArrowChangeModel;
  rxnArrow;
  priority = 2;
  constructor(addArrowChangeModel, deleteArrowChangeModel) {
    this.addArrowChangeModel = addArrowChangeModel;
    this.deleteArrowChangeModel = deleteArrowChangeModel;
    this.rxnArrow = this.addArrowChangeModel();
  }
  execute(renderersManager) {
    this.rxnArrow = this.addArrowChangeModel(this.rxnArrow);
    renderersManager.addRxnArrow(this.rxnArrow);
  }
  invert(renderersManager) {
    if (this.rxnArrow) {
      this.deleteArrowChangeModel(this.rxnArrow);
      renderersManager.deleteRxnArrow(this.rxnArrow);
    }
  }
}
class RxnArrowDeleteOperation {
  rxnArrow;
  deleteArrowChangeModel;
  addArrowChangeModel;
  priority = 2;
  constructor(rxnArrow, deleteArrowChangeModel, addArrowChangeModel) {
    this.rxnArrow = rxnArrow;
    this.deleteArrowChangeModel = deleteArrowChangeModel;
    this.addArrowChangeModel = addArrowChangeModel;
  }
  execute(renderersManager) {
    this.deleteArrowChangeModel(this.rxnArrow);
    renderersManager.deleteRxnArrow(this.rxnArrow);
  }
  invert(renderersManager) {
    this.addArrowChangeModel(this.rxnArrow);
    renderersManager.addRxnArrow(this.rxnArrow);
  }
}

exports.RxnArrowAddOperation = RxnArrowAddOperation;
exports.RxnArrowDeleteOperation = RxnArrowDeleteOperation;
//# sourceMappingURL=rxnArrow.js.map
