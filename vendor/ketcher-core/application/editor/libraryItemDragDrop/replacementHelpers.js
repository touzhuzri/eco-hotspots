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

var monomers$1 = require('../../../domain/types/monomers.js');
require('../../../domain/types/entities.js');
var PolymerBond = require('../../../domain/entities/PolymerBond.js');
var MonomerToAtomBond = require('../../../domain/entities/MonomerToAtomBond.js');
var monomers = require('../../../domain/helpers/monomers.js');

function collectMonomerBonds(monomer) {
  const records = [];
  for (const apName in monomer.attachmentPointsToBonds) {
    const bond = monomer.attachmentPointsToBonds[apName];
    if (!bond) continue;
    let otherEntity = null;
    let otherAttachmentPoint = null;
    if (bond instanceof PolymerBond.PolymerBond) {
      otherEntity = bond.firstMonomer === monomer ? bond.secondMonomer ?? null : bond.firstMonomer;
      otherAttachmentPoint = bond.firstMonomer === monomer ? bond.secondMonomerAttachmentPoint ?? null : bond.firstMonomerAttachmentPoint ?? null;
    } else if (bond instanceof MonomerToAtomBond.MonomerToAtomBond) {
      otherEntity = null;
    }
    if (otherEntity) {
      records.push({
        attachmentPointName: apName,
        bond,
        otherEntity,
        otherAttachmentPointName: otherAttachmentPoint
      });
    }
  }
  for (const hydrogenBond of monomer.hydrogenBonds) {
    const otherMonomer = hydrogenBond.firstMonomer === monomer ? hydrogenBond.secondMonomer : hydrogenBond.firstMonomer;
    if (otherMonomer) {
      records.push({
        attachmentPointName: 'hydrogen',
        bond: hydrogenBond,
        otherEntity: otherMonomer,
        otherAttachmentPointName: null
      });
    }
  }
  return records;
}
function computeReestablishableBonds(originalBonds, newMonomer) {
  const reestablishable = [];
  const lost = [];
  for (const record of originalBonds) {
    if (record.attachmentPointName === 'hydrogen') {
      reestablishable.push(record);
      continue;
    }
    if (newMonomer.isAttachmentPointExistAndFree(record.attachmentPointName)) {
      reestablishable.push(record);
    } else {
      lost.push(record);
    }
  }
  return {
    reestablishable,
    lost
  };
}
function getPresetPhosphateFromSugar(sugar, position) {
  const sugarAP = position === 'left' ? 'R1' : 'R2';
  const phosphateAP = position === 'left' ? 'R2' : 'R1';
  const bond = sugar.attachmentPointsToBonds[sugarAP];
  if (bond instanceof PolymerBond.PolymerBond) {
    const other = bond.getAnotherMonomer(sugar);
    if (other && monomers.isPhosphateOrAmbiguousPhosphate(other) && other.getAttachmentPointByBond(bond) === phosphateAP) {
      return other;
    }
  }
  return null;
}
function getPresetSugarForMonomer(monomer, libraryPreset) {
  if (monomers.isSugarOrAmbiguousSugar(monomer)) {
    return monomer;
  }
  if (monomers.isRnaBaseOrAmbiguousRnaBase(monomer)) {
    return monomers.getSugarFromRnaBase(monomer) ?? null;
  }
  if (monomers.isPhosphateOrAmbiguousPhosphate(monomer)) {
    const preferredAP = (libraryPreset.phosphatePosition ?? 'right') === 'left' ? monomers$1.AttachmentPointName.R2 : monomers$1.AttachmentPointName.R1;
    const apOrder = preferredAP === monomers$1.AttachmentPointName.R1 ? [monomers$1.AttachmentPointName.R1, monomers$1.AttachmentPointName.R2] : [monomers$1.AttachmentPointName.R2, monomers$1.AttachmentPointName.R1];
    for (const apName of apOrder) {
      const bond = monomer.attachmentPointsToBonds[apName];
      if (bond instanceof PolymerBond.PolymerBond) {
        const other = bond.getAnotherMonomer(monomer);
        if (other && monomers.isSugarOrAmbiguousSugar(other)) {
          return other;
        }
      }
    }
  }
  return null;
}
function getMatchingPresetComponents(sugar, libraryPreset) {
  if (!monomers.isSugarOrAmbiguousSugar(sugar)) return null;
  const components = [sugar];
  if (libraryPreset.base) {
    const base = monomers.getRnaBaseFromSugar(sugar);
    if (!base) return null;
    components.push(base);
  }
  if (libraryPreset.phosphate) {
    const position = libraryPreset.phosphatePosition ?? 'right';
    const phosphate = getPresetPhosphateFromSugar(sugar, position);
    if (!phosphate) return null;
    components.push(phosphate);
  }
  return components;
}
function getPresetComponentRole(monomer) {
  if (monomers.isSugarOrAmbiguousSugar(monomer)) return 'sugar';
  if (monomers.isRnaBaseOrAmbiguousRnaBase(monomer)) return 'base';
  if (monomers.isPhosphateOrAmbiguousPhosphate(monomer)) return 'phosphate';
  return null;
}
const HYDROGEN = 'hydrogen';
function computeLostBondsForMonomerReplacement(oldMonomer, newFreeAPs) {
  return collectMonomerBonds(oldMonomer).filter(record => record.attachmentPointName !== HYDROGEN && !newFreeAPs.has(record.attachmentPointName));
}
function computeLostBondsForPresetReplacement(originalComponents, newFreeAPsByRole, rolePresent) {
  const lost = [];
  for (const component of originalComponents) {
    const externalBonds = collectMonomerBonds(component).filter(record => !originalComponents.includes(record.otherEntity) && record.attachmentPointName !== HYDROGEN);
    const role = getPresetComponentRole(component);
    if (!role || !rolePresent[role]) {
      lost.push(...externalBonds);
      continue;
    }
    const freeAPs = newFreeAPsByRole[role];
    for (const record of externalBonds) {
      if (!freeAPs.has(record.attachmentPointName)) {
        lost.push(record);
      }
    }
  }
  return lost;
}

exports.collectMonomerBonds = collectMonomerBonds;
exports.computeLostBondsForMonomerReplacement = computeLostBondsForMonomerReplacement;
exports.computeLostBondsForPresetReplacement = computeLostBondsForPresetReplacement;
exports.computeReestablishableBonds = computeReestablishableBonds;
exports.getMatchingPresetComponents = getMatchingPresetComponents;
exports.getPresetComponentRole = getPresetComponentRole;
exports.getPresetPhosphateFromSugar = getPresetPhosphateFromSugar;
exports.getPresetSugarForMonomer = getPresetSugarForMonomer;
//# sourceMappingURL=replacementHelpers.js.map
