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

class MultitailArrowMoveHeadTail extends BaseOperation.BaseOperation {
  id;
  offset;
  name;
  tailId;
  normalize;
  constructor(id, offset, name, tailId, normalize) {
    super(OperationType.OperationType.MULTITAIL_ARROW_MOVE_HEAD_TAIL);
    this.id = id;
    this.offset = offset;
    this.name = name;
    this.tailId = tailId;
    this.normalize = normalize;
  }
  execute(reStruct) {
    const reMultitailArrow = reStruct.multitailArrows.get(this.id);
    const multitailArrow$1 = reStruct.molecule.multitailArrows.get(this.id);
    if (!multitailArrow$1 || !reMultitailArrow) {
      return;
    }
    switch (this.name) {
      case remultitailArrow.MultitailArrowRefName.HEAD:
        this.offset = multitailArrow$1.moveHead(this.offset);
        break;
      case remultitailArrow.MultitailArrowRefName.TOP_TAIL:
        this.offset = multitailArrow$1.moveTail(this.offset, this.name);
        break;
      case remultitailArrow.MultitailArrowRefName.BOTTOM_TAIL:
        this.offset = multitailArrow$1.moveTail(this.offset, this.name);
        break;
      default:
        this.offset = multitailArrow$1.moveTail(this.offset, this.tailId, this.normalize);
    }
    BaseOperation.BaseOperation.invalidateItem(reStruct, multitailArrow.MULTITAIL_ARROW_KEY, this.id, 1);
  }
  invert() {
    return new MultitailArrowMoveHeadTail(this.id, -this.offset, this.name, this.tailId);
  }
}

exports.MultitailArrowMoveHeadTail = MultitailArrowMoveHeadTail;
//# sourceMappingURL=multitailArrowMoveHeadTail.js.map
