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

var bond = require('../../../domain/entities/bond.js');
var functionalGroup = require('../../../domain/entities/functionalGroup.js');
var sGroupAttachmentPoint = require('../../../domain/entities/sGroupAttachmentPoint.js');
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
require('../../../domain/entities/rxnArrow.js');
require('../../../domain/entities/sgroup.js');
require('../../../domain/entities/simpleObject.js');
require('lodash');
require('../../../domain/helpers/attachmentPointCalculations.js');
var utils = require('../shared/utils.js');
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
var FragmentStereoFlag = require('../operations/FragmentStereoFlag.js');
var calcimplicitH = require('../operations/calcimplicitH.js');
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
var utils$1 = require('./utils.js');
var atom = require('./atom.js');
var atomMerge = require('./atomMerge.js');
var bondStereo = require('./bondStereo.js');
var action = require('./action.js');
var sgroupAttachmentPoint = require('./sgroupAttachmentPoint.js');
var BondAdd = require('../operations/bond/BondAdd.js');
var BondAttr = require('../operations/bond/BondAttr.js');
var BondDelete = require('../operations/bond/BondDelete.js');
var AtomAttr = require('../operations/atom/AtomAttr.js');
var FragmentDeleteStereoAtom = require('../operations/FragmentDeleteStereoAtom.js');
var FragmentAddStereoAtom = require('../operations/FragmentAddStereoAtom.js');
var FragmentAdd = require('../operations/FragmentAdd.js');
var AtomAdd = require('../operations/atom/AtomAdd.js');

