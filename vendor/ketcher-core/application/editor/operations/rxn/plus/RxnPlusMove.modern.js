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
import { BaseOperation } from '../../BaseOperation.modern.js';
import { OperationType } from '../../OperationType.modern.js';
import { Scale } from '../../../../../domain/helpers/scale.modern.js';
import '../../../../../domain/constants/generics.modern.js';
import '../../../../../domain/helpers/attachmentPointCalculations.modern.js';

class RxnPlusMove extends BaseOperation {
  data;
  constructor(id, d, noinvalidate) {
    super(OperationType.RXN_PLUS_MOVE);
    this.data = {
      id,
      d,
      noinvalidate
    };
  }
  execute(restruct) {
    const {
      id,
      d,
      noinvalidate
    } = this.data;
    if (id === undefined || !d) return;
    const struct = restruct.molecule;
    const rxnPlus = struct.rxnPluses.get(id);
    const rxn = restruct.rxnPluses.get(id);
    if (!rxnPlus || !rxn) return;
    rxnPlus.pp.add_(d);
    const scaled = Scale.modelToCanvas(d, restruct.render.options);
    rxn.visel.translate(scaled);
    this.data.d = d.negated();
    if (!noinvalidate) {
      BaseOperation.invalidateItem(restruct, 'rxnPluses', id, 1);
    }
  }
  invert() {
    const inverted = new RxnPlusMove();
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

export { RxnPlusMove };
//# sourceMappingURL=RxnPlusMove.modern.js.map
