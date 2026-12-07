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

class AtomMove extends BaseOperation {
  data;
  constructor(atomId, d, noinvalidate) {
    super(OperationType.ATOM_MOVE, OperationPriority.ATOM_MOVE);
    this.data = {
      aid: atomId ?? null,
      d: d ?? null,
      noinvalidate: noinvalidate ?? false
    };
  }
  execute(restruct) {
    const struct = restruct.molecule;
    const {
      aid,
      d
    } = this.data;
    if (aid === null || !d) return;
    const atom = struct.atoms.get(aid);
    if (!atom) return;
    atom.pp.add_(d);
    const reatom = restruct.atoms.get(aid);
    if (reatom) {
      const scaled = Scale.modelToCanvas(d, restruct.render.options);
      reatom.visel.translate(scaled);
    }
    this.data.d = d.negated();
    if (!this.data.noinvalidate) {
      BaseOperation.invalidateAtom(restruct, aid, 1);
    }
  }
  invert() {
    const inverted = new AtomMove();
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

export { AtomMove };
//# sourceMappingURL=AtomMove.modern.js.map
