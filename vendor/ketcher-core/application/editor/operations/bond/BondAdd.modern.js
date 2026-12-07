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
import '../../../../domain/entities/vec2.modern.js';
import 'lodash';
import '../../../../utilities/runAsyncAction.modern.js';
import '../../../../utilities/KetcherLogger.modern.js';
import '../../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../../utilities/clipboardUtils.modern.js';
import '../../../../domain/entities/atom.modern.js';
import { Bond } from '../../../../domain/entities/bond.modern.js';
import '../../../../domain/constants/elements.modern.js';
import '../../../../domain/constants/element.types.modern.js';
import '../../../../domain/constants/generics.modern.js';
import '../../../../domain/constants/chains.modern.js';
import '../../../../domain/constants/monomers.modern.js';
import '../../../../domain/entities/fragment.modern.js';
import '../../../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../../../domain/entities/sgroup.modern.js';
import '../../../render/raphael-ext.modern.js';
import '../../../render/restruct/generalEnumTypes.modern.js';
import '../../../render/restruct/reatom.modern.js';
import ReBond from '../../../render/restruct/rebond.modern.js';
import '../../../render/restruct/rergroup.modern.js';
import '../../../../domain/entities/rxnArrow.modern.js';
import '../../../render/restruct/showHydrogenLabels.modern.js';
import '../../../render/renderers/constants.modern.js';
import 'svgpath';
import '../../../render/render.constants.modern.js';
import '../../shared/constants.modern.js';
import 'paper';
import '../../../../domain/entities/simpleObject.modern.js';
import 'lodash/fp';
import '../../../render/restruct/remultitailArrow.modern.js';
import '../../../render/notifyRenderComplete.modern.js';
import '../../tools/Zoom.modern.js';
import 'd3';
import '../../editorEvents.modern.js';
import '../../../../domain/AttachmentPoint.modern.js';
import '../../../../domain/entities/text.modern.js';
import '../../../../domain/entities/Axis.modern.js';
import '../../../formatters/types/ket.modern.js';
import '../../../../domain/helpers/monomers.modern.js';
import '../../../../domain/entities/multitailArrow.modern.js';
import '../../../../domain/types/monomers.modern.js';
import '../../../../domain/types/entities.modern.js';
import '../../../../domain/entities/AmbiguousMonomer.modern.js';
import '../../../../domain/entities/monomer-chains/types.modern.js';
import '../../tools/types.modern.js';
import '../../../../domain/entities/CoreAtom.modern.js';
import '../../../../domain/entities/CoreBond.modern.js';
import '../../../render/renderers/BondPathRenderer/constants.modern.js';
import '../../../render/renderers/ChemRenderer.modern.js';
import '../../../render/renderers/PeptideRenderer.modern.js';
import '../../../render/renderers/PhosphateRenderer.modern.js';
import '../../../render/renderers/SugarRenderer.modern.js';
import '../../../render/renderers/RNABaseRenderer.modern.js';
import '../../../render/renderers/UnsplitNucleotideRenderer.modern.js';
import '../../../render/renderers/SGroupRenderer.modern.js';
import '../../../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.modern.js';
import '../../../render/renderers/sequence/SequenceNodeRendererFactory.modern.js';
import '../../../render/render.types.modern.js';
import { BaseOperation } from '../BaseOperation.modern.js';
import { OperationType, OperationPriority } from '../OperationType.modern.js';

class BondAdd extends BaseOperation {
  data;
  constructor(begin, end, bond, needInvalidateAtoms = true) {
    super(OperationType.BOND_ADD, OperationPriority.BOND_ADD);
    this.data = {
      bond: bond ?? null,
      begin: begin ?? null,
      end: end ?? null,
      bid: null,
      needInvalidateAtoms
    };
  }
  execute(restruct) {
    const {
      begin,
      bond,
      end
    } = this.data;
    const struct = restruct.molecule;
    if (begin === end) {
      throw new Error('Distinct atoms expected');
    }
    if (this.data.needInvalidateAtoms) {
      BaseOperation.invalidateAtom(restruct, begin, 1);
      BaseOperation.invalidateAtom(restruct, end, 1);
    }
    const pp = {
      type: Bond.PATTERN.TYPE.SINGLE,
      begin: begin,
      end: end,
      ...bond
    };
    pp.type = pp.type || Bond.PATTERN.TYPE.SINGLE;
    pp.begin = begin;
    pp.end = end;
    const newBond = new Bond(pp);
    let bid;
    if (typeof this.data.bid === 'number') {
      bid = this.data.bid;
      struct.bonds.set(bid, newBond);
    } else {
      bid = struct.bonds.add(newBond);
      this.data.bid = bid;
    }
    const structBond = struct.bonds.get(bid);
    if (!structBond) return;
    struct.bondInitHalfBonds(bid);
    struct.atomAddNeighbor(structBond.hb1);
    struct.atomAddNeighbor(structBond.hb2);
    restruct.bonds.set(bid, new ReBond(structBond));
    restruct.markBond(bid, 1);
  }
}

export { BondAdd };
//# sourceMappingURL=BondAdd.modern.js.map
