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
import '../../../domain/entities/atom.modern.js';
import '../../../domain/constants/elements.modern.js';
import '../../../domain/constants/element.types.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/constants/chains.modern.js';
import { KetMonomerClass } from '../../../domain/constants/monomers.modern.js';
import '../../../domain/entities/bond.modern.js';
import '../../../domain/entities/fragment.modern.js';
import '../../../utilities/runAsyncAction.modern.js';
import '../../../utilities/KetcherLogger.modern.js';
import '../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../utilities/clipboardUtils.modern.js';
import '../../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../../domain/entities/sgroup.modern.js';
import '../../../domain/entities/vec2.modern.js';
import '../../../domain/entities/rxnArrow.modern.js';
import '../../../domain/entities/simpleObject.modern.js';
import 'lodash';
import '../../../domain/entities/text.modern.js';
import '../../../domain/entities/Axis.modern.js';
import '../../formatters/types/ket.modern.js';
import '../../../domain/helpers/monomers.modern.js';
import '../../../domain/entities/multitailArrow.modern.js';
import { Peptide } from '../../../domain/entities/Peptide.modern.js';
import './Zoom.modern.js';
import { AttachmentPointName } from '../../../domain/types/monomers.modern.js';
import '../../../domain/types/entities.modern.js';
import { Chem } from '../../../domain/entities/Chem.modern.js';
import { Sugar } from '../../../domain/entities/Sugar.modern.js';
import { RNABase } from '../../../domain/entities/RNABase.modern.js';
import { Phosphate } from '../../../domain/entities/Phosphate.modern.js';
import { AmbiguousMonomer } from '../../../domain/entities/AmbiguousMonomer.modern.js';
import '../../../domain/entities/monomer-chains/types.modern.js';
import { UnresolvedMonomer } from '../../../domain/entities/UnresolvedMonomer.modern.js';
import { UnsplitNucleotide } from '../../../domain/entities/UnsplitNucleotide.modern.js';
import './types.modern.js';
import '../../../domain/entities/CoreAtom.modern.js';
import '../../formatters/formatProperties.modern.js';
import '../../formatters/structFormatter.types.modern.js';
import '../../../domain/entities/DrawingEntitiesManager.modern.js';
import '../../../domain/serializers/ket/compiledSchema.modern.js';
import '../../render/restruct/reatom.modern.js';
import '../../render/restruct/generalEnumTypes.modern.js';
import '../../render/restruct/showHydrogenLabels.modern.js';
import '../../render/renderers/constants.modern.js';
import '../../render/raphael-ext.modern.js';
import 'svgpath';
import '../../render/render.constants.modern.js';
import '../../render/restruct/rergroup.modern.js';
import '../shared/constants.modern.js';
import 'paper';
import 'lodash/fp';
import '../../render/restruct/remultitailArrow.modern.js';
import '../editorEvents.modern.js';
import '../../../domain/AttachmentPoint.modern.js';
import 'd3';
import '../../render/renderers/ChemRenderer.modern.js';
import '../../render/renderers/PeptideRenderer.modern.js';
import '../../render/renderers/PhosphateRenderer.modern.js';
import '../../render/renderers/RNABaseRenderer.modern.js';
import '../../render/renderers/SugarRenderer.modern.js';
import '../../render/renderers/UnsplitNucleotideRenderer.modern.js';
import '../../../domain/serializers/mol/common.modern.js';
import '../../../domain/serializers/mol/utils.modern.js';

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
  if (firstMonomer instanceof Chem || secondMonomer instanceof Chem || firstMonomer instanceof AmbiguousMonomer && firstMonomer.monomerClass === KetMonomerClass.CHEM || secondMonomer instanceof AmbiguousMonomer && secondMonomer.monomerClass === KetMonomerClass.CHEM) {
    return true;
  }
  if (firstMonomer instanceof UnresolvedMonomer || secondMonomer instanceof UnresolvedMonomer) {
    return true;
  }
  const rnaMonomerClasses = [Sugar, RNABase, Phosphate];
  const firstMonomerIsRNA = rnaMonomerClasses.find(RNAClass => firstMonomer instanceof RNAClass);
  const secondMonomerIsRNA = rnaMonomerClasses.find(RNAClass => secondMonomer instanceof RNAClass);
  if (firstMonomerIsRNA && secondMonomer instanceof Peptide || secondMonomerIsRNA && firstMonomer instanceof Peptide || firstMonomerIsRNA && secondMonomer instanceof UnsplitNucleotide || secondMonomerIsRNA && firstMonomer instanceof UnsplitNucleotide || firstMonomerIsRNA && secondMonomer instanceof AmbiguousMonomer && secondMonomer.monomerClass === KetMonomerClass.AminoAcid || secondMonomerIsRNA && firstMonomer instanceof AmbiguousMonomer && firstMonomer.monomerClass === KetMonomerClass.AminoAcid) {
    return true;
  }
  if (secondMonomer instanceof Peptide && firstMonomer instanceof Peptide) {
    const hasPlentyAttachmentPoints = firstMonomer.listOfAttachmentPoints.length > 2 || secondMonomer.listOfAttachmentPoints.length > 2;
    const hasPlentyFreeAttachmentPoints = firstMonomer.unUsedAttachmentPointsNamesList.length > 1 || secondMonomer.unUsedAttachmentPointsNamesList.length > 1;
    const BothR1AttachmentPointUsed = firstMonomer.isAttachmentPointUsed(AttachmentPointName.R1) && secondMonomer.isAttachmentPointUsed(AttachmentPointName.R1);
    const BothR2AttachmentPointUsed = firstMonomer.isAttachmentPointUsed(AttachmentPointName.R2) && secondMonomer.isAttachmentPointUsed(AttachmentPointName.R2);
    const R1AndR2AttachmentPointUsed = firstMonomer.isAttachmentPointUsed(AttachmentPointName.R2) && firstMonomer.isAttachmentPointUsed(AttachmentPointName.R1) || secondMonomer.isAttachmentPointUsed(AttachmentPointName.R2) && secondMonomer.isAttachmentPointUsed(AttachmentPointName.R1);
    if (hasPlentyAttachmentPoints && hasPlentyFreeAttachmentPoints && (BothR1AttachmentPointUsed || BothR2AttachmentPointUsed || R1AndR2AttachmentPointUsed)) {
      return true;
    }
  }
  return false;
}
function findPresetMonomerForBonding(addedMonomers, targetAP) {
  const oppositeAP = targetAP === AttachmentPointName.R1 ? AttachmentPointName.R2 : targetAP === AttachmentPointName.R2 ? AttachmentPointName.R1 : null;
  if (oppositeAP) {
    const match = addedMonomers.find(m => m.isAttachmentPointExistAndFree(oppositeAP));
    if (match) return match;
  }
  const sugar = addedMonomers.find(m => m instanceof Sugar && m.hasFreeAttachmentPoint);
  if (sugar) return sugar;
  const phosphate = addedMonomers.find(m => m instanceof Phosphate && m.hasFreeAttachmentPoint);
  if (phosphate) return phosphate;
  const base = addedMonomers.find(m => m instanceof RNABase && m.hasFreeAttachmentPoint);
  return base;
}

export { findPresetMonomerForBonding, shouldInvokeConnectionModal };
//# sourceMappingURL=bondConnectionHelpers.modern.js.map
