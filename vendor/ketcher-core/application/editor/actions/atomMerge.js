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

var atom$1 = require('../../../domain/entities/atom.js');
var bond = require('../../../domain/entities/bond.js');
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
require('../../../domain/constants/elements.js');
require('../../../domain/constants/element.types.js');
require('../../../domain/constants/generics.js');
require('../../../domain/constants/chains.js');
require('../../../domain/constants/monomers.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
require('../../../domain/entities/sgroup.js');
require('../../../domain/entities/rxnArrow.js');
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
var sgroupAttachmentPoints = require('../operations/sgroup/sgroupAttachmentPoints.js');
var utils = require('./utils.js');
var atom = require('./atom.js');
var sgroup = require('./sgroup.js');
var bondStereo = require('./bondStereo.js');
var action = require('./action.js');
var BondDelete = require('../operations/bond/BondDelete.js');
var BondAdd = require('../operations/bond/BondAdd.js');
var BondAttr = require('../operations/bond/BondAttr.js');
var AtomAttr = require('../operations/atom/AtomAttr.js');
var AtomDelete = require('../operations/atom/AtomDelete.js');

function fromAtomMerge(restruct, srcId, dstId) {
  if (srcId === dstId) return new action.Action();
  if (!restruct.molecule.atoms.has(dstId)) return new action.Action();
  const fragAction = new action.Action();
  atom.mergeFragmentsIfNeeded(fragAction, restruct, srcId, dstId);
  const action$1 = new action.Action();
  const atomNeighbors = restruct.molecule.atomGetNeighbors(srcId) ?? [];
  atomNeighbors.forEach(nei => {
    const bond$1 = restruct.molecule.bonds.get(nei.bid);
    if (!bond$1) return;
    if (dstId === bond$1.begin || dstId === bond$1.end) {
      action$1.addOp(new BondDelete.BondDelete(nei.bid));
      return;
    }
    const begin = bond$1.begin === nei.aid ? nei.aid : dstId;
    const end = bond$1.begin === nei.aid ? dstId : nei.aid;
    const mergeBondId = restruct.molecule.findBondId(begin, end);
    if (mergeBondId === null) {
      action$1.addOp(new BondAdd.BondAdd(begin, end, bond$1));
    } else {
      const attrs = bond.Bond.getAttrHash(bond$1);
      Object.keys(attrs).forEach(key => {
        const attrKey = key;
        action$1.addOp(new BondAttr.BondAttr(mergeBondId, attrKey, attrs[attrKey]));
      });
    }
    action$1.addOp(new BondDelete.BondDelete(nei.bid));
  });
  const srcAtom = restruct.molecule.atoms.get(srcId);
  if (!srcAtom) {
    return action$1.perform(restruct).mergeWith(fragAction);
  }
  const attrs = atom$1.Atom.getAttrHash(srcAtom);
  if (utils.atomGetDegree(restruct, srcId) === 1 && attrs.label === '*') {
    attrs.label = 'C';
  }
  Object.keys(attrs).forEach(key => {
    if (key !== 'stereoLabel' && key !== 'stereoParity') {
      action$1.addOp(new AtomAttr.AtomAttr(dstId, key, attrs[key]));
    }
  });
  const sgChanged = sgroup.removeAtomFromSgroupIfNeeded(action$1, restruct, srcId);
  if (sgChanged) sgroup.removeSgroupIfNeeded(action$1, restruct, [srcId]);
  const sgroups = utils.atomGetSGroups(restruct, srcId);
  sgroups.forEach(sgroupId => {
    const sgroup = restruct.sgroups.get(sgroupId)?.item;
    if (!sgroup) return;
    for (const attachmentPoint of sgroup.getAttachmentPoints()) {
      if (attachmentPoint.atomId === srcId) {
        action$1.addOp(new sgroupAttachmentPoints.SGroupAttachmentPointRemove(sgroupId, attachmentPoint));
        return;
      }
    }
  });
  action$1.addOp(new AtomDelete.AtomDelete(srcId));
  const dstAtomNeighbors = restruct.molecule.atomGetNeighbors(dstId) ?? [];
  const bond$1 = restruct.molecule.bonds.get(dstAtomNeighbors[0]?.bid ?? atomNeighbors[0]?.bid);
  const stereoAction = bond$1 ? bondStereo.fromBondStereoUpdate(restruct, bond$1) : new action.Action();
  return action$1.perform(restruct).mergeWith(fragAction).mergeWith(stereoAction);
}

exports.fromAtomMerge = fromAtomMerge;
//# sourceMappingURL=atomMerge.js.map
