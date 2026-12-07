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

var BaseMonomerRenderer = require('./BaseMonomerRenderer.js');
var AmbiguousMonomer = require('../../../domain/entities/AmbiguousMonomer.js');
var constants = require('./constants.js');
var monomerRendererFactory = require('./monomerRendererFactory.js');
var EmptyMonomer = require('../../../domain/entities/EmptyMonomer.js');
var PreviewAttachmentPoint = require('../../../domain/PreviewAttachmentPoint.js');
var monomers = require('../../../domain/constants/monomers.js');
var monomerHighlightShapes = require('./monomerHighlightShapes.js');

class AmbiguousMonomerRenderer extends BaseMonomerRenderer.BaseMonomerRenderer {
  monomer;
  monomerRenderer;
  monomerSymbolElementsIds;
  constructor(monomer, scale) {
    const monomerClass = AmbiguousMonomer.AmbiguousMonomer.getMonomerClass(monomer.monomers);
    const monomerSymbolElementsIds = constants.MONOMER_SYMBOLS_IDS[monomerClass];
    super(monomer, monomerSymbolElementsIds.hover, monomerSymbolElementsIds.body, monomerSymbolElementsIds.autochainPreview, scale);
    this.monomer = monomer;
    const [, MonomerRenderer] = monomerRendererFactory.monomerRendererFactory(this.monomer.monomers[0].monomerItem);
    this.monomerRenderer = new MonomerRenderer(new EmptyMonomer.EmptyMonomer());
    this.monomerSymbolElementsIds = monomerSymbolElementsIds;
    this.CHAIN_START_TERMINAL_INDICATOR_TEXT = this.monomerRenderer.CHAIN_START_TERMINAL_INDICATOR_TEXT;
    this.CHAIN_END_TERMINAL_INDICATOR_TEXT = this.monomerRenderer.CHAIN_END_TERMINAL_INDICATOR_TEXT;
  }
  get textColor() {
    if (this.monomer.isModification && this.modificationConfig) {
      return 'white';
    }
    return super.textColor;
  }
  appendBody(rootElement) {
    return rootElement.append('use').data([this]).attr('href', this.monomerSymbolElementsIds.variant ?? this.monomerSymbolElementsIds.body).attr('fill', '#fff').attr('stroke', '#585858').attr('stroke-width', '1px').attr('paint-order', 'fill');
  }
  get enumerationElementPosition() {
    return this.monomerRenderer.enumerationElementPosition;
  }
  get beginningElementPosition() {
    return this.monomerRenderer.beginningElementPosition;
  }
  getHighlightPath(offset = 0) {
    const monomerClass = AmbiguousMonomer.AmbiguousMonomer.getMonomerClass(this.monomer.monomers);
    const {
      width,
      height
    } = this.monomerSize;
    if (monomerClass === monomers.KetMonomerClass.Phosphate) {
      return monomerHighlightShapes.createCircleHighlightPath(this.center, Math.min(width, height) / 2, offset);
    }
    if (monomerClass === monomers.KetMonomerClass.Base) {
      return monomerHighlightShapes.createDiamondHighlightPath(this.center, Math.min(width, height), offset);
    }
    return super.getHighlightPath(offset);
  }
  appendNumberOfMonomers() {
    const isMonomersAmountTenOrMore = this.monomer.monomers.length >= 10;
    const numberOfMonomersElement = this.rootElement?.append('g').attr('transform', `translate(${this.center.x - this.scaledMonomerPosition.x - (isMonomersAmountTenOrMore ? 2 : 0)}, ${this.center.y - this.scaledMonomerPosition.y + (this.monomer.monomerClass === monomers.KetMonomerClass.Base ? 7 : 8)})`).attr('pointer-events', 'none');
    numberOfMonomersElement?.append('foreignObject').attr('width', '20px').attr('height', '20px').attr('x', isMonomersAmountTenOrMore ? '-3' : '-4').attr('y', '-4').append('xhtml:div').attr('style', `
        width: ${isMonomersAmountTenOrMore ? '10px' : '8px'};
        height: 8px;
        border-radius: ${isMonomersAmountTenOrMore ? '20px' : '50%'};
        border: 0.5px solid #cceaee;
      `);
    numberOfMonomersElement?.append('text').attr('x', -1.6).attr('y', 2.1).attr('font-size', '6px').attr('font-weight', 300).text(this.monomer.monomers.length);
    this.raiseAttachmentPoints();
  }
  show(theme) {
    super.show(theme);
    this.appendNumberOfMonomers();
    if (this.enumerationElementPosition) {
      this.appendEnumeration();
    }
  }
  appendPreviewAttachmentPoint(params, attachmentPointName, customAngle) {
    const {
      selectedAttachmentPoint,
      connectedAttachmentPoints,
      usage
    } = params;
    const attachmentPointParams = this.prepareAttachmentPointsParams(attachmentPointName, customAngle);
    return new PreviewAttachmentPoint.PreviewAttachmentPoint({
      ...attachmentPointParams,
      connected: connectedAttachmentPoints?.includes(attachmentPointName) ?? false,
      selected: selectedAttachmentPoint === attachmentPointName,
      usage,
      canvas: params.canvas,
      applyZoomForPositionCalculation: false
    });
  }
  showExternal(params) {
    this.rootElement = this.appendRootElement(params.canvas);
    this.bodyElement = this.appendBody(this.rootElement);
    this.bodyElement?.attr('data-testid', 'shape');
    this.drawModification();
    this.appendLabel(this.rootElement);
    this.appendNumberOfMonomers();
    this.drawAttachmentPoints((attachmentPointName, customAngle) => this.appendPreviewAttachmentPoint(params, attachmentPointName, customAngle));
  }
  get modificationConfig() {
    switch (this.monomer.monomerClass) {
      case monomers.KetMonomerClass.AminoAcid:
        return {
          backgroundId: '#modified-background',
          requiresFill: true
        };
      case monomers.KetMonomerClass.Base:
        return {
          backgroundId: '#rna-base-modified-background'
        };
      case monomers.KetMonomerClass.Sugar:
        return {
          backgroundId: '#sugar-modified-background',
          requiresFill: true
        };
      case monomers.KetMonomerClass.Phosphate:
        return {
          backgroundId: '#phosphate-modified-background'
        };
      default:
        return undefined;
    }
  }
}

exports.AmbiguousMonomerRenderer = AmbiguousMonomerRenderer;
//# sourceMappingURL=AmbiguousMonomerRenderer.js.map
