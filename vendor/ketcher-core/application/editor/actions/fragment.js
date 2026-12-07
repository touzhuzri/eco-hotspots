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
require('../operations/OperationType.js');
require('../operations/descriptors.js');
var EnhancedFlagMove = require('../operations/EnhancedFlagMove.js');
require('../../../domain/entities/atom.js');
require('../../../domain/constants/elements.js');
require('../../../domain/constants/element.types.js');
require('../../../domain/constants/generics.js');
var image = require('../../../domain/constants/image.js');
var multitailArrow = require('../../../domain/constants/multitailArrow.js');
require('../../../domain/constants/chains.js');
require('../../../domain/constants/monomers.js');
require('../../../domain/entities/bond.js');
require('../../../domain/entities/fragment.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
require('../../../domain/entities/sgroup.js');
var vec2 = require('../../../domain/entities/vec2.js');
var rgroup = require('../../../domain/entities/rgroup.js');
require('../../../domain/entities/rxnArrow.js');
var pile = require('../../../domain/entities/pile.js');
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
var FragmentStereoFlag = require('../operations/FragmentStereoFlag.js');
var LoopMove = require('../operations/LoopMove.js');
var imageMove = require('../operations/image/imageMove.js');
require('../../render/restruct/showHydrogenLabels.js');
require('../../render/renderers/constants.js');
require('../../render/raphael-ext.js');
require('svgpath');
require('../../render/render.constants.js');
var multitailArrowMove = require('../operations/multitailArrow/multitailArrowMove.js');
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
var RxnArrowMove = require('../operations/rxn/RxnArrowMove.js');
var RxnPlusMove = require('../operations/rxn/plus/RxnPlusMove.js');
var simpleObject = require('../operations/simpleObject.js');
require('../operations/sgroup/index.js');
var TextMove = require('../operations/Text/TextMove.js');
var rgroup$1 = require('./rgroup.js');
var action = require('./action.js');
var atom = require('./atom.js');
var utils = require('./utils.js');
var BondMove = require('../operations/bond/BondMove.js');
var AtomMove = require('../operations/atom/AtomMove.js');
var SGroupDataMove = require('../operations/sgroup/SGroupDataMove.js');
var FragmentDeleteStereoAtom = require('../operations/FragmentDeleteStereoAtom.js');
var FragmentAdd = require('../operations/FragmentAdd.js');
var FragmentDelete = require('../operations/FragmentDelete.js');

function fromMultipleMove(restruct, lists, d) {
  d = new vec2.Vec2(d);
  const action$1 = new action.Action();
  const struct = restruct.molecule;
  const loops = new pile.Pile();
  const atomsToInvalidate = new pile.Pile();
  if (lists.atoms) {
    const atomSet = new pile.Pile(lists.atoms);
    const bondlist = [];
    const relatedSgroups = utils.getRelSGroupsBySelection(struct, lists.atoms);
    restruct.bonds.forEach((bond, bid) => {
      if (atomSet.has(bond.b.begin) && atomSet.has(bond.b.end)) {
        bondlist.push(bid);
        ['hb1', 'hb2'].forEach(hb => {
          const loop = struct.halfBonds.get(bond.b[hb]).loop;
          if (loop >= 0) loops.add(loop);
        });
        return;
      }
      if (atomSet.has(bond.b.begin)) {
        atomsToInvalidate.add(bond.b.begin);
        return;
      }
      if (atomSet.has(bond.b.end)) atomsToInvalidate.add(bond.b.end);
    });
    bondlist.forEach(bond => {
      action$1.addOp(new BondMove.BondMove(bond, d));
    });
    loops.forEach(loopId => {
      const loop = restruct.reloops.get(loopId);
      if (loop?.visel) {
        action$1.addOp(new LoopMove.LoopMove(loopId, d));
      }
    });
    lists.atoms.forEach(aid => {
      action$1.addOp(new AtomMove.AtomMove(aid, d, !atomsToInvalidate.has(aid)));
    });
    relatedSgroups.forEach(sgroup => {
      sgroup?.atoms.forEach(aid => {
        if (!atomSet.has(aid)) {
          action$1.addOp(new AtomMove.AtomMove(aid, d, true));
        }
      });
    });
    if (lists.sgroupData?.length === 0) {
      relatedSgroups.forEach(sg => {
        action$1.addOp(new SGroupDataMove.SGroupDataMove(sg.id, d));
      });
    }
  }
  if (lists.rxnArrows) {
    lists.rxnArrows.forEach(rxnArrow => {
      action$1.addOp(new RxnArrowMove.RxnArrowMove(rxnArrow, d, true));
    });
  }
  if (lists.rxnPluses) {
    lists.rxnPluses.forEach(rxnPulse => {
      action$1.addOp(new RxnPlusMove.RxnPlusMove(rxnPulse, d, true));
    });
  }
  if (lists.simpleObjects) {
    lists.simpleObjects.forEach(simpleObject$1 => {
      action$1.addOp(new simpleObject.SimpleObjectMove(simpleObject$1, d, true));
    });
  }
  if (lists.sgroupData) {
    lists.sgroupData.forEach(sgData => {
      action$1.addOp(new SGroupDataMove.SGroupDataMove(sgData, d));
    });
  }
  if (lists.enhancedFlags) {
    lists.enhancedFlags.forEach(fid => {
      action$1.addOp(new EnhancedFlagMove.EnhancedFlagMove(fid, d));
    });
  }
  if (lists.texts) {
    lists.texts.forEach(text => {
      action$1.addOp(new TextMove.TextMove(text, d, true));
    });
  }
  if (lists[image.IMAGE_KEY]) {
    lists[image.IMAGE_KEY].forEach(image => {
      action$1.addOp(new imageMove.ImageMove(image, d));
    });
  }
  if (lists[multitailArrow.MULTITAIL_ARROW_KEY]) {
    lists[multitailArrow.MULTITAIL_ARROW_KEY].forEach(multitailArrow => {
      action$1.addOp(new multitailArrowMove.MultitailArrowMove(multitailArrow, d));
    });
  }
  return action$1.perform(restruct);
}
function fromStereoFlagUpdate(restruct, frid, flag = null) {
  const action$1 = new action.Action();
  if (!flag) {
    const struct = restruct.molecule;
    const frag = restruct.molecule.frags.get(frid);
    if (frag) {
      frag.stereoAtoms.forEach(aid => {
        if (struct.atoms.get(aid).stereoLabel === null) {
          action$1.addOp(new FragmentDeleteStereoAtom.FragmentDeleteStereoAtom(frid, aid));
        }
      });
    }
  }
  action$1.addOp(new FragmentStereoFlag.FragmentStereoFlag(frid));
  return action$1.perform(restruct);
}
function processAtom(restruct, aid, frid, newfrid) {
  const queue = [aid];
  const usedIds = new pile.Pile(queue);
  while (queue.length > 0) {
    const id = queue.shift();
    restruct.molecule.atomGetNeighbors(id).forEach(nei => {
      if (restruct.molecule.atoms.get(nei.aid).fragment === frid && !usedIds.has(nei.aid)) {
        usedIds.add(nei.aid);
        queue.push(nei.aid);
      }
    });
  }
  return atom.fromAtomsFragmentAttr(restruct, usedIds, newfrid);
}
function fromFragmentSplit(restruct, frid, rgForRemove = []) {
  const action$1 = new action.Action();
  const rgid = rgroup.RGroup.findRGroupByFragment(restruct.molecule.rgroups, frid);
  restruct.molecule.atoms.forEach((atom, aid) => {
    if (atom.fragment === frid) {
      const newfrid = action$1.addOp(new FragmentAdd.FragmentAdd().perform(restruct)).frid;
      action$1.mergeWith(processAtom(restruct, aid, frid, newfrid));
      if (rgid) action$1.mergeWith(rgroup$1.fromRGroupFragment(restruct, rgid, newfrid));
    }
  });
  if (frid !== -1) {
    action$1.mergeWith(rgroup$1.fromRGroupFragment(restruct, 0, frid));
    action$1.addOp(new FragmentDelete.FragmentDelete(frid).perform(restruct));
    action$1.mergeWith(rgroup$1.fromUpdateIfThen(restruct, 0, rgid, rgForRemove));
  }
  action$1.operations.reverse();
  return action$1;
}

exports.fromFragmentSplit = fromFragmentSplit;
exports.fromMultipleMove = fromMultipleMove;
exports.fromStereoFlagUpdate = fromStereoFlagUpdate;
//# sourceMappingURL=fragment.js.map
