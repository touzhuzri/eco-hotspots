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
import { RxnArrowMode, RxnArrow } from '../../../../domain/entities/rxnArrow.modern.js';
import { Vec2 } from '../../../../domain/entities/vec2.modern.js';
import { BaseOperation } from '../BaseOperation.modern.js';
import { OperationType } from '../OperationType.modern.js';
import 'lodash';
import '../../../../utilities/runAsyncAction.modern.js';
import { KetcherLogger } from '../../../../utilities/KetcherLogger.modern.js';
import '../../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../../utilities/clipboardUtils.modern.js';
import '../../../../domain/entities/atom.modern.js';
import '../../../../domain/entities/bond.modern.js';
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
import '../../../render/restruct/showHydrogenLabels.modern.js';
import '../../../render/renderers/constants.modern.js';
import 'svgpath';
import '../../../render/render.constants.modern.js';
import '../../tools/Zoom.modern.js';
import '../../../render/restruct/rergroup.modern.js';
import ReRxnArrow from '../../../render/restruct/rerxnarrow.modern.js';
import '../../shared/constants.modern.js';
import 'paper';
import '../../../../domain/entities/simpleObject.modern.js';
import 'lodash/fp';
import '../../../render/restruct/remultitailArrow.modern.js';
import '../../../render/notifyRenderComplete.modern.js';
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

class RxnArrowAdd extends BaseOperation {
  data;
  constructor(pos = [], mode = RxnArrowMode.OpenAngle, id, height, arrowId) {
    super(OperationType.RXN_ARROW_ADD);
    this.data = {
      pos,
      mode,
      id,
      height,
      arrowId
    };
  }
  execute(restruct) {
    const struct = restruct.molecule;
    const item = new RxnArrow({
      mode: this.data.mode,
      height: this.data.height,
      arrowId: this.data.arrowId
    });
    if (this.data.id == null) {
      const index = struct.addRxnArrow(item);
      this.data.id = index;
      this.data.arrowId = item.arrowId;
    } else {
      struct.setRxnArrow(this.data.id, item);
    }
    const itemId = this.data.id;
    if (itemId == null) {
      KetcherLogger.error('RxnArrowAdd.execute(): rxnArrow id was not assigned');
      return;
    }
    restruct.rxnArrows.set(itemId, new ReRxnArrow(item));
    const positions = [...this.data.pos];
    struct.rxnArrowSetPos(itemId, positions.map(p => new Vec2(p)));
    BaseOperation.invalidateItem(restruct, 'rxnArrows', itemId, 1);
  }
  invert() {
    const itemId = this.data.id;
    if (itemId == null) {
      KetcherLogger.error('RxnArrowAdd.invert(): rxnArrow id was not assigned');
      return new RxnArrowDelete();
    }
    return new RxnArrowDelete(itemId);
  }
}
class RxnArrowDelete extends BaseOperation {
  data;
  performed;
  constructor(id) {
    super(OperationType.RXN_ARROW_DELETE);
    this.data = {
      id,
      pos: [],
      mode: RxnArrowMode.OpenAngle
    };
    this.performed = false;
  }
  execute(restruct) {
    KetcherLogger.log('RxnArrowDelete.execute(), start', this.data);
    const itemId = this.data.id;
    if (itemId == null) {
      KetcherLogger.error('RxnArrowDelete.execute(): rxnArrow id is not assigned');
      return;
    }
    const struct = restruct.molecule;
    const item = struct.rxnArrows.get(itemId);
    if (!item) throw new Error(`rxnArrow not found with id: ${itemId}`);
    this.data.pos = item.pos;
    this.data.mode = item.mode;
    this.data.height = item.height;
    this.data.arrowId = item.arrowId;
    this.performed = true;
    restruct.markItemRemoved();
    const reItem = restruct.rxnArrows.get(itemId);
    if (!reItem) throw new Error(`reRxnArrow not found with id: ${itemId}`);
    restruct.clearVisel(reItem.visel);
    restruct.rxnArrows.delete(itemId);
    struct.rxnArrows.delete(itemId);
    KetcherLogger.log('RxnArrowDelete.execute(), end');
  }
  invert() {
    return new RxnArrowAdd(this.data.pos, this.data.mode, this.data.id, this.data.height, this.data.arrowId);
  }
}

export { RxnArrowAdd, RxnArrowDelete };
//# sourceMappingURL=index.modern.js.map
