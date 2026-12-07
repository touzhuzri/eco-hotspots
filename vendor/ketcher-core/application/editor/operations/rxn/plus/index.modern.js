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
import { Vec2 } from '../../../../../domain/entities/vec2.modern.js';
import 'lodash';
import '../../../../../utilities/runAsyncAction.modern.js';
import '../../../../../utilities/KetcherLogger.modern.js';
import '../../../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../../../utilities/clipboardUtils.modern.js';
import '../../../../../domain/entities/atom.modern.js';
import '../../../../../domain/entities/bond.modern.js';
import '../../../../../domain/constants/elements.modern.js';
import '../../../../../domain/constants/element.types.modern.js';
import '../../../../../domain/constants/generics.modern.js';
import '../../../../../domain/constants/chains.modern.js';
import '../../../../../domain/constants/monomers.modern.js';
import '../../../../../domain/entities/fragment.modern.js';
import '../../../../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../../../../domain/entities/sgroup.modern.js';
import '../../../../render/raphael-ext.modern.js';
import '../../../../render/restruct/generalEnumTypes.modern.js';
import '../../../../render/restruct/reatom.modern.js';
import '../../../../../domain/entities/rxnArrow.modern.js';
import '../../../../render/restruct/showHydrogenLabels.modern.js';
import '../../../../render/renderers/constants.modern.js';
import 'svgpath';
import '../../../../render/render.constants.modern.js';
import '../../../tools/Zoom.modern.js';
import '../../../../render/restruct/rergroup.modern.js';
import ReRxnPlus from '../../../../render/restruct/rerxnplus.modern.js';
import '../../../shared/constants.modern.js';
import 'paper';
import '../../../../../domain/entities/simpleObject.modern.js';
import 'lodash/fp';
import '../../../../render/restruct/remultitailArrow.modern.js';
import '../../../../render/notifyRenderComplete.modern.js';
import 'd3';
import '../../../editorEvents.modern.js';
import '../../../../../domain/AttachmentPoint.modern.js';
import { RxnPlus } from '../../../../../domain/entities/rxnPlus.modern.js';
import '../../../../../domain/entities/text.modern.js';
import '../../../../../domain/entities/Axis.modern.js';
import '../../../../formatters/types/ket.modern.js';
import '../../../../../domain/helpers/monomers.modern.js';
import '../../../../../domain/entities/multitailArrow.modern.js';
import '../../../../../domain/types/monomers.modern.js';
import '../../../../../domain/types/entities.modern.js';
import '../../../../../domain/entities/AmbiguousMonomer.modern.js';
import '../../../../../domain/entities/monomer-chains/types.modern.js';
import '../../../tools/types.modern.js';
import '../../../../../domain/entities/CoreAtom.modern.js';
import '../../../../../domain/entities/CoreBond.modern.js';
import '../../../../render/renderers/BondPathRenderer/constants.modern.js';
import '../../../../render/renderers/ChemRenderer.modern.js';
import '../../../../render/renderers/PeptideRenderer.modern.js';
import '../../../../render/renderers/PhosphateRenderer.modern.js';
import '../../../../render/renderers/SugarRenderer.modern.js';
import '../../../../render/renderers/RNABaseRenderer.modern.js';
import '../../../../render/renderers/UnsplitNucleotideRenderer.modern.js';
import '../../../../render/renderers/SGroupRenderer.modern.js';
import '../../../../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.modern.js';
import '../../../../render/renderers/sequence/SequenceNodeRendererFactory.modern.js';
import '../../../../render/render.types.modern.js';
import { BaseOperation } from '../../BaseOperation.modern.js';
import { OperationType } from '../../OperationType.modern.js';

class RxnPlusAdd extends BaseOperation {
  data;
  constructor(pos) {
    super(OperationType.RXN_PLUS_ADD);
    this.data = {
      plid: null,
      pos: pos ?? null
    };
  }
  execute(restruct) {
    const struct = restruct.molecule;
    const newRxn = new RxnPlus();
    if (typeof this.data.plid === 'number') {
      struct.rxnPluses.set(this.data.plid, newRxn);
    } else {
      this.data.plid = struct.rxnPluses.add(newRxn);
    }
    const {
      pos
    } = this.data;
    const plid = this.data.plid;
    const structRxn = struct.rxnPluses.get(plid);
    if (!structRxn) return;
    restruct.rxnPluses.set(plid, new ReRxnPlus(structRxn));
    struct.rxnPlusSetPos(plid, pos ? new Vec2(pos) : new Vec2());
    BaseOperation.invalidateItem(restruct, 'rxnPluses', plid, 1);
  }
  invert() {
    const inverted = new RxnPlusDelete();
    inverted.data = this.data;
    return inverted;
  }
}
class RxnPlusDelete extends BaseOperation {
  data;
  constructor(plid) {
    super(OperationType.RXN_PLUS_DELETE);
    this.data = {
      plid: plid ?? null,
      pos: null
    };
  }
  execute(restruct) {
    const {
      plid
    } = this.data;
    if (plid === null) return;
    const struct = restruct.molecule;
    if (!this.data.pos) {
      const rxnPlus = struct.rxnPluses.get(plid);
      if (!rxnPlus) return;
      this.data.pos = rxnPlus.pp;
    }
    restruct.markItemRemoved();
    const rxn = restruct.rxnPluses.get(plid);
    if (!rxn) return;
    restruct.clearVisel(rxn.visel);
    restruct.rxnPluses.delete(plid);
    struct.rxnPluses.delete(plid);
  }
  invert() {
    const inverted = new RxnPlusAdd();
    inverted.data = this.data;
    return inverted;
  }
}

export { RxnPlusAdd, RxnPlusDelete };
//# sourceMappingURL=index.modern.js.map
