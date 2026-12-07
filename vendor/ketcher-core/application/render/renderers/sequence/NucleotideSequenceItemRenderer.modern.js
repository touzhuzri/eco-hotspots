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
import { RNASequenceItemRenderer } from './RNASequenceItemRenderer.modern.js';
import { RNA_DNA_NON_MODIFIED_PART } from '../../../../domain/constants/monomers.modern.js';

class NucleotideSequenceItemRenderer extends RNASequenceItemRenderer {
  phosphateModificationCircleElement;
  drawModification() {
    const node = this.node;
    this.drawCommonModification(node);
    if (this.phosphateModificationCircleElement) {
      this.phosphateModificationCircleElement.remove();
    }
    if (node.phosphate?.isModification) {
      this.phosphateModificationCircleElement = this.rootElement?.append('circle').attr('r', '3px').attr('fill', this.isSequenceEditInRnaBuilderModeTurnedOn ? '#24545A' : '#585858').attr('cx', '12').attr('cy', '-17');
    }
  }
  appendRootElement() {
    this.rootElement = super.appendRootElement();
    this.rootElement?.attr('data-symbol-type', this.node.sugar.label === RNA_DNA_NON_MODIFIED_PART.SUGAR_DNA ? 'DNA' : 'RNA');
    return this.rootElement;
  }
}

export { NucleotideSequenceItemRenderer };
//# sourceMappingURL=NucleotideSequenceItemRenderer.modern.js.map
