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
import { MonomerMicromolecule } from '../../../domain/entities/monomerMicromolecule.modern.js';
import { RGroup } from '../../../domain/entities/rgroup.modern.js';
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
import '../../../domain/constants/elements.modern.js';
import '../../../domain/constants/element.types.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/constants/chains.modern.js';
import '../../../domain/constants/monomers.modern.js';
import '../../../domain/entities/bond.modern.js';
import '../../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../../domain/entities/sgroup.modern.js';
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
import '../../render/restruct/showHydrogenLabels.modern.js';
import '../../render/renderers/constants.modern.js';
import '../../render/raphael-ext.modern.js';
import 'svgpath';
import '../../render/render.constants.modern.js';
import '../../render/restruct/reatom.modern.js';
import '../../render/restruct/rergroup.modern.js';
import '../shared/constants.modern.js';
import 'paper';
import { without } from 'lodash/fp';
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
import { atomGetAttr, atomGetSGroups } from './utils.modern.js';
import { fromRGroupFragment, fromUpdateIfThen } from './rgroup.modern.js';
import { fromBondStereoUpdate } from './bondStereo.modern.js';
export { fromStereoAtomAttrs } from './bondStereo.modern.js';
import { Action } from './action.modern.js';
import { FragmentAdd } from '../operations/FragmentAdd.modern.js';
import { AtomAdd } from '../operations/atom/AtomAdd.modern.js';
import { FragmentDelete } from '../operations/FragmentDelete.modern.js';
import { SGroupAtomAdd } from '../operations/sgroup/sgroupAtom.modern.js';
import { AtomAttr } from '../operations/atom/AtomAttr.modern.js';
import { FragmentAddStereoAtom } from '../operations/FragmentAddStereoAtom.modern.js';
import { FragmentDeleteStereoAtom } from '../operations/FragmentDeleteStereoAtom.modern.js';

function fromAtomAddition(restruct, pos, atom) {
  const atomAttrs = {
    ...atom
  };
  const action = new Action();
  const fragmentAdd = new FragmentAdd();
  action.addOp(fragmentAdd.perform(restruct));
  assert(fragmentAdd.frid !== null, 'Fragment was not added');
  atomAttrs.fragment = fragmentAdd.frid;
  const atomAdd = new AtomAdd(atomAttrs, pos ?? undefined);
  action.addOp(atomAdd.perform(restruct));
  const {
    aid
  } = atomAdd.data;
  assert(aid !== null, 'Atom was not added');
  action.addOp(new CalcImplicitH([aid]).perform(restruct));
  return action;
}
function fromAtomsAttrs(restruct, ids, attrs, reset) {
  const action = new Action();
  const aids = Array.isArray(ids) ? ids : [ids];
  const atomAttrs = attrs ?? {};
  const attrNames = Object.keys(Atom.attrlist);
  aids.forEach(atomId => {
    attrNames.forEach(key => {
      if (key === 'attachmentPoints' && !(key in atomAttrs)) return;
      if (!(key in atomAttrs) && !reset) return;
      const value = key in atomAttrs ? atomAttrs[key] : Atom.attrGetDefault(key);
      switch (key) {
        case 'stereoLabel':
        case 'stereoParity':
          if (key in atomAttrs && value) {
            action.addOp(new AtomAttr(atomId, key, value).perform(restruct));
          }
          break;
        default:
          action.addOp(new AtomAttr(atomId, key, value).perform(restruct));
          break;
      }
    });
    if (!reset && 'label' in atomAttrs && atomAttrs.label !== null && atomAttrs.label !== 'L#' && !('atomList' in atomAttrs)) {
      action.addOp(new AtomAttr(atomId, 'atomList', null).perform(restruct));
    }
    action.addOp(new CalcImplicitH([atomId]).perform(restruct));
    const atomNeighbors = restruct.molecule.atomGetNeighbors(atomId);
    const bond = restruct.molecule.bonds.get(atomNeighbors?.[0]?.bid);
    if (bond) {
      action.mergeWith(fromBondStereoUpdate(restruct, bond));
    }
    const atom = restruct.molecule.atoms.get(atomId);
    assert(atom != null);
    if (Atom.isInAromatizedRing(restruct.molecule, atomId)) {
      action.addOp(new AtomAttr(atomId, 'implicitHCount', atom.implicitH).perform(restruct));
    }
  });
  return action;
}
function fromAtomsFragmentAttr(restruct, aids, newfrid) {
  const action = new Action();
  aids.forEach(aid => {
    const atom = restruct.molecule.atoms.get(aid);
    assert(atom !== undefined, `Atom ${aid} was not found`);
    const sgroup = restruct.molecule.getGroupFromAtomId(aid);
    const oldfrid = atom.fragment;
    if (sgroup instanceof MonomerMicromolecule) {
      return;
    }
    action.addOp(new AtomAttr(aid, 'fragment', newfrid));
    if (atom.stereoLabel !== null) {
      action.addOp(new FragmentAddStereoAtom(newfrid, aid));
      action.addOp(new FragmentDeleteStereoAtom(oldfrid, aid));
    }
  });
  return action.perform(restruct);
}
function mergeFragmentsIfNeeded(action, restruct, srcId, dstId) {
  const frid = atomGetAttr(restruct, srcId, 'fragment');
  const frid2 = atomGetAttr(restruct, dstId, 'fragment');
  assert(isNumber(frid), `Fragment of atom ${srcId} was not found`);
  if (frid2 !== frid && isNumber(frid2)) {
    const struct = restruct.molecule;
    const rgid = RGroup.findRGroupByFragment(struct.rgroups, frid2);
    if (rgid !== undefined) {
      action.mergeWith(fromRGroupFragment(restruct, null, frid2)).mergeWith(fromUpdateIfThen(restruct, 0, rgid));
    }
    const fridAtoms = struct.getFragmentIds(frid);
    const atomsToNewFrag = [];
    struct.atoms.forEach((atom, aid) => {
      if (atom.fragment === frid2) atomsToNewFrag.push(aid);
    });
    const moveAtomsAction = fromAtomsFragmentAttr(restruct, atomsToNewFrag, frid);
    mergeSgroups(action, restruct, fridAtoms, dstId);
    action.addOp(new FragmentDelete(frid2).perform(restruct));
    action.mergeWith(moveAtomsAction);
  }
  return frid;
}
function mergeSgroups(action, restruct, srcAtoms, dstAtom) {
  const sgroups = atomGetSGroups(restruct, dstAtom);
  sgroups.forEach(sid => {
    const sgroup = restruct.molecule.sgroups.get(sid);
    assert(sgroup !== undefined, `S-group ${sid} was not found`);
    const context = sgroup.data.context ?? '';
    const notExpandedContexts = ['Atom', 'Bond', 'Group'];
    if (sgroup.type === 'DAT' && notExpandedContexts.includes(context)) {
      return;
    }
    const srcAtomList = Array.isArray(srcAtoms) ? srcAtoms : [];
    const atomsToSgroup = without(sgroup.atoms, srcAtomList);
    atomsToSgroup.forEach(aid => action.addOp(new SGroupAtomAdd(sid, aid).perform(restruct)));
  });
}
function checkAtomValence(restruct, atomId) {
  const action = new Action();
  if (!restruct.atoms.has(atomId)) return action;
  action.addOp(new CalcImplicitH([atomId]));
  return action.perform(restruct);
}

export { checkAtomValence, fromAtomAddition, fromAtomsAttrs, fromAtomsFragmentAttr, mergeFragmentsIfNeeded, mergeSgroups };
//# sourceMappingURL=atom.modern.js.map
