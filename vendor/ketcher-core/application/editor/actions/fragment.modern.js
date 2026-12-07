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
import '../operations/OperationType.modern.js';
import '../operations/descriptors.modern.js';
import { EnhancedFlagMove } from '../operations/EnhancedFlagMove.modern.js';
import '../../../domain/entities/atom.modern.js';
import '../../../domain/constants/elements.modern.js';
import '../../../domain/constants/element.types.modern.js';
import '../../../domain/constants/generics.modern.js';
import { IMAGE_KEY } from '../../../domain/constants/image.modern.js';
import { MULTITAIL_ARROW_KEY } from '../../../domain/constants/multitailArrow.modern.js';
import '../../../domain/constants/chains.modern.js';
import '../../../domain/constants/monomers.modern.js';
import '../../../domain/entities/bond.modern.js';
import '../../../domain/entities/fragment.modern.js';
import '../../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../../domain/entities/sgroup.modern.js';
import { Vec2 } from '../../../domain/entities/vec2.modern.js';
import { RGroup } from '../../../domain/entities/rgroup.modern.js';
import '../../../domain/entities/rxnArrow.modern.js';
import { Pile } from '../../../domain/entities/pile.modern.js';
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
import { FragmentStereoFlag } from '../operations/FragmentStereoFlag.modern.js';
import { LoopMove } from '../operations/LoopMove.modern.js';
import { ImageMove } from '../operations/image/imageMove.modern.js';
import '../../render/restruct/showHydrogenLabels.modern.js';
import '../../render/renderers/constants.modern.js';
import '../../render/raphael-ext.modern.js';
import 'svgpath';
import '../../render/render.constants.modern.js';
import { MultitailArrowMove } from '../operations/multitailArrow/multitailArrowMove.modern.js';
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
import { RxnArrowMove } from '../operations/rxn/RxnArrowMove.modern.js';
import { RxnPlusMove } from '../operations/rxn/plus/RxnPlusMove.modern.js';
import { SimpleObjectMove } from '../operations/simpleObject.modern.js';
import '../operations/sgroup/index.modern.js';
import { TextMove } from '../operations/Text/TextMove.modern.js';
import { fromRGroupFragment, fromUpdateIfThen } from './rgroup.modern.js';
import { Action } from './action.modern.js';
import { fromAtomsFragmentAttr } from './atom.modern.js';
import { getRelSGroupsBySelection } from './utils.modern.js';
import { BondMove } from '../operations/bond/BondMove.modern.js';
import { AtomMove } from '../operations/atom/AtomMove.modern.js';
import { SGroupDataMove } from '../operations/sgroup/SGroupDataMove.modern.js';
import { FragmentDeleteStereoAtom } from '../operations/FragmentDeleteStereoAtom.modern.js';
import { FragmentAdd } from '../operations/FragmentAdd.modern.js';
import { FragmentDelete } from '../operations/FragmentDelete.modern.js';

function fromMultipleMove(restruct, lists, d) {
  d = new Vec2(d);
  const action = new Action();
  const struct = restruct.molecule;
  const loops = new Pile();
  const atomsToInvalidate = new Pile();
  if (lists.atoms) {
    const atomSet = new Pile(lists.atoms);
    const bondlist = [];
    const relatedSgroups = getRelSGroupsBySelection(struct, lists.atoms);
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
      action.addOp(new BondMove(bond, d));
    });
    loops.forEach(loopId => {
      const loop = restruct.reloops.get(loopId);
      if (loop?.visel) {
        action.addOp(new LoopMove(loopId, d));
      }
    });
    lists.atoms.forEach(aid => {
      action.addOp(new AtomMove(aid, d, !atomsToInvalidate.has(aid)));
    });
    relatedSgroups.forEach(sgroup => {
      sgroup?.atoms.forEach(aid => {
        if (!atomSet.has(aid)) {
          action.addOp(new AtomMove(aid, d, true));
        }
      });
    });
    if (lists.sgroupData?.length === 0) {
      relatedSgroups.forEach(sg => {
        action.addOp(new SGroupDataMove(sg.id, d));
      });
    }
  }
  if (lists.rxnArrows) {
    lists.rxnArrows.forEach(rxnArrow => {
      action.addOp(new RxnArrowMove(rxnArrow, d, true));
    });
  }
  if (lists.rxnPluses) {
    lists.rxnPluses.forEach(rxnPulse => {
      action.addOp(new RxnPlusMove(rxnPulse, d, true));
    });
  }
  if (lists.simpleObjects) {
    lists.simpleObjects.forEach(simpleObject => {
      action.addOp(new SimpleObjectMove(simpleObject, d, true));
    });
  }
  if (lists.sgroupData) {
    lists.sgroupData.forEach(sgData => {
      action.addOp(new SGroupDataMove(sgData, d));
    });
  }
  if (lists.enhancedFlags) {
    lists.enhancedFlags.forEach(fid => {
      action.addOp(new EnhancedFlagMove(fid, d));
    });
  }
  if (lists.texts) {
    lists.texts.forEach(text => {
      action.addOp(new TextMove(text, d, true));
    });
  }
  if (lists[IMAGE_KEY]) {
    lists[IMAGE_KEY].forEach(image => {
      action.addOp(new ImageMove(image, d));
    });
  }
  if (lists[MULTITAIL_ARROW_KEY]) {
    lists[MULTITAIL_ARROW_KEY].forEach(multitailArrow => {
      action.addOp(new MultitailArrowMove(multitailArrow, d));
    });
  }
  return action.perform(restruct);
}
function fromStereoFlagUpdate(restruct, frid, flag = null) {
  const action = new Action();
  if (!flag) {
    const struct = restruct.molecule;
    const frag = restruct.molecule.frags.get(frid);
    if (frag) {
      frag.stereoAtoms.forEach(aid => {
        if (struct.atoms.get(aid).stereoLabel === null) {
          action.addOp(new FragmentDeleteStereoAtom(frid, aid));
        }
      });
    }
  }
  action.addOp(new FragmentStereoFlag(frid));
  return action.perform(restruct);
}
function processAtom(restruct, aid, frid, newfrid) {
  const queue = [aid];
  const usedIds = new Pile(queue);
  while (queue.length > 0) {
    const id = queue.shift();
    restruct.molecule.atomGetNeighbors(id).forEach(nei => {
      if (restruct.molecule.atoms.get(nei.aid).fragment === frid && !usedIds.has(nei.aid)) {
        usedIds.add(nei.aid);
        queue.push(nei.aid);
      }
    });
  }
  return fromAtomsFragmentAttr(restruct, usedIds, newfrid);
}
function fromFragmentSplit(restruct, frid, rgForRemove = []) {
  const action = new Action();
  const rgid = RGroup.findRGroupByFragment(restruct.molecule.rgroups, frid);
  restruct.molecule.atoms.forEach((atom, aid) => {
    if (atom.fragment === frid) {
      const newfrid = action.addOp(new FragmentAdd().perform(restruct)).frid;
      action.mergeWith(processAtom(restruct, aid, frid, newfrid));
      if (rgid) action.mergeWith(fromRGroupFragment(restruct, rgid, newfrid));
    }
  });
  if (frid !== -1) {
    action.mergeWith(fromRGroupFragment(restruct, 0, frid));
    action.addOp(new FragmentDelete(frid).perform(restruct));
    action.mergeWith(fromUpdateIfThen(restruct, 0, rgid, rgForRemove));
  }
  action.operations.reverse();
  return action;
}

export { fromFragmentSplit, fromMultipleMove, fromStereoFlagUpdate };
//# sourceMappingURL=fragment.modern.js.map
