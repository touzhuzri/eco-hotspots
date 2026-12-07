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
import { Bond } from '../../../domain/entities/bond.modern.js';
import { FunctionalGroup } from '../../../domain/entities/functionalGroup.modern.js';
import { SGroupAttachmentPoint } from '../../../domain/entities/sGroupAttachmentPoint.modern.js';
import '../operations/atom/index.modern.js';
import '../operations/bond/index.modern.js';
import '../../render/restruct/generalEnumTypes.modern.js';
import '../../../utilities/runAsyncAction.modern.js';
import '../../../utilities/KetcherLogger.modern.js';
import '../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../utilities/clipboardUtils.modern.js';
import '../operations/OperationType.modern.js';
import '../operations/descriptors.modern.js';
import '../../../domain/entities/fragment.modern.js';
import '../../../domain/entities/vec2.modern.js';
import '../../../domain/entities/atom.modern.js';
import '../../../domain/constants/elements.modern.js';
import '../../../domain/constants/element.types.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/constants/chains.modern.js';
import '../../../domain/constants/monomers.modern.js';
import '../../../domain/entities/rxnArrow.modern.js';
import '../../../domain/entities/sgroup.modern.js';
import '../../../domain/entities/simpleObject.modern.js';
import 'lodash';
import '../../../domain/helpers/attachmentPointCalculations.modern.js';
import utils from '../shared/utils.modern.js';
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
import { FragmentStereoFlag } from '../operations/FragmentStereoFlag.modern.js';
import { CalcImplicitH } from '../operations/calcimplicitH.modern.js';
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
import { atomGetAttr, atomForNewBond } from './utils.modern.js';
import { mergeFragmentsIfNeeded, mergeSgroups } from './atom.modern.js';
import { fromAtomMerge } from './atomMerge.modern.js';
import { fromBondStereoUpdate } from './bondStereo.modern.js';
import { Action } from './action.modern.js';
import { fromSgroupAttachmentPointRemove } from './sgroupAttachmentPoint.modern.js';
import { BondAdd } from '../operations/bond/BondAdd.modern.js';
import { BondAttr } from '../operations/bond/BondAttr.modern.js';
import { BondDelete } from '../operations/bond/BondDelete.modern.js';
import { AtomAttr } from '../operations/atom/AtomAttr.modern.js';
import { FragmentDeleteStereoAtom } from '../operations/FragmentDeleteStereoAtom.modern.js';
import { FragmentAddStereoAtom } from '../operations/FragmentAddStereoAtom.modern.js';
import { FragmentAdd } from '../operations/FragmentAdd.modern.js';
import { AtomAdd } from '../operations/atom/AtomAdd.modern.js';

