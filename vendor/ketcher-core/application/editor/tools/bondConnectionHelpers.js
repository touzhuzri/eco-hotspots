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

require('../../../domain/entities/atom.js');
require('../../../domain/constants/elements.js');
require('../../../domain/constants/element.types.js');
require('../../../domain/constants/generics.js');
require('../../../domain/constants/chains.js');
var monomers = require('../../../domain/constants/monomers.js');
require('../../../domain/entities/bond.js');
require('../../../domain/entities/fragment.js');
require('../../../utilities/runAsyncAction.js');
require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
require('../../../domain/entities/sgroup.js');
require('../../../domain/entities/vec2.js');
require('../../../domain/entities/rxnArrow.js');
require('../../../domain/entities/simpleObject.js');
require('lodash');
require('../../../domain/entities/text.js');
require('../../../domain/entities/Axis.js');
require('../../formatters/types/ket.js');
require('../../../domain/helpers/monomers.js');
require('../../../domain/entities/multitailArrow.js');
var Peptide = require('../../../domain/entities/Peptide.js');
require('./Zoom.js');
var monomers$1 = require('../../../domain/types/monomers.js');
require('../../../domain/types/entities.js');
var Chem = require('../../../domain/entities/Chem.js');
var Sugar = require('../../../domain/entities/Sugar.js');
var RNABase = require('../../../domain/entities/RNABase.js');
var Phosphate = require('../../../domain/entities/Phosphate.js');
var AmbiguousMonomer = require('../../../domain/entities/AmbiguousMonomer.js');
require('../../../domain/entities/monomer-chains/types.js');
var UnresolvedMonomer = require('../../../domain/entities/UnresolvedMonomer.js');
var UnsplitNucleotide = require('../../../domain/entities/UnsplitNucleotide.js');
require('./types.js');
require('../../../domain/entities/CoreAtom.js');
require('../../formatters/formatProperties.js');
require('../../formatters/structFormatter.types.js');
require('../../../domain/entities/DrawingEntitiesManager.js');
require('../../../domain/serializers/ket/compiledSchema.js');
require('../../render/restruct/reatom.js');
require('../../render/restruct/generalEnumTypes.js');
require('../../render/restruct/showHydrogenLabels.js');
require('../../render/renderers/constants.js');
require('../../render/raphael-ext.js');
require('svgpath');
require('../../render/render.constants.js');
require('../../render/restruct/rergroup.js');
require('../shared/constants.js');
require('paper');
require('lodash/fp');
require('../../render/restruct/remultitailArrow.js');
require('../editorEvents.js');
require('../../../domain/AttachmentPoint.js');
require('d3');
require('../../render/renderers/ChemRenderer.js');
require('../../render/renderers/PeptideRenderer.js');
require('../../render/renderers/PhosphateRenderer.js');
require('../../render/renderers/RNABaseRenderer.js');
require('../../render/renderers/SugarRenderer.js');
require('../../render/renderers/UnsplitNucleotideRenderer.js');
require('../../../domain/serializers/mol/common.js');
require('../../../domain/serializers/mol/utils.js');

