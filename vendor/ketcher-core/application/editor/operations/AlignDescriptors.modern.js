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
import '../../../domain/entities/atom.modern.js';
import '../../../domain/constants/elements.modern.js';
import '../../../domain/constants/element.types.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/constants/chains.modern.js';
import '../../../domain/constants/monomers.modern.js';
import '../../../domain/entities/bond.modern.js';
import '../../../domain/entities/fragment.modern.js';
import '../../../utilities/runAsyncAction.modern.js';
import '../../../utilities/KetcherLogger.modern.js';
import '../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../utilities/clipboardUtils.modern.js';
import '../../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../../domain/entities/sgroup.modern.js';
import { Vec2 } from '../../../domain/entities/vec2.modern.js';
import '../../../domain/entities/rxnArrow.modern.js';
import '../../../domain/entities/simpleObject.modern.js';
import 'lodash';
import '../../../domain/entities/text.modern.js';
import '../../../domain/entities/Axis.modern.js';
import '../../formatters/types/ket.modern.js';
import '../../../domain/helpers/monomers.modern.js';
import '../../../domain/entities/multitailArrow.modern.js';
import '../tools/Zoom.modern.js';
import '../../../domain/types/monomers.modern.js';
import '../../../domain/types/entities.modern.js';
import '../../../domain/entities/AmbiguousMonomer.modern.js';
import '../../../domain/entities/monomer-chains/types.modern.js';
import '../tools/types.modern.js';
import '../../../domain/entities/CoreAtom.modern.js';

class AlignDescriptors extends BaseOperation {
  history;
  static InverseConstructor;
  constructor() {
    super(OperationType.ALIGN_DESCRIPTORS);
    this.history = {};
  }
  execute(restruct) {
    const struct = restruct.molecule;
    const sgroups = Array.from(struct.sgroups.values()).reverse();
    const structBox = struct.getCoordBoundingBoxObj();
    if (!structBox) return;
    let alignPoint = new Vec2(structBox.max.x, structBox.min.y).add(new Vec2(2, -1));
    sgroups.forEach(sgroup => {
      this.history[sgroup.id] = sgroup.pp ? new Vec2(sgroup.pp) : null;
      alignPoint = alignPoint.add(new Vec2(0, 0.5));
      sgroup.pp = alignPoint;
      struct.sgroups.set(sgroup.id, sgroup);
      BaseOperation.invalidateItem(restruct, 'sgroupData', sgroup.id, 1);
    });
  }
  invert() {
    return new AlignDescriptors.InverseConstructor(this.history);
  }
}

export { AlignDescriptors };
//# sourceMappingURL=AlignDescriptors.modern.js.map
