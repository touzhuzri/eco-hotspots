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
import { BaseOperation } from '../BaseOperation.modern.js';
import { OperationType } from '../OperationType.modern.js';
import '../../../../domain/entities/vec2.modern.js';
import 'lodash';
import '../../../../utilities/runAsyncAction.modern.js';
import '../../../../utilities/KetcherLogger.modern.js';
import '../../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../../utilities/clipboardUtils.modern.js';
import '../../../../domain/entities/atom.modern.js';
import '../../../../domain/entities/bond.modern.js';
import '../../../../domain/constants/elements.modern.js';
import '../../../../domain/constants/element.types.modern.js';
import '../../../../domain/constants/generics.modern.js';
import { MULTITAIL_ARROW_KEY } from '../../../../domain/constants/multitailArrow.modern.js';
import '../../../../domain/constants/chains.modern.js';
import '../../../../domain/constants/monomers.modern.js';
import '../../../../domain/entities/fragment.modern.js';
import '../../../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../../../domain/entities/sgroup.modern.js';
import '../../../render/raphael-ext.modern.js';
import '../../../render/restruct/generalEnumTypes.modern.js';
import '../../../render/restruct/reatom.modern.js';
import '../../../../domain/entities/rxnArrow.modern.js';
import '../../../render/restruct/showHydrogenLabels.modern.js';
import '../../../render/renderers/constants.modern.js';
import 'svgpath';
import '../../../render/render.constants.modern.js';
import '../../tools/Zoom.modern.js';
import '../../../render/restruct/rergroup.modern.js';
import '../../shared/constants.modern.js';
import 'paper';
import '../../../../domain/entities/simpleObject.modern.js';
import 'lodash/fp';
import { ReMultitailArrow } from '../../../render/restruct/remultitailArrow.modern.js';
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

class MultitailArrowUpsert extends BaseOperation {
  multitailArrow;
  data;
  constructor(multitailArrow, id, arrowId) {
    super(OperationType.MULTITAIL_ARROW_UPSERT);
    this.multitailArrow = multitailArrow;
    this.data = {
      id,
      arrowId
    };
  }
  execute(reStruct) {
    const struct = reStruct.molecule;
    const id = this.data.id ?? struct.multitailArrows.newId();
    this.data.id = id;
    const item = this.multitailArrow.clone();
    item.arrowId = this.data.arrowId;
    struct.setMultitailArrow(id, item);
    this.data.arrowId = item.arrowId;
    reStruct.multitailArrows.set(id, new ReMultitailArrow(item));
    BaseOperation.invalidateItem(reStruct, MULTITAIL_ARROW_KEY, id, 1);
  }
  invert() {
    if (this.data.id === undefined) {
      throw new Error('MultitailArrowUpsert.invert() called before execute()');
    }
    return new MultitailArrowDelete(this.data.id);
  }
}
class MultitailArrowDelete extends BaseOperation {
  multitailArrow;
  data;
  constructor(id) {
    super(OperationType.MULTITAIL_ARROW_DELETE);
    this.data = {
      id
    };
  }
  execute(reStruct) {
    const reMultitailArrow = reStruct.multitailArrows.get(this.data.id);
    if (!reMultitailArrow) {
      return;
    }
    this.multitailArrow = reMultitailArrow.multitailArrow.clone();
    this.data.arrowId = reMultitailArrow.multitailArrow.arrowId;
    reStruct.clearVisel(reMultitailArrow.visel);
    reStruct.markItemRemoved();
    reStruct.multitailArrows.delete(this.data.id);
    reStruct.molecule.multitailArrows.delete(this.data.id);
  }
  invert() {
    if (!this.multitailArrow) {
      throw new Error('MultitailArrowDelete.invert() called before execute()');
    }
    return new MultitailArrowUpsert(this.multitailArrow, this.data.id, this.data.arrowId);
  }
}

export { MultitailArrowDelete, MultitailArrowUpsert };
//# sourceMappingURL=multitailArrowUpsertDelete.modern.js.map
