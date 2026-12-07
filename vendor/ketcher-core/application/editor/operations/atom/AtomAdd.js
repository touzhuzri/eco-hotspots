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

var atom = require('../../../../domain/entities/atom.js');
require('../../../../domain/constants/elements.js');
require('../../../../domain/constants/element.types.js');
require('../../../../domain/constants/generics.js');
require('../../../../domain/constants/chains.js');
require('../../../../domain/constants/monomers.js');
require('../../../../domain/entities/bond.js');
require('../../../../domain/entities/fragment.js');
require('../../../../utilities/runAsyncAction.js');
require('../../../../utilities/KetcherLogger.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');
require('../../../../domain/helpers/attachmentPointCalculations.js');
require('../../../../domain/entities/sgroup.js');
var vec2 = require('../../../../domain/entities/vec2.js');
var pile = require('../../../../domain/entities/pile.js');
require('../../../../domain/entities/rxnArrow.js');
require('../../../../domain/entities/simpleObject.js');
require('lodash');
require('../../../../domain/entities/text.js');
require('../../../../domain/entities/Axis.js');
require('../../../formatters/types/ket.js');
require('../../../../domain/helpers/monomers.js');
require('../../../../domain/entities/multitailArrow.js');
require('../../tools/Zoom.js');
require('../../../../domain/types/monomers.js');
require('../../../../domain/types/entities.js');
require('../../../../domain/entities/AmbiguousMonomer.js');
require('../../../../domain/entities/monomer-chains/types.js');
require('../../tools/types.js');
require('../../../../domain/entities/CoreAtom.js');
require('../../../render/raphael-ext.js');
require('../../../render/restruct/generalEnumTypes.js');
var reatom = require('../../../render/restruct/reatom.js');
require('../../../render/restruct/showHydrogenLabels.js');
require('../../../render/renderers/constants.js');
require('svgpath');
require('../../../render/render.constants.js');
require('../../../render/restruct/rergroup.js');
require('../../shared/constants.js');
require('paper');
require('lodash/fp');
require('../../../render/restruct/remultitailArrow.js');
require('../../../render/notifyRenderComplete.js');
require('d3');
require('../../editorEvents.js');
require('../../../../domain/AttachmentPoint.js');
require('../../../../domain/entities/CoreBond.js');
require('../../../render/renderers/BondPathRenderer/constants.js');
require('../../../render/renderers/ChemRenderer.js');
require('../../../render/renderers/PeptideRenderer.js');
require('../../../render/renderers/PhosphateRenderer.js');
require('../../../render/renderers/SugarRenderer.js');
require('../../../render/renderers/RNABaseRenderer.js');
require('../../../render/renderers/UnsplitNucleotideRenderer.js');
require('../../../render/renderers/SGroupRenderer.js');
require('../../../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.js');
require('../../../render/renderers/sequence/SequenceNodeRendererFactory.js');
require('../../../render/render.types.js');
var BaseOperation = require('../BaseOperation.js');
var OperationType = require('../OperationType.js');

class AtomAdd extends BaseOperation.BaseOperation {
  data;
  constructor(atom, pos) {
    super(OperationType.OperationType.ATOM_ADD);
    this.data = {
      atom: atom ?? null,
      pos: pos ?? null,
      aid: null
    };
  }
  execute(restruct) {
    const {
      atom: atom$1,
      pos
    } = this.data;
    const struct = restruct.molecule;
    const pp = {
      label: '',
      ...atom$1
    };
    pp.label = pp.label || 'C';
    let aid;
    if (typeof this.data.aid === 'number') {
      aid = this.data.aid;
      struct.atoms.set(aid, new atom.Atom(pp));
    } else {
      aid = struct.atoms.add(new atom.Atom(pp));
      this.data.aid = aid;
    }
    const reAtom = struct.atoms.get(aid);
    if (!reAtom) return;
    const atomData = new reatom["default"](reAtom);
    atomData.component = restruct.connectedComponents.add(new pile.Pile([aid]));
    restruct.atoms.set(aid, atomData);
    restruct.markAtom(aid, 1);
    struct.atomSetPos(aid, new vec2.Vec2(pos));
    const arrow = struct.rxnArrows.get(0);
    if (arrow) {
      const atomInstance = struct.atoms.get(aid);
      if (atomInstance) {
        atomInstance.rxnFragmentType = struct.defineRxnFragmentTypeForAtomset(new pile.Pile([aid]), arrow.pos[0].x);
      }
    }
  }
}

exports.AtomAdd = AtomAdd;
//# sourceMappingURL=AtomAdd.js.map