function shouldInvokeConnectionModal(firstMonomer, secondMonomer, checkForPotentialBonds = true, isHydrogenBond = false) {
  if (isHydrogenBond) {
    return undefined;
  }
  if (!secondMonomer.hasFreeAttachmentPoint) {
    return false;
  }
  if (firstMonomer.chosenFirstAttachmentPointForBond !== null && secondMonomer.chosenSecondAttachmentPointForBond !== null) {
    return false;
  }
  if (checkForPotentialBonds && (!firstMonomer.hasPotentialBonds() || !secondMonomer.hasPotentialBonds())) {
    return true;
  }
  if (firstMonomer.unUsedAttachmentPointsNamesList.length === 1 && secondMonomer.unUsedAttachmentPointsNamesList.length === 1) {
    return false;
  }
  if (firstMonomer instanceof Chem.Chem || secondMonomer instanceof Chem.Chem || firstMonomer instanceof AmbiguousMonomer.AmbiguousMonomer && firstMonomer.monomerClass === monomers.KetMonomerClass.CHEM || secondMonomer instanceof AmbiguousMonomer.AmbiguousMonomer && secondMonomer.monomerClass === monomers.KetMonomerClass.CHEM) {
    return true;
  }
  if (firstMonomer instanceof UnresolvedMonomer.UnresolvedMonomer || secondMonomer instanceof UnresolvedMonomer.UnresolvedMonomer) {
    return true;
  }
  const rnaMonomerClasses = [Sugar.Sugar, RNABase.RNABase, Phosphate.Phosphate];
  const firstMonomerIsRNA = rnaMonomerClasses.find(RNAClass => firstMonomer instanceof RNAClass);
  const secondMonomerIsRNA = rnaMonomerClasses.find(RNAClass => secondMonomer instanceof RNAClass);
  if (firstMonomerIsRNA && secondMonomer instanceof Peptide.Peptide || secondMonomerIsRNA && firstMonomer instanceof Peptide.Peptide || firstMonomerIsRNA && secondMonomer instanceof UnsplitNucleotide.UnsplitNucleotide || secondMonomerIsRNA && firstMonomer instanceof UnsplitNucleotide.UnsplitNucleotide || firstMonomerIsRNA && secondMonomer instanceof AmbiguousMonomer.AmbiguousMonomer && secondMonomer.monomerClass === monomers.KetMonomerClass.AminoAcid || secondMonomerIsRNA && firstMonomer instanceof AmbiguousMonomer.AmbiguousMonomer && firstMonomer.monomerClass === monomers.KetMonomerClass.AminoAcid) {
    return true;
  }
  if (secondMonomer instanceof Peptide.Peptide && firstMonomer instanceof Peptide.Peptide) {
    const hasPlentyAttachmentPoints = firstMonomer.listOfAttachmentPoints.length > 2 || secondMonomer.listOfAttachmentPoints.length > 2;
    const hasPlentyFreeAttachmentPoints = firstMonomer.unUsedAttachmentPointsNamesList.length > 1 || secondMonomer.unUsedAttachmentPointsNamesList.length > 1;
    const BothR1AttachmentPointUsed = firstMonomer.isAttachmentPointUsed(monomers$1.AttachmentPointName.R1) && secondMonomer.isAttachmentPointUsed(monomers$1.AttachmentPointName.R1);
    const BothR2AttachmentPointUsed = firstMonomer.isAttachmentPointUsed(monomers$1.AttachmentPointName.R2) && secondMonomer.isAttachmentPointUsed(monomers$1.AttachmentPointName.R2);
    const R1AndR2AttachmentPointUsed = firstMonomer.isAttachmentPointUsed(monomers$1.AttachmentPointName.R2) && firstMonomer.isAttachmentPointUsed(monomers$1.AttachmentPointName.R1) || secondMonomer.isAttachmentPointUsed(monomers$1.AttachmentPointName.R2) && secondMonomer.isAttachmentPointUsed(monomers$1.AttachmentPointName.R1);
    if (hasPlentyAttachmentPoints && hasPlentyFreeAttachmentPoints && (BothR1AttachmentPointUsed || BothR2AttachmentPointUsed || R1AndR2AttachmentPointUsed)) {
      return true;
    }
  }
  return false;
}
function findPresetMonomerForBonding(addedMonomers, targetAP) {
  const oppositeAP = targetAP === monomers$1.AttachmentPointName.R1 ? monomers$1.AttachmentPointName.R2 : targetAP === monomers$1.AttachmentPointName.R2 ? monomers$1.AttachmentPointName.R1 : null;
  if (oppositeAP) {
    const match = addedMonomers.find(m => m.isAttachmentPointExistAndFree(oppositeAP));
    if (match) return match;
  }
  const sugar = addedMonomers.find(m => m instanceof Sugar.Sugar && m.hasFreeAttachmentPoint);
  if (sugar) return sugar;
  const phosphate = addedMonomers.find(m => m instanceof Phosphate.Phosphate && m.hasFreeAttachmentPoint);
  if (phosphate) return phosphate;
  const base = addedMonomers.find(m => m instanceof RNABase.RNABase && m.hasFreeAttachmentPoint);
  return base;
}

exports.findPresetMonomerForBonding = findPresetMonomerForBonding;
exports.shouldInvokeConnectionModal = shouldInvokeConnectionModal;
//# sourceMappingURL=bondConnectionHelpers.js.map
