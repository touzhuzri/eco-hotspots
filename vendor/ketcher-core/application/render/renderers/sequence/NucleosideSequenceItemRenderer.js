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
'use strict';

Object.defineProperty(exports, '__esModule', { value: true });

var Phosphate = require('../../../../domain/entities/Phosphate.js');
var monomers = require('../../../../domain/helpers/monomers.js');
var RNASequenceItemRenderer = require('./RNASequenceItemRenderer.js');
var monomers$1 = require('../../../../domain/constants/monomers.js');

class NucleosideSequenceItemRenderer extends RNASequenceItemRenderer.RNASequenceItemRenderer {
  nucleosideCircleElement;
  drawModification() {
    const node = this.node;
    const nextNode = monomers.getNextMonomerInChain(node.sugar);
    this.drawCommonModification(node);
    if (this.nucleosideCircleElement) {
      this.nucleosideCircleElement.remove();
    }
    if (nextNode && !(nextNode instanceof Phosphate.Phosphate)) {
      this.nucleosideCircleElement = this.rootElement?.append('circle').attr('r', '3px').attr('stroke', this.isSequenceEditInRnaBuilderModeTurnedOn ? '#24545A' : '#585858').attr('stroke-width', '1px').attr('fill', 'none').attr('cx', '12').attr('cy', '-17');
    }
  }
  appendRootElement() {
    this.rootElement = super.appendRootElement();
    this.rootElement?.attr('data-symbol-type', this.node.sugar.label === monomers$1.RNA_DNA_NON_MODIFIED_PART.SUGAR_DNA ? 'DNA' : 'RNA');
    return this.rootElement;
  }
}

exports.NucleosideSequenceItemRenderer = NucleosideSequenceItemRenderer;
//# sourceMappingURL=NucleosideSequenceItemRenderer.js.map
