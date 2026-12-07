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
var AmbiguousMonomer = require('../../../../domain/entities/AmbiguousMonomer.js');

class RNASequenceItemRenderer extends BaseSequenceItemRenderer.BaseSequenceItemRenderer {
  node;
  monomerSize;
  scaledMonomerPosition;
  constructor(node, _firstNodeInChainPosition, _monomerIndexInChain, _isLastMonomerInChain, _chain, _nodeIndexOverall, _editingNodeIndexOverall, monomerSize, scaledMonomerPosition, _twoStrandedNode, _previousRowsWithAntisense = 0) {
    super(node, _firstNodeInChainPosition, _monomerIndexInChain, _isLastMonomerInChain, _chain, _nodeIndexOverall, _editingNodeIndexOverall, monomerSize, scaledMonomerPosition, _twoStrandedNode, _previousRowsWithAntisense);
    this.node = node;
    this.monomerSize = monomerSize;
    this.scaledMonomerPosition = scaledMonomerPosition;
  }
  get symbolToDisplay() {
    return this.node.rnaBase instanceof AmbiguousMonomer.AmbiguousMonomer ? this.node.rnaBase.label : this.node.rnaBase.monomerItem?.props.MonomerNaturalAnalogCode || '@';
  }
  drawCommonModification(node) {
    if (node.rnaBase.isModification) {
      let modificationFillColor = '#CAD3DD';
      if (this.node.monomer.selected) {
        modificationFillColor = this.isSequenceEditInRnaBuilderModeTurnedOn ? '#41A8B2' : '#3ACA6A';
      }
      this.backgroundElement?.attr('fill', modificationFillColor);
    }
    if (node.sugar.isModification) {
      this.backgroundElement?.attr('stroke', this.isSequenceEditInRnaBuilderModeTurnedOn ? '#24545A' : '#585858').attr('stroke-width', '1px');
    }
  }
}

exports.RNASequenceItemRenderer = RNASequenceItemRenderer;
//# sourceMappingURL=RNASequenceItemRenderer.js.map