function fromBondAddition(reStruct, bond, begin, end, beginAtomPos, endAtomPos) {
  const action = new Action();
  const struct = reStruct.molecule;
  const mouseDownNothingAndUpNothing = (beginAtomAttr, endAtomAttr) => {
    const newFragmentId = action.addOp(new FragmentAdd().perform(reStruct)).frid;
    const newBeginAtomId = action.addOp(new AtomAdd({
      ...beginAtomAttr,
      fragment: newFragmentId
    }, beginAtomPos).perform(reStruct)).data.aid;
    const newEndAtomId = action.addOp(new AtomAdd({
      ...endAtomAttr,
      fragment: newFragmentId
    }, endAtomPos).perform(reStruct)).data.aid;
    return [newBeginAtomId, newEndAtomId];
  };
  const mouseDownNothingAndUpAtom = (beginAtomAttr, endAtomId) => {
    const fragmentId = atomGetAttr(reStruct, endAtomId, 'fragment');
    const newBeginAtomId = action.addOp(new AtomAdd({
      ...beginAtomAttr,
      fragment: fragmentId
    }, beginAtomPos).perform(reStruct)).data.aid;
    const endAtom = struct.atoms.get(endAtomId);
    if (endAtom && !FunctionalGroup.isAtomInContractedFunctionalGroup(endAtom, struct.sgroups, struct.functionalGroups)) {
      mergeSgroups(action, reStruct, [newBeginAtomId], endAtomId);
    }
    return [newBeginAtomId, endAtomId];
  };
  const mouseDownAtomAndUpNothing = (beginAtomId, endAtomAttr) => {
    const fragmentId = atomGetAttr(reStruct, beginAtomId, 'fragment');
    const newEndAtomId = action.addOp(new AtomAdd({
      ...endAtomAttr,
      fragment: fragmentId
    }, endAtomPos ?? atomForNewBond(reStruct, begin, bond).pos).perform(reStruct)).data.aid;
    const beginAtom = struct.atoms.get(beginAtomId);
    if (beginAtom && !FunctionalGroup.isAtomInContractedFunctionalGroup(beginAtom, struct.sgroups, struct.functionalGroups)) {
      mergeSgroups(action, reStruct, [newEndAtomId], beginAtomId);
    }
    return [beginAtomId, newEndAtomId];
  };
  let beginAtomId, endAtomId;
  const startsOnAtom = typeof begin === 'number';
  const endsOnAtom = typeof end === 'number';
  if (!startsOnAtom && !endsOnAtom) {
    [beginAtomId, endAtomId] = mouseDownNothingAndUpNothing(begin, end);
  } else if (!startsOnAtom && endsOnAtom) {
    [beginAtomId, endAtomId] = mouseDownNothingAndUpAtom(begin, end);
  } else if (startsOnAtom && !endsOnAtom) {
    [beginAtomId, endAtomId] = mouseDownAtomAndUpNothing(begin, end);
  } else {
    [beginAtomId, endAtomId] = [begin, end];
    if (reStruct.sgroups && reStruct.sgroups.size > 0) {
      reStruct.sgroups.forEach(sgroup => {
        if (sgroup.item?.type && sgroup.item?.type === 'SUP') {
          addAttachmentPointToSuperatom(sgroup, beginAtomId, endAtomId);
        }
      });
    }
  }
  const newBondId = action.addOp(new BondAdd(beginAtomId, endAtomId, bond).perform(reStruct)).data.bid;
  const newBond = struct.bonds.get(newBondId);
  if (newBond) {
    action.addOp(new CalcImplicitH([newBond.begin, newBond.end]).perform(reStruct));
    action.mergeWith(fromBondStereoUpdate(reStruct, newBond));
  }
  action.operations.reverse();
  const mergedFragmentId = mergeFragmentsIfNeeded(action, reStruct, beginAtomId, endAtomId);
  if (struct.frags.get(mergedFragmentId || 0)?.stereoAtoms && !bond.stereo) {
    action.addOp(new FragmentStereoFlag(mergedFragmentId || 0).perform(reStruct));
  }
  return [action, beginAtomId, endAtomId, newBondId];
}
function fromBondsAttrs(restruct, ids, attrs, reset) {
  const struct = restruct.molecule;
  const action = new Action();
  const bids = Array.isArray(ids) ? ids : [ids];
  bids.forEach(bid => {
    Object.keys(Bond.attrlist).forEach(key => {
      if (!(key in attrs) && !reset) return;
      const value = key in attrs ? attrs[key] : Bond.attrGetDefault(key);
      action.addOp(new BondAttr(bid, key, value).perform(restruct));
      if (key === 'stereo' && key in attrs) {
        const bond = struct.bonds.get(bid);
        if (bond) {
          action.addOp(new CalcImplicitH([bond.begin, bond.end]).perform(restruct));
          action.mergeWith(fromBondStereoUpdate(restruct, bond));
        }
      }
    });
  });
  return action;
}
function fromBondsMerge(restruct, mergeMap) {
  const struct = restruct.molecule;
  const atomPairs = new Map();
  let action = new Action();
  mergeMap.forEach((dstId, srcId) => {
    const bond = struct.bonds.get(srcId);
    const bondCI = struct.bonds.get(dstId);
    if (!bond || !bondCI) return;
    const params = utils.mergeBondsParams(struct, bond, struct, bondCI);
    if (!params?.merged) return;
    atomPairs.set(bond.begin, params.cross ? bondCI.end : bondCI.begin);
    atomPairs.set(bond.end, params.cross ? bondCI.begin : bondCI.end);
  });
  const survivingAtomId = new Map();
  const resolveAtomId = atomId => {
    let resolved = atomId;
    let next = survivingAtomId.get(resolved);
    while (next !== undefined) {
      resolved = next;
      next = survivingAtomId.get(resolved);
    }
    return resolved;
  };
  atomPairs.forEach((dst, src) => {
    const resolvedSrc = resolveAtomId(src);
    const resolvedDst = resolveAtomId(dst);
    if (resolvedSrc === resolvedDst || !struct.atoms.has(resolvedSrc) || !struct.atoms.has(resolvedDst)) {
      return;
    }
    action = fromAtomMerge(restruct, resolvedSrc, resolvedDst).mergeWith(action);
    survivingAtomId.set(resolvedSrc, resolvedDst);
  });
  return action;
}
function fromBondFlipping(restruct, id) {
  const bond = restruct.molecule.bonds.get(id);
  const struct = restruct.molecule;
  const action = new Action();
  action.addOp(new BondDelete(id).perform(restruct));
  if (Number.isInteger(bond?.end) && Number.isInteger(bond?.begin)) {
    const bondAddOp = new BondAdd(bond?.end, bond?.begin, bond);
    action.addOp(bondAddOp.perform(restruct));
    if (bond?.stereo && bond.stereo !== Bond.PATTERN.STEREO.NONE) {
      const oldBeginId = bond.begin;
      const oldEndId = bond.end;
      const oldBeginAtom = struct.atoms.get(oldBeginId);
      const frid = oldBeginAtom?.fragment;
      if (frid !== undefined) {
        const fragment = struct.frags.get(frid);
        const isOldBeginStereoAtom = fragment?.stereoAtoms.includes(oldBeginId) ?? false;
        if (isOldBeginStereoAtom) {
          const stereoLabel = oldBeginAtom?.stereoLabel ?? null;
          const stereoParity = oldBeginAtom?.stereoParity ?? 0;
          action.addOp(new AtomAttr(oldBeginId, 'stereoLabel', null).perform(restruct));
          action.addOp(new AtomAttr(oldBeginId, 'stereoParity', 0).perform(restruct));
          action.addOp(new FragmentDeleteStereoAtom(frid, oldBeginId).perform(restruct));
          action.addOp(new AtomAttr(oldEndId, 'stereoLabel', stereoLabel).perform(restruct));
          action.addOp(new AtomAttr(oldEndId, 'stereoParity', stereoParity).perform(restruct));
          action.addOp(new FragmentAddStereoAtom(frid, oldEndId).perform(restruct));
        } else {
          const newBond = struct.bonds.get(bondAddOp.data.bid);
          if (newBond) {
            action.mergeWith(fromBondStereoUpdate(restruct, newBond));
          }
        }
      }
    }
  }
  return action;
}
const plainBondTypes = [Bond.PATTERN.TYPE.SINGLE, Bond.PATTERN.TYPE.DOUBLE, Bond.PATTERN.TYPE.TRIPLE];
function bondChangingAction(restruct, itemID, bond, bondProps) {
  const action = new Action();
  let newItemId = itemID;
  if ((bondProps.stereo !== Bond.PATTERN.STEREO.NONE &&
  bondProps.type === Bond.PATTERN.TYPE.SINGLE || bond.type === Bond.PATTERN.TYPE.DATIVE) && bond.type === bondProps.type && bond.stereo === bondProps.stereo) {
    action.mergeWith(fromBondFlipping(restruct, itemID));
    newItemId = action.operations[1].data.bid;
  }
  const loop = bondProps.type !== undefined && plainBondTypes.includes(bondProps.type) ? plainBondTypes : null;
  if (bondProps.stereo === Bond.PATTERN.STEREO.NONE && bondProps.type === Bond.PATTERN.TYPE.SINGLE && bond.stereo === Bond.PATTERN.STEREO.NONE && loop) {
    bondProps.type = loop[(loop.indexOf(bond.type) + 1) % loop.length];
  }
  return fromBondsAttrs(restruct, newItemId, bondProps).mergeWith(action);
}
function addAttachmentPointToSuperatom(sgroup, beginAtomId, endAtomId) {
  (sgroup.item?.atoms).forEach(atomId => {
    if (beginAtomId === atomId || endAtomId === atomId) {
      if (!sgroup.item.getAttachmentPoints().map(attachmentPoint => attachmentPoint.atomId).includes(atomId)) sgroup.item?.addAttachmentPoint(new SGroupAttachmentPoint(atomId, undefined, undefined));
    }
  });
}
function removeAttachmentPointFromSuperatom(sgroup, beginAtomId, endAtomId, action, restruct) {
  (sgroup.item?.atoms).forEach(atomId => {
    if (beginAtomId === atomId || endAtomId === atomId) {
      const anotherSideAtomId = beginAtomId === atomId ? endAtomId : beginAtomId;
      action.mergeWith(fromSgroupAttachmentPointRemove(restruct, sgroup.item?.id, atomId, anotherSideAtomId, false));
    }
  });
}

export { bondChangingAction, fromBondAddition, fromBondFlipping, fromBondsAttrs, fromBondsMerge, removeAttachmentPointFromSuperatom };
//# sourceMappingURL=bond.modern.js.map
