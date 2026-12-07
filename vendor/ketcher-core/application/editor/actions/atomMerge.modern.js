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
import { Atom } from '../../../domain/entities/atom.modern.js';
import { Bond } from '../../../domain/entities/bond.modern.js';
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
import '../../../domain/constants/elements.modern.js';
import '../../../domain/constants/element.types.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/constants/chains.modern.js';
import '../../../domain/constants/monomers.modern.js';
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
import { SGroupAttachmentPointRemove } from '../operations/sgroup/sgroupAttachmentPoints.modern.js';
import { atomGetDegree, atomGetSGroups } from './utils.modern.js';
import { mergeFragmentsIfNeeded } from './atom.modern.js';
import { removeAtomFromSgroupIfNeeded, removeSgroupIfNeeded } from './sgroup.modern.js';
import { fromBondStereoUpdate } from './bondStereo.modern.js';
import { Action } from './action.modern.js';
import { BondDelete } from '../operations/bond/BondDelete.modern.js';
import { BondAdd } from '../operations/bond/BondAdd.modern.js';
import { BondAttr } from '../operations/bond/BondAttr.modern.js';
import { AtomAttr } from '../operations/atom/AtomAttr.modern.js';
import { AtomDelete } from '../operations/atom/AtomDelete.modern.js';

function fromAtomMerge(restruct, srcId, dstId) {
  if (srcId === dstId) return new Action();
  if (!restruct.molecule.atoms.has(dstId)) return new Action();
  const fragAction = new Action();
  mergeFragmentsIfNeeded(fragAction, restruct, srcId, dstId);
  const action = new Action();
  const atomNeighbors = restruct.molecule.atomGetNeighbors(srcId) ?? [];
  atomNeighbors.forEach(nei => {
    const bond = restruct.molecule.bonds.get(nei.bid);
    if (!bond) return;
    if (dstId === bond.begin || dstId === bond.end) {
      action.addOp(new BondDelete(nei.bid));
      return;
    }
    const begin = bond.begin === nei.aid ? nei.aid : dstId;
    const end = bond.begin === nei.aid ? dstId : nei.aid;
    const mergeBondId = restruct.molecule.findBondId(begin, end);
    if (mergeBondId === null) {
      action.addOp(new BondAdd(begin, end, bond));
    } else {
      const attrs = Bond.getAttrHash(bond);
      Object.keys(attrs).forEach(key => {
        const attrKey = key;
        action.addOp(new BondAttr(mergeBondId, attrKey, attrs[attrKey]));
      });
    }
    action.addOp(new BondDelete(nei.bid));
  });
  const srcAtom = restruct.molecule.atoms.get(srcId);
  if (!srcAtom) {
    return action.perform(restruct).mergeWith(fragAction);
  }
  const attrs = Atom.getAttrHash(srcAtom);
  if (atomGetDegree(restruct, srcId) === 1 && attrs.label === '*') {
    attrs.label = 'C';
  }
  Object.keys(attrs).forEach(key => {
    if (key !== 'stereoLabel' && key !== 'stereoParity') {
      action.addOp(new AtomAttr(dstId, key, attrs[key]));
    }
  });
  const sgChanged = removeAtomFromSgroupIfNeeded(action, restruct, srcId);
  if (sgChanged) removeSgroupIfNeeded(action, restruct, [srcId]);
  const sgroups = atomGetSGroups(restruct, srcId);
  sgroups.forEach(sgroupId => {
    const sgroup = restruct.sgroups.get(sgroupId)?.item;
    if (!sgroup) return;
    for (const attachmentPoint of sgroup.getAttachmentPoints()) {
      if (attachmentPoint.atomId === srcId) {
        action.addOp(new SGroupAttachmentPointRemove(sgroupId, attachmentPoint));
        return;
      }
    }
  });
  action.addOp(new AtomDelete(srcId));
  const dstAtomNeighbors = restruct.molecule.atomGetNeighbors(dstId) ?? [];
  const bond = restruct.molecule.bonds.get(dstAtomNeighbors[0]?.bid ?? atomNeighbors[0]?.bid);
  const stereoAction = bond ? fromBondStereoUpdate(restruct, bond) : new Action();
  return action.perform(restruct).mergeWith(fragAction).mergeWith(stereoAction);
}

export { fromAtomMerge };
//# sourceMappingURL=atomMerge.modern.js.map
