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
import '../../../../domain/entities/vec2.modern.js';
import 'lodash';
import '../../../../utilities/runAsyncAction.modern.js';
import '../../../../utilities/KetcherLogger.modern.js';
import '../../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../../utilities/clipboardUtils.modern.js';
import '../../../../domain/entities/atom.modern.js';
import '../../../../domain/entities/bond.modern.js';
import '../../../../domain/constants/elements.modern.js';
import '../../../../domain/constants/element.types.modern.js';
import '../../../../domain/constants/generics.modern.js';
import '../../../../domain/constants/chains.modern.js';
import '../../../../domain/constants/monomers.modern.js';
import '../../../../domain/entities/fragment.modern.js';
import '../../../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../../../domain/entities/sgroup.modern.js';
import '../../../render/raphael-ext.modern.js';
import '../../../render/restruct/generalEnumTypes.modern.js';
import '../../../render/restruct/reatom.modern.js';
import '../../../../domain/entities/rxnArrow.modern.js';
import '../../../render/restruct/showHydrogenLabels.modern.js';
import '../../../render/renderers/constants.modern.js';
import 'svgpath';
import '../../../render/render.constants.modern.js';
import '../../tools/Zoom.modern.js';
import ReRGroup from '../../../render/restruct/rergroup.modern.js';
import '../../shared/constants.modern.js';
import 'paper';
import '../../../../domain/entities/simpleObject.modern.js';
import 'lodash/fp';
import '../../../render/restruct/remultitailArrow.modern.js';
import '../../../render/notifyRenderComplete.modern.js';
import 'd3';
import '../../editorEvents.modern.js';
import '../../../../domain/AttachmentPoint.modern.js';
import { RGroup } from '../../../../domain/entities/rgroup.modern.js';
import '../../../../domain/entities/text.modern.js';
import '../../../../domain/entities/Axis.modern.js';
import '../../../formatters/types/ket.modern.js';
import '../../../../domain/helpers/monomers.modern.js';
import '../../../../domain/entities/multitailArrow.modern.js';
import '../../../../domain/types/monomers.modern.js';
import '../../../../domain/types/entities.modern.js';
import '../../../../domain/entities/AmbiguousMonomer.modern.js';
import '../../../../domain/entities/monomer-chains/types.modern.js';
import '../../tools/types.modern.js';
import '../../../../domain/entities/CoreAtom.modern.js';
import '../../../../domain/entities/CoreBond.modern.js';
import '../../../render/renderers/BondPathRenderer/constants.modern.js';
import '../../../render/renderers/ChemRenderer.modern.js';
import '../../../render/renderers/PeptideRenderer.modern.js';
import '../../../render/renderers/PhosphateRenderer.modern.js';
import '../../../render/renderers/SugarRenderer.modern.js';
import '../../../render/renderers/RNABaseRenderer.modern.js';
import '../../../render/renderers/UnsplitNucleotideRenderer.modern.js';
import '../../../render/renderers/SGroupRenderer.modern.js';
import '../../../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.modern.js';
import '../../../render/renderers/sequence/SequenceNodeRendererFactory.modern.js';
import '../../../render/render.types.modern.js';
import { BaseOperation } from '../BaseOperation.modern.js';
import { OperationType } from '../OperationType.modern.js';

class RGroupFragment extends BaseOperation {
  rgid_new;
  rg_new;
  rgid_old;
  rg_old;
  frid;
  constructor(rgroupId, fragmentId, rg) {
    super(OperationType.R_GROUP_FRAGMENT);
    this.rgid_new = rgroupId;
    this.rg_new = rg;
    this.rgid_old = null;
    this.rg_old = null;
    this.frid = fragmentId;
  }
  execute(restruct) {
    const struct = restruct.molecule;
    this.rgid_old = this.rgid_old || RGroup.findRGroupByFragment(struct.rgroups, this.frid);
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
      rgNew = this.rg_new || new RGroup();
      struct.rgroups.set(this.rgid_new, rgNew);
      restruct.rgroups.set(this.rgid_new, new ReRGroup(rgNew));
    }
    rgNew.frags.add(this.frid);
  }
  invert() {
    return new RGroupFragment(this.rgid_old, this.frid, this.rg_old);
  }
  isDummy(restruct) {
    if (!restruct) return false;
    const currentRgid = RGroup.findRGroupByFragment(restruct.molecule.rgroups, this.frid);
    return currentRgid === this.rgid_new;
  }
}

export { RGroupFragment };
//# sourceMappingURL=RGroupFragment.modern.js.map
