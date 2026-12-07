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

class SGroupAddOperation {
  addSGroupChangeModel;
  deleteSGroupChangeModel;
  sgroupDrawingEntity;
  priority = 2;
  constructor(addSGroupChangeModel, deleteSGroupChangeModel) {
    this.addSGroupChangeModel = addSGroupChangeModel;
    this.deleteSGroupChangeModel = deleteSGroupChangeModel;
    this.sgroupDrawingEntity = this.addSGroupChangeModel();
  }
  execute(renderersManager) {
    this.sgroupDrawingEntity = this.addSGroupChangeModel(this.sgroupDrawingEntity);
    renderersManager.addSGroup(this.sgroupDrawingEntity);
  }
  invert(renderersManager) {
    this.deleteSGroupChangeModel(this.sgroupDrawingEntity);
    renderersManager.deleteSGroup(this.sgroupDrawingEntity);
  }
}
class SGroupDeleteOperation {
  sgroupDrawingEntity;
  deleteSGroupChangeModel;
  addSGroupChangeModel;
  priority = 2;
  constructor(sgroupDrawingEntity, deleteSGroupChangeModel, addSGroupChangeModel) {
    this.sgroupDrawingEntity = sgroupDrawingEntity;
    this.deleteSGroupChangeModel = deleteSGroupChangeModel;
    this.addSGroupChangeModel = addSGroupChangeModel;
  }
  execute(renderersManager) {
    this.deleteSGroupChangeModel(this.sgroupDrawingEntity);
    renderersManager.deleteSGroup(this.sgroupDrawingEntity);
  }
  invert(renderersManager) {
    this.addSGroupChangeModel(this.sgroupDrawingEntity);
    renderersManager.addSGroup(this.sgroupDrawingEntity);
  }
}

exports.SGroupAddOperation = SGroupAddOperation;
exports.SGroupDeleteOperation = SGroupDeleteOperation;
//# sourceMappingURL=sgroup.js.map
