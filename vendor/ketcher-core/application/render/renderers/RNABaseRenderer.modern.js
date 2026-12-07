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
import { createDiamondHighlightPath } from './monomerHighlightShapes.modern.js';
import '../../../domain/entities/atom.modern.js';
import '../../../domain/constants/elements.modern.js';
import '../../../domain/constants/element.types.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/constants/chains.modern.js';
import { KetMonomerClass } from '../../../domain/constants/monomers.modern.js';
import '../../../domain/entities/bond.modern.js';
import '../../../domain/entities/fragment.modern.js';
import '../../../utilities/runAsyncAction.modern.js';
import '../../../utilities/KetcherLogger.modern.js';
import '../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../utilities/clipboardUtils.modern.js';
import '../../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../../domain/entities/sgroup.modern.js';
import { Vec2 } from '../../../domain/entities/vec2.modern.js';
import '../../../domain/entities/rxnArrow.modern.js';
import '../../../domain/entities/simpleObject.modern.js';
import 'lodash';
import '../../../domain/entities/text.modern.js';
import '../../../domain/entities/Axis.modern.js';
import '../../../domain/helpers/monomers.modern.js';
import '../../../domain/entities/multitailArrow.modern.js';
import '../../editor/tools/Zoom.modern.js';
import '../../../domain/types/monomers.modern.js';
import '../../../domain/types/entities.modern.js';
import '../../../domain/entities/AmbiguousMonomer.modern.js';
import '../../../domain/entities/monomer-chains/types.modern.js';
import '../../editor/tools/types.modern.js';
import '../../../domain/entities/CoreAtom.modern.js';

const RNABASE_HOVERED_ELEMENT_ID = MONOMER_SYMBOLS_IDS[KetMonomerClass.Base].hover;
const RNABASE_SYMBOL_ELEMENT_ID = MONOMER_SYMBOLS_IDS[KetMonomerClass.Base].body;
const RNABASE_AUTOCHAIN_PREVIEW_ELEMENT_ID = MONOMER_SYMBOLS_IDS[KetMonomerClass.Base].autochainPreview;
class RNABaseRenderer extends BaseMonomerRenderer {
  monomer;
  constructor(monomer, scale) {
    super(monomer, RNABASE_HOVERED_ELEMENT_ID, RNABASE_SYMBOL_ELEMENT_ID, RNABASE_AUTOCHAIN_PREVIEW_ELEMENT_ID, scale);
    this.monomer = monomer;
  }
  get textColor() {
    if (this.monomer.monomerItem.props.unresolved) {
      return '#fff';
    }
    return this.monomer.isModification ? '#fff' : '#333333';
  }
  getHighlightPath(offset = 0) {
    const {
      width,
      height
    } = this.monomerSize;
    const ADDITIONAL_Y_OFFSET = 1;
    const center = new Vec2(this.center.x, this.center.y - ADDITIONAL_Y_OFFSET);
    return createDiamondHighlightPath(center, width, height, offset);
  }
  get modificationConfig() {
    if (this.monomer.monomerItem.props.unresolved) {
      return undefined;
    }
    return {
      backgroundId: '#rna-base-modified-background'
    };
  }
  appendBody(rootElement, theme) {
    const isUnresolved = this.monomer.monomerItem.props.unresolved;
    const color = isUnresolved ? UNRESOLVED_MONOMER_COLOR : this.getMonomerColor(theme);
    return rootElement.append('use').data([this]).attr('href', RNABASE_SYMBOL_ELEMENT_ID).attr('fill', color);
  }
  show(theme) {
    super.show(theme);
    this.appendEnumeration();
  }
  get enumerationElementPosition() {
    return {
      x: 11,
      y: 5
    };
  }
  get beginningElementPosition() {
    return undefined;
  }
}

export { RNABaseRenderer };
//# sourceMappingURL=RNABaseRenderer.modern.js.map
