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

require('../../../../domain/entities/vec2.js');
require('lodash');
require('../../../../utilities/runAsyncAction.js');
require('../../../../utilities/KetcherLogger.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');
require('../../../../domain/entities/atom.js');
require('../../../../domain/entities/bond.js');
require('../../../../domain/constants/elements.js');
require('../../../../domain/constants/element.types.js');
require('../../../../domain/constants/generics.js');
require('../../../../domain/constants/chains.js');
require('../../../../domain/constants/monomers.js');
require('../../../../domain/entities/fragment.js');
require('../../../../domain/helpers/attachmentPointCalculations.js');
require('../../../../domain/entities/sgroup.js');
require('../../../render/raphael-ext.js');
require('../../../render/restruct/generalEnumTypes.js');
require('../../../render/restruct/reatom.js');
require('../../../../domain/entities/rxnArrow.js');
require('../../../render/restruct/showHydrogenLabels.js');
require('../../../render/renderers/constants.js');
require('svgpath');
require('../../../render/render.constants.js');
require('../../tools/Zoom.js');
var rergroup = require('../../../render/restruct/rergroup.js');
require('../../shared/constants.js');
require('paper');
require('../../../../domain/entities/simpleObject.js');
require('lodash/fp');
require('../../../render/restruct/remultitailArrow.js');
require('../../../render/notifyRenderComplete.js');
require('d3');
require('../../editorEvents.js');
require('../../../../domain/AttachmentPoint.js');
var rgroup = require('../../../../domain/entities/rgroup.js');
require('../../../../domain/entities/text.js');
require('../../../../domain/entities/Axis.js');
require('../../../formatters/types/ket.js');
require('../../../../domain/helpers/monomers.js');
require('../../../../domain/entities/multitailArrow.js');
require('../../../../domain/types/monomers.js');
require('../../../../domain/types/entities.js');
require('../../../../domain/entities/AmbiguousMonomer.js');
require('../../../../domain/entities/monomer-chains/types.js');
require('../../tools/types.js');
require('../../../../domain/entities/CoreAtom.js');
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

class RGroupFragment extends BaseOperation.BaseOperation {
  rgid_new;
  rg_new;
  rgid_old;
  rg_old;
  frid;
  constructor(rgroupId, fragmentId, rg) {
    super(OperationType.OperationType.R_GROUP_FRAGMENT);
    this.rgid_new = rgroupId;
    this.rg_new = rg;
    this.rgid_old = null;
    this.rg_old = null;
    this.frid = fragmentId;
  }
  execute(restruct) {
    const struct = restruct.molecule;
    this.rgid_old = this.rgid_old || rgroup.RGroup.findRGroupByFragment(struct.rgroups, this.frid);
    this.rg_old = this.rgid_old ? struct.rgroups.get(this.rgid_old) : null;
    this.removeOld(struct, restruct);
    this.setNew(struct, restruct);
  }
  removeOld(struct, restruct) {
    if (!this.rg_old || this.rgid_old === null) {
      return;
    }
    this.rg_old.frags.delete(this.frid);
    const reRGroup = restruct.rgroups.get(this.rgid_old);
    if (reRGroup) {
      restruct.clearVisel(reRGroup.visel);
    }
    if (this.rg_old.frags.size === 0) {
      restruct.rgroups.delete(this.rgid_old);
      struct.rgroups.delete(this.rgid_old);
      restruct.markItemRemoved();
    } else {
      restruct.markItem('rgroups', this.rgid_old, 1);
    }
  }
  setNew(struct, restruct) {
    if (!this.rgid_new) {
      return;
    }
    let rgNew = struct.rgroups.get(this.rgid_new);
    if (rgNew) {
      restruct.markItem('rgroups', this.rgid_new, 1);
    } else {
      rgNew = this.rg_new || new rgroup.RGroup();
      struct.rgroups.set(this.rgid_new, rgNew);
      restruct.rgroups.set(this.rgid_new, new rergroup["default"](rgNew));
    }
    rgNew.frags.add(this.frid);
  }
  invert() {
    return new RGroupFragment(this.rgid_old, this.frid, this.rg_old);
  }
  isDummy(restruct) {
    if (!restruct) return false;
    const currentRgid = rgroup.RGroup.findRGroupByFragment(restruct.molecule.rgroups, this.frid);
    return currentRgid === this.rgid_new;
  }
}

exports.RGroupFragment = RGroupFragment;
//# sourceMappingURL=RGroupFragment.js.map
