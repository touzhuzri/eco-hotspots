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

var monomerMicromolecule = require('../../../domain/entities/monomerMicromolecule.js');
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
require('../../../domain/entities/bond.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
require('../../../domain/entities/sgroup.js');
require('../../../domain/entities/rxnArrow.js');
require('../../../domain/entities/simpleObject.js');
require('lodash');
var helpers = require('./helpers.js');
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
var action = require('./action.js');
var AtomAttr = require('../operations/atom/AtomAttr.js');
var FragmentDeleteStereoAtom = require('../operations/FragmentDeleteStereoAtom.js');
var FragmentAddStereoAtom = require('../operations/FragmentAddStereoAtom.js');

function fromStereoAtomAttrs(restruct, aid, attrs, withReverse) {
  const action$1 = new action.Action();
  const atom = restruct.molecule.atoms.get(aid);
  const sgroup = restruct.molecule.getGroupFromAtomId(aid);
  if (atom && !(sgroup instanceof monomerMicromolecule.MonomerMicromolecule)) {
    const frid = atom.fragment;
    if ('stereoParity' in attrs) {
      action$1.addOp(new AtomAttr.AtomAttr(aid, 'stereoParity', attrs.stereoParity).perform(restruct));
    }
    if ('stereoLabel' in attrs) {
      action$1.addOp(new AtomAttr.AtomAttr(aid, 'stereoLabel', attrs.stereoLabel).perform(restruct));
      if (attrs.stereoLabel === null) {
        action$1.addOp(new FragmentDeleteStereoAtom.FragmentDeleteStereoAtom(frid, aid).perform(restruct));
      } else {
        action$1.addOp(new FragmentAddStereoAtom.FragmentAddStereoAtom(frid, aid).perform(restruct));
      }
    }
    if (withReverse) action$1.operations.reverse();
  }
  return action$1;
}
function fromBondStereoUpdate(restruct, bond, withReverse) {
  const action$1 = new action.Action();
  const struct = restruct.molecule;
  const beginFrId = struct.atoms.get(bond?.begin)?.fragment;
  const endFrId = struct.atoms.get(bond?.end)?.fragment;
  const fragmentStereoBonds = [];
  struct.bonds.forEach(bond => {
    if (struct.atoms.get(bond.begin)?.fragment === beginFrId) {
      fragmentStereoBonds.push(bond);
    }
    if (beginFrId !== endFrId && struct.atoms.get(bond.begin)?.fragment === endFrId) {
      fragmentStereoBonds.push(bond);
    }
  });
  const stereoAtomsMap = helpers.getStereoAtomsMap(struct, fragmentStereoBonds, bond);
  stereoAtomsMap.forEach((stereoProp, aId) => {
    if (struct.atoms.get(aId)?.stereoLabel !== stereoProp.stereoLabel) {
      action$1.mergeWith(fromStereoAtomAttrs(restruct, aId, stereoProp, withReverse));
    }
  });
  return action$1;
}

exports.fromBondStereoUpdate = fromBondStereoUpdate;
exports.fromStereoAtomAttrs = fromStereoAtomAttrs;
//# sourceMappingURL=bondStereo.js.map
