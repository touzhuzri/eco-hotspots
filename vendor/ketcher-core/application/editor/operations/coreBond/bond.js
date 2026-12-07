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

function addBondToMoleculeStruct(bond, bondInMoleculeStruct) {
  const moleculeStruct = bond.firstAtom.monomer.monomerItem.struct;
  moleculeStruct.bonds.set(bond.bondIdInMicroMode, bondInMoleculeStruct);
}
function deleteBondFromMoleculeStruct(bond) {
  const moleculeStruct = bond.firstAtom.monomer.monomerItem.struct;
  const bondInMoleculeStruct = moleculeStruct.bonds.get(bond.bondIdInMicroMode);
  moleculeStruct.bonds.delete(bond.bondIdInMicroMode);
  return bondInMoleculeStruct;
}
class BondAddOperation {
  addBondChangeModel;
  deleteBondChangeModel;
  bond;
  bondInMoleculeStruct;
  priority = 1;
  constructor(addBondChangeModel, deleteBondChangeModel) {
    this.addBondChangeModel = addBondChangeModel;
    this.deleteBondChangeModel = deleteBondChangeModel;
    this.bond = this.addBondChangeModel();
  }
  execute() {
    this.bond = this.addBondChangeModel(this.bond);
    if (this.bondInMoleculeStruct) {
      addBondToMoleculeStruct(this.bond, this.bondInMoleculeStruct);
    }
  }
  invert() {
    if (this.bond) {
      this.deleteBondChangeModel(this.bond);
    }
    this.bondInMoleculeStruct = deleteBondFromMoleculeStruct(this.bond);
  }
  executeAfterAllOperations(renderersManager) {
    renderersManager.addBond(this.bond);
  }
  invertAfterAllOperations(renderersManager) {
    renderersManager.deleteBond(this.bond);
  }
}
class BondDeleteOperation {
  bond;
  deleteBondChangeModel;
  addBondChangeModel;
  bondInMoleculeStruct;
  priority = 1;
  constructor(bond, deleteBondChangeModel, addBondChangeModel) {
    this.bond = bond;
    this.deleteBondChangeModel = deleteBondChangeModel;
    this.addBondChangeModel = addBondChangeModel;
  }
  execute() {
    this.deleteBondChangeModel(this.bond);
    this.bondInMoleculeStruct = deleteBondFromMoleculeStruct(this.bond);
  }
  invert() {
    this.addBondChangeModel(this.bond);
    if (this.bondInMoleculeStruct) {
      addBondToMoleculeStruct(this.bond, this.bondInMoleculeStruct);
    }
  }
  executeAfterAllOperations(renderersManager) {
    renderersManager.deleteBond(this.bond);
    renderersManager.rerenderSGroups();
  }
  invertAfterAllOperations(renderersManager) {
    renderersManager.addBond(this.bond);
    renderersManager.rerenderSGroups();
  }
}

exports.BondAddOperation = BondAddOperation;
exports.BondDeleteOperation = BondDeleteOperation;
//# sourceMappingURL=bond.js.map
