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

var rxnArrow = require('../../../../domain/entities/rxnArrow.js');
var vec2 = require('../../../../domain/entities/vec2.js');
var BaseOperation = require('../BaseOperation.js');
var OperationType = require('../OperationType.js');
require('lodash');
require('../../../../utilities/runAsyncAction.js');
var KetcherLogger = require('../../../../utilities/KetcherLogger.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');
require('../../../../domain/entities/atom.js');
require('../../../../domain/entities/bond.js');
require('../../../../domain/constants/elements.js');
require('../../../../domain/constants/element.types.js');
require('../../../../domain/constants/generics.js');
require('../../../../domain/constants/chains.js');
require('../../../../domain/constants/monomers.js');
require('../../../../domain/entities/fragment.js');
require('../../../../domain/helpers/attachmentPointCalculations.js');
require('../../../../domain/entities/sgroup.js');
require('../../../render/raphael-ext.js');
require('../../../render/restruct/generalEnumTypes.js');
require('../../../render/restruct/reatom.js');
require('../../../render/restruct/showHydrogenLabels.js');
require('../../../render/renderers/constants.js');
require('svgpath');
require('../../../render/render.constants.js');
require('../../tools/Zoom.js');
require('../../../render/restruct/rergroup.js');
var rerxnarrow = require('../../../render/restruct/rerxnarrow.js');
require('../../shared/constants.js');
require('paper');
require('../../../../domain/entities/simpleObject.js');
require('lodash/fp');
require('../../../render/restruct/remultitailArrow.js');
require('../../../render/notifyRenderComplete.js');
require('d3');
require('../../editorEvents.js');
require('../../../../domain/AttachmentPoint.js');
require('../../../../domain/entities/text.js');
require('../../../../domain/entities/Axis.js');
require('../../../formatters/types/ket.js');
require('../../../../domain/helpers/monomers.js');
require('../../../../domain/entities/multitailArrow.js');
require('../../../../domain/types/monomers.js');
require('../../../../domain/types/entities.js');
require('../../../../domain/entities/AmbiguousMonomer.js');
require('../../../../domain/entities/monomer-chains/types.js');
require('../../tools/types.js');
require('../../../../domain/entities/CoreAtom.js');
require('../../../../domain/entities/CoreBond.js');
require('../../../render/renderers/BondPathRenderer/constants.js');
require('../../../render/renderers/ChemRenderer.js');
require('../../../render/renderers/PeptideRenderer.js');
require('../../../render/renderers/PhosphateRenderer.js');
require('../../../render/renderers/SugarRenderer.js');
require('../../../render/renderers/RNABaseRenderer.js');
require('../../../render/renderers/UnsplitNucleotideRenderer.js');
require('../../../render/renderers/SGroupRenderer.js');
require('../../../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.js');
require('../../../render/renderers/sequence/SequenceNodeRendererFactory.js');
require('../../../render/render.types.js');

class RxnArrowAdd extends BaseOperation.BaseOperation {
  data;
  constructor(pos = [], mode = rxnArrow.RxnArrowMode.OpenAngle, id, height, arrowId) {
    super(OperationType.OperationType.RXN_ARROW_ADD);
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
    const item = new rxnArrow.RxnArrow({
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
      KetcherLogger.KetcherLogger.error('RxnArrowAdd.execute(): rxnArrow id was not assigned');
      return;
    }
    restruct.rxnArrows.set(itemId, new rerxnarrow["default"](item));
    const positions = [...this.data.pos];
    struct.rxnArrowSetPos(itemId, positions.map(p => new vec2.Vec2(p)));
    BaseOperation.BaseOperation.invalidateItem(restruct, 'rxnArrows', itemId, 1);
  }
  invert() {
    const itemId = this.data.id;
    if (itemId == null) {
      KetcherLogger.KetcherLogger.error('RxnArrowAdd.invert(): rxnArrow id was not assigned');
      return new RxnArrowDelete();
    }
    return new RxnArrowDelete(itemId);
  }
}
class RxnArrowDelete extends BaseOperation.BaseOperation {
  data;
  performed;
  constructor(id) {
    super(OperationType.OperationType.RXN_ARROW_DELETE);
    this.data = {
      id,
      pos: [],
      mode: rxnArrow.RxnArrowMode.OpenAngle
    };
    this.performed = false;
  }
  execute(restruct) {
    KetcherLogger.KetcherLogger.log('RxnArrowDelete.execute(), start', this.data);
    const itemId = this.data.id;
    if (itemId == null) {
      KetcherLogger.KetcherLogger.error('RxnArrowDelete.execute(): rxnArrow id is not assigned');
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
    KetcherLogger.KetcherLogger.log('RxnArrowDelete.execute(), end');
  }
  invert() {
    return new RxnArrowAdd(this.data.pos, this.data.mode, this.data.id, this.data.height, this.data.arrowId);
  }
}

exports.RxnArrowAdd = RxnArrowAdd;
exports.RxnArrowDelete = RxnArrowDelete;
//# sourceMappingURL=index.js.map
