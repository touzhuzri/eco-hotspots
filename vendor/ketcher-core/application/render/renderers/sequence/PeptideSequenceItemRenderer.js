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

var BaseSequenceItemRenderer = require('./BaseSequenceItemRenderer.js');

class PeptideSequenceItemRenderer extends BaseSequenceItemRenderer.BaseSequenceItemRenderer {
  #NO_ANALOGUE_SYMBOL = '@';
  get symbolToDisplay() {
    return this.node.monomer.monomerItem.props.MonomerNaturalAnalogCode || this.#NO_ANALOGUE_SYMBOL;
  }
  drawLine() {
    const TEXT_COLOR = '#333333';
    this.rootElement?.append('path').attr('d', 'M 0,3 L 12,3').attr('stroke', TEXT_COLOR).attr('stroke-linecap', 'round').attr('stroke-width', '1.7px');
  }
  drawModification() {
    const isAsparticAcidWithDifferentR3 = this.node.monomer.monomerItem.label === 'D*';
    if (isAsparticAcidWithDifferentR3) return;
    if (this.symbolToDisplay === this.#NO_ANALOGUE_SYMBOL) return;
    this.drawLine();
  }
  appendRootElement() {
    this.rootElement = super.appendRootElement();
    this.rootElement?.attr('data-symbol-type', 'Peptide');
    return this.rootElement;
  }
}

exports.PeptideSequenceItemRenderer = PeptideSequenceItemRenderer;
//# sourceMappingURL=PeptideSequenceItemRenderer.js.map
