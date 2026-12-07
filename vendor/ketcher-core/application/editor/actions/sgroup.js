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
var vec2 = require('../../../domain/entities/vec2.js');
require('../../../domain/entities/atom.js');
require('../../../domain/constants/elements.js');
require('../../../domain/constants/element.types.js');
require('../../../domain/constants/generics.js');
require('../../../domain/constants/chains.js');
require('../../../domain/constants/monomers.js');
var bond = require('../../../domain/entities/bond.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
var sgroup = require('../../../domain/entities/sgroup.js');
var pile = require('../../../domain/entities/pile.js');
require('../../../domain/entities/rxnArrow.js');
require('../../../domain/entities/simpleObject.js');
var monomerMicromolecule = require('../../../domain/entities/monomerMicromolecule.js');
var _ = require('lodash');
var getAttachmentPointStereoBond = require('../../../domain/helpers/getAttachmentPointStereoBond.js');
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
var constants = require('../shared/constants.js');
require('paper');
var fp = require('lodash/fp');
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
var index = require('../operations/sgroup/index.js');
var utils = require('./utils.js');
var action = require('./action.js');
var atom = require('./atom.js');
var sgroupAttachmentPoints = require('../operations/sgroup/sgroupAttachmentPoints.js');
var SGroupAttr = require('../operations/sgroup/SGroupAttr.js');
var BondAttr = require('../operations/bond/BondAttr.js');
var AtomMove = require('../operations/atom/AtomMove.js');
var SGroupDataMove = require('../operations/sgroup/SGroupDataMove.js');
var sgroupHierarchy = require('../operations/sgroup/sgroupHierarchy.js');
var sgroupAtom = require('../operations/sgroup/sgroupAtom.js');
var BondDelete = require('../operations/bond/BondDelete.js');
var AtomDelete = require('../operations/atom/AtomDelete.js');
var BondAdd = require('../operations/bond/BondAdd.js');
var AtomAttr = require('../operations/atom/AtomAttr.js');
var FragmentAdd = require('../operations/FragmentAdd.js');

const fromMonomerBondFlipWithNewStereo = (struct, bondId, stereo) => {
  const bond = struct.bonds.get(bondId);
  if (!bond) {
    return;
  }
  const action$1 = new action.Action();
  const bondWithStereo = {
    ...bond,
    stereo,
    beginSuperatomAttachmentPointNumber: bond.endSuperatomAttachmentPointNumber,
    endSuperatomAttachmentPointNumber: bond.beginSuperatomAttachmentPointNumber
  };
  action$1.addOp(new BondDelete.BondDelete(bondId));
  action$1.addOp(new BondAdd.BondAdd(bond.end, bond.begin, bondWithStereo));
  return action$1;
};
function fromSeveralSgroupAddition(restruct, type, atoms, attrs) {
  const attachmentPoints = [];
  const descriptors = attrs.fieldValue;
  if (typeof descriptors === 'string' || type !== 'DAT') {
    return fromSgroupAddition(restruct, type, atoms, attrs, restruct.molecule.sgroups.newId(), attachmentPoints);
  }
  return descriptors.reduce((acc, fValue) => {
    const localAttrs = {
      ...attrs
    };
    localAttrs.fieldValue = fValue;
    return acc.mergeWith(fromSgroupAddition(restruct, type, atoms, localAttrs, restruct.molecule.sgroups.newId(), attachmentPoints));
  }, new action.Action());
}
function fromSgroupAttrs(restruct, id, attrs) {
  const action$1 = new action.Action();
  Object.keys(attrs).forEach(key => {
    action$1.addOp(new SGroupAttr.SGroupAttr(id, key, attrs[key]));
  });
  return action$1.perform(restruct);
}
function setExpandSGroup(restruct, sgid, attrs) {
  const action$1 = new action.Action();
  Object.keys(attrs).forEach(key => {
    action$1.addOp(new SGroupAttr.SGroupAttr(sgid, key, attrs[key]));
  });
  const struct = restruct.molecule;
  const sgroup$1 = struct.sgroups.get(sgid);
  assert.assert(sgroup$1 != null);
  const atoms = sgroup.SGroup.getAtoms(struct, sgroup$1);
  atoms.forEach(aid => {
    action$1.mergeWith(atom.fromAtomsAttrs(restruct, aid, restruct.atoms.get(aid)?.a, false));
  });
  return action$1.perform(restruct);
}
function setExpandMonomerSGroup(restruct, sgid, attrs) {
  const action$1 = new action.Action();
  const struct = restruct.molecule;
  const sGroup = struct.sgroups.get(sgid);
  assert.assert(sGroup != null);
  if (attrs.expanded === sGroup.isExpanded()) {
    return action$1;
  }
  Object.keys(attrs).forEach(key => {
    action$1.addOp(new SGroupAttr.SGroupAttr(sgid, key, attrs[key]));
  });
  const sGroupAtoms = new Set(sgroup.SGroup.getAtoms(struct, sGroup));
  const attachmentPoints = sGroup.getAttachmentPoints();
  const bondsToOutside = struct.bonds.filter((_, bond) => {
    return sGroupAtoms.has(bond.begin) && !sGroupAtoms.has(bond.end) || sGroupAtoms.has(bond.end) && !sGroupAtoms.has(bond.begin);
  });
  const attachmentAtomsFromOutside = [];
  const attachmentAtomsFromInside = [];
  for (const bond of bondsToOutside.values()) {
    const isBeginInside = sGroupAtoms.has(bond.begin);
    attachmentAtomsFromInside.push(isBeginInside ? bond.begin : bond.end);
    attachmentAtomsFromOutside.push(isBeginInside ? bond.end : bond.begin);
  }
  bondsToOutside.forEach((bondToOutside, bondId) => {
    const atomInsideCurrentMonomer = sGroupAtoms.has(bondToOutside.begin) ? bondToOutside.begin : bondToOutside.end;
    const atomOutsideCurrentMonomer = sGroupAtoms.has(bondToOutside.begin) ? bondToOutside.end : bondToOutside.begin;
    const outsideAtomSGroups = struct.atoms.get(atomOutsideCurrentMonomer)?.sgs;
    if (!outsideAtomSGroups || outsideAtomSGroups.size === 0) {
      return;
    }
    for (const otherSGroupId of outsideAtomSGroups.values()) {
      const otherSGroup = struct.sgroups.get(otherSGroupId);
      if (!otherSGroup || otherSGroupId === sgid) {
        continue;
      }
      const otherMonomerIsExpanded = otherSGroup.isExpanded();
      const currentMonomerAP = attachmentPoints.find(ap => ap.atomId === atomInsideCurrentMonomer);
      if (!currentMonomerAP) {
        continue;
      }
      const otherMonomerAPs = otherSGroup.getAttachmentPoints();
      const otherMonomerAP = otherMonomerAPs.find(ap => ap.atomId === atomOutsideCurrentMonomer);
      if (!otherMonomerAP) {
        continue;
      }
      const currentMonomerStereo = getAttachmentPointStereoBond.getAttachmentPointStereoBond(sGroup, currentMonomerAP);
      const otherMonomerStereo = getAttachmentPointStereoBond.getAttachmentPointStereoBond(otherSGroup, otherMonomerAP);
      const hasCurrentStereo = currentMonomerStereo !== null && currentMonomerStereo !== bond.Bond.PATTERN.STEREO.NONE;
      const hasOtherStereo = otherMonomerStereo !== null && otherMonomerStereo !== bond.Bond.PATTERN.STEREO.NONE;
      const currentMonomerStereoValue = currentMonomerStereo ?? bond.Bond.PATTERN.STEREO.NONE;
      const otherMonomerStereoValue = otherMonomerStereo ?? bond.Bond.PATTERN.STEREO.NONE;
      let hasEffectiveCurrentStereo = hasCurrentStereo;
      let hasEffectiveOtherStereo = hasOtherStereo;
      if (attrs.expanded !== otherMonomerIsExpanded) {
        if (attrs.expanded && hasCurrentStereo) {
          hasEffectiveOtherStereo = false;
        } else if (otherMonomerIsExpanded && hasOtherStereo) {
          hasEffectiveCurrentStereo = false;
        }
      }
      if (hasEffectiveCurrentStereo && !hasEffectiveOtherStereo) {
        if (bondToOutside.begin === atomInsideCurrentMonomer) {
          action$1.addOp(new BondAttr.BondAttr(bondId, 'stereo', currentMonomerStereoValue));
        } else {
          action$1.mergeWith(fromMonomerBondFlipWithNewStereo(struct, bondId, currentMonomerStereoValue));
        }
      } else if (!hasEffectiveCurrentStereo && hasEffectiveOtherStereo) {
        if (bondToOutside.begin === atomOutsideCurrentMonomer) {
          action$1.addOp(new BondAttr.BondAttr(bondId, 'stereo', otherMonomerStereoValue));
        } else {
          action$1.mergeWith(fromMonomerBondFlipWithNewStereo(struct, bondId, otherMonomerStereoValue));
        }
      } else if (hasEffectiveCurrentStereo && hasEffectiveOtherStereo) {
        action$1.addOp(new BondAttr.BondAttr(bondId, 'stereo', bond.Bond.PATTERN.STEREO.NONE));
      }
    }
  });
  const sGroupBBox = sgroup.SGroup.getObjBBox(Array.from(sGroupAtoms.values()), struct);
  const sGroupWidth = sGroupBBox.p1.x - sGroupBBox.p0.x;
  const sGroupHeight = sGroupBBox.p1.y - sGroupBBox.p0.y;
  const sGroupCenter = sGroup.isContracted() ? sGroup.getContractedPosition(struct).position : sGroup.pp;
  const contractedPosition = sGroup.getContractedPosition(struct).position;
  const visitedAtoms = new Set();
  const visitedSGroups = new Set();
  const atomsToMove = new Map();
  const sGroupsToMove = new Map();
  attachmentAtomsFromOutside.forEach((startAtomId, index) => {
    const queue = [startAtomId];
    while (queue.length > 0) {
      const currentAtomId = queue.shift();
      if (visitedAtoms.has(currentAtomId)) {
        continue;
      }
      visitedAtoms.add(currentAtomId);
      const atomSGroups = restruct.atoms.get(currentAtomId)?.a.sgs;
      const atomInSGroup = atomSGroups && atomSGroups.size > 0;
      if (atomInSGroup) {
        for (const anotherSGroupId of atomSGroups.values()) {
          if (visitedSGroups.has(anotherSGroupId) || anotherSGroupId === sgid) {
            continue;
          }
          visitedSGroups.add(anotherSGroupId);
          const anotherSGroup = struct.sgroups.get(anotherSGroupId);
          if (!anotherSGroup) {
            continue;
          }
          const previousArray = sGroupsToMove.get(index) ?? [];
          sGroupsToMove.set(index, previousArray.concat(anotherSGroupId));
        }
      }
      const atom = struct.atoms.get(currentAtomId);
      if (atom) {
        const previousArray = atomsToMove.get(index) ?? [];
        atomsToMove.set(index, previousArray.concat(currentAtomId));
        atom.neighbors.forEach(halfBondId => {
          const neighborAtomId = struct?.halfBonds?.get(halfBondId)?.end;
          if (neighborAtomId === undefined || sGroupAtoms.has(neighborAtomId)) {
            return;
          }
          queue.push(neighborAtomId);
        });
      }
    }
  });
  const sameLine = new Set();
  sGroupsToMove.forEach(sGroupIds => {
    sGroupIds.forEach(sGroupId => {
      const movableSGroup = struct.sgroups.get(sGroupId);
      if (!movableSGroup) {
        return;
      }
      const movableSGroupCenter = movableSGroup.isContracted() ? movableSGroup.getContractedPosition(struct).position : movableSGroup?.pp;
      if (!sGroupCenter || !movableSGroupCenter) {
        return;
      }
      const SAME_LINE_THRESHOLD = 0.5;
      const inOneLine = movableSGroupCenter.y < sGroupCenter.y + SAME_LINE_THRESHOLD && movableSGroupCenter.y > sGroupCenter.y - SAME_LINE_THRESHOLD;
      if (inOneLine) {
        sameLine.add(sGroupId);
        return;
      }
      const WIDE_LINE_THRESHOLD = 2;
      const inWideLine = movableSGroupCenter.y < sGroupCenter.y + WIDE_LINE_THRESHOLD && movableSGroupCenter.y > sGroupCenter.y - WIDE_LINE_THRESHOLD;
      const movableSGroupAtoms = new Set(sgroup.SGroup.getAtoms(struct, movableSGroup));
      const movableSGroupBondsToOutside = struct.bonds.filter((_, bond) => {
        return movableSGroupAtoms.has(bond.begin) && !movableSGroupAtoms.has(bond.end) || movableSGroupAtoms.has(bond.end) && !movableSGroupAtoms.has(bond.begin);
      });
      const hasComplementaryBondToMainLine = movableSGroupBondsToOutside.size === 1 && [...sameLine.values()].some(sGroupId => {
        const mainLineSGroup = struct.sgroups.get(sGroupId);
        if (!mainLineSGroup) {
          return false;
        }
        const mainLineSGroupAtoms = new Set(sgroup.SGroup.getAtoms(struct, mainLineSGroup));
        const bond = [...movableSGroupBondsToOutside.values()][0];
        return mainLineSGroupAtoms.has(bond.begin) || mainLineSGroupAtoms.has(bond.end);
      });
      if (inWideLine && hasComplementaryBondToMainLine) {
        sameLine.add(sGroupId);
      }
    });
  });
  const largestHeightInLine = [...sameLine.values()].reduce((acc, sGroupId) => {
    const sGroupInLine = restruct.molecule.sgroups.get(sGroupId);
    if (!sGroupInLine) {
      return acc;
    }
    if (sGroupInLine.isContracted()) {
      return acc;
    }
    const sGroupInLineAtoms = sgroup.SGroup.getAtoms(struct, sGroupInLine);
    const sGroupInLineBBox = sgroup.SGroup.getObjBBox(sGroupInLineAtoms, restruct.molecule);
    const sGroupInLineHeight = sGroupInLineBBox.p1.y - sGroupInLineBBox.p0.y;
    return Math.max(acc, sGroupInLineHeight);
  }, 0);
  const baseVerticalOffset = largestHeightInLine > sGroupHeight ? 0 : (sGroupHeight - largestHeightInLine) / 2;
  const horizontalOffset = sGroupWidth / 2;
  const handledAtoms = new Set();
  sGroupsToMove.forEach(sGroupIds => {
    sGroupIds.forEach(sGroupId => {
      const movableSGroup = restruct.molecule.sgroups.get(sGroupId);
      if (!movableSGroup) {
        return;
      }
      const movableSGroupCenter = movableSGroup.isContracted() ? movableSGroup.getContractedPosition(restruct.molecule).position : movableSGroup?.pp;
      if (!sGroupCenter || !movableSGroupCenter) {
        return;
      }
      const moveDown = movableSGroupCenter.y > sGroupCenter.y;
      const moveUp = movableSGroupCenter.y < sGroupCenter.y;
      const moveRight = movableSGroupCenter.x > sGroupCenter.x;
      const moveLeft = movableSGroupCenter.x < sGroupCenter.x;
      const moveHorizontally = sameLine.has(sGroupId);
      const moveVertically = !moveHorizontally;
      let horizontalDirection = 0;
      if (moveRight) {
        horizontalDirection = 1;
      } else if (moveLeft) {
        horizontalDirection = -1;
      }
      let verticalDirection = 0;
      if (moveDown) {
        verticalDirection = 1;
      } else if (moveUp) {
        verticalDirection = -1;
      }
      const moveVector = new vec2.Vec2((moveHorizontally ? 1 : 0) * horizontalDirection * horizontalOffset, (moveVertically ? 1 : 0) * verticalDirection * baseVerticalOffset);
      const finalMoveVector = attrs.expanded ? moveVector : moveVector.negated();
      const movableSGroupAtoms = sgroup.SGroup.getAtoms(struct, movableSGroup);
      movableSGroupAtoms.forEach(aid => {
        action$1.addOp(new AtomMove.AtomMove(aid, finalMoveVector));
        handledAtoms.add(aid);
      });
      action$1.addOp(new SGroupDataMove.SGroupDataMove(sGroupId, finalMoveVector));
    });
  });
  atomsToMove.forEach((atomIds, index) => {
    const intactAtoms = atomIds.filter(aid => !handledAtoms.has(aid));
    if (intactAtoms.length === 0) {
      return;
    }
    const attachmentAtom = struct.atoms.get(attachmentAtomsFromInside[index]);
    const followsMovedSGroups = Boolean(sGroupsToMove.get(index)?.length);
    let moveVector;
    if (attachmentAtom && !followsMovedSGroups) {
      moveVector = vec2.Vec2.diff(attachmentAtom.pp, contractedPosition);
    } else {
      const subStructBBox = sgroup.SGroup.getObjBBox(intactAtoms, restruct.molecule, true);
      const subStructCenter = new vec2.Vec2(subStructBBox.p0.x + (subStructBBox.p1.x - subStructBBox.p0.x) / 2, subStructBBox.p0.y + (subStructBBox.p1.y - subStructBBox.p0.y) / 2);
      const sGroupBBoxCenter = new vec2.Vec2(sGroupBBox.p0.x + (sGroupBBox.p1.x - sGroupBBox.p0.x) / 2, sGroupBBox.p0.y + (sGroupBBox.p1.y - sGroupBBox.p0.y) / 2);
      const direction = subStructCenter.sub(sGroupBBoxCenter).normalized();
      moveVector = new vec2.Vec2(direction.x * sGroupWidth / 2, direction.y * sGroupHeight / 2);
    }
    const finalMoveVector = attrs.expanded ? moveVector : moveVector.negated();
    intactAtoms.forEach(atomId => {
      action$1.addOp(new AtomMove.AtomMove(atomId, finalMoveVector));
    });
  });
  sGroupAtoms.forEach(aid => {
    action$1.mergeWith(atom.fromAtomsAttrs(restruct, aid, restruct.atoms.get(aid)?.a, false));
  });
  return action$1.perform(restruct);
}
function sGroupAttributeAction(id, attrs) {
  const action$1 = new action.Action();
  Object.keys(attrs).forEach(key => {
    action$1.addOp(new SGroupAttr.SGroupAttr(id, key, attrs[key]));
  });
  return action$1;
}
function fromSgroupDeletion(restruct, id, needPerform = true) {
  let action$1 = new action.Action();
  const struct = restruct.molecule;
  const sG = restruct.sgroups.get(id)?.item;
  const atoms = sgroup.SGroup.getAtoms(struct, sG);
  const atomsSet = new Set(atoms);
  const outsideConnections = [];
  atoms.forEach(atomId => {
    (struct.atomGetNeighbors(atomId) ?? []).forEach(({
      aid
    }) => {
      if (!atomsSet.has(aid)) {
        outsideConnections.push([atomId, aid]);
      }
    });
  });
  if (sG?.type === 'SRU') {
    struct.sGroupsRecalcCrossBonds();
    sG.neiAtoms.forEach(aid => {
      if (utils.atomGetAttr(restruct, aid, 'label') === '*') {
        action$1.addOp(new AtomAttr.AtomAttr(aid, 'label', 'C'));
      }
    });
  }
  let fragmentId;
  const attrs = sG?.getAttrs();
  const cachedAttachmentPoints = sG?.getAttachmentPoints().map(ap => ({
    atomId: ap.atomId,
    leaveAtomId: ap.leaveAtomId,
    attachmentPointNumber: ap.attachmentPointNumber
  }));
  action$1.addOp(new sgroupHierarchy.SGroupRemoveFromHierarchy(id));
  const isMonomer = atoms.some(atomId => {
    const atom = struct.atoms.get(atomId);
    return atom && atom.fragment < 0;
  });
  if (isMonomer) {
    fragmentId = struct.frags.newId();
    action$1.addOp(new FragmentAdd.FragmentAdd(fragmentId));
  }
  atoms.forEach(atomId => {
    action$1.addOp(new sgroupAtom.SGroupAtomRemove(id, atomId));
    const atom = struct.atoms.get(atomId);
    if (atom && atom.fragment < 0) {
      action$1.addOp(new AtomAttr.AtomAttr(atomId, 'fragment', fragmentId));
    }
  });
  sG?.getAttachmentPoints().forEach(attachmentPoint => {
    action$1.addOp(new sgroupAttachmentPoints.SGroupAttachmentPointRemove(id, attachmentPoint));
  });
  action$1.addOp(new index.SGroupDelete(id));
  if (sG instanceof monomerMicromolecule.MonomerMicromolecule) {
    const isExpanded = sG.isExpanded();
    const monomerCaps = sG.monomer?.monomerItem?.props?.MonomerCaps ?? {};
    cachedAttachmentPoints?.forEach(attachmentPoint => {
      const leaveAtomId = attachmentPoint.leaveAtomId;
      const attachmentAtomId = attachmentPoint.atomId;
      if (_.isNumber(leaveAtomId) && _.isNumber(attachmentAtomId)) {
        const apNumber = attachmentPoint.attachmentPointNumber;
        const isOccupied = Array.from(struct.bonds.values()).some(({
          begin: bondBegin,
          end: bondEnd,
          beginSuperatomAttachmentPointNumber,
          endSuperatomAttachmentPointNumber
        }) => {
          const isAttached = bondBegin === attachmentAtomId || bondEnd === attachmentAtomId;
          if (!isAttached) return false;
          const otherAtomId = bondBegin === attachmentAtomId ? bondEnd : bondBegin;
          if (otherAtomId === leaveAtomId) return false;
          if (!atoms.includes(otherAtomId)) {
            const bondApNumber = bondBegin === attachmentAtomId ? beginSuperatomAttachmentPointNumber : endSuperatomAttachmentPointNumber;
            if (_.isNumber(bondApNumber) && _.isNumber(apNumber)) {
              return bondApNumber === apNumber;
            }
            return true;
          }
          return false;
        });
        if (isOccupied) {
          struct.bonds.forEach(({
            begin: bondBegin,
            end: bondEnd
          }, bondId) => {
            if (bondBegin === leaveAtomId || bondEnd === leaveAtomId) {
              action$1.addOp(new BondDelete.BondDelete(bondId));
            }
          });
          action$1.addOp(new AtomDelete.AtomDelete(leaveAtomId));
        } else if (isExpanded) {
          action$1.addOp(new AtomAttr.AtomAttr(leaveAtomId, 'rglabel', null));
        } else {
          const apLabel = `R${attachmentPoint.attachmentPointNumber ?? 0}`;
          const newLabel = monomerCaps?.[apLabel] || 'H';
          action$1.addOp(new AtomAttr.AtomAttr(leaveAtomId, 'label', newLabel));
          action$1.addOp(new AtomAttr.AtomAttr(leaveAtomId, 'rglabel', null));
        }
      }
    });
  }
  action$1.mergeWith(sGroupAttributeAction(id, attrs));
  if (needPerform) {
    action$1 = action$1.perform(restruct);
    outsideConnections.forEach(([atomId, neighborAtomId]) => {
      atom.mergeFragmentsIfNeeded(action$1, restruct, atomId, neighborAtomId);
    });
  }
  return action$1;
}
function fromSgroupAddition(restruct, type, atoms, attrs, sgid, attachmentPoints, pp, expanded, name, oldSgroup, monomer) {
  let action$1 = new action.Action();
  sgid = _.isNumber(sgid) ? sgid : restruct.molecule.sgroups.newId();
  if (type === 'SUP') {
    action$1.addOp(new index.SGroupCreate(sgid, type, pp, expanded, name, oldSgroup, monomer));
  } else {
    action$1.addOp(new index.SGroupCreate(sgid, type, pp));
  }
  atoms.forEach(atom => {
    action$1.addOp(new sgroupAtom.SGroupAtomAdd(sgid, atom));
  });
  if (type === 'SUP') {
    attachmentPoints.forEach(attachmentPoint => {
      action$1.addOp(new sgroupAttachmentPoints.SGroupAttachmentPointAdd(sgid, attachmentPoint));
    });
  }
  action$1.addOp(type === 'DAT' ? new sgroupHierarchy.SGroupAddToHierarchy(sgid, -1, []) : new sgroupHierarchy.SGroupAddToHierarchy(sgid));
  action$1 = action$1.perform(restruct);
  if (type === 'SRU') {
    restruct.molecule.sGroupsRecalcCrossBonds();
    let asteriskAction = new action.Action();
    restruct.sgroups.get(sgid).item.neiAtoms.forEach(aid => {
      const plainCarbon = restruct.atoms.get(aid).a.isPlainCarbon();
      if (utils.atomGetDegree(restruct, aid) === 1 && plainCarbon) {
        asteriskAction.addOp(new AtomAttr.AtomAttr(aid, 'label', '*'));
      }
    });
    asteriskAction = asteriskAction.perform(restruct);
    asteriskAction.mergeWith(action$1);
    action$1 = asteriskAction;
  }
  return fromSgroupAttrs(restruct, sgid, attrs).mergeWith(action$1);
}
function fromSgroupAction(context, restruct, newSg, sourceAtoms, selection) {
  if (context === constants.SgContexts.Bond) {
    return fromBondAction(restruct, newSg, sourceAtoms, selection);
  }
  const atomsFromBonds = getAtomsFromBonds(restruct.molecule, selection.bonds);
  const newSourceAtoms = fp.uniq(sourceAtoms.concat(atomsFromBonds));
  if (context === constants.SgContexts.Fragment) {
    return fromGroupAction(restruct, newSg, newSourceAtoms, Array.from(restruct.atoms.keys()));
  }
  if (context === constants.SgContexts.Multifragment) {
    return fromMultiFragmentAction(restruct, newSg, newSourceAtoms);
  }
  if (context === constants.SgContexts.Group) {
    return fromGroupAction(restruct, newSg, newSourceAtoms, newSourceAtoms);
  }
  if (context === constants.SgContexts.Atom) {
    return fromAtomAction(restruct, newSg, newSourceAtoms);
  }
  if (sgroup.SGroup.isQuerySGroup(newSg)) {
    return fromQueryComponentSGroupAction(restruct, newSg, newSourceAtoms, Array.from(restruct.atoms.keys()));
  }
  return {
    action: fromSeveralSgroupAddition(restruct, newSg.type, newSourceAtoms, newSg.attrs)
  };
}
function fromAtomAction(restruct, newSg, sourceAtoms) {
  return sourceAtoms.reduce((acc, atom) => {
    acc.action = acc.action.mergeWith(fromSeveralSgroupAddition(restruct, newSg.type, [atom], newSg.attrs));
    return acc;
  }, {
    action: new action.Action(),
    selection: {
      atoms: sourceAtoms,
      bonds: []
    }
  });
}
function fromQueryComponentSGroupAction(restruct, newSg, sourceAtoms, targetAtoms) {
  const selection = {
    atoms: [],
    bonds: []
  };
  const allFragments = new pile.Pile(sourceAtoms.map(aid => restruct.atoms.get(aid)?.a.fragment));
  Array.from(allFragments).forEach(fragId => {
    const atoms = targetAtoms.reduce((res, aid) => {
      const atom = restruct.atoms.get(aid)?.a;
      if (fragId === atom?.fragment) res.push(aid);
      return res;
    }, []);
    const bonds = getAtomsBondIds(restruct.molecule, atoms);
    selection.atoms = selection.atoms.concat(atoms);
    selection.bonds = selection.bonds.concat(bonds);
  });
  return {
    action: fromSeveralSgroupAddition(restruct, newSg.type, selection.atoms, newSg.attrs),
    selection
  };
}
function fromGroupAction(restruct, newSg, sourceAtoms, targetAtoms) {
  const allFragments = new pile.Pile(sourceAtoms.map(aid => restruct.atoms.get(aid).a.fragment));
  return Array.from(allFragments).reduce((acc, fragId) => {
    const atoms = targetAtoms.reduce((res, aid) => {
      const atom = restruct.atoms.get(aid).a;
      if (fragId === atom.fragment) res.push(aid);
      return res;
    }, []);
    const bonds = getAtomsBondIds(restruct.molecule, atoms);
    acc.action = acc.action.mergeWith(fromSeveralSgroupAddition(restruct, newSg.type, atoms, newSg.attrs));
    acc.selection.atoms = acc.selection.atoms.concat(atoms);
    acc.selection.bonds = acc.selection.bonds.concat(bonds);
    return acc;
  }, {
    action: new action.Action(),
    selection: {
      atoms: [],
      bonds: []
    }
  });
}
function fromBondAction(restruct, newSg, sourceAtoms, currSelection) {
  const struct = restruct.molecule;
  let bonds = getAtomsBondIds(struct, sourceAtoms);
  if (currSelection.bonds) bonds = fp.uniq(bonds.concat(currSelection.bonds));
  return bonds.reduce((acc, bondid) => {
    const bond = struct.bonds.get(bondid);
    acc.action = acc.action.mergeWith(fromSeveralSgroupAddition(restruct, newSg.type, [bond.begin, bond.end], newSg.attrs));
    acc.selection.bonds.push(bondid);
    return acc;
  }, {
    action: new action.Action(),
    selection: {
      atoms: sourceAtoms,
      bonds: []
    }
  });
}
function fromMultiFragmentAction(restruct, newSg, atoms) {
  const bonds = getAtomsBondIds(restruct.molecule, atoms);
  return {
    action: fromSeveralSgroupAddition(restruct, newSg.type, atoms, newSg.attrs),
    selection: {
      atoms,
      bonds
    }
  };
}
function removeAtomFromSgroupIfNeeded(action, restruct, id) {
  const sgroups = utils.atomGetSGroups(restruct, id);
  if (sgroups.length > 0) {
    sgroups.forEach(sid => {
      action.addOp(new sgroupAtom.SGroupAtomRemove(sid, id));
    });
    return true;
  }
  return false;
}
function removeSgroupIfNeeded(action, restruct, atoms) {
  const struct = restruct.molecule;
  const sgCounts = new Map();
  atoms.forEach(atomId => {
    const sgroups = utils.atomGetSGroups(restruct, atomId);
    sgroups.forEach(sid => {
      sgCounts.set(sid, sgCounts.has(sid) ? sgCounts.get(sid) + 1 : 1);
    });
  });
  sgCounts.forEach((count, sid) => {
    const sGroup = restruct.sgroups.get(sid)?.item;
    const sgAtoms = sgroup.SGroup.getAtoms(restruct.molecule, sGroup);
    if (sgAtoms.length === count && !sGroup?.isSuperatomWithoutLabel) {
      const sgroup = struct.sgroups.get(sid);
      action.mergeWith(sGroupAttributeAction(sid, sgroup.getAttrs()));
      action.addOp(new sgroupHierarchy.SGroupRemoveFromHierarchy(sid));
      sgroup.getAttachmentPoints().forEach(attachmentPoint => {
        action.addOp(new sgroupAttachmentPoints.SGroupAttachmentPointRemove(sid, attachmentPoint));
      });
      action.addOp(new index.SGroupDelete(sid));
    }
    if (sGroup?.isSuperatomWithoutLabel && sGroup.getAttachmentPoints().length === 0) {
      action.mergeWith(fromSgroupDeletion(restruct, sid, false));
    }
  });
}
function getAtomsBondIds(struct, atoms) {
  const atomSet = new pile.Pile(atoms);
  return Array.from(struct.bonds.keys()).filter(bid => {
    const bond = struct.bonds.get(bid);
    if (!bond) {
      return false;
    }
    return atomSet.has(bond.begin) && atomSet.has(bond.end);
  });
}
function getAtomsFromBonds(struct, bonds) {
  bonds = bonds || [];
  return bonds.reduce((acc, bondid) => {
    const bond = struct.bonds.get(bondid);
    acc = acc.concat([bond.begin, bond.end]);
    return acc;
  }, []);
}
function fromSgroupAttachmentPointAddition(restruct, sgroupId, attachmentPoint) {
  let action$1 = new action.Action();
  action$1.addOp(new sgroupAttachmentPoints.SGroupAttachmentPointAdd(sgroupId, attachmentPoint));
  action$1 = action$1.perform(restruct);
  return action$1;
}
function fromSgroupAttachmentPointRemove(restruct, sgroupId, atomId, leaveAtomId, needPerform = true) {
  let action$1 = new action.Action();
  const struct = restruct.molecule;
  const sgroup = struct.sgroups.get(sgroupId);
  const atomAttachmentPoints = sgroup?.getAttachmentPoints().filter(attachmentPoint => attachmentPoint.atomId === atomId);
  atomAttachmentPoints?.forEach(attachmentPoint => {
    if (sgroup && (!_.isNumber(attachmentPoint.leaveAtomId) || attachmentPoint.leaveAtomId === leaveAtomId)) {
      action$1.addOp(new sgroupAttachmentPoints.SGroupAttachmentPointRemove(sgroupId, attachmentPoint));
    }
  });
  if (needPerform) {
    action$1 = action$1.perform(restruct);
  }
  return action$1;
}

exports.fromSeveralSgroupAddition = fromSeveralSgroupAddition;
exports.fromSgroupAction = fromSgroupAction;
exports.fromSgroupAddition = fromSgroupAddition;
exports.fromSgroupAttachmentPointAddition = fromSgroupAttachmentPointAddition;
exports.fromSgroupAttachmentPointRemove = fromSgroupAttachmentPointRemove;
exports.fromSgroupAttrs = fromSgroupAttrs;
exports.fromSgroupDeletion = fromSgroupDeletion;
exports.removeAtomFromSgroupIfNeeded = removeAtomFromSgroupIfNeeded;
exports.removeSgroupIfNeeded = removeSgroupIfNeeded;
exports.sGroupAttributeAction = sGroupAttributeAction;
exports.setExpandMonomerSGroup = setExpandMonomerSGroup;
exports.setExpandSGroup = setExpandSGroup;
//# sourceMappingURL=sgroup.js.map
