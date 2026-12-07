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
import '../../../utilities/runAsyncAction.modern.js';
import '../../../utilities/KetcherLogger.modern.js';
import '../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../utilities/clipboardUtils.modern.js';
import { assert } from '../../../utilities/assert.modern.js';
import { AttachmentPoints } from '../../../domain/entities/atom.modern.js';
import '../operations/atom/index.modern.js';
import '../operations/bond/index.modern.js';
import '../../render/restruct/generalEnumTypes.modern.js';
import '../operations/OperationType.modern.js';
import '../operations/descriptors.modern.js';
import '../../../domain/entities/fragment.modern.js';
import '../../../domain/entities/vec2.modern.js';
import '../../../domain/constants/elements.modern.js';
import '../../../domain/constants/element.types.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/constants/chains.modern.js';
import '../../../domain/constants/monomers.modern.js';
import '../../../domain/entities/bond.modern.js';
import '../../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../../domain/entities/sgroup.modern.js';
import '../../../domain/entities/rxnArrow.modern.js';
import '../../../domain/entities/simpleObject.modern.js';
import 'lodash';
import '../../../domain/entities/text.modern.js';
import '../../../domain/entities/Axis.modern.js';
import '../../formatters/types/ket.modern.js';
import '../../../domain/helpers/monomers.modern.js';
import '../../../domain/entities/multitailArrow.modern.js';
import '../tools/Zoom.modern.js';
import '../../../domain/types/monomers.modern.js';
import '../../../domain/types/entities.modern.js';
import '../../../domain/entities/AmbiguousMonomer.modern.js';
import '../../../domain/entities/monomer-chains/types.modern.js';
import '../tools/types.modern.js';
import '../../../domain/entities/CoreAtom.modern.js';
import '../operations/ifThen.modern.js';
import '../operations/fragment.modern.js';
import '../operations/fragmentStereoAtom.modern.js';
import '../../render/restruct/showHydrogenLabels.modern.js';
import '../../render/renderers/constants.modern.js';
import '../../render/raphael-ext.modern.js';
import 'svgpath';
import '../../render/render.constants.modern.js';
import '../../render/restruct/reatom.modern.js';
import '../../render/restruct/rergroup.modern.js';
import '../shared/constants.modern.js';
import 'paper';
import 'lodash/fp';
import '../../render/restruct/remultitailArrow.modern.js';
import '../../render/notifyRenderComplete.modern.js';
import 'd3';
import '../editorEvents.modern.js';
import '../../../domain/AttachmentPoint.modern.js';
import '../../../domain/entities/CoreBond.modern.js';
import '../../render/renderers/BondPathRenderer/constants.modern.js';
import '../../render/renderers/ChemRenderer.modern.js';
import '../../render/renderers/PeptideRenderer.modern.js';
import '../../render/renderers/PhosphateRenderer.modern.js';
import '../../render/renderers/SugarRenderer.modern.js';
import '../../render/renderers/RNABaseRenderer.modern.js';
import '../../render/renderers/UnsplitNucleotideRenderer.modern.js';
import '../../render/renderers/SGroupRenderer.modern.js';
import '../../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.modern.js';
import '../../render/renderers/sequence/SequenceNodeRendererFactory.modern.js';
import '../../render/render.types.modern.js';
import '../operations/rgroupAttachmentPoint/index.modern.js';
import '../operations/sgroup/index.modern.js';
import { Action } from './action.modern.js';
import { fromAtomsAttrs } from './atom.modern.js';
import { RGroupAttachmentPointAdd } from '../operations/rgroupAttachmentPoint/RGroupAttachmentPointAdd.modern.js';
import { RGroupAttachmentPointRemove } from '../operations/rgroupAttachmentPoint/RGroupAttachmentPointRemove.modern.js';

function fromRGroupAttachmentPointUpdate(restruct, atomId, attachmentPoints) {
  const action = new Action();
  action.mergeWith(fromRGroupAttachmentPointsDeletionByAtom(restruct, atomId));
  action.mergeWith(fromRGroupAttachmentPointAddition(restruct, attachmentPoints, atomId));
  return action;
}
function fromRGroupAttachmentPointAddition(restruct, attachmentPoints, atomId) {
  const action = new Action();
  switch (attachmentPoints) {
    case AttachmentPoints.FirstSideOnly:
      action.addOp(new RGroupAttachmentPointAdd({
        atomId,
        attachmentPointType: 'primary'
      }));
      break;
    case AttachmentPoints.SecondSideOnly:
      action.addOp(new RGroupAttachmentPointAdd({
        atomId,
        attachmentPointType: 'secondary'
      }));
      break;
    case AttachmentPoints.BothSides:
      action.addOp(new RGroupAttachmentPointAdd({
        atomId,
        attachmentPointType: 'primary'
      }));
      action.addOp(new RGroupAttachmentPointAdd({
        atomId,
        attachmentPointType: 'secondary'
      }));
      break;
  }
  return action.perform(restruct);
}
function fromRGroupAttachmentPointsDeletionByAtom(restruct, atomId) {
  const action = new Action();
  const attachmentPointsToDelete = restruct.molecule.getRGroupAttachmentPointsByAtomId(atomId);
  attachmentPointsToDelete.forEach(rgroupAttachmentPointId => {
    action.addOp(new RGroupAttachmentPointRemove(rgroupAttachmentPointId));
  });
  return action.perform(restruct);
}
function fromRGroupAttachmentPointDeletion(restruct, id) {
  const {
    atomId,
    newAttachmentPoints
  } = getNewAtomAttachmentPoints(restruct.molecule, id);
  const actionToUpdateAtomsAttrs = fromAtomsAttrs(restruct, atomId, {
    attachmentPoints: newAttachmentPoints
  }, null);
  const actionToDeletePoint = new Action();
  actionToDeletePoint.addOp(new RGroupAttachmentPointRemove(id));
  return actionToDeletePoint.perform(restruct).mergeWith(actionToUpdateAtomsAttrs);
}
function getNewAtomAttachmentPoints(struct, rgroupAttachmentPointToDelete) {
  const pointToDelete = struct.rgroupAttachmentPoints.get(rgroupAttachmentPointToDelete);
  assert(pointToDelete != null);
  const attachedAtomId = pointToDelete.atomId;
  const attachedAtom = struct.atoms.get(attachedAtomId);
  const currentAttachmentPoints = attachedAtom?.attachmentPoints;
  let newAttachmentPoints = AttachmentPoints.None;
  if (currentAttachmentPoints === AttachmentPoints.BothSides) {
    const pointToDeleteType = pointToDelete.type;
    if (pointToDeleteType === 'primary') {
      newAttachmentPoints = AttachmentPoints.SecondSideOnly;
    } else if (pointToDeleteType === 'secondary') {
      newAttachmentPoints = AttachmentPoints.FirstSideOnly;
    }
  }
  return {
    atomId: attachedAtomId,
    newAttachmentPoints
  };
}

export { fromRGroupAttachmentPointAddition, fromRGroupAttachmentPointDeletion, fromRGroupAttachmentPointUpdate };
//# sourceMappingURL=rgroupAttachmentPoint.modern.js.map
