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
import { DrawingEntitiesManager } from '../entities/DrawingEntitiesManager.modern.js';
import { KetMonomerClass, RNA_DNA_NON_MODIFIED_PART } from '../constants/monomers.modern.js';
import { isRnaBaseApplicableForAntisense, getSugarFromRnaBase, getPreviousMonomerInChain, getNextMonomerInChain, isAmbiguousMonomerLibraryItem } from './monomers.modern.js';
import { replaceMonomer } from '../entities/DrawingEntitiesManager.replaceMonomer.modern.js';
import { AmbiguousMonomer } from '../entities/AmbiguousMonomer.modern.js';

const BASE_MODIFICATION_DISABLED_IN_SYNC_MODE = 'Modification of bases is disabled in sync mode when both the sense and antisense strands are selected. Go to non-sync mode for base modification.';
function isDeoxyriboseSugarLabel(sugarLabel) {
  return sugarLabel === RNA_DNA_NON_MODIFIED_PART.SUGAR_DNA;
}
function getLibraryItemNaturalAnalogue(item) {
  return isAmbiguousMonomerLibraryItem(item) ? item.label : item.props?.MonomerNaturalAnalogCode;
}
function getLibraryItemMonomerClass(item) {
  return isAmbiguousMonomerLibraryItem(item) ? AmbiguousMonomer.getMonomerClass(item.monomers) : item.props?.MonomerClass;
}
function itemCarriesBase(item) {
  const monomerClass = getLibraryItemMonomerClass(item);
  return monomerClass === KetMonomerClass.Base || monomerClass === KetMonomerClass.RNA || monomerClass === KetMonomerClass.DNA;
}
function getMonomerNaturalAnalogue(monomer) {
  if (!monomer) {
    return undefined;
  }
  return monomer.monomerItem.isAmbiguous ? monomer.monomerItem.label : monomer.monomerItem.props?.MonomerNaturalAnalogCode;
}
function resolveMirroredBaseLabel(params) {
  const {
    previousNaturalAnalogue,
    newNaturalAnalogue,
    oppositeSugarLabel
  } = params;
  if (!newNaturalAnalogue) {
    return undefined;
  }
  if (previousNaturalAnalogue === newNaturalAnalogue) {
    return undefined;
  }
  return DrawingEntitiesManager.getAntisenseBaseLabel(newNaturalAnalogue, isDeoxyriboseSugarLabel(oppositeSugarLabel));
}
function getHydrogenBondedPartner(monomer) {
  const hydrogenBond = monomer?.hydrogenBonds[0];
  if (!monomer || !hydrogenBond) {
    return undefined;
  }
  return hydrogenBond.getAnotherMonomer(monomer);
}
function isBaseEligibleForDuplexSync(base) {
  if (!base || !isRnaBaseApplicableForAntisense(base)) {
    return false;
  }
  const sugar = getSugarFromRnaBase(base);
  if (!sugar) {
    return Boolean(getPreviousMonomerInChain(base) ?? getNextMonomerInChain(base));
  }
  return Boolean(getPreviousMonomerInChain(sugar) ?? getNextMonomerInChain(sugar));
}
function isSelectedAntisensePair(base) {
  const partner = getHydrogenBondedPartner(base);
  if (!base || !partner) {
    return false;
  }
  return base.selected && partner.selected && isBaseEligibleForDuplexSync(base) && isBaseEligibleForDuplexSync(partner);
}
function resolveMirroredBaseTarget(params) {
  const {
    editedBase,
    previousNaturalAnalogue,
    newBaseMonomerItem,
    isSyncEditMode,
    partner: partnerCapturedBeforeEdit,
    wasEditedBaseEligible
  } = params;
  if (!isSyncEditMode) {
    return undefined;
  }
  const partner = partnerCapturedBeforeEdit ?? getHydrogenBondedPartner(editedBase);
  const editedBaseEligible = wasEditedBaseEligible ?? isBaseEligibleForDuplexSync(editedBase);
  if (!partner || partner.selected || !editedBaseEligible || !isBaseEligibleForDuplexSync(partner)) {
    return undefined;
  }
  const targetLabel = resolveMirroredBaseLabel({
    previousNaturalAnalogue,
    newNaturalAnalogue: getLibraryItemNaturalAnalogue(newBaseMonomerItem),
    oppositeSugarLabel: getSugarFromRnaBase(partner)?.label
  });
  if (!targetLabel || targetLabel === partner.label) {
    return undefined;
  }
  return {
    partner,
    targetLabel
  };
}
function createMirroredBaseCommand(params) {
  const {
    drawingEntitiesManager,
    resolveBaseLibraryItem
  } = params;
  const target = resolveMirroredBaseTarget(params);
  if (!target) {
    return undefined;
  }
  const {
    partner,
    targetLabel
  } = target;
  const targetMonomerItem = resolveBaseLibraryItem(targetLabel);
  if (!targetMonomerItem) {
    return undefined;
  }
  if (partner.monomerItem.isAmbiguous || targetMonomerItem.isAmbiguous) {
    return replaceMonomer(drawingEntitiesManager, partner, targetMonomerItem);
  }
  return drawingEntitiesManager.modifyMonomerItem(partner, targetMonomerItem);
}

export { BASE_MODIFICATION_DISABLED_IN_SYNC_MODE, createMirroredBaseCommand, getHydrogenBondedPartner, getLibraryItemMonomerClass, getLibraryItemNaturalAnalogue, getMonomerNaturalAnalogue, isBaseEligibleForDuplexSync, isDeoxyriboseSugarLabel, isSelectedAntisensePair, itemCarriesBase, resolveMirroredBaseLabel, resolveMirroredBaseTarget };
//# sourceMappingURL=antisenseBaseSync.modern.js.map
