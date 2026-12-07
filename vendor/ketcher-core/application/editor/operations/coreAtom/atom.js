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

require('../../../../utilities/runAsyncAction.js');
var KetcherLogger = require('../../../../utilities/KetcherLogger.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');

function addAtomToMoleculeStruct(atom, atomInMoleculeStruct, bondsInMoleculeStruct = []) {
  const moleculeStruct = atom.monomer.monomerItem.struct;
  moleculeStruct.atoms.set(atom.atomIdInMicroMode, atomInMoleculeStruct);
  bondsInMoleculeStruct.forEach(({
    bondId,
    bond
  }) => {
    moleculeStruct.bonds.set(bondId, bond);
  });
}
function deleteAtomFromMoleculeStruct(atom) {
  const moleculeStruct = atom.monomer.monomerItem.struct;
  const atomInMoleculeStruct = moleculeStruct.atoms.get(atom.atomIdInMicroMode);
  if (!atomInMoleculeStruct) {
    KetcherLogger.KetcherLogger.warn('Atom is not found in molecule struct during deletion');
    return;
  }
  const bondsInMoleculeStruct = moleculeStruct.bonds.filter((_, bond) => {
    return bond.begin === atom.atomIdInMicroMode || bond.end === atom.atomIdInMicroMode;
  });
  moleculeStruct.atoms.delete(atom.atomIdInMicroMode);
  bondsInMoleculeStruct.forEach((_, bondId) => {
    moleculeStruct.bonds.delete(bondId);
  });
  return {
    atomInMoleculeStruct,
    bondsInMoleculeStruct: [...bondsInMoleculeStruct.entries()].map(([bondId, bond]) => {
      return {
        bondId,
        bond
      };
    })
  };
}
class AtomAddOperation {
  addAtomChangeModel;
  deleteAtomChangeModel;
  atom;
  deletedMoleculeStructItems;
  priority = 2;
  constructor(addAtomChangeModel, deleteAtomChangeModel) {
    this.addAtomChangeModel = addAtomChangeModel;
    this.deleteAtomChangeModel = deleteAtomChangeModel;
    this.atom = this.addAtomChangeModel();
  }
  execute() {
    this.atom = this.addAtomChangeModel(this.atom);
    if (this.deletedMoleculeStructItems) {
      addAtomToMoleculeStruct(this.atom, this.deletedMoleculeStructItems.atomInMoleculeStruct, this.deletedMoleculeStructItems.bondsInMoleculeStruct);
    }
  }
  invert() {
    if (this.atom) {
      this.deleteAtomChangeModel(this.atom);
    }
    this.deletedMoleculeStructItems = deleteAtomFromMoleculeStruct(this.atom);
  }
  executeAfterAllOperations(renderersManager) {
    renderersManager.addAtom(this.atom);
  }
  invertAfterAllOperations(renderersManager) {
    renderersManager.deleteAtom(this.atom);
  }
}
class AtomDeleteOperation {
  atom;
  deleteAtomChangeModel;
  addAtomChangeModel;
  deletedMoleculeStructItems;
  priority = 2;
  constructor(atom, deleteAtomChangeModel, addAtomChangeModel) {
    this.atom = atom;
    this.deleteAtomChangeModel = deleteAtomChangeModel;
    this.addAtomChangeModel = addAtomChangeModel;
  }
  execute() {
    this.deleteAtomChangeModel();
    this.deletedMoleculeStructItems = deleteAtomFromMoleculeStruct(this.atom);
  }
  invert() {
    this.addAtomChangeModel(this.atom);
    if (this.deletedMoleculeStructItems) {
      addAtomToMoleculeStruct(this.atom, this.deletedMoleculeStructItems.atomInMoleculeStruct, this.deletedMoleculeStructItems.bondsInMoleculeStruct);
    }
  }
  invertAfterAllOperations(renderersManager) {
    renderersManager.addAtom(this.atom);
    renderersManager.rerenderSGroups();
  }
  executeAfterAllOperations(renderersManager) {
    renderersManager.deleteAtom(this.atom);
    renderersManager.rerenderSGroups();
  }
}

exports.AtomAddOperation = AtomAddOperation;
exports.AtomDeleteOperation = AtomDeleteOperation;
//# sourceMappingURL=atom.js.map
