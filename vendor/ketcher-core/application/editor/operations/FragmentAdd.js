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

require('../../../domain/entities/vec2.js');
require('lodash');
require('../../../utilities/runAsyncAction.js');
require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
require('../../../domain/entities/atom.js');
require('../../../domain/entities/bond.js');
require('../../../domain/constants/elements.js');
require('../../../domain/constants/element.types.js');
require('../../../domain/constants/generics.js');
require('../../../domain/constants/chains.js');
require('../../../domain/constants/monomers.js');
var fragment = require('../../../domain/entities/fragment.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
require('../../../domain/entities/sgroup.js');
require('../../render/raphael-ext.js');
require('../../render/restruct/generalEnumTypes.js');
require('../../render/restruct/reatom.js');
require('../../../domain/entities/rxnArrow.js');
require('../../render/restruct/showHydrogenLabels.js');
require('../../render/renderers/constants.js');
require('svgpath');
require('../../render/render.constants.js');
require('../tools/Zoom.js');
var reenhancedFlag = require('../../render/restruct/reenhancedFlag.js');
var refrag = require('../../render/restruct/refrag.js');
require('../../render/restruct/rergroup.js');
require('../shared/constants.js');
require('paper');
require('../../../domain/entities/simpleObject.js');
require('lodash/fp');
require('../../render/restruct/remultitailArrow.js');
require('../../render/notifyRenderComplete.js');
require('d3');
require('../editorEvents.js');
require('../../../domain/AttachmentPoint.js');
require('../../../domain/entities/text.js');
require('../../../domain/entities/Axis.js');
require('../../formatters/types/ket.js');
require('../../../domain/helpers/monomers.js');
require('../../../domain/entities/multitailArrow.js');
require('../../../domain/types/monomers.js');
require('../../../domain/types/entities.js');
require('../../../domain/entities/AmbiguousMonomer.js');
require('../../../domain/entities/monomer-chains/types.js');
require('../tools/types.js');
require('../../../domain/entities/CoreAtom.js');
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
var BaseOperation = require('./BaseOperation.js');
var OperationType = require('./OperationType.js');

class FragmentAdd extends BaseOperation.BaseOperation {
  frid;
  properties;
  static InverseConstructor;
  constructor(fragmentId, properties) {
    super(OperationType.OperationType.FRAGMENT_ADD);
    this.frid = fragmentId === undefined ? null : fragmentId;
    if (properties) {
      this.properties = properties;
    }
  }
  execute(restruct) {
    const struct = restruct.molecule;
    const frag = new fragment.Fragment([], null, this.properties);
    if (this.frid === null) {
      this.frid = struct.frags.add(frag);
    } else {
      struct.frags.set(this.frid, frag);
    }
    restruct.frags.set(this.frid, new refrag["default"](frag));
    restruct.markItem('frags', this.frid, 1);
    restruct.enhancedFlags.set(this.frid, new reenhancedFlag["default"]());
  }
  invert() {
    return new FragmentAdd.InverseConstructor(this.frid);
  }
}

exports.FragmentAdd = FragmentAdd;
//# sourceMappingURL=FragmentAdd.js.map
