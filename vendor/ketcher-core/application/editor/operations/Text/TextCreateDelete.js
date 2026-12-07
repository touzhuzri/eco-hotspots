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

var vec2 = require('../../../../domain/entities/vec2.js');
require('lodash');
require('../../../../utilities/runAsyncAction.js');
require('../../../../utilities/KetcherLogger.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');
var assert = require('../../../../utilities/assert.js');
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
require('../../../render/restruct/rergroup.js');
require('../../shared/constants.js');
require('paper');
require('../../../../domain/entities/simpleObject.js');
var retext = require('../../../render/restruct/retext.js');
require('../../../render/restruct/remultitailArrow.js');
require('../../../render/notifyRenderComplete.js');
require('d3');
require('../../editorEvents.js');
require('../../../../domain/AttachmentPoint.js');
var text = require('../../../../domain/entities/text.js');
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

class TextCreate extends BaseOperation.BaseOperation {
  data;
  constructor(content, position, pos, id) {
    super(OperationType.OperationType.TEXT_CREATE);
    this.data = {
      content,
      position,
      pos,
      id
    };
  }
  execute(restruct) {
    const item = new text.Text(this.data);
    if (this.data.id === undefined) {
      const index = restruct.molecule.texts.add(item);
      this.data.id = index;
    } else {
      restruct.molecule.texts.set(this.data.id, item);
    }
    const itemId = this.data.id;
    restruct.texts.set(itemId, new retext["default"](item));
    restruct.molecule.textSetPosition(itemId, new vec2.Vec2(this.data.position));
    BaseOperation.BaseOperation.invalidateItem(restruct, 'texts', itemId, 1);
  }
  invert() {
    assert.assert(this.data.id !== undefined, 'TextCreate: cannot invert before execute assigns an id');
    return new TextDelete(this.data.id);
  }
}
class TextDelete extends BaseOperation.BaseOperation {
  data;
  constructor(id) {
    super(OperationType.OperationType.TEXT_DELETE);
    this.data = {
      id
    };
  }
  execute(restruct) {
    const struct = restruct.molecule;
    const item = struct.texts.get(this.data.id);
    if (!item) return;
    this.data.content = item.content;
    this.data.position = item.position;
    this.data.pos = item.pos;
    restruct.markItemRemoved();
    const reText = restruct.texts.get(this.data.id);
    if (reText) {
      restruct.clearVisel(reText.visel);
    }
    restruct.texts.delete(this.data.id);
    struct.texts.delete(this.data.id);
  }
  invert() {
    assert.assert(this.data.content !== undefined, 'TextDelete: cannot invert before execute captures content');
    assert.assert(this.data.position, 'TextDelete: cannot invert before execute captures position');
    assert.assert(this.data.pos, 'TextDelete: cannot invert before execute captures pos');
    return new TextCreate(this.data.content, this.data.position, this.data.pos, this.data.id);
  }
}

exports.TextCreate = TextCreate;
exports.TextDelete = TextDelete;
//# sourceMappingURL=TextCreateDelete.js.map
