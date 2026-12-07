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

var atom = require('../../../domain/entities/atom.js');
var monomerMicromolecule = require('../../../domain/entities/monomerMicromolecule.js');
var rgroup = require('../../../domain/entities/rgroup.js');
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
require('../../../domain/constants/elements.js');
require('../../../domain/constants/element.types.js');
require('../../../domain/constants/generics.js');
require('../../../domain/constants/chains.js');
require('../../../domain/constants/monomers.js');
require('../../../domain/entities/bond.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
require('../../../domain/entities/sgroup.js');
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
require('../../render/restruct/showHydrogenLabels.js');
require('../../render/renderers/constants.js');
require('../../render/raphael-ext.js');
require('svgpath');
require('../../render/render.constants.js');
require('../../render/restruct/reatom.js');
require('../../render/restruct/rergroup.js');
require('../shared/constants.js');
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
require('../operations/sgroup/index.js');
var utils = require('./utils.js');
var rgroup$1 = require('./rgroup.js');
var bondStereo = require('./bondStereo.js');
var action = require('./action.js');
var FragmentAdd = require('../operations/FragmentAdd.js');
var AtomAdd = require('../operations/atom/AtomAdd.js');
var FragmentDelete = require('../operations/FragmentDelete.js');
var sgroupAtom = require('../operations/sgroup/sgroupAtom.js');
var AtomAttr = require('../operations/atom/AtomAttr.js');
var FragmentAddStereoAtom = require('../operations/FragmentAddStereoAtom.js');
var FragmentDeleteStereoAtom = require('../operations/FragmentDeleteStereoAtom.js');

function fromAtomAddition(restruct, pos, atom) {
  const atomAttrs = {
    ...atom
  };
  const action$1 = new action.Action();
  const fragmentAdd = new FragmentAdd.FragmentAdd();
  action$1.addOp(fragmentAdd.perform(restruct));
  assert.assert(fragmentAdd.frid !== null, 'Fragment was not added');
  atomAttrs.fragment = fragmentAdd.frid;
  const atomAdd = new AtomAdd.AtomAdd(atomAttrs, pos ?? undefined);
  action$1.addOp(atomAdd.perform(restruct));
  const {
    aid
  } = atomAdd.data;
  assert.assert(aid !== null, 'Atom was not added');
  action$1.addOp(new calcimplicitH.CalcImplicitH([aid]).perform(restruct));
  return action$1;
}
function fromAtomsAttrs(restruct, ids, attrs, reset) {
  const action$1 = new action.Action();
  const aids = Array.isArray(ids) ? ids : [ids];
  const atomAttrs = attrs ?? {};
  const attrNames = Object.keys(atom.Atom.attrlist);
  aids.forEach(atomId => {
    attrNames.forEach(key => {
      if (key === 'attachmentPoints' && !(key in atomAttrs)) return;
      if (!(key in atomAttrs) && !reset) return;
      const value = key in atomAttrs ? atomAttrs[key] : atom.Atom.attrGetDefault(key);
      switch (key) {
        case 'stereoLabel':
        case 'stereoParity':
          if (key in atomAttrs && value) {
            action$1.addOp(new AtomAttr.AtomAttr(atomId, key, value).perform(restruct));
          }
          break;
        default:
          action$1.addOp(new AtomAttr.AtomAttr(atomId, key, value).perform(restruct));
          break;
      }
    });
    if (!reset && 'label' in atomAttrs && atomAttrs.label !== null && atomAttrs.label !== 'L#' && !('atomList' in atomAttrs)) {
      action$1.addOp(new AtomAttr.AtomAttr(atomId, 'atomList', null).perform(restruct));
    }
    action$1.addOp(new calcimplicitH.CalcImplicitH([atomId]).perform(restruct));
    const atomNeighbors = restruct.molecule.atomGetNeighbors(atomId);
    const bond = restruct.molecule.bonds.get(atomNeighbors?.[0]?.bid);
    if (bond) {
      action$1.mergeWith(bondStereo.fromBondStereoUpdate(restruct, bond));
    }
    const atom$1 = restruct.molecule.atoms.get(atomId);
    assert.assert(atom$1 != null);
    if (atom.Atom.isInAromatizedRing(restruct.molecule, atomId)) {
      action$1.addOp(new AtomAttr.AtomAttr(atomId, 'implicitHCount', atom$1.implicitH).perform(restruct));
    }
  });
  return action$1;
}
function fromAtomsFragmentAttr(restruct, aids, newfrid) {
  const action$1 = new action.Action();
  aids.forEach(aid => {
    const atom = restruct.molecule.atoms.get(aid);
    assert.assert(atom !== undefined, `Atom ${aid} was not found`);
    const sgroup = restruct.molecule.getGroupFromAtomId(aid);
    const oldfrid = atom.fragment;
    if (sgroup instanceof monomerMicromolecule.MonomerMicromolecule) {
      return;
    }
    action$1.addOp(new AtomAttr.AtomAttr(aid, 'fragment', newfrid));
    if (atom.stereoLabel !== null) {
      action$1.addOp(new FragmentAddStereoAtom.FragmentAddStereoAtom(newfrid, aid));
      action$1.addOp(new FragmentDeleteStereoAtom.FragmentDeleteStereoAtom(oldfrid, aid));
    }
  });
  return action$1.perform(restruct);
}
function mergeFragmentsIfNeeded(action, restruct, srcId, dstId) {
  const frid = utils.atomGetAttr(restruct, srcId, 'fragment');
  const frid2 = utils.atomGetAttr(restruct, dstId, 'fragment');
  assert.assert(_.isNumber(frid), `Fragment of atom ${srcId} was not found`);
  if (frid2 !== frid && _.isNumber(frid2)) {
    const struct = restruct.molecule;
    const rgid = rgroup.RGroup.findRGroupByFragment(struct.rgroups, frid2);
    if (rgid !== undefined) {
      action.mergeWith(rgroup$1.fromRGroupFragment(restruct, null, frid2)).mergeWith(rgroup$1.fromUpdateIfThen(restruct, 0, rgid));
    }
    const fridAtoms = struct.getFragmentIds(frid);
    const atomsToNewFrag = [];
    struct.atoms.forEach((atom, aid) => {
      if (atom.fragment === frid2) atomsToNewFrag.push(aid);
    });
    const moveAtomsAction = fromAtomsFragmentAttr(restruct, atomsToNewFrag, frid);
    mergeSgroups(action, restruct, fridAtoms, dstId);
    action.addOp(new FragmentDelete.FragmentDelete(frid2).perform(restruct));
    action.mergeWith(moveAtomsAction);
  }
  return frid;
}
function mergeSgroups(action, restruct, srcAtoms, dstAtom) {
  const sgroups = utils.atomGetSGroups(restruct, dstAtom);
  sgroups.forEach(sid => {
    const sgroup = restruct.molecule.sgroups.get(sid);
    assert.assert(sgroup !== undefined, `S-group ${sid} was not found`);
    const context = sgroup.data.context ?? '';
    const notExpandedContexts = ['Atom', 'Bond', 'Group'];
    if (sgroup.type === 'DAT' && notExpandedContexts.includes(context)) {
      return;
    }
    const srcAtomList = Array.isArray(srcAtoms) ? srcAtoms : [];
    const atomsToSgroup = fp.without(sgroup.atoms, srcAtomList);
    atomsToSgroup.forEach(aid => action.addOp(new sgroupAtom.SGroupAtomAdd(sid, aid).perform(restruct)));
  });
}
function checkAtomValence(restruct, atomId) {
  const action$1 = new action.Action();
  if (!restruct.atoms.has(atomId)) return action$1;
  action$1.addOp(new calcimplicitH.CalcImplicitH([atomId]));
  return action$1.perform(restruct);
}

exports.fromStereoAtomAttrs = bondStereo.fromStereoAtomAttrs;
exports.checkAtomValence = checkAtomValence;
exports.fromAtomAddition = fromAtomAddition;
exports.fromAtomsAttrs = fromAtomsAttrs;
exports.fromAtomsFragmentAttr = fromAtomsFragmentAttr;
exports.mergeFragmentsIfNeeded = mergeFragmentsIfNeeded;
exports.mergeSgroups = mergeSgroups;
//# sourceMappingURL=atom.js.map
