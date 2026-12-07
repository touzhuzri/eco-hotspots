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
var KetcherLogger = require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
var getOrThrow = require('../../../utilities/getOrThrow.js');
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
require('../../../domain/entities/bond.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
var sgroup = require('../../../domain/entities/sgroup.js');
require('../../../domain/entities/rxnArrow.js');
require('../../../domain/entities/simpleObject.js');
var monomerMicromolecule = require('../../../domain/entities/monomerMicromolecule.js');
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
var RGroupFragment = require('../operations/rgroup/RGroupFragment.js');
require('../operations/rgroupAttachmentPoint/index.js');
var index = require('../operations/rxn/index.js');
var simpleObject = require('../operations/simpleObject.js');
require('../operations/sgroup/index.js');
var TextCreateDelete = require('../operations/Text/TextCreateDelete.js');
var rgroup = require('./rgroup.js');
var action = require('./action.js');
var sgroup$1 = require('./sgroup.js');
var rgroupAttachmentPoint = require('./rgroupAttachmentPoint.js');
var FragmentSetProperties = require('../operations/FragmentSetProperties.js');
var index$1 = require('../operations/rxn/plus/index.js');
var FragmentAdd = require('../operations/FragmentAdd.js');
var AtomAdd = require('../operations/atom/AtomAdd.js');
var FragmentAddStereoAtom = require('../operations/FragmentAddStereoAtom.js');
var BondAdd = require('../operations/bond/BondAdd.js');
var BondAttr = require('../operations/bond/BondAttr.js');
var AtomAttr = require('../operations/atom/AtomAttr.js');

function fromPaste(restruct, pstruct, point, angle = 0, isPreview = false, needMoveFromTopLeftPoint = false) {
  const xy0 = needMoveFromTopLeftPoint ? pstruct.getCoordBoundingBox().min : getStructCenter(pstruct);
  const offset = vec2.Vec2.diff(point, xy0);
  const action$1 = new action.Action();
  const aidMap = new Map();
  const fridMap = new Map();
  const pasteItems = {
    atoms: [],
    bonds: []
  };
  const items = {
    atoms: [],
    bonds: [],
    rxnArrows: [],
    rxnPluses: [],
    texts: [],
    images: [],
    simpleObjects: [],
    multitailArrows: []
  };
  pstruct.atoms.forEach((atom, aid) => {
    const fragmentId = atom.fragment;
    const isMacromoleculeAtom = pstruct.isAtomFromMacromolecule(aid);
    if (fragmentId !== undefined && fragmentId !== null && !fridMap.has(fragmentId) && !isMacromoleculeAtom) {
      const fragment = pstruct.frags.get(fragmentId);
      if (fragment === undefined || fragment === null) {
        const errorMessage = `Fragment not found for pasted atom fragment ${fragmentId}`;
        KetcherLogger.KetcherLogger.error(`paste.ts::fromPaste: ${errorMessage}`);
        throw new Error(errorMessage);
      }
      const fragmentAdd = action$1.addOp(new FragmentAdd.FragmentAdd(null, fragment.properties).perform(restruct));
      if (fragmentAdd.frid === null) {
        const errorMessage = 'FragmentAdd did not create a fragment ID during paste';
        KetcherLogger.KetcherLogger.error(`paste.ts::fromPaste: ${errorMessage}`);
        throw new Error(errorMessage);
      }
      fridMap.set(fragmentId, fragmentAdd.frid);
    }
    let mappedFragmentId;
    if (fragmentId !== undefined) {
      mappedFragmentId = fridMap.get(fragmentId);
    }
    const tmpAtom = Object.assign(atom.clone(), {
      fragment: mappedFragmentId
    });
    const operation = new AtomAdd.AtomAdd(tmpAtom, vec2.Vec2.diff(atom.pp, xy0).rotate(angle).add(point)).perform(restruct);
    action$1.addOp(operation);
    aidMap.set(aid, operation.data.aid);
    pasteItems.atoms.push(operation.data.aid);
    items.atoms.push(operation.data.aid);
    action$1.mergeWith(rgroupAttachmentPoint.fromRGroupAttachmentPointAddition(restruct, tmpAtom.attachmentPoints, operation.data.aid));
  });
  pstruct.frags.forEach((frag, frid) => {
    if (!frag) return;
    if (frag.properties) {
      const newFragmentId = fridMap.get(frid);
      if (newFragmentId === undefined) {
        throw new Error(`Fragment ${frid} is missing from fridMap during paste`);
      }
      action$1.addOp(new FragmentSetProperties.FragmentSetProperties(newFragmentId, frag.properties).perform(restruct));
    }
    frag.stereoAtoms.forEach(aid => {
      const newFragmentId = fridMap.get(frid);
      const newStereoAtomId = aidMap.get(aid);
      if (newFragmentId === undefined) {
        throw new Error(`Fragment ${frid} is missing for stereo atom paste operation`);
      }
      if (newStereoAtomId === undefined) {
        throw new Error(`Atom ${aid} is missing from aidMap during paste`);
      }
      action$1.addOp(new FragmentAddStereoAtom.FragmentAddStereoAtom(newFragmentId, newStereoAtomId).perform(restruct));
    });
  });
  pstruct.bonds.forEach(bond => {
    const operation = new BondAdd.BondAdd(aidMap.get(bond.begin), aidMap.get(bond.end), bond, false).perform(restruct);
    action$1.addOp(operation);
    pasteItems.bonds.push(operation.data.bid);
    items.bonds.push(operation.data.bid);
    new BondAttr.BondAttr(operation.data.bid, 'isPreview', isPreview, false).perform(restruct);
  });
  pstruct.sgroups.forEach(sg => {
    const newsgid = restruct.molecule.sgroups.newId();
    const sgAtoms = sg.atoms.map(aid => aidMap.get(aid));
    const attachmentPoints = (() => {
      try {
        return sg.cloneAttachmentPoints(aidMap);
      } catch {
        return [];
      }
    })();
    if (sg.isNotContractible(pstruct) && !(sg instanceof monomerMicromolecule.MonomerMicromolecule) && !sgroup.SGroup.isSuperAtom(sg)) {
      sg.setAttr('expanded', true);
    }
    const sgAction = sgroup$1.fromSgroupAddition(restruct, sg.type, sgAtoms, sg.data, newsgid, attachmentPoints, sg.pp ? sg.pp.add(offset) : null, sg.type === 'SUP' ? sg.isExpanded() : null, sg.data.name, sg);
    sgAction.operations.reverse();
    sgAction.operations.forEach(oper => {
      action$1.addOp(oper);
    });
  });
  pasteItems.atoms.forEach(aid => {
    action$1.addOp(new calcimplicitH.CalcImplicitH([aid]).perform(restruct));
    new AtomAttr.AtomAttr(aid, 'isPreview', isPreview).perform(restruct);
  });
  pstruct.rxnArrows.forEach(rxnArrow => {
    const operation = new index.RxnArrowAdd(rxnArrow.pos.map(p => p.add(offset)), rxnArrow.mode, undefined, rxnArrow.height).perform(restruct);
    action$1.addOp(operation);
    const rxnArrowId = operation.data.id;
    if (rxnArrowId != null) {
      items.rxnArrows.push(rxnArrowId);
    }
  });
  pstruct.rxnPluses.forEach(plus => {
    const operation = new index$1.RxnPlusAdd(plus.pp.add(offset)).perform(restruct);
    action$1.addOp(operation);
    if (operation.data.plid !== null) {
      items.rxnPluses.push(operation.data.plid);
    }
  });
  pstruct.simpleObjects.forEach(simpleObject$1 => {
    const operation = new simpleObject.SimpleObjectAdd(simpleObject$1.pos.map(p => p.add(offset)), simpleObject$1.mode).perform(restruct);
    action$1.addOp(operation);
    items.simpleObjects.push(operation.data.id);
  });
  pstruct.texts.forEach(text => {
    const operation = new TextCreateDelete.TextCreate(text.content, text.position.add(offset), text.pos.map(p => p.add(offset))).perform(restruct);
    action$1.addOp(operation);
    items.texts.push(operation.data.id);
  });
  pstruct.images.forEach(image => {
    const clonedImage = image.clone();
    clonedImage.addPositionOffset(offset);
    const operation = new imageUpsertDelete.ImageUpsert(clonedImage).perform(restruct);
    action$1.addOp(operation);
    items.images.push(operation.data.id);
  });
  pstruct.multitailArrows.forEach(multitailArrow => {
    const clonedMultitailArrow = multitailArrow.clone();
    clonedMultitailArrow.move(offset);
    const operation = new multitailArrowUpsertDelete.MultitailArrowUpsert(clonedMultitailArrow).perform(restruct);
    action$1.addOp(operation);
    items.multitailArrows.push(operation.data.id);
  });
  pstruct.rgroups.forEach((rg, rgid) => {
    rg.frags.forEach((__frag, frid) => {
      const newFragmentId = fridMap.get(frid);
      if (newFragmentId === undefined) {
        throw new Error(`Fragment ${frid} is missing for R-group paste mapping`);
      }
      action$1.addOp(new RGroupFragment.RGroupFragment(rgid, newFragmentId).perform(restruct));
    });
    const ifThen = rg.ifthen;
    const safeIfThenId = pstruct.rgroups.get(ifThen) ? ifThen : 0;
    action$1.mergeWith(rgroup.fromRGroupAttrs(restruct, rgid, rg.getAttrs())).mergeWith(rgroup.fromUpdateIfThen(restruct, safeIfThenId, rg.ifthen));
  });
  action$1.operations.reverse();
  return [action$1, pasteItems, items];
}
function getStructCenter(struct) {
  const isOnlyOneSGroup = struct.sgroups.size === 1;
  if (isOnlyOneSGroup) {
    const sgroupIterator = struct.sgroups.keys().next();
    if (!sgroupIterator.done) {
      const onlyOneStructsSgroupId = sgroupIterator.value;
      const sgroup = struct.sgroups.get(onlyOneStructsSgroupId);
      if (sgroup?.isContracted()) {
        return sgroup.getContractedPosition(struct).position;
      }
    }
  }
  if (struct.atoms.size > 0) {
    let xmin = 1e50;
    let ymin = xmin;
    let xmax = -xmin;
    let ymax = -ymin;
    struct.atoms.forEach(atom => {
      xmin = Math.min(xmin, atom.pp.x);
      ymin = Math.min(ymin, atom.pp.y);
      xmax = Math.max(xmax, atom.pp.x);
      ymax = Math.max(ymax, atom.pp.y);
    });
    return new vec2.Vec2((xmin + xmax) / 2, (ymin + ymax) / 2);
  }
  if (struct.rxnArrows.size > 0) {
    const rxnArrow = getOrThrow.getOrThrow(struct.rxnArrows, 0, 'getStructCenter: rxnArrows pool is missing id 0');
    return rxnArrow.center();
  }
  if (struct.rxnPluses.size > 0) {
    const rxnPlus = getOrThrow.getOrThrow(struct.rxnPluses, 0, 'getStructCenter: rxnPluses pool is missing id 0');
    return rxnPlus.pp;
  }
  if (struct.simpleObjects.size > 0) {
    const simpleObject = getOrThrow.getOrThrow(struct.simpleObjects, 0, 'getStructCenter: simpleObjects pool is missing id 0');
    return simpleObject.center();
  }
  if (struct.texts.size > 0) {
    const text = getOrThrow.getOrThrow(struct.texts, 0, 'getStructCenter: texts pool is missing id 0');
    return text.position;
  }
  if (struct.images.size > 0) {
    const image = getOrThrow.getOrThrow(struct.images, 0, 'getStructCenter: images pool is missing id 0');
    return image.center();
  }
  if (struct.multitailArrows.size > 0) {
    const multitailArrow = getOrThrow.getOrThrow(struct.multitailArrows, 0, 'getStructCenter: multitailArrows pool is missing id 0');
    return multitailArrow.center();
  }
  return new vec2.Vec2(0, 0);
}

exports.fromPaste = fromPaste;
//# sourceMappingURL=paste.js.map
