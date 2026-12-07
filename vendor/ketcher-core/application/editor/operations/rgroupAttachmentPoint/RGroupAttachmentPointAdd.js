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

require('../../../../domain/entities/vec2.js');
require('lodash');
require('../../../../utilities/runAsyncAction.js');
require('../../../../utilities/KetcherLogger.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');
var assert = require('../../../../utilities/assert.js');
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
var rergroupAttachmentPoint = require('../../../render/restruct/rergroupAttachmentPoint.js');
require('../../../render/restruct/remultitailArrow.js');
require('../../../render/notifyRenderComplete.js');
require('d3');
require('../../editorEvents.js');
require('../../../../domain/AttachmentPoint.js');
var rgroupAttachmentPoint = require('../../../../domain/entities/rgroupAttachmentPoint.js');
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
var OperationType = require('../OperationType.js');
var BaseOperation = require('../BaseOperation.js');

const INITIAL_DATA = {
  atomId: 0,
  attachmentPointType: 'primary',
  attachmentPointId: undefined
};
class RGroupAttachmentPointAdd extends BaseOperation.BaseOperation {
  data;
  constructor(data = INITIAL_DATA) {
    super(OperationType.OperationType.R_GROUP_ATTACHMENT_POINT_ADD, OperationType.OperationPriority.R_GROUP_ATTACHMENT_POINT_ADD);
    this.data = data;
  }
  execute(restruct) {
    const {
      atomId,
      attachmentPointType
    } = this.data;
    const newAttachmentPoint = new rgroupAttachmentPoint.RGroupAttachmentPoint(atomId, attachmentPointType);
    const struct = restruct.molecule;
    const revertedId = this.data.attachmentPointId;
    let attachmentPointId;
    if (revertedId === undefined) {
      const newId = struct.rgroupAttachmentPoints.add(newAttachmentPoint);
      attachmentPointId = newId;
    } else {
      struct.rgroupAttachmentPoints.set(revertedId, newAttachmentPoint);
      attachmentPointId = revertedId;
    }
    this.data.attachmentPointId = attachmentPointId;
    const reAtom = restruct.atoms.get(atomId);
    assert.assert(reAtom != null);
    restruct.rgroupAttachmentPoints.set(attachmentPointId, new rergroupAttachmentPoint.ReRGroupAttachmentPoint(newAttachmentPoint, reAtom));
  }
  invert() {
    if (this.data.attachmentPointId === undefined) {
      throw new Error(`Inverted attachmentPointId doesn't exist`);
    }
    const inverted = new RGroupAttachmentPointAdd.InverseConstructor();
    inverted.data = this.data;
    return inverted;
  }
}

exports.RGroupAttachmentPointAdd = RGroupAttachmentPointAdd;
//# sourceMappingURL=RGroupAttachmentPointAdd.js.map
