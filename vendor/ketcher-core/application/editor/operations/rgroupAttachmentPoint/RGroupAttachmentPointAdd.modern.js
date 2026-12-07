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
import { assert } from '../../../../utilities/assert.modern.js';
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
import { ReRGroupAttachmentPoint } from '../../../render/restruct/rergroupAttachmentPoint.modern.js';
import '../../../render/restruct/remultitailArrow.modern.js';
import '../../../render/notifyRenderComplete.modern.js';
import 'd3';
import '../../editorEvents.modern.js';
import '../../../../domain/AttachmentPoint.modern.js';
import { RGroupAttachmentPoint } from '../../../../domain/entities/rgroupAttachmentPoint.modern.js';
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
import { OperationType, OperationPriority } from '../OperationType.modern.js';
import { BaseOperation } from '../BaseOperation.modern.js';

const INITIAL_DATA = {
  atomId: 0,
  attachmentPointType: 'primary',
  attachmentPointId: undefined
};
class RGroupAttachmentPointAdd extends BaseOperation {
  data;
  constructor(data = INITIAL_DATA) {
    super(OperationType.R_GROUP_ATTACHMENT_POINT_ADD, OperationPriority.R_GROUP_ATTACHMENT_POINT_ADD);
    this.data = data;
  }
  execute(restruct) {
    const {
      atomId,
      attachmentPointType
    } = this.data;
    const newAttachmentPoint = new RGroupAttachmentPoint(atomId, attachmentPointType);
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
    assert(reAtom != null);
    restruct.rgroupAttachmentPoints.set(attachmentPointId, new ReRGroupAttachmentPoint(newAttachmentPoint, reAtom));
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

export { RGroupAttachmentPointAdd };
//# sourceMappingURL=RGroupAttachmentPointAdd.modern.js.map
