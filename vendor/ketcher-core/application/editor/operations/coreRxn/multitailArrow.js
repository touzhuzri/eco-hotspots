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

class MultitailArrowAddOperation {
  addArrowChangeModel;
  deleteArrowChangeModel;
  multitailArrow;
  priority = 2;
  constructor(addArrowChangeModel, deleteArrowChangeModel) {
    this.addArrowChangeModel = addArrowChangeModel;
    this.deleteArrowChangeModel = deleteArrowChangeModel;
    this.multitailArrow = this.addArrowChangeModel();
  }
  execute(renderersManager) {
    this.multitailArrow = this.addArrowChangeModel(this.multitailArrow);
    renderersManager.addMultitailArrow(this.multitailArrow);
  }
  invert(renderersManager) {
    if (this.multitailArrow) {
      this.deleteArrowChangeModel(this.multitailArrow);
      renderersManager.deleteMultitailArrow(this.multitailArrow);
    }
  }
}
class MultitailArrowDeleteOperation {
  multitailArrow;
  deleteArrowChangeModel;
  addArrowChangeModel;
  priority = 2;
  constructor(multitailArrow, deleteArrowChangeModel, addArrowChangeModel) {
    this.multitailArrow = multitailArrow;
    this.deleteArrowChangeModel = deleteArrowChangeModel;
    this.addArrowChangeModel = addArrowChangeModel;
  }
  execute(renderersManager) {
    this.deleteArrowChangeModel(this.multitailArrow);
    renderersManager.deleteMultitailArrow(this.multitailArrow);
  }
  invert(renderersManager) {
    this.addArrowChangeModel(this.multitailArrow);
    renderersManager.addMultitailArrow(this.multitailArrow);
  }
}

exports.MultitailArrowAddOperation = MultitailArrowAddOperation;
exports.MultitailArrowDeleteOperation = MultitailArrowDeleteOperation;
//# sourceMappingURL=multitailArrow.js.map
