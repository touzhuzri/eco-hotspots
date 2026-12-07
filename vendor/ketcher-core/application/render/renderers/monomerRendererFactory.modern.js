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
import { monomerEntityFactory } from '../../../domain/helpers/monomerEntityFactory.modern.js';
import '../../../domain/entities/atom.modern.js';
import '../../../domain/constants/elements.modern.js';
import '../../../domain/constants/element.types.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/constants/chains.modern.js';
import '../../../domain/constants/monomers.modern.js';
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
import '../../editor/tools/Zoom.modern.js';
import '../../../domain/types/monomers.modern.js';
import '../../../domain/types/entities.modern.js';
import { Chem } from '../../../domain/entities/Chem.modern.js';
import { Sugar } from '../../../domain/entities/Sugar.modern.js';
import { RNABase } from '../../../domain/entities/RNABase.modern.js';
import { Phosphate } from '../../../domain/entities/Phosphate.modern.js';
import '../../../domain/entities/AmbiguousMonomer.modern.js';
import '../../../domain/entities/monomer-chains/types.modern.js';
import { UnresolvedMonomer } from '../../../domain/entities/UnresolvedMonomer.modern.js';
import { UnsplitNucleotide } from '../../../domain/entities/UnsplitNucleotide.modern.js';
import '../../editor/tools/types.modern.js';
import '../../../domain/entities/CoreAtom.modern.js';
import { ChemRenderer } from './ChemRenderer.modern.js';
import { PeptideRenderer } from './PeptideRenderer.modern.js';
import { PhosphateRenderer } from './PhosphateRenderer.modern.js';
import { RNABaseRenderer } from './RNABaseRenderer.modern.js';
import { SugarRenderer } from './SugarRenderer.modern.js';
import { UnresolvedMonomerRenderer } from './UnresolvedMonomerRenderer.modern.js';
import { UnsplitNucleotideRenderer } from './UnsplitNucleotideRenderer.modern.js';

const entityToRenderer = new Map([
[Chem, ChemRenderer], [Peptide, PeptideRenderer], [Phosphate, PhosphateRenderer], [RNABase, RNABaseRenderer], [Sugar, SugarRenderer], [UnresolvedMonomer, UnresolvedMonomerRenderer], [UnsplitNucleotide, UnsplitNucleotideRenderer]]);
const monomerRendererFactory = monomer => {
  const [EntityClass, ketMonomerClass] = monomerEntityFactory(monomer);
  const RendererClass = entityToRenderer.get(EntityClass);
  return [EntityClass, RendererClass, ketMonomerClass];
};

export { monomerRendererFactory };
//# sourceMappingURL=monomerRendererFactory.modern.js.map
