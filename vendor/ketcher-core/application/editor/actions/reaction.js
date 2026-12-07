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

require('../operations/atom/index.js');
require('../operations/bond/index.js');
require('../../render/restruct/generalEnumTypes.js');
require('../../../utilities/runAsyncAction.js');
require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
require('../operations/OperationType.js');
require('../operations/descriptors.js');
require('../../../domain/entities/fragment.js');
require('../../../domain/entities/vec2.js');
require('../../../domain/entities/atom.js');
require('../../../domain/constants/elements.js');
require('../../../domain/constants/element.types.js');
require('../../../domain/constants/generics.js');
require('../../../domain/constants/chains.js');
require('../../../domain/constants/monomers.js');
require('../../../domain/entities/bond.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
require('../../../domain/entities/sgroup.js');
require('../../../domain/entities/rxnArrow.js');
require('../../../domain/entities/simpleObject.js');
require('lodash');
require('../../../domain/entities/text.js');
require('../../../domain/entities/Axis.js');
require('../../formatters/types/ket.js');
require('../../../domain/helpers/monomers.js');
require('../../../domain/entities/multitailArrow.js');
require('../tools/Zoom.js');
require('../../../domain/types/monomers.js');
require('../../../domain/types/entities.js');
require('../../../domain/entities/AmbiguousMonomer.js');
require('../../../domain/entities/monomer-chains/types.js');
require('../tools/types.js');
require('../../../domain/entities/CoreAtom.js');
require('../operations/ifThen.js');
require('../operations/fragment.js');
require('../operations/fragmentStereoAtom.js');
require('../../render/restruct/showHydrogenLabels.js');
require('../../render/renderers/constants.js');
require('../../render/raphael-ext.js');
require('svgpath');
require('../../render/render.constants.js');
require('../../render/restruct/reatom.js');
require('../../render/restruct/rergroup.js');
require('../shared/constants.js');
require('paper');
require('lodash/fp');
require('../../render/restruct/remultitailArrow.js');
require('../../render/notifyRenderComplete.js');
require('d3');
require('../editorEvents.js');
require('../../../domain/AttachmentPoint.js');
require('../../../domain/entities/CoreBond.js');
require('../../render/renderers/BondPathRenderer/constants.js');
require('../../render/renderers/ChemRenderer.js');
require('../../render/renderers/PeptideRenderer.js');
require('../../render/renderers/PhosphateRenderer.js');
require('../../render/renderers/SugarRenderer.js');
require('../../render/renderers/RNABaseRenderer.js');
require('../../render/renderers/UnsplitNucleotideRenderer.js');
require('../../render/renderers/SGroupRenderer.js');
require('../../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.js');
require('../../render/renderers/sequence/SequenceNodeRendererFactory.js');
require('../../render/render.types.js');
require('../operations/rgroupAttachmentPoint/index.js');
var index = require('../operations/rxn/index.js');
require('../operations/sgroup/index.js');
var action = require('./action.js');
var RxnArrowResize = require('../operations/rxn/RxnArrowResize.js');
var index$1 = require('../operations/rxn/plus/index.js');

function fromArrowAddition(restruct, pos, mode) {
  const action$1 = new action.Action();
  action$1.addOp(new index.RxnArrowAdd(pos, mode));
  return action$1.perform(restruct);
}
function fromArrowResizing(restruct, id, d, current, anchor, isSnappingEnabled) {
  const action$1 = new action.Action();
  action$1.addOp(new RxnArrowResize.RxnArrowResize(id, d, current, anchor, false, isSnappingEnabled));
  return action$1.perform(restruct);
}
function fromArrowDeletion(restruct, id) {
  const action$1 = new action.Action();
  action$1.addOp(new index.RxnArrowDelete(id));
  return action$1.perform(restruct);
}
function fromPlusAddition(restruct, pos) {
  const action$1 = new action.Action();
  action$1.addOp(new index$1.RxnPlusAdd(pos).perform(restruct));
  return action$1;
}
function fromPlusDeletion(restruct, id) {
  const action$1 = new action.Action();
  action$1.addOp(new index$1.RxnPlusDelete(id));
  return action$1.perform(restruct);
}

exports.fromArrowAddition = fromArrowAddition;
exports.fromArrowDeletion = fromArrowDeletion;
exports.fromArrowResizing = fromArrowResizing;
exports.fromPlusAddition = fromPlusAddition;
exports.fromPlusDeletion = fromPlusDeletion;
//# sourceMappingURL=reaction.js.map
