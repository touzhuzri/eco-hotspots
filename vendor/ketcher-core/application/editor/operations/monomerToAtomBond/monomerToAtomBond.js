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

class MonomerToAtomBondAddOperation {
  addMonomerToAtomBondChangeModel;
  deleteMonomerToAtomBondChangeModel;
  monomerToAtomBond;
  constructor(addMonomerToAtomBondChangeModel, deleteMonomerToAtomBondChangeModel) {
    this.addMonomerToAtomBondChangeModel = addMonomerToAtomBondChangeModel;
    this.deleteMonomerToAtomBondChangeModel = deleteMonomerToAtomBondChangeModel;
    this.monomerToAtomBond = this.addMonomerToAtomBondChangeModel();
  }
  execute(renderersManager) {
    this.monomerToAtomBond = this.addMonomerToAtomBondChangeModel(this.monomerToAtomBond);
    renderersManager.addMonomerToAtomBond(this.monomerToAtomBond);
  }
  invert(renderersManager) {
    if (this.monomerToAtomBond) {
      this.deleteMonomerToAtomBondChangeModel(this.monomerToAtomBond);
      renderersManager.deleteMonomerToAtomBond(this.monomerToAtomBond);
    }
  }
}
class MonomerToAtomBondDeleteOperation {
  monomerToAtomBond;
  deleteMonomerToAtomBondChangeModel;
  addMonomerToAtomBondChangeModel;
  constructor(monomerToAtomBond, deleteMonomerToAtomBondChangeModel, addMonomerToAtomBondChangeModel) {
    this.monomerToAtomBond = monomerToAtomBond;
    this.deleteMonomerToAtomBondChangeModel = deleteMonomerToAtomBondChangeModel;
    this.addMonomerToAtomBondChangeModel = addMonomerToAtomBondChangeModel;
  }
  execute(renderersManager) {
    this.deleteMonomerToAtomBondChangeModel(this.monomerToAtomBond);
    renderersManager.deleteMonomerToAtomBond(this.monomerToAtomBond);
  }
  invert(_renderersManager) {
    this.addMonomerToAtomBondChangeModel(this.monomerToAtomBond);
  }
  invertAfterAllOperations(renderersManager) {
    renderersManager.addMonomerToAtomBond(this.monomerToAtomBond);
  }
}

exports.MonomerToAtomBondAddOperation = MonomerToAtomBondAddOperation;
exports.MonomerToAtomBondDeleteOperation = MonomerToAtomBondDeleteOperation;
//# sourceMappingURL=monomerToAtomBond.js.map
