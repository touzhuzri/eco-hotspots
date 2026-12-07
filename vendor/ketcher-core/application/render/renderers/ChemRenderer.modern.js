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
import { MONOMER_SYMBOLS_IDS } from './constants.modern.js';
import '../../formatters/types/ket.modern.js';
import { isMonomerSgroupWithAttachmentPoints } from '../../../utilities/monomers.modern.js';
import { KetMonomerClass } from '../../../domain/constants/monomers.modern.js';

const CHEM_HOVERED_ELEMENT_ID = MONOMER_SYMBOLS_IDS[KetMonomerClass.CHEM].hover;
const CHEM_SYMBOL_ELEMENT_ID = MONOMER_SYMBOLS_IDS[KetMonomerClass.CHEM].body;
const CHEM_AUTOCHAIN_PREVIEW_ELEMENT_ID = MONOMER_SYMBOLS_IDS[KetMonomerClass.CHEM].autochainPreview;
class ChemRenderer extends BaseMonomerRenderer {
  monomer;
  constructor(monomer, scale) {
    super(monomer, CHEM_HOVERED_ELEMENT_ID, CHEM_SYMBOL_ELEMENT_ID, CHEM_AUTOCHAIN_PREVIEW_ELEMENT_ID, scale);
    this.monomer = monomer;
  }
  appendBody(rootElement, theme) {
    return rootElement.append('use').data([this]).attr('href', CHEM_SYMBOL_ELEMENT_ID).attr('fill', '#F5F6F7').attr('stroke', theme.monomer.color.CHEM.regular);
  }
  get enumerationElementPosition() {
    return undefined;
  }
  get beginningElementPosition() {
    return undefined;
  }
  show(theme) {
    if (this.monomer.monomerItem.props.isMicromoleculeFragment && !isMonomerSgroupWithAttachmentPoints(this.monomer)) {
      return;
    }
    super.show(theme);
  }
  get modificationConfig() {
    return undefined;
  }
}

export { ChemRenderer };
//# sourceMappingURL=ChemRenderer.modern.js.map
