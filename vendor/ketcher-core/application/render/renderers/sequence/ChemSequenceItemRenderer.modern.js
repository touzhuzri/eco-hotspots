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
import { isMonomerSgroupWithAttachmentPoints } from '../../../../utilities/monomers.modern.js';

class ChemSequenceItemRenderer extends BaseSequenceItemRenderer {
  get symbolToDisplay() {
    return '@';
  }
  drawModification() {
  }
  show() {
    if (this.node.monomer.monomerItem.props.isMicromoleculeFragment && !isMonomerSgroupWithAttachmentPoints(this.node.monomer)) {
      return;
    }
    super.show();
  }
  appendRootElement() {
    this.rootElement = super.appendRootElement();
    this.rootElement?.attr('data-symbol-type', 'CHEM');
    return this.rootElement;
  }
}

export { ChemSequenceItemRenderer };
//# sourceMappingURL=ChemSequenceItemRenderer.modern.js.map
