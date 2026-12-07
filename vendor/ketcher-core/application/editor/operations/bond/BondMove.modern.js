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
import { OperationType, OperationPriority } from '../OperationType.modern.js';
import { Scale } from '../../../../domain/helpers/scale.modern.js';
import '../../../../domain/constants/generics.modern.js';
import '../../../../domain/helpers/attachmentPointCalculations.modern.js';

class BondMove extends BaseOperation {
  data;
  constructor(bondId, d) {
    super(OperationType.BOND_MOVE, OperationPriority.BOND_MOVE);
    this.data = {
      bid: bondId ?? null,
      d: d ?? null
    };
  }
  execute(restruct) {
    const {
      bid,
      d
    } = this.data;
    if (bid === null || !d) return;
    const bond = restruct.bonds.get(bid);
    if (!bond) return;
    bond.b.center.add_(d);
    const scaled = Scale.modelToCanvas(d, restruct.render.options);
    bond.visel.translate(scaled);
    this.data.d = d.negated();
  }
  invert() {
    const inverted = new BondMove();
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

export { BondMove };
//# sourceMappingURL=BondMove.modern.js.map
