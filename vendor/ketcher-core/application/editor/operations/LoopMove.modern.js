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
import { BaseOperation } from './BaseOperation.modern.js';
import { OperationType } from './OperationType.modern.js';
import { Scale } from '../../../domain/helpers/scale.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/helpers/attachmentPointCalculations.modern.js';

class LoopMove extends BaseOperation {
  data;
  constructor(id, d) {
    super(OperationType.LOOP_MOVE);
    this.data = {
      id,
      d
    };
  }
  execute(restruct) {
    const {
      id,
      d
    } = this.data;
    if (id === undefined || d === undefined) return;
    const reloop = restruct.reloops.get(id);
    if (reloop?.visel) {
      const scaled = Scale.modelToCanvas(d, restruct.render.options);
      reloop.visel.translate(scaled);
    }
    this.data.d = d.negated();
  }
  invert() {
    const inverted = new LoopMove();
    inverted.data = this.data;
    return inverted;
  }
  isDummy() {
    const {
      d
    } = this.data;
    return d?.x === 0 && d?.y === 0;
  }
}

export { LoopMove };
//# sourceMappingURL=LoopMove.modern.js.map