function fromBondAddition(reStruct, bond, begin, end, beginAtomPos, endAtomPos) {
  const action$1 = new action.Action();
  const struct = reStruct.molecule;
  const mouseDownNothingAndUpNothing = (beginAtomAttr, endAtomAttr) => {
    const newFragmentId = action$1.addOp(new FragmentAdd.FragmentAdd().perform(reStruct)).frid;
    const newBeginAtomId = action$1.addOp(new AtomAdd.AtomAdd({
      ...beginAtomAttr,
      fragment: newFragmentId
    }, beginAtomPos).perform(reStruct)).data.aid;
    const newEndAtomId = action$1.addOp(new AtomAdd.AtomAdd({
      ...endAtomAttr,
      fragment: newFragmentId
    }, endAtomPos).perform(reStruct)).data.aid;
    return [newBeginAtomId, newEndAtomId];
  };
  const mouseDownNothingAndUpAtom = (beginAtomAttr, endAtomId) => {
    const fragmentId = utils$1.atomGetAttr(reStruct, endAtomId, 'fragment');
    const newBeginAtomId = action$1.addOp(new AtomAdd.AtomAdd({
      ...beginAtomAttr,
      fragment: fragmentId
    }, beginAtomPos).perform(reStruct)).data.aid;
    const endAtom = struct.atoms.get(endAtomId);
    if (endAtom && !functionalGroup.FunctionalGroup.isAtomInContractedFunctionalGroup(endAtom, struct.sgroups, struct.functionalGroups)) {
      atom.mergeSgroups(action$1, reStruct, [newBeginAtomId], endAtomId);
    }
    return [newBeginAtomId, endAtomId];
  };
  const mouseDownAtomAndUpNothing = (beginAtomId, endAtomAttr) => {
    const fragmentId = utils$1.atomGetAttr(reStruct, beginAtomId, 'fragment');
    const newEndAtomId = action$1.addOp(new AtomAdd.AtomAdd({
      ...endAtomAttr,
      fragment: fragmentId
    }, endAtomPos ?? utils$1.atomForNewBond(reStruct, begin, bond).pos).perform(reStruct)).data.aid;
    const beginAtom = struct.atoms.get(beginAtomId);
    if (beginAtom && !functionalGroup.FunctionalGroup.isAtomInContractedFunctionalGroup(beginAtom, struct.sgroups, struct.functionalGroups)) {
      atom.mergeSgroups(action$1, reStruct, [newEndAtomId], beginAtomId);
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
  const newBondId = action$1.addOp(new BondAdd.BondAdd(beginAtomId, endAtomId, bond).perform(reStruct)).data.bid;
  const newBond = struct.bonds.get(newBondId);
  if (newBond) {
    action$1.addOp(new calcimplicitH.CalcImplicitH([newBond.begin, newBond.end]).perform(reStruct));
    action$1.mergeWith(bondStereo.fromBondStereoUpdate(reStruct, newBond));
  }
  action$1.operations.reverse();
  const mergedFragmentId = atom.mergeFragmentsIfNeeded(action$1, reStruct, beginAtomId, endAtomId);
  if (struct.frags.get(mergedFragmentId || 0)?.stereoAtoms && !bond.stereo) {
    action$1.addOp(new FragmentStereoFlag.FragmentStereoFlag(mergedFragmentId || 0).perform(reStruct));
  }
  return [action$1, beginAtomId, endAtomId, newBondId];
}
function fromBondsAttrs(restruct, ids, attrs, reset) {
  const struct = restruct.molecule;
  const action$1 = new action.Action();
  const bids = Array.isArray(ids) ? ids : [ids];
  bids.forEach(bid => {
    Object.keys(bond.Bond.attrlist).forEach(key => {
      if (!(key in attrs) && !reset) return;
      const value = key in attrs ? attrs[key] : bond.Bond.attrGetDefault(key);
      action$1.addOp(new BondAttr.BondAttr(bid, key, value).perform(restruct));
      if (key === 'stereo' && key in attrs) {
        const bond = struct.bonds.get(bid);
        if (bond) {
          action$1.addOp(new calcimplicitH.CalcImplicitH([bond.begin, bond.end]).perform(restruct));
          action$1.mergeWith(bondStereo.fromBondStereoUpdate(restruct, bond));
        }
      }
    });
  });
  return action$1;
}
function fromBondsMerge(restruct, mergeMap) {
  const struct = restruct.molecule;
  const atomPairs = new Map();
  let action$1 = new action.Action();
  mergeMap.forEach((dstId, srcId) => {
    const bond = struct.bonds.get(srcId);
    const bondCI = struct.bonds.get(dstId);
    if (!bond || !bondCI) return;
    const params = utils["default"].mergeBondsParams(struct, bond, struct, bondCI);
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
    action$1 = atomMerge.fromAtomMerge(restruct, resolvedSrc, resolvedDst).mergeWith(action$1);
    survivingAtomId.set(resolvedSrc, resolvedDst);
  });
  return action$1;
}
function fromBondFlipping(restruct, id) {
  const bond$1 = restruct.molecule.bonds.get(id);
  const struct = restruct.molecule;
  const action$1 = new action.Action();
  action$1.addOp(new BondDelete.BondDelete(id).perform(restruct));
  if (Number.isInteger(bond$1?.end) && Number.isInteger(bond$1?.begin)) {
    const bondAddOp = new BondAdd.BondAdd(bond$1?.end, bond$1?.begin, bond$1);
    action$1.addOp(bondAddOp.perform(restruct));
    if (bond$1?.stereo && bond$1.stereo !== bond.Bond.PATTERN.STEREO.NONE) {
      const oldBeginId = bond$1.begin;
      const oldEndId = bond$1.end;
      const oldBeginAtom = struct.atoms.get(oldBeginId);
      const frid = oldBeginAtom?.fragment;
      if (frid !== undefined) {
        const fragment = struct.frags.get(frid);
        const isOldBeginStereoAtom = fragment?.stereoAtoms.includes(oldBeginId) ?? false;
        if (isOldBeginStereoAtom) {
          const stereoLabel = oldBeginAtom?.stereoLabel ?? null;
          const stereoParity = oldBeginAtom?.stereoParity ?? 0;
          action$1.addOp(new AtomAttr.AtomAttr(oldBeginId, 'stereoLabel', null).perform(restruct));
          action$1.addOp(new AtomAttr.AtomAttr(oldBeginId, 'stereoParity', 0).perform(restruct));
          action$1.addOp(new FragmentDeleteStereoAtom.FragmentDeleteStereoAtom(frid, oldBeginId).perform(restruct));
          action$1.addOp(new AtomAttr.AtomAttr(oldEndId, 'stereoLabel', stereoLabel).perform(restruct));
          action$1.addOp(new AtomAttr.AtomAttr(oldEndId, 'stereoParity', stereoParity).perform(restruct));
          action$1.addOp(new FragmentAddStereoAtom.FragmentAddStereoAtom(frid, oldEndId).perform(restruct));
        } else {
          const newBond = struct.bonds.get(bondAddOp.data.bid);
          if (newBond) {
            action$1.mergeWith(bondStereo.fromBondStereoUpdate(restruct, newBond));
          }
        }
      }
    }
  }
  return action$1;
}
const plainBondTypes = [bond.Bond.PATTERN.TYPE.SINGLE, bond.Bond.PATTERN.TYPE.DOUBLE, bond.Bond.PATTERN.TYPE.TRIPLE];
function bondChangingAction(restruct, itemID, bond$1, bondProps) {
  const action$1 = new action.Action();
  let newItemId = itemID;
  if ((bondProps.stereo !== bond.Bond.PATTERN.STEREO.NONE &&
  bondProps.type === bond.Bond.PATTERN.TYPE.SINGLE || bond$1.type === bond.Bond.PATTERN.TYPE.DATIVE) && bond$1.type === bondProps.type && bond$1.stereo === bondProps.stereo) {
    action$1.mergeWith(fromBondFlipping(restruct, itemID));
    newItemId = action$1.operations[1].data.bid;
  }
  const loop = bondProps.type !== undefined && plainBondTypes.includes(bondProps.type) ? plainBondTypes : null;
  if (bondProps.stereo === bond.Bond.PATTERN.STEREO.NONE && bondProps.type === bond.Bond.PATTERN.TYPE.SINGLE && bond$1.stereo === bond.Bond.PATTERN.STEREO.NONE && loop) {
    bondProps.type = loop[(loop.indexOf(bond$1.type) + 1) % loop.length];
  }
  return fromBondsAttrs(restruct, newItemId, bondProps).mergeWith(action$1);
}
function addAttachmentPointToSuperatom(sgroup, beginAtomId, endAtomId) {
  (sgroup.item?.atoms).forEach(atomId => {
    if (beginAtomId === atomId || endAtomId === atomId) {
      if (!sgroup.item.getAttachmentPoints().map(attachmentPoint => attachmentPoint.atomId).includes(atomId)) sgroup.item?.addAttachmentPoint(new sGroupAttachmentPoint.SGroupAttachmentPoint(atomId, undefined, undefined));
    }
  });
}
function removeAttachmentPointFromSuperatom(sgroup, beginAtomId, endAtomId, action, restruct) {
  (sgroup.item?.atoms).forEach(atomId => {
    if (beginAtomId === atomId || endAtomId === atomId) {
      const anotherSideAtomId = beginAtomId === atomId ? endAtomId : beginAtomId;
      action.mergeWith(sgroupAttachmentPoint.fromSgroupAttachmentPointRemove(restruct, sgroup.item?.id, atomId, anotherSideAtomId, false));
    }
  });
}

exports.bondChangingAction = bondChangingAction;
exports.fromBondAddition = fromBondAddition;
exports.fromBondFlipping = fromBondFlipping;
exports.fromBondsAttrs = fromBondsAttrs;
exports.fromBondsMerge = fromBondsMerge;
exports.removeAttachmentPointFromSuperatom = removeAttachmentPointFromSuperatom;
//# sourceMappingURL=bond.js.map
