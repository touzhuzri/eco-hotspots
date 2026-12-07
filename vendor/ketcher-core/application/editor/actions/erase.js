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
var assert = require('../../../utilities/assert.js');
require('../operations/OperationType.js');
require('../operations/descriptors.js');
require('../../../domain/entities/fragment.js');
require('../../../domain/entities/vec2.js');
require('../../../domain/entities/atom.js');
require('../../../domain/constants/elements.js');
require('../../../domain/constants/element.types.js');
require('../../../domain/constants/generics.js');
var image = require('../../../domain/constants/image.js');
var multitailArrow = require('../../../domain/constants/multitailArrow.js');
require('../../../domain/constants/chains.js');
require('../../../domain/constants/monomers.js');
require('../../../domain/entities/bond.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
require('../../../domain/entities/sgroup.js');
var rgroup = require('../../../domain/entities/rgroup.js');
require('../../../domain/entities/rxnArrow.js');
require('../../../domain/entities/simpleObject.js');
var _ = require('lodash');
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
var calcimplicitH = require('../operations/calcimplicitH.js');
var imageUpsertDelete = require('../operations/image/imageUpsertDelete.js');
require('../../render/raphael-ext.js');
require('../../render/restruct/reatom.js');
require('../../render/restruct/showHydrogenLabels.js');
require('../../render/renderers/constants.js');
require('svgpath');
require('../../render/render.constants.js');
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
var multitailArrowUpsertDelete = require('../operations/multitailArrow/multitailArrowUpsertDelete.js');
require('../operations/rgroupAttachmentPoint/index.js');
var index = require('../operations/rxn/index.js');
var simpleObject = require('../operations/simpleObject.js');
require('../operations/sgroup/index.js');
var TextCreateDelete = require('../operations/Text/TextCreateDelete.js');
var sgroup = require('./sgroup.js');
var action = require('./action.js');
var utils = require('./utils.js');
var bond = require('./bond.js');
var bondStereo = require('./bondStereo.js');
var fragment = require('./fragment.js');
var rgroupAttachmentPoint = require('./rgroupAttachmentPoint.js');
var index$1 = require('../operations/rxn/plus/index.js');
var sgroupAtom = require('../operations/sgroup/sgroupAtom.js');
var AtomDelete = require('../operations/atom/AtomDelete.js');
var RGroupAttachmentPointRemove = require('../operations/rgroupAttachmentPoint/RGroupAttachmentPointRemove.js');
var BondDelete = require('../operations/bond/BondDelete.js');

function fromOneAtomDeletion(restruct, atomId) {
  return fromFragmentDeletion(restruct, {
    atoms: [atomId]
  });
}
function fromBondDeletion(restruct, bid, skipAtoms = []) {
  let action$1 = new action.Action();
  if (restruct.sgroups?.size > 0) {
    restruct.sgroups.forEach(sgroup => {
      if (sgroup.item?.type && sgroup.item?.type === 'SUP') {
        const beginAtomConnectedToBond = restruct.bonds.get(bid)?.b.begin;
        const endAtomConnectedToBond = restruct.bonds.get(bid)?.b.end;
        bond.removeAttachmentPointFromSuperatom(sgroup, beginAtomConnectedToBond, endAtomConnectedToBond, action$1, restruct);
      }
    });
  }
  const bond$1 = restruct.molecule.bonds.get(bid);
  assert.assert(bond$1 != null);
  const atomsToRemove = [];
  action$1.addOp(new BondDelete.BondDelete(bid));
  if (!skipAtoms.includes(bond$1.begin) && utils.atomGetDegree(restruct, bond$1.begin) === 0) {
    if (sgroup.removeAtomFromSgroupIfNeeded(action$1, restruct, bond$1.begin)) {
      atomsToRemove.push(bond$1.begin);
    }
    action$1.addOp(new AtomDelete.AtomDelete(bond$1.begin));
  }
  if (!skipAtoms.includes(bond$1.end) && utils.atomGetDegree(restruct, bond$1.end) === 0) {
    if (sgroup.removeAtomFromSgroupIfNeeded(action$1, restruct, bond$1.end)) {
      atomsToRemove.push(bond$1.end);
    }
    action$1.addOp(new AtomDelete.AtomDelete(bond$1.end));
  }
  sgroup.removeSgroupIfNeeded(action$1, restruct, atomsToRemove);
  action$1 = action$1.perform(restruct);
  action$1.addOp(new calcimplicitH.CalcImplicitH([bond$1.begin, bond$1.end]).perform(restruct));
  action$1.mergeWith(bondStereo.fromBondStereoUpdate(restruct, bond$1, false));
  action$1.operations.reverse();
  return action$1;
}
function fromOneBondDeletion(restruct, id) {
  const frid = restruct.molecule.getBondFragment(id);
  let action = fromBondDeletion(restruct, id);
  action = fragment.fromFragmentSplit(restruct, frid).mergeWith(action);
  return action;
}
function fromFragmentDeletion(restruct, rawSelection) {
  assert.assert(rawSelection != null);
  let action$1 = new action.Action();
  const atomsToRemove = [];
  const frids = [];
  const struct = restruct.molecule;
  const selection = utils.formatSelection(rawSelection);
  selection.sgroups.forEach(sgroupId => {
    const sgroup = restruct.sgroups.get(sgroupId);
    const sgroupAtoms = sgroup.item.atoms;
    selection.atoms = selection.atoms.concat(sgroupAtoms);
    restruct.molecule.bonds.forEach((bond, bondId) => {
      if (sgroupAtoms.indexOf(bond.begin) >= 0 && sgroupAtoms.indexOf(bond.end) >= 0) {
        selection.bonds.push(bondId);
      }
    });
  });
  selection.atoms = Array.from(new Set(selection.atoms));
  selection.bonds = Array.from(new Set(selection.bonds));
  selection.atoms.forEach(atomId => {
    const sgroup = struct.getGroupFromAtomId(atomId);
    if (sgroup?.isSuperatomWithoutLabel) {
      const attachmentPoints = sgroup.getAttachmentPoints();
      attachmentPoints.forEach(attachmentPoint => {
        if (attachmentPoint.atomId === atomId && _.isNumber(attachmentPoint.leaveAtomId) && !selection.atoms.includes(attachmentPoint.leaveAtomId)) {
          action$1.addOp(new sgroupAtom.SGroupAtomRemove(sgroup.id, attachmentPoint.leaveAtomId));
          action$1.addOp(new AtomDelete.AtomDelete(attachmentPoint.leaveAtomId));
        }
      });
    }
  });
  selection.atoms.forEach(aid => {
    restruct.molecule.atomGetNeighbors(aid).forEach(nei => {
      if (selection.bonds.indexOf(nei.bid) === -1) {
        selection.bonds = selection.bonds.concat([nei.bid]);
      }
    });
  });
  const actionRemoveBonds = new action.Action();
  selection.bonds.forEach(bid => {
    const frid = restruct.molecule.getBondFragment(bid);
    if (frids.indexOf(frid) < 0) frids.push(frid);
    actionRemoveBonds.mergeWith(fromBondDeletion(restruct, bid, selection.atoms));
  });
  const removedRGroupAttachmentPoints = [];
  selection.atoms.forEach(aid => {
    const frid3 = restruct.molecule.atoms.get(aid).fragment;
    if (frids.indexOf(frid3) < 0) frids.push(frid3);
    if (sgroup.removeAtomFromSgroupIfNeeded(action$1, restruct, aid)) {
      atomsToRemove.push(aid);
    }
    action$1.addOp(new AtomDelete.AtomDelete(aid));
    const attachmentPointsToDelete = restruct.molecule.getRGroupAttachmentPointsByAtomId(aid);
    attachmentPointsToDelete.forEach(id => {
      action$1.addOp(new RGroupAttachmentPointRemove.RGroupAttachmentPointRemove(id));
      removedRGroupAttachmentPoints.push(id);
    });
  });
  sgroup.removeSgroupIfNeeded(action$1, restruct, atomsToRemove);
  selection.rxnArrows.forEach(id => {
    action$1.addOp(new index.RxnArrowDelete(id));
  });
  selection.rxnPluses.forEach(id => {
    action$1.addOp(new index$1.RxnPlusDelete(id));
  });
  selection.simpleObjects.forEach(id => {
    action$1.addOp(new simpleObject.SimpleObjectDelete(id));
  });
  selection.texts.forEach(id => {
    action$1.addOp(new TextCreateDelete.TextDelete(id));
  });
  selection[image.IMAGE_KEY].forEach(id => {
    action$1.addOp(new imageUpsertDelete.ImageDelete(id));
  });
  selection[multitailArrow.MULTITAIL_ARROW_KEY].forEach(id => {
    action$1.addOp(new multitailArrowUpsertDelete.MultitailArrowDelete(id));
  });
  const actionToDeleteRGroupAttachmentPoints = new action.Action();
  selection.rgroupAttachmentPoints.forEach(id => {
    if (!removedRGroupAttachmentPoints.includes(id)) {
      actionToDeleteRGroupAttachmentPoints.mergeWith(rgroupAttachmentPoint.fromRGroupAttachmentPointDeletion(restruct, id));
    }
  });
  action$1 = action$1.perform(restruct);
  action$1.mergeWith(actionRemoveBonds).mergeWith(actionToDeleteRGroupAttachmentPoints);
  const rgForRemove = frids.reduce((acc, frid) => {
    const rgid = rgroup.RGroup.findRGroupByFragment(restruct.molecule.rgroups, frid);
    if (_.isNumber(rgid)) {
      acc.push(rgid);
    }
    return acc;
  }, []);
  while (frids.length > 0) {
    action$1 = fragment.fromFragmentSplit(restruct, frids.pop(), rgForRemove).mergeWith(action$1);
  }
  return action$1;
}

exports.fromFragmentDeletion = fromFragmentDeletion;
exports.fromOneAtomDeletion = fromOneAtomDeletion;
exports.fromOneBondDeletion = fromOneBondDeletion;
//# sourceMappingURL=erase.js.map
