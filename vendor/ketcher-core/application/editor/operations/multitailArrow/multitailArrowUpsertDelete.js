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

var BaseOperation = require('../BaseOperation.js');
var OperationType = require('../OperationType.js');
require('../../../../domain/entities/vec2.js');
require('lodash');
require('../../../../utilities/runAsyncAction.js');
require('../../../../utilities/KetcherLogger.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');
require('../../../../domain/entities/atom.js');
require('../../../../domain/entities/bond.js');
require('../../../../domain/constants/elements.js');
require('../../../../domain/constants/element.types.js');
require('../../../../domain/constants/generics.js');
var multitailArrow = require('../../../../domain/constants/multitailArrow.js');
require('../../../../domain/constants/chains.js');
require('../../../../domain/constants/monomers.js');
require('../../../../domain/entities/fragment.js');
require('../../../../domain/helpers/attachmentPointCalculations.js');
require('../../../../domain/entities/sgroup.js');
require('../../../render/raphael-ext.js');
require('../../../render/restruct/generalEnumTypes.js');
require('../../../render/restruct/reatom.js');
require('../../../../domain/entities/rxnArrow.js');
require('../../../render/restruct/showHydrogenLabels.js');
require('../../../render/renderers/constants.js');
require('svgpath');
require('../../../render/render.constants.js');
require('../../tools/Zoom.js');
require('../../../render/restruct/rergroup.js');
require('../../shared/constants.js');
require('paper');
require('../../../../domain/entities/simpleObject.js');
require('lodash/fp');
var remultitailArrow = require('../../../render/restruct/remultitailArrow.js');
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

class MultitailArrowUpsert extends BaseOperation.BaseOperation {
  multitailArrow;
  data;
  constructor(multitailArrow, id, arrowId) {
    super(OperationType.OperationType.MULTITAIL_ARROW_UPSERT);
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
    reStruct.multitailArrows.set(id, new remultitailArrow.ReMultitailArrow(item));
    BaseOperation.BaseOperation.invalidateItem(reStruct, multitailArrow.MULTITAIL_ARROW_KEY, id, 1);
  }
  invert() {
    if (this.data.id === undefined) {
      throw new Error('MultitailArrowUpsert.invert() called before execute()');
    }
    return new MultitailArrowDelete(this.data.id);
  }
}
class MultitailArrowDelete extends BaseOperation.BaseOperation {
  multitailArrow;
  data;
  constructor(id) {
    super(OperationType.OperationType.MULTITAIL_ARROW_DELETE);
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

exports.MultitailArrowDelete = MultitailArrowDelete;
exports.MultitailArrowUpsert = MultitailArrowUpsert;
//# sourceMappingURL=multitailArrowUpsertDelete.js.map
