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
import { KetMonomerClass, RNA_DNA_NON_MODIFIED_PART } from '../../../domain/constants/monomers.modern.js';
import { createCircleHighlightPath } from './monomerHighlightShapes.modern.js';

const PHOSPHATE_HOVERED_ELEMENT_ID = MONOMER_SYMBOLS_IDS[KetMonomerClass.Phosphate].hover;
const PHOSPHATE_SYMBOL_ELEMENT_ID = MONOMER_SYMBOLS_IDS[KetMonomerClass.Phosphate].body;
const PHOSPHATE_AUTOCHAIN_PREVIEW_ELEMENT_ID = MONOMER_SYMBOLS_IDS[KetMonomerClass.Phosphate].autochainPreview;
class PhosphateRenderer extends BaseMonomerRenderer {
  monomer;
  constructor(monomer, scale) {
    super(monomer, PHOSPHATE_HOVERED_ELEMENT_ID, PHOSPHATE_SYMBOL_ELEMENT_ID, PHOSPHATE_AUTOCHAIN_PREVIEW_ELEMENT_ID, scale);
    this.monomer = monomer;
  }
  getMonomerColor(theme) {
    return theme.monomer.color[RNA_DNA_NON_MODIFIED_PART.PHOSPHATE].regular;
  }
  getHighlightPath(offset = 0) {
    const {
      width,
      height
    } = this.monomerSize;
    return createCircleHighlightPath(this.center, Math.min(width, height) / 2, offset);
  }
  get textColor() {
    if (this.monomer.monomerItem.props.unresolved) {
      return '#fff';
    }
    return this.monomer.isModification ? '#fff' : '#333333';
  }
  get modificationConfig() {
    if (this.monomer.monomerItem.props.unresolved) {
      return undefined;
    }
    return {
      backgroundId: '#phosphate-modified-background'
    };
  }
  appendBody(rootElement, theme) {
    const isUnresolved = this.monomer.monomerItem.props.unresolved;
    const color = isUnresolved ? UNRESOLVED_MONOMER_COLOR : this.getMonomerColor(theme);
    return rootElement.append('use').data([this]).attr('href', PHOSPHATE_SYMBOL_ELEMENT_ID).attr('fill', color);
  }
  show(theme) {
    super.show(theme);
  }
  get enumerationElementPosition() {
    return undefined;
  }
  get beginningElementPosition() {
    return undefined;
  }
}

export { PhosphateRenderer };
//# sourceMappingURL=PhosphateRenderer.modern.js.map
