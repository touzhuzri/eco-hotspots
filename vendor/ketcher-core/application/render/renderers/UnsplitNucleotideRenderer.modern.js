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
import { BaseMonomerRenderer } from './BaseMonomerRenderer.modern.js';
import { MONOMER_SYMBOLS_IDS, UNRESOLVED_MONOMER_COLOR } from './constants.modern.js';
import '../../formatters/types/ket.modern.js';
import { createNucleotideHighlightPath } from './monomerHighlightShapes.modern.js';
import { KetMonomerClass } from '../../../domain/constants/monomers.modern.js';

const NUCLEOTIDE_HOVERED_ELEMENT_ID = MONOMER_SYMBOLS_IDS[KetMonomerClass.RNA].hover;
const NUCLEOTIDE_SYMBOL_ELEMENT_ID = MONOMER_SYMBOLS_IDS[KetMonomerClass.RNA].body;
const NUCLEOTIDE_AUTOCHAIN_PREVIEW_ELEMENT_ID = MONOMER_SYMBOLS_IDS[KetMonomerClass.RNA].autochainPreview;
class UnsplitNucleotideRenderer extends BaseMonomerRenderer {
  monomer;
  CHAIN_START_TERMINAL_INDICATOR_TEXT = '’5';
  CHAIN_END_TERMINAL_INDICATOR_TEXT = '’3';
  constructor(monomer, scale) {
    super(monomer, NUCLEOTIDE_HOVERED_ELEMENT_ID, NUCLEOTIDE_SYMBOL_ELEMENT_ID, NUCLEOTIDE_AUTOCHAIN_PREVIEW_ELEMENT_ID, scale);
    this.monomer = monomer;
  }
  getHighlightPath(offset = 0) {
    const {
      width,
      height
    } = this.monomerSize;
    return createNucleotideHighlightPath(this.center, width, height, offset);
  }
  get textColor() {
    if (this.monomer.monomerItem.props.unresolved) {
      return 'white';
    }
    return super.textColor;
  }
  getMonomerColor(theme) {
    if (this.monomer.monomerItem.props.unresolved) {
      return UNRESOLVED_MONOMER_COLOR;
    }
    return super.getMonomerColor(theme);
  }
  appendBody(rootElement, theme) {
    return rootElement.append('use').data([this]).attr('href', NUCLEOTIDE_SYMBOL_ELEMENT_ID).attr('fill', this.getMonomerColor(theme));
  }
  show(theme) {
    super.show(theme);
    this.appendEnumeration();
  }
  appendLabel(rootElement) {
    const fontSize = 6;
    const Y_OFFSET_FROM_MIDDLE = -2;
    const foreignObject = rootElement.append('foreignObject').attr('width', this.width).attr('height', this.height - this.height / 3).attr('font-size', `${fontSize}px`).attr('line-height', `${fontSize}px`).attr('font-weight', '700').style('cursor', 'pointer').style('user-select', 'none').attr('pointer-events', 'none').attr('x', '4px').attr('y', this.height / 2 + Y_OFFSET_FROM_MIDDLE);
    foreignObject.append('xhtml:div').style('padding', '0 4px').style('text-align', 'center').style('color', this.textColor).style('display', 'flex').style('height', '100%').style('align-items', 'center').style('justify-content', 'center').text(this.monomer.label);
  }
  get enumerationElementPosition() {
    return {
      x: 7,
      y: 7
    };
  }
  get beginningElementPosition() {
    return {
      x: 0,
      y: 15
    };
  }
  get modificationConfig() {
    return undefined;
  }
}

export { UnsplitNucleotideRenderer };
//# sourceMappingURL=UnsplitNucleotideRenderer.modern.js.map
