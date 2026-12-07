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
import { Vec2 } from '../../../../domain/entities/vec2.modern.js';
import 'lodash';
import '../../../../utilities/runAsyncAction.modern.js';
import '../../../../utilities/KetcherLogger.modern.js';
import '../../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../../utilities/clipboardUtils.modern.js';
import { assert } from '../../../../utilities/assert.modern.js';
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
import '../../../render/restruct/rergroup.modern.js';
import '../../shared/constants.modern.js';
import 'paper';
import '../../../../domain/entities/simpleObject.modern.js';
import ReText from '../../../render/restruct/retext.modern.js';
import '../../../render/restruct/remultitailArrow.modern.js';
import '../../../render/notifyRenderComplete.modern.js';
import 'd3';
import '../../editorEvents.modern.js';
import '../../../../domain/AttachmentPoint.modern.js';
import { Text } from '../../../../domain/entities/text.modern.js';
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

class TextCreate extends BaseOperation {
  data;
  constructor(content, position, pos, id) {
    super(OperationType.TEXT_CREATE);
    this.data = {
      content,
      position,
      pos,
      id
    };
  }
  execute(restruct) {
    const item = new Text(this.data);
    if (this.data.id === undefined) {
      const index = restruct.molecule.texts.add(item);
      this.data.id = index;
    } else {
      restruct.molecule.texts.set(this.data.id, item);
    }
    const itemId = this.data.id;
    restruct.texts.set(itemId, new ReText(item));
    restruct.molecule.textSetPosition(itemId, new Vec2(this.data.position));
    BaseOperation.invalidateItem(restruct, 'texts', itemId, 1);
  }
  invert() {
    assert(this.data.id !== undefined, 'TextCreate: cannot invert before execute assigns an id');
    return new TextDelete(this.data.id);
  }
}
class TextDelete extends BaseOperation {
  data;
  constructor(id) {
    super(OperationType.TEXT_DELETE);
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
    assert(this.data.content !== undefined, 'TextDelete: cannot invert before execute captures content');
    assert(this.data.position, 'TextDelete: cannot invert before execute captures position');
    assert(this.data.pos, 'TextDelete: cannot invert before execute captures pos');
    return new TextCreate(this.data.content, this.data.position, this.data.pos, this.data.id);
  }
}

export { TextCreate, TextDelete };
//# sourceMappingURL=TextCreateDelete.modern.js.map
