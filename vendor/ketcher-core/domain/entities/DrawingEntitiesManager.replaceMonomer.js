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

var Command = require('./Command.js');
var HydrogenBond = require('./HydrogenBond.js');
var types = require('../../application/editor/tools/types.js');
require('../../utilities/runAsyncAction.js');
require('../../utilities/KetcherLogger.js');
require('../../utilities/keynorm.js');
require('react-device-detect');
require('../../utilities/clipboardUtils.js');
var assert = require('../../utilities/assert.js');

function replaceMonomer(drawingEntitiesManager, monomer, newMonomerItem) {
  const command = new Command.Command();
  const polymerBondInfoList = Array.from(drawingEntitiesManager.polymerBonds).filter(([_id, bond]) => {
    return bond.firstMonomer === monomer || bond.secondMonomer === monomer;
  }).map(([id, bond]) => {
    return {
      id,
      firstMonomer: bond.firstMonomer,
      firstMonomerAttachmentPoint: bond.firstMonomerAttachmentPoint,
      secondMonomer: bond.secondMonomer,
      secondMonomerAttachmentPoint: bond.secondMonomerAttachmentPoint,
      bondType: bond instanceof HydrogenBond.HydrogenBond ? types.MACROMOLECULES_BOND_TYPES.HYDROGEN : types.MACROMOLECULES_BOND_TYPES.SINGLE,
      bond
    };
  });
  const monomerToAtomBondInfoList = Array.from(drawingEntitiesManager.monomerToAtomBonds).filter(([_id, bond]) => {
    return bond.monomer === monomer;
  }).map(([id, bond]) => {
    const attachmentPointEntry = Object.entries(monomer.attachmentPointsToBonds).find(entry => entry[1] === bond);
    if (!attachmentPointEntry) {
      throw new Error('Monomer to atom bond requires an attachment point reference');
    }
    const [attachmentPoint] = attachmentPointEntry;
    return {
      id,
      monomer: bond.monomer,
      attachmentPoint,
      atom: bond.atom,
      bond
    };
  });
  for (const polymerBondInfo of polymerBondInfoList) {
    assert.assert(polymerBondInfo.bond);
    polymerBondInfo.bond.turnOnSelection();
    command.merge(drawingEntitiesManager.deletePolymerBond(polymerBondInfo.bond));
    delete polymerBondInfo.bond;
  }
  for (const monomerToAtomBondInfo of monomerToAtomBondInfoList) {
    assert.assert(monomerToAtomBondInfo.bond);
    command.merge(drawingEntitiesManager.deleteMonomerToAtomBond(monomerToAtomBondInfo.bond));
    delete monomerToAtomBondInfo.bond;
  }
  command.merge(drawingEntitiesManager.deleteMonomer(monomer, true));
  const newMonomer = drawingEntitiesManager.createMonomer(newMonomerItem, monomer.position);
  command.merge(drawingEntitiesManager.addMonomer(new Proxy(newMonomerItem, {}), monomer.position, newMonomer));
  for (const polymerBondInfo of polymerBondInfoList) {
    if (!polymerBondInfo.firstMonomerAttachmentPoint || !polymerBondInfo.secondMonomerAttachmentPoint || !polymerBondInfo.secondMonomer) throw new Error('Polymer bond requires both monomers and attachment points defined');
    command.merge(drawingEntitiesManager.createPolymerBond(polymerBondInfo.firstMonomer === monomer ? newMonomer : polymerBondInfo.firstMonomer, polymerBondInfo.secondMonomer === monomer ? newMonomer : polymerBondInfo.secondMonomer, polymerBondInfo.firstMonomerAttachmentPoint, polymerBondInfo.secondMonomerAttachmentPoint, polymerBondInfo.bondType));
  }
  for (const monomerToAtomBondInfo of monomerToAtomBondInfoList) {
    command.merge(drawingEntitiesManager.addMonomerToAtomBond(monomerToAtomBondInfo.monomer, monomerToAtomBondInfo.atom, monomerToAtomBondInfo.attachmentPoint));
  }
  return command;
}

exports.replaceMonomer = replaceMonomer;
//# sourceMappingURL=DrawingEntitiesManager.replaceMonomer.js.map
