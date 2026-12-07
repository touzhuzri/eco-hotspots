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
import { OperationType } from '../OperationType.modern.js';
import { Scale } from '../../../../domain/helpers/scale.modern.js';
import '../../../../domain/constants/generics.modern.js';
import '../../../../domain/helpers/attachmentPointCalculations.modern.js';
import { BaseOperation } from '../BaseOperation.modern.js';

class MultitailArrowMove extends BaseOperation {
  id;
  offset;
  constructor(id, offset) {
    super(OperationType.MULTITAIL_ARROW_MOVE);
    this.id = id;
    this.offset = offset;
  }
  execute(reStruct) {
    const renderItem = reStruct.multitailArrows.get(this.id);
    const item = reStruct.molecule.multitailArrows.get(this.id);
    if (!item || !renderItem) {
      return;
    }
    const scaledOffset = Scale.modelToCanvas(this.offset, reStruct.render.options);
    renderItem.visel.translate(scaledOffset);
    item.move(this.offset);
  }
  invert() {
    return new MultitailArrowMove(this.id, this.offset.negated());
  }
  isDummy() {
    return this.offset.x === 0 && this.offset.y === 0;
  }
}

export { MultitailArrowMove };
//# sourceMappingURL=multitailArrowMove.modern.js.map
