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
import { AttachmentPointName } from '../../../domain/types/monomers.modern.js';
import '../../../domain/types/entities.modern.js';
import { PolymerBond } from '../../../domain/entities/PolymerBond.modern.js';
import { MonomerToAtomBond } from '../../../domain/entities/MonomerToAtomBond.modern.js';
import { isPhosphateOrAmbiguousPhosphate, isSugarOrAmbiguousSugar, isRnaBaseOrAmbiguousRnaBase, getSugarFromRnaBase, getRnaBaseFromSugar } from '../../../domain/helpers/monomers.modern.js';

function collectMonomerBonds(monomer) {
  const records = [];
  for (const apName in monomer.attachmentPointsToBonds) {
    const bond = monomer.attachmentPointsToBonds[apName];
    if (!bond) continue;
    let otherEntity = null;
    let otherAttachmentPoint = null;
    if (bond instanceof PolymerBond) {
      otherEntity = bond.firstMonomer === monomer ? bond.secondMonomer ?? null : bond.firstMonomer;
      otherAttachmentPoint = bond.firstMonomer === monomer ? bond.secondMonomerAttachmentPoint ?? null : bond.firstMonomerAttachmentPoint ?? null;
    } else if (bond instanceof MonomerToAtomBond) {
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
  if (bond instanceof PolymerBond) {
    const other = bond.getAnotherMonomer(sugar);
    if (other && isPhosphateOrAmbiguousPhosphate(other) && other.getAttachmentPointByBond(bond) === phosphateAP) {
      return other;
    }
  }
  return null;
}
function getPresetSugarForMonomer(monomer, libraryPreset) {
  if (isSugarOrAmbiguousSugar(monomer)) {
    return monomer;
  }
  if (isRnaBaseOrAmbiguousRnaBase(monomer)) {
    return getSugarFromRnaBase(monomer) ?? null;
  }
  if (isPhosphateOrAmbiguousPhosphate(monomer)) {
    const preferredAP = (libraryPreset.phosphatePosition ?? 'right') === 'left' ? AttachmentPointName.R2 : AttachmentPointName.R1;
    const apOrder = preferredAP === AttachmentPointName.R1 ? [AttachmentPointName.R1, AttachmentPointName.R2] : [AttachmentPointName.R2, AttachmentPointName.R1];
    for (const apName of apOrder) {
      const bond = monomer.attachmentPointsToBonds[apName];
      if (bond instanceof PolymerBond) {
        const other = bond.getAnotherMonomer(monomer);
        if (other && isSugarOrAmbiguousSugar(other)) {
          return other;
        }
      }
    }
  }
  return null;
}
function getMatchingPresetComponents(sugar, libraryPreset) {
  if (!isSugarOrAmbiguousSugar(sugar)) return null;
  const components = [sugar];
  if (libraryPreset.base) {
    const base = getRnaBaseFromSugar(sugar);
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
  if (isSugarOrAmbiguousSugar(monomer)) return 'sugar';
  if (isRnaBaseOrAmbiguousRnaBase(monomer)) return 'base';
  if (isPhosphateOrAmbiguousPhosphate(monomer)) return 'phosphate';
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

export { collectMonomerBonds, computeLostBondsForMonomerReplacement, computeLostBondsForPresetReplacement, computeReestablishableBonds, getMatchingPresetComponents, getPresetComponentRole, getPresetPhosphateFromSugar, getPresetSugarForMonomer };
//# sourceMappingURL=replacementHelpers.modern.js.map
