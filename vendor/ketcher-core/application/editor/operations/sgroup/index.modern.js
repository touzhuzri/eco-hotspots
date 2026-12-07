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
import { FunctionalGroup } from '../../../../domain/entities/functionalGroup.modern.js';
import { SGroup } from '../../../../domain/entities/sgroup.modern.js';
import { Vec2 } from '../../../../domain/entities/vec2.modern.js';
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
import { MonomerMicromolecule } from '../../../../domain/entities/monomerMicromolecule.modern.js';
import '../../../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../../render/raphael-ext.modern.js';
import '../../../render/restruct/generalEnumTypes.modern.js';
import '../../../render/restruct/reatom.modern.js';
import '../../../../domain/entities/rxnArrow.modern.js';
import '../../../render/restruct/showHydrogenLabels.modern.js';
import '../../../render/renderers/constants.modern.js';
import 'svgpath';
import '../../../render/render.constants.modern.js';
import '../../tools/Zoom.modern.js';
import '../../../render/restruct/rergroup.modern.js';
import ReSGroup from '../../../render/restruct/resgroup.modern.js';
import '../../../../domain/entities/simpleObject.modern.js';
import 'lodash/fp';
import '../../../render/restruct/remultitailArrow.modern.js';
import '../../../render/notifyRenderComplete.modern.js';
import 'd3';
import '../../editorEvents.modern.js';
import '../../../../domain/AttachmentPoint.modern.js';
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
import { OperationType, OperationPriority } from '../OperationType.modern.js';
export { SGroupAtomAdd, SGroupAtomRemove } from './sgroupAtom.modern.js';
export { SGroupAddToHierarchy, SGroupRemoveFromHierarchy } from './sgroupHierarchy.modern.js';

const SGROUP_TYPE_MAPPING = {
  nucleotideComponent: SGroup.TYPES.SUP
};
class SGroupCreate extends BaseOperation {
  monomer;
  data;
  constructor(sgroupId, type, pp, expanded, name, oldSgroup, monomer) {
    super(OperationType.S_GROUP_CREATE);
    this.monomer = monomer;
    this.data = {
      sgid: sgroupId,
      type,
      pp,
      expanded,
      name,
      oldSgroup
    };
  }
  execute(restruct) {
    const struct = restruct.molecule;
    const {
      sgid,
      type,
      pp,
      expanded,
      name,
      oldSgroup
    } = this.data;
    if (sgid === undefined || type === undefined) {
      return;
    }
    let sgroup;
    if (oldSgroup && oldSgroup instanceof MonomerMicromolecule) {
      sgroup = new MonomerMicromolecule(SGroup.TYPES.SUP, oldSgroup.monomer);
    } else if (this.monomer) {
      sgroup = new MonomerMicromolecule(SGroup.TYPES.SUP, this.monomer);
    } else {
      sgroup = new SGroup(SGROUP_TYPE_MAPPING[type] || type);
    }
    sgroup.id = sgid;
    struct.sgroups.set(sgid, sgroup);
    if (pp) {
      sgroup.pp = new Vec2(pp);
    }
    if (expanded !== undefined) {
      sgroup.data.expanded = expanded;
      if (sgroup instanceof MonomerMicromolecule) {
        sgroup.setExpanded(expanded);
      }
    }
    if (name) {
      sgroup.data.name = name;
    }
    const existingSGroup = struct.sgroups.get(sgid);
    if (existingSGroup) {
      restruct.sgroups.set(sgid, new ReSGroup(existingSGroup));
      if (FunctionalGroup.isFunctionalGroup(sgroup) || SGroup.isSuperAtom(sgroup)) {
        restruct.molecule.functionalGroups.add(new FunctionalGroup(sgroup));
      }
    }
    this.data.sgid = sgid;
  }
}
class SGroupDelete extends BaseOperation {
  data;
  constructor(sgroupId) {
    super(OperationType.S_GROUP_DELETE, OperationPriority.S_GROUP_DELETE);
    this.data = {
      sgid: sgroupId
    };
  }
  execute(restruct) {
    const struct = restruct.molecule;
    const {
      sgid
    } = this.data;
    if (sgid === undefined) {
      return;
    }
    const sgroup = restruct.sgroups.get(sgid);
    const sgroupData = restruct.sgroupData.get(sgid);
    if (!sgroup) return;
    this.data.type = sgroup?.item?.type;
    this.data.pp = sgroup?.item?.pp;
    this.data.oldSgroup = sgroup.item;
    if (sgroup?.item?.type === 'DAT' && sgroupData) {
      restruct.clearVisel(sgroupData.visel);
      restruct.sgroupData.delete(sgid);
    }
    restruct.clearVisel(sgroup.visel);
    if (sgroup?.item?.atoms?.length !== 0) {
      throw new Error('S-Group not empty!');
    }
    if (FunctionalGroup.isFunctionalGroup(sgroup.item) || SGroup.isSuperAtom(sgroup.item)) {
      let relatedFGroupId;
      this.data.name = sgroup.item.data.name;
      this.data.expanded = sgroup.item.isExpanded();
      restruct.molecule.functionalGroups.forEach((fg, fgid) => {
        if (fg.relatedSGroupId === sgid) {
          relatedFGroupId = fgid;
        }
      });
      restruct.molecule.functionalGroups.delete(relatedFGroupId);
    }
    restruct.sgroups.delete(sgid);
    struct.sgroups.delete(sgid);
  }
}
SGroupCreate.InverseConstructor = SGroupDelete;
SGroupDelete.InverseConstructor = SGroupCreate;

export { SGroupCreate, SGroupDelete };
//# sourceMappingURL=index.modern.js.map
