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
import '../operations/atom/index.modern.js';
import '../operations/bond/index.modern.js';
import '../../render/restruct/generalEnumTypes.modern.js';
import '../../../utilities/runAsyncAction.modern.js';
import '../../../utilities/KetcherLogger.modern.js';
import '../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../utilities/clipboardUtils.modern.js';
import { assert } from '../../../utilities/assert.modern.js';
import '../operations/OperationType.modern.js';
import '../operations/descriptors.modern.js';
import '../../../domain/entities/fragment.modern.js';
import '../../../domain/entities/vec2.modern.js';
import '../../../domain/entities/atom.modern.js';
import '../../../domain/constants/elements.modern.js';
import '../../../domain/constants/element.types.modern.js';
import '../../../domain/constants/generics.modern.js';
import { IMAGE_KEY } from '../../../domain/constants/image.modern.js';
import { MULTITAIL_ARROW_KEY } from '../../../domain/constants/multitailArrow.modern.js';
import '../../../domain/constants/chains.modern.js';
import '../../../domain/constants/monomers.modern.js';
import '../../../domain/entities/bond.modern.js';
import '../../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../../domain/entities/sgroup.modern.js';
import { RGroup } from '../../../domain/entities/rgroup.modern.js';
import '../../../domain/entities/rxnArrow.modern.js';
import '../../../domain/entities/simpleObject.modern.js';
import { isNumber } from 'lodash';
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
import { CalcImplicitH } from '../operations/calcimplicitH.modern.js';
import { ImageDelete } from '../operations/image/imageUpsertDelete.modern.js';
import '../../render/raphael-ext.modern.js';
import '../../render/restruct/reatom.modern.js';
import '../../render/restruct/showHydrogenLabels.modern.js';
import '../../render/renderers/constants.modern.js';
import 'svgpath';
import '../../render/render.constants.modern.js';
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
import { MultitailArrowDelete } from '../operations/multitailArrow/multitailArrowUpsertDelete.modern.js';
import '../operations/rgroupAttachmentPoint/index.modern.js';
import { RxnArrowDelete } from '../operations/rxn/index.modern.js';
import { SimpleObjectDelete } from '../operations/simpleObject.modern.js';
import '../operations/sgroup/index.modern.js';
import { TextDelete } from '../operations/Text/TextCreateDelete.modern.js';
import { removeAtomFromSgroupIfNeeded, removeSgroupIfNeeded } from './sgroup.modern.js';
import { Action } from './action.modern.js';
import { formatSelection, atomGetDegree } from './utils.modern.js';
import { removeAttachmentPointFromSuperatom } from './bond.modern.js';
import { fromBondStereoUpdate } from './bondStereo.modern.js';
import { fromFragmentSplit } from './fragment.modern.js';
import { fromRGroupAttachmentPointDeletion } from './rgroupAttachmentPoint.modern.js';
import { RxnPlusDelete } from '../operations/rxn/plus/index.modern.js';
import { SGroupAtomRemove } from '../operations/sgroup/sgroupAtom.modern.js';
import { AtomDelete } from '../operations/atom/AtomDelete.modern.js';
import { RGroupAttachmentPointRemove } from '../operations/rgroupAttachmentPoint/RGroupAttachmentPointRemove.modern.js';
import { BondDelete } from '../operations/bond/BondDelete.modern.js';

