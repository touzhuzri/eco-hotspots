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

var DrawingEntitiesManager = require('../entities/DrawingEntitiesManager.js');
var monomers = require('../constants/monomers.js');
var monomers$1 = require('./monomers.js');
var DrawingEntitiesManager_replaceMonomer = require('../entities/DrawingEntitiesManager.replaceMonomer.js');
var AmbiguousMonomer = require('../entities/AmbiguousMonomer.js');

const BASE_MODIFICATION_DISABLED_IN_SYNC_MODE = 'Modification of bases is disabled in sync mode when both the sense and antisense strands are selected. Go to non-sync mode for base modification.';
function isDeoxyriboseSugarLabel(sugarLabel) {
  return sugarLabel === monomers.RNA_DNA_NON_MODIFIED_PART.SUGAR_DNA;
}
function getLibraryItemNaturalAnalogue(item) {
  return monomers$1.isAmbiguousMonomerLibraryItem(item) ? item.label : item.props?.MonomerNaturalAnalogCode;
}
function getLibraryItemMonomerClass(item) {
  return monomers$1.isAmbiguousMonomerLibraryItem(item) ? AmbiguousMonomer.AmbiguousMonomer.getMonomerClass(item.monomers) : item.props?.MonomerClass;
}
function itemCarriesBase(item) {
  const monomerClass = getLibraryItemMonomerClass(item);
  return monomerClass === monomers.KetMonomerClass.Base || monomerClass === monomers.KetMonomerClass.RNA || monomerClass === monomers.KetMonomerClass.DNA;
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
  return DrawingEntitiesManager.DrawingEntitiesManager.getAntisenseBaseLabel(newNaturalAnalogue, isDeoxyriboseSugarLabel(oppositeSugarLabel));
}
function getHydrogenBondedPartner(monomer) {
  const hydrogenBond = monomer?.hydrogenBonds[0];
  if (!monomer || !hydrogenBond) {
    return undefined;
  }
  return hydrogenBond.getAnotherMonomer(monomer);
}
function isBaseEligibleForDuplexSync(base) {
  if (!base || !monomers$1.isRnaBaseApplicableForAntisense(base)) {
    return false;
  }
  const sugar = monomers$1.getSugarFromRnaBase(base);
  if (!sugar) {
    return Boolean(monomers$1.getPreviousMonomerInChain(base) ?? monomers$1.getNextMonomerInChain(base));
  }
  return Boolean(monomers$1.getPreviousMonomerInChain(sugar) ?? monomers$1.getNextMonomerInChain(sugar));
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
    oppositeSugarLabel: monomers$1.getSugarFromRnaBase(partner)?.label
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
    return DrawingEntitiesManager_replaceMonomer.replaceMonomer(drawingEntitiesManager, partner, targetMonomerItem);
  }
  return drawingEntitiesManager.modifyMonomerItem(partner, targetMonomerItem);
}

exports.BASE_MODIFICATION_DISABLED_IN_SYNC_MODE = BASE_MODIFICATION_DISABLED_IN_SYNC_MODE;
exports.createMirroredBaseCommand = createMirroredBaseCommand;
exports.getHydrogenBondedPartner = getHydrogenBondedPartner;
exports.getLibraryItemMonomerClass = getLibraryItemMonomerClass;
exports.getLibraryItemNaturalAnalogue = getLibraryItemNaturalAnalogue;
exports.getMonomerNaturalAnalogue = getMonomerNaturalAnalogue;
exports.isBaseEligibleForDuplexSync = isBaseEligibleForDuplexSync;
exports.isDeoxyriboseSugarLabel = isDeoxyriboseSugarLabel;
exports.isSelectedAntisensePair = isSelectedAntisensePair;
exports.itemCarriesBase = itemCarriesBase;
exports.resolveMirroredBaseLabel = resolveMirroredBaseLabel;
exports.resolveMirroredBaseTarget = resolveMirroredBaseTarget;
//# sourceMappingURL=antisenseBaseSync.js.map
