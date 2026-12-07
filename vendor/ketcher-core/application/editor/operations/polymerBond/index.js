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

class PolymerBondAddOperation {
  addPolymerBondChangeModel;
  deletePolymerBondChangeModel;
  polymerBond;
  priority = 1;
  constructor(addPolymerBondChangeModel, deletePolymerBondChangeModel) {
    this.addPolymerBondChangeModel = addPolymerBondChangeModel;
    this.deletePolymerBondChangeModel = deletePolymerBondChangeModel;
    this.polymerBond = this.addPolymerBondChangeModel();
  }
  execute(renderersManager) {
    this.polymerBond = this.addPolymerBondChangeModel(this.polymerBond);
    renderersManager.addPolymerBond(this.polymerBond);
  }
  invert(renderersManager) {
    this.deletePolymerBondChangeModel(this.polymerBond);
    renderersManager.deletePolymerBond(this.polymerBond);
  }
}
class PolymerBondDeleteOperation {
  polymerBond;
  deletePolymerBondChangeModel;
  finishPolymerBondCreationModelChange;
  priority = -1;
  constructor(polymerBond, deletePolymerBondChangeModel, finishPolymerBondCreationModelChange) {
    this.polymerBond = polymerBond;
    this.deletePolymerBondChangeModel = deletePolymerBondChangeModel;
    this.finishPolymerBondCreationModelChange = finishPolymerBondCreationModelChange;
    this.deletePolymerBondChangeModel();
  }
  execute(renderersManager) {
    this.deletePolymerBondChangeModel();
    renderersManager.deletePolymerBond(this.polymerBond);
  }
  invert(renderersManager) {
    this.polymerBond = this.finishPolymerBondCreationModelChange(this.polymerBond);
    renderersManager.addPolymerBond(this.polymerBond);
  }
}
class PolymerBondMoveOperation {
  polymerBond;
  constructor(polymerBond) {
    this.polymerBond = polymerBond;
  }
  execute(renderersManager) {
    renderersManager.movePolymerBond(this.polymerBond);
  }
  invert() {
  }
}
class PolymerBondSnapToMonomersOperation {
  polymerBond;
  constructor(polymerBond) {
    this.polymerBond = polymerBond;
  }
  snap(renderersManager) {
    this.polymerBond.moveToLinkedEntities();
    renderersManager.movePolymerBond(this.polymerBond);
  }
  execute(renderersManager) {
    this.snap(renderersManager);
  }
  invert(renderersManager) {
    this.snap(renderersManager);
  }
}
class PolymerBondShowInfoOperation {
  polymerBond;
  constructor(polymerBond) {
    this.polymerBond = polymerBond;
  }
  execute(renderersManager) {
    renderersManager.showPolymerBondInformation(this.polymerBond);
  }
  invert() {
  }
}
class PolymerBondCancelCreationOperation {
  polymerBond;
  secondMonomer;
  constructor(polymerBond, secondMonomer) {
    this.polymerBond = polymerBond;
    this.secondMonomer = secondMonomer;
  }
  execute(renderersManager) {
    renderersManager.cancelPolymerBondCreation(this.polymerBond, this.secondMonomer);
  }
  invert() {
  }
}
class PolymerBondFinishCreationOperation {
  finishPolymerBondCreationModelChange;
  deletePolymerBondCreationModelChange;
  polymerBond;
  priority = 1;
  constructor(finishPolymerBondCreationModelChange, deletePolymerBondCreationModelChange) {
    this.finishPolymerBondCreationModelChange = finishPolymerBondCreationModelChange;
    this.deletePolymerBondCreationModelChange = deletePolymerBondCreationModelChange;
    this.polymerBond = this.finishPolymerBondCreationModelChange();
  }
  execute(renderersManager) {
    this.polymerBond = this.finishPolymerBondCreationModelChange(this.polymerBond);
    renderersManager.finishPolymerBondCreation(this.polymerBond);
  }
  invert(renderersManager) {
    this.deletePolymerBondCreationModelChange(this.polymerBond);
    renderersManager.deletePolymerBond(this.polymerBond);
  }
}
class SelectLayoutModeOperation {
  _onExecute;
  _onInvert;
  mode;
  prevMode;
  onExecute;
  onInvert;
  constructor(_onExecute, _onInvert, mode, prevMode) {
    this._onExecute = _onExecute;
    this._onInvert = _onInvert;
    this.mode = mode;
    this.prevMode = prevMode;
    this.onExecute = _onExecute;
    this.onInvert = _onInvert;
  }
  execute() {
    this.onExecute();
  }
  invert() {
    this.onInvert();
  }
}
class ReconnectPolymerBondOperation {
  reconnectPolymerBondModelChange;
  revertReconnectPolymerBondModelChange;
  polymerBond;
  constructor(reconnectPolymerBondModelChange, revertReconnectPolymerBondModelChange) {
    this.reconnectPolymerBondModelChange = reconnectPolymerBondModelChange;
    this.revertReconnectPolymerBondModelChange = revertReconnectPolymerBondModelChange;
  }
  execute(renderersManager) {
    this.polymerBond = this.reconnectPolymerBondModelChange();
    renderersManager.redrawDrawingEntity(this.polymerBond, false, true);
  }
  invert(renderersManager) {
    this.polymerBond = this.revertReconnectPolymerBondModelChange();
    renderersManager.redrawDrawingEntity(this.polymerBond, false, true);
  }
}

exports.PolymerBondAddOperation = PolymerBondAddOperation;
exports.PolymerBondCancelCreationOperation = PolymerBondCancelCreationOperation;
exports.PolymerBondDeleteOperation = PolymerBondDeleteOperation;
exports.PolymerBondFinishCreationOperation = PolymerBondFinishCreationOperation;
exports.PolymerBondMoveOperation = PolymerBondMoveOperation;
exports.PolymerBondShowInfoOperation = PolymerBondShowInfoOperation;
exports.PolymerBondSnapToMonomersOperation = PolymerBondSnapToMonomersOperation;
exports.ReconnectPolymerBondOperation = ReconnectPolymerBondOperation;
exports.SelectLayoutModeOperation = SelectLayoutModeOperation;
//# sourceMappingURL=index.js.map