function fromOneAtomDeletion(restruct, atomId) {
  return fromFragmentDeletion(restruct, {
    atoms: [atomId]
  });
}
function fromBondDeletion(restruct, bid, skipAtoms = []) {
  let action = new Action();
  if (restruct.sgroups?.size > 0) {
    restruct.sgroups.forEach(sgroup => {
      if (sgroup.item?.type && sgroup.item?.type === 'SUP') {
        const beginAtomConnectedToBond = restruct.bonds.get(bid)?.b.begin;
        const endAtomConnectedToBond = restruct.bonds.get(bid)?.b.end;
        removeAttachmentPointFromSuperatom(sgroup, beginAtomConnectedToBond, endAtomConnectedToBond, action, restruct);
      }
    });
  }
  const bond = restruct.molecule.bonds.get(bid);
  assert(bond != null);
  const atomsToRemove = [];
  action.addOp(new BondDelete(bid));
  if (!skipAtoms.includes(bond.begin) && atomGetDegree(restruct, bond.begin) === 0) {
    if (removeAtomFromSgroupIfNeeded(action, restruct, bond.begin)) {
      atomsToRemove.push(bond.begin);
    }
    action.addOp(new AtomDelete(bond.begin));
  }
  if (!skipAtoms.includes(bond.end) && atomGetDegree(restruct, bond.end) === 0) {
    if (removeAtomFromSgroupIfNeeded(action, restruct, bond.end)) {
      atomsToRemove.push(bond.end);
    }
    action.addOp(new AtomDelete(bond.end));
  }
  removeSgroupIfNeeded(action, restruct, atomsToRemove);
  action = action.perform(restruct);
  action.addOp(new CalcImplicitH([bond.begin, bond.end]).perform(restruct));
  action.mergeWith(fromBondStereoUpdate(restruct, bond, false));
  action.operations.reverse();
  return action;
}
function fromOneBondDeletion(restruct, id) {
  const frid = restruct.molecule.getBondFragment(id);
  let action = fromBondDeletion(restruct, id);
  action = fromFragmentSplit(restruct, frid).mergeWith(action);
  return action;
}
function fromFragmentDeletion(restruct, rawSelection) {
  assert(rawSelection != null);
  let action = new Action();
  const atomsToRemove = [];
  const frids = [];
  const struct = restruct.molecule;
  const selection = formatSelection(rawSelection);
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
        if (attachmentPoint.atomId === atomId && isNumber(attachmentPoint.leaveAtomId) && !selection.atoms.includes(attachmentPoint.leaveAtomId)) {
          action.addOp(new SGroupAtomRemove(sgroup.id, attachmentPoint.leaveAtomId));
          action.addOp(new AtomDelete(attachmentPoint.leaveAtomId));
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
  const actionRemoveBonds = new Action();
  selection.bonds.forEach(bid => {
    const frid = restruct.molecule.getBondFragment(bid);
    if (frids.indexOf(frid) < 0) frids.push(frid);
    actionRemoveBonds.mergeWith(fromBondDeletion(restruct, bid, selection.atoms));
  });
  const removedRGroupAttachmentPoints = [];
  selection.atoms.forEach(aid => {
    const frid3 = restruct.molecule.atoms.get(aid).fragment;
    if (frids.indexOf(frid3) < 0) frids.push(frid3);
    if (removeAtomFromSgroupIfNeeded(action, restruct, aid)) {
      atomsToRemove.push(aid);
    }
    action.addOp(new AtomDelete(aid));
    const attachmentPointsToDelete = restruct.molecule.getRGroupAttachmentPointsByAtomId(aid);
    attachmentPointsToDelete.forEach(id => {
      action.addOp(new RGroupAttachmentPointRemove(id));
      removedRGroupAttachmentPoints.push(id);
    });
  });
  removeSgroupIfNeeded(action, restruct, atomsToRemove);
  selection.rxnArrows.forEach(id => {
    action.addOp(new RxnArrowDelete(id));
  });
  selection.rxnPluses.forEach(id => {
    action.addOp(new RxnPlusDelete(id));
  });
  selection.simpleObjects.forEach(id => {
    action.addOp(new SimpleObjectDelete(id));
  });
  selection.texts.forEach(id => {
    action.addOp(new TextDelete(id));
  });
  selection[IMAGE_KEY].forEach(id => {
    action.addOp(new ImageDelete(id));
  });
  selection[MULTITAIL_ARROW_KEY].forEach(id => {
    action.addOp(new MultitailArrowDelete(id));
  });
  const actionToDeleteRGroupAttachmentPoints = new Action();
  selection.rgroupAttachmentPoints.forEach(id => {
    if (!removedRGroupAttachmentPoints.includes(id)) {
      actionToDeleteRGroupAttachmentPoints.mergeWith(fromRGroupAttachmentPointDeletion(restruct, id));
    }
  });
  action = action.perform(restruct);
  action.mergeWith(actionRemoveBonds).mergeWith(actionToDeleteRGroupAttachmentPoints);
  const rgForRemove = frids.reduce((acc, frid) => {
    const rgid = RGroup.findRGroupByFragment(restruct.molecule.rgroups, frid);
    if (isNumber(rgid)) {
      acc.push(rgid);
    }
    return acc;
  }, []);
  while (frids.length > 0) {
    action = fromFragmentSplit(restruct, frids.pop(), rgForRemove).mergeWith(action);
  }
  return action;
}

export { fromFragmentDeletion, fromOneAtomDeletion, fromOneBondDeletion };
//# sourceMappingURL=erase.modern.js.map
