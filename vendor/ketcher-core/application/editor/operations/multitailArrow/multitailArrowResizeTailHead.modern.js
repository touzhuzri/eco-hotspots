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
import { BaseOperation } from '../BaseOperation.modern.js';
import { OperationType } from '../OperationType.modern.js';
import '../../../../domain/constants/elements.modern.js';
import '../../../../domain/constants/element.types.modern.js';
import '../../../../domain/constants/generics.modern.js';
import { MULTITAIL_ARROW_KEY } from '../../../../domain/constants/multitailArrow.modern.js';
import '../../../../domain/constants/chains.modern.js';
import '../../../../domain/constants/monomers.modern.js';

class MultitailArrowResizeTailHead extends BaseOperation {
  id;
  offset;
  isHead;
  constructor(id, offset, isHead) {
    super(OperationType.MULTITAIL_ARROW_RESIZE_HEAD_TAIL);
    this.id = id;
    this.offset = offset;
    this.isHead = isHead;
  }
  execute(reStruct) {
    const multitailArrow = reStruct.molecule.multitailArrows.get(this.id);
    if (!multitailArrow) {
      return;
    }
    this.offset = this.isHead ? multitailArrow.resizeHead(this.offset) : multitailArrow.resizeTails(this.offset);
    BaseOperation.invalidateItem(reStruct, MULTITAIL_ARROW_KEY, this.id, 1);
  }
  invert() {
    return new MultitailArrowResizeTailHead(this.id, -this.offset, this.isHead);
  }
}

export { MultitailArrowResizeTailHead };
//# sourceMappingURL=multitailArrowResizeTailHead.modern.js.map
