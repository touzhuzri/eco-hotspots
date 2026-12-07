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

var vec2 = require('../../../../../domain/entities/vec2.js');
require('lodash');
require('../../../../../utilities/runAsyncAction.js');
require('../../../../../utilities/KetcherLogger.js');
require('../../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../../utilities/clipboardUtils.js');
require('../../../../../domain/entities/atom.js');
require('../../../../../domain/entities/bond.js');
require('../../../../../domain/constants/elements.js');
require('../../../../../domain/constants/element.types.js');
require('../../../../../domain/constants/generics.js');
require('../../../../../domain/constants/chains.js');
require('../../../../../domain/constants/monomers.js');
require('../../../../../domain/entities/fragment.js');
require('../../../../../domain/helpers/attachmentPointCalculations.js');
require('../../../../../domain/entities/sgroup.js');
require('../../../../render/raphael-ext.js');
require('../../../../render/restruct/generalEnumTypes.js');
require('../../../../render/restruct/reatom.js');
require('../../../../../domain/entities/rxnArrow.js');
require('../../../../render/restruct/showHydrogenLabels.js');
require('../../../../render/renderers/constants.js');
require('svgpath');
require('../../../../render/render.constants.js');
require('../../../tools/Zoom.js');
require('../../../../render/restruct/rergroup.js');
var rerxnplus = require('../../../../render/restruct/rerxnplus.js');
require('../../../shared/constants.js');
require('paper');
require('../../../../../domain/entities/simpleObject.js');
require('lodash/fp');
require('../../../../render/restruct/remultitailArrow.js');
require('../../../../render/notifyRenderComplete.js');
require('d3');
require('../../../editorEvents.js');
require('../../../../../domain/AttachmentPoint.js');
var rxnPlus = require('../../../../../domain/entities/rxnPlus.js');
require('../../../../../domain/entities/text.js');
require('../../../../../domain/entities/Axis.js');
require('../../../../formatters/types/ket.js');
require('../../../../../domain/helpers/monomers.js');
require('../../../../../domain/entities/multitailArrow.js');
require('../../../../../domain/types/monomers.js');
require('../../../../../domain/types/entities.js');
require('../../../../../domain/entities/AmbiguousMonomer.js');
require('../../../../../domain/entities/monomer-chains/types.js');
require('../../../tools/types.js');
require('../../../../../domain/entities/CoreAtom.js');
require('../../../../../domain/entities/CoreBond.js');
require('../../../../render/renderers/BondPathRenderer/constants.js');
require('../../../../render/renderers/ChemRenderer.js');
require('../../../../render/renderers/PeptideRenderer.js');
require('../../../../render/renderers/PhosphateRenderer.js');
require('../../../../render/renderers/SugarRenderer.js');
require('../../../../render/renderers/RNABaseRenderer.js');
require('../../../../render/renderers/UnsplitNucleotideRenderer.js');
require('../../../../render/renderers/SGroupRenderer.js');
require('../../../../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.js');
require('../../../../render/renderers/sequence/SequenceNodeRendererFactory.js');
require('../../../../render/render.types.js');
var BaseOperation = require('../../BaseOperation.js');
var OperationType = require('../../OperationType.js');

class RxnPlusAdd extends BaseOperation.BaseOperation {
  data;
  constructor(pos) {
    super(OperationType.OperationType.RXN_PLUS_ADD);
    this.data = {
      plid: null,
      pos: pos ?? null
    };
  }
  execute(restruct) {
    const struct = restruct.molecule;
    const newRxn = new rxnPlus.RxnPlus();
    if (typeof this.data.plid === 'number') {
      struct.rxnPluses.set(this.data.plid, newRxn);
    } else {
      this.data.plid = struct.rxnPluses.add(newRxn);
    }
    const {
      pos
    } = this.data;
    const plid = this.data.plid;
    const structRxn = struct.rxnPluses.get(plid);
    if (!structRxn) return;
    restruct.rxnPluses.set(plid, new rerxnplus["default"](structRxn));
    struct.rxnPlusSetPos(plid, pos ? new vec2.Vec2(pos) : new vec2.Vec2());
    BaseOperation.BaseOperation.invalidateItem(restruct, 'rxnPluses', plid, 1);
  }
  invert() {
    const inverted = new RxnPlusDelete();
    inverted.data = this.data;
    return inverted;
  }
}
class RxnPlusDelete extends BaseOperation.BaseOperation {
  data;
  constructor(plid) {
    super(OperationType.OperationType.RXN_PLUS_DELETE);
    this.data = {
      plid: plid ?? null,
      pos: null
    };
  }
  execute(restruct) {
    const {
      plid
    } = this.data;
    if (plid === null) return;
    const struct = restruct.molecule;
    if (!this.data.pos) {
      const rxnPlus = struct.rxnPluses.get(plid);
      if (!rxnPlus) return;
      this.data.pos = rxnPlus.pp;
    }
    restruct.markItemRemoved();
    const rxn = restruct.rxnPluses.get(plid);
    if (!rxn) return;
    restruct.clearVisel(rxn.visel);
    restruct.rxnPluses.delete(plid);
    struct.rxnPluses.delete(plid);
  }
  invert() {
    const inverted = new RxnPlusAdd();
    inverted.data = this.data;
    return inverted;
  }
}

exports.RxnPlusAdd = RxnPlusAdd;
exports.RxnPlusDelete = RxnPlusDelete;
//# sourceMappingURL=index.js.map
