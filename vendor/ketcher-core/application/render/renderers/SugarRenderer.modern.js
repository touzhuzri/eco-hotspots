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

const SUGAR_HOVERED_ELEMENT_ID = MONOMER_SYMBOLS_IDS[KetMonomerClass.Sugar].hover;
const SUGAR_SYMBOL_ELEMENT_ID = MONOMER_SYMBOLS_IDS[KetMonomerClass.Sugar].body;
const SUGAR_AUTOCHAIN_PREVIEW_ELEMENT_ID = MONOMER_SYMBOLS_IDS[KetMonomerClass.Sugar].autochainPreview;
class SugarRenderer extends BaseMonomerRenderer {
  monomer;
  CHAIN_START_TERMINAL_INDICATOR_TEXT = '’5';
  CHAIN_END_TERMINAL_INDICATOR_TEXT = '’3';
  constructor(monomer, scale) {
    super(monomer, SUGAR_HOVERED_ELEMENT_ID, SUGAR_SYMBOL_ELEMENT_ID, SUGAR_AUTOCHAIN_PREVIEW_ELEMENT_ID, scale);
    this.monomer = monomer;
  }
  get textColor() {
    if (this.monomer.monomerItem.props.unresolved) {
      return '#fff';
    }
    return this.monomer.isModification ? '#333333' : '#fff';
  }
  get modificationConfig() {
    if (this.monomer.monomerItem.props.unresolved) {
      return undefined;
    }
    return {
      backgroundId: '#sugar-modified-background',
      requiresFill: true
    };
  }
  getMonomerColor(theme) {
    return theme.monomer.color[RNA_DNA_NON_MODIFIED_PART.SUGAR_RNA].regular;
  }
  appendBody(rootElement, theme) {
    const isUnresolved = this.monomer.monomerItem.props.unresolved;
    const color = isUnresolved ? UNRESOLVED_MONOMER_COLOR : this.getMonomerColor(theme);
    return rootElement.append('use').data([this]).attr('href', SUGAR_SYMBOL_ELEMENT_ID).attr('fill', color);
  }
  get enumerationElementPosition() {
    return undefined;
  }
  get beginningElementPosition() {
    return {
      x: -5,
      y: 7
    };
  }
}

export { SugarRenderer };
//# sourceMappingURL=SugarRenderer.modern.js.map
