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
import { BaseSequenceItemRenderer } from './BaseSequenceItemRenderer.modern.js';
import '../../../formatters/types/ket.modern.js';
import { AmbiguousMonomer } from '../../../../domain/entities/AmbiguousMonomer.modern.js';
import { KetMonomerClass } from '../../../../domain/constants/monomers.modern.js';

class AmbiguousSequenceItemRenderer extends BaseSequenceItemRenderer {
  get symbolToDisplay() {
    if (this.node.monomer instanceof AmbiguousMonomer && (this.node.monomer.monomerClass === KetMonomerClass.CHEM || this.node.monomer.monomerClass === KetMonomerClass.Sugar || this.node.monomer.monomerClass === KetMonomerClass.Phosphate || this.node.monomer.monomerClass === KetMonomerClass.Base)) {
      return '@';
    }
    return this.node.monomer.label;
  }
  drawModification() {
  }
}

export { AmbiguousSequenceItemRenderer };
//# sourceMappingURL=AmbiguousSequenceItemRenderer.modern.js.map
