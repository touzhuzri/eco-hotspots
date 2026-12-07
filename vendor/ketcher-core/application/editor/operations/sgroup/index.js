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

var functionalGroup = require('../../../../domain/entities/functionalGroup.js');
var sgroup = require('../../../../domain/entities/sgroup.js');
var vec2 = require('../../../../domain/entities/vec2.js');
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
var monomerMicromolecule = require('../../../../domain/entities/monomerMicromolecule.js');
require('../../../../domain/helpers/attachmentPointCalculations.js');
require('../../../render/raphael-ext.js');
require('../../../render/restruct/generalEnumTypes.js');
require('../../../render/restruct/reatom.js');
require('../../../../domain/entities/rxnArrow.js');
require('../../../render/restruct/showHydrogenLabels.js');
require('../../../render/renderers/constants.js');
require('svgpath');
require('../../../render/render.constants.js');
require('../../tools/Zoom.js');
require('../../../render/restruct/rergroup.js');
var resgroup = require('../../../render/restruct/resgroup.js');
require('../../../../domain/entities/simpleObject.js');
require('lodash/fp');
require('../../../render/restruct/remultitailArrow.js');
require('../../../render/notifyRenderComplete.js');
require('d3');
require('../../editorEvents.js');
require('../../../../domain/AttachmentPoint.js');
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
var sgroupAtom = require('./sgroupAtom.js');
var sgroupHierarchy = require('./sgroupHierarchy.js');

const SGROUP_TYPE_MAPPING = {
  nucleotideComponent: sgroup.SGroup.TYPES.SUP
};
class SGroupCreate extends BaseOperation.BaseOperation {
  monomer;
  data;
  constructor(sgroupId, type, pp, expanded, name, oldSgroup, monomer) {
    super(OperationType.OperationType.S_GROUP_CREATE);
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
    let sgroup$1;
    if (oldSgroup && oldSgroup instanceof monomerMicromolecule.MonomerMicromolecule) {
      sgroup$1 = new monomerMicromolecule.MonomerMicromolecule(sgroup.SGroup.TYPES.SUP, oldSgroup.monomer);
    } else if (this.monomer) {
      sgroup$1 = new monomerMicromolecule.MonomerMicromolecule(sgroup.SGroup.TYPES.SUP, this.monomer);
    } else {
      sgroup$1 = new sgroup.SGroup(SGROUP_TYPE_MAPPING[type] || type);
    }
    sgroup$1.id = sgid;
    struct.sgroups.set(sgid, sgroup$1);
    if (pp) {
      sgroup$1.pp = new vec2.Vec2(pp);
    }
    if (expanded !== undefined) {
      sgroup$1.data.expanded = expanded;
      if (sgroup$1 instanceof monomerMicromolecule.MonomerMicromolecule) {
        sgroup$1.setExpanded(expanded);
      }
    }
    if (name) {
      sgroup$1.data.name = name;
    }
    const existingSGroup = struct.sgroups.get(sgid);
    if (existingSGroup) {
      restruct.sgroups.set(sgid, new resgroup["default"](existingSGroup));
      if (functionalGroup.FunctionalGroup.isFunctionalGroup(sgroup$1) || sgroup.SGroup.isSuperAtom(sgroup$1)) {
        restruct.molecule.functionalGroups.add(new functionalGroup.FunctionalGroup(sgroup$1));
      }
    }
    this.data.sgid = sgid;
  }
}
class SGroupDelete extends BaseOperation.BaseOperation {
  data;
  constructor(sgroupId) {
    super(OperationType.OperationType.S_GROUP_DELETE, OperationType.OperationPriority.S_GROUP_DELETE);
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
    const sgroup$1 = restruct.sgroups.get(sgid);
    const sgroupData = restruct.sgroupData.get(sgid);
    if (!sgroup$1) return;
    this.data.type = sgroup$1?.item?.type;
    this.data.pp = sgroup$1?.item?.pp;
    this.data.oldSgroup = sgroup$1.item;
    if (sgroup$1?.item?.type === 'DAT' && sgroupData) {
      restruct.clearVisel(sgroupData.visel);
      restruct.sgroupData.delete(sgid);
    }
    restruct.clearVisel(sgroup$1.visel);
    if (sgroup$1?.item?.atoms?.length !== 0) {
      throw new Error('S-Group not empty!');
    }
    if (functionalGroup.FunctionalGroup.isFunctionalGroup(sgroup$1.item) || sgroup.SGroup.isSuperAtom(sgroup$1.item)) {
      let relatedFGroupId;
      this.data.name = sgroup$1.item.data.name;
      this.data.expanded = sgroup$1.item.isExpanded();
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

exports.SGroupAtomAdd = sgroupAtom.SGroupAtomAdd;
exports.SGroupAtomRemove = sgroupAtom.SGroupAtomRemove;
exports.SGroupAddToHierarchy = sgroupHierarchy.SGroupAddToHierarchy;
exports.SGroupRemoveFromHierarchy = sgroupHierarchy.SGroupRemoveFromHierarchy;
exports.SGroupCreate = SGroupCreate;
exports.SGroupDelete = SGroupDelete;
//# sourceMappingURL=index.js.map
