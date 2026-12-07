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

require('../../../utilities/runAsyncAction.js');
require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
var assert = require('../../../utilities/assert.js');
var atom = require('../../../domain/entities/atom.js');
require('../operations/atom/index.js');
require('../operations/bond/index.js');
require('../../render/restruct/generalEnumTypes.js');
require('../operations/OperationType.js');
require('../operations/descriptors.js');
require('../../../domain/entities/fragment.js');
require('../../../domain/entities/vec2.js');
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
require('../operations/sgroup/index.js');
var action = require('./action.js');
var atom$1 = require('./atom.js');
var RGroupAttachmentPointAdd = require('../operations/rgroupAttachmentPoint/RGroupAttachmentPointAdd.js');
var RGroupAttachmentPointRemove = require('../operations/rgroupAttachmentPoint/RGroupAttachmentPointRemove.js');

function fromRGroupAttachmentPointUpdate(restruct, atomId, attachmentPoints) {
  const action$1 = new action.Action();
  action$1.mergeWith(fromRGroupAttachmentPointsDeletionByAtom(restruct, atomId));
  action$1.mergeWith(fromRGroupAttachmentPointAddition(restruct, attachmentPoints, atomId));
  return action$1;
}
function fromRGroupAttachmentPointAddition(restruct, attachmentPoints, atomId) {
  const action$1 = new action.Action();
  switch (attachmentPoints) {
    case atom.AttachmentPoints.FirstSideOnly:
      action$1.addOp(new RGroupAttachmentPointAdd.RGroupAttachmentPointAdd({
        atomId,
        attachmentPointType: 'primary'
      }));
      break;
    case atom.AttachmentPoints.SecondSideOnly:
      action$1.addOp(new RGroupAttachmentPointAdd.RGroupAttachmentPointAdd({
        atomId,
        attachmentPointType: 'secondary'
      }));
      break;
    case atom.AttachmentPoints.BothSides:
      action$1.addOp(new RGroupAttachmentPointAdd.RGroupAttachmentPointAdd({
        atomId,
        attachmentPointType: 'primary'
      }));
      action$1.addOp(new RGroupAttachmentPointAdd.RGroupAttachmentPointAdd({
        atomId,
        attachmentPointType: 'secondary'
      }));
      break;
  }
  return action$1.perform(restruct);
}
function fromRGroupAttachmentPointsDeletionByAtom(restruct, atomId) {
  const action$1 = new action.Action();
  const attachmentPointsToDelete = restruct.molecule.getRGroupAttachmentPointsByAtomId(atomId);
  attachmentPointsToDelete.forEach(rgroupAttachmentPointId => {
    action$1.addOp(new RGroupAttachmentPointRemove.RGroupAttachmentPointRemove(rgroupAttachmentPointId));
  });
  return action$1.perform(restruct);
}
function fromRGroupAttachmentPointDeletion(restruct, id) {
  const {
    atomId,
    newAttachmentPoints
  } = getNewAtomAttachmentPoints(restruct.molecule, id);
  const actionToUpdateAtomsAttrs = atom$1.fromAtomsAttrs(restruct, atomId, {
    attachmentPoints: newAttachmentPoints
  }, null);
  const actionToDeletePoint = new action.Action();
  actionToDeletePoint.addOp(new RGroupAttachmentPointRemove.RGroupAttachmentPointRemove(id));
  return actionToDeletePoint.perform(restruct).mergeWith(actionToUpdateAtomsAttrs);
}
function getNewAtomAttachmentPoints(struct, rgroupAttachmentPointToDelete) {
  const pointToDelete = struct.rgroupAttachmentPoints.get(rgroupAttachmentPointToDelete);
  assert.assert(pointToDelete != null);
  const attachedAtomId = pointToDelete.atomId;
  const attachedAtom = struct.atoms.get(attachedAtomId);
  const currentAttachmentPoints = attachedAtom?.attachmentPoints;
  let newAttachmentPoints = atom.AttachmentPoints.None;
  if (currentAttachmentPoints === atom.AttachmentPoints.BothSides) {
    const pointToDeleteType = pointToDelete.type;
    if (pointToDeleteType === 'primary') {
      newAttachmentPoints = atom.AttachmentPoints.SecondSideOnly;
    } else if (pointToDeleteType === 'secondary') {
      newAttachmentPoints = atom.AttachmentPoints.FirstSideOnly;
    }
  }
  return {
    atomId: attachedAtomId,
    newAttachmentPoints
  };
}

exports.fromRGroupAttachmentPointAddition = fromRGroupAttachmentPointAddition;
exports.fromRGroupAttachmentPointDeletion = fromRGroupAttachmentPointDeletion;
exports.fromRGroupAttachmentPointUpdate = fromRGroupAttachmentPointUpdate;
//# sourceMappingURL=rgroupAttachmentPoint.js.map
