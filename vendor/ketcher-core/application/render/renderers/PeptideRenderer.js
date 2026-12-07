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
var constants = require('./constants.js');
require('../../formatters/types/ket.js');
var monomerHighlightShapes = require('./monomerHighlightShapes.js');
var monomers = require('../../../domain/constants/monomers.js');

const PEPTIDE_HOVERED_ELEMENT_ID = constants.MONOMER_SYMBOLS_IDS[monomers.KetMonomerClass.AminoAcid].hover;
const PEPTIDE_SYMBOL_ELEMENT_ID = constants.MONOMER_SYMBOLS_IDS[monomers.KetMonomerClass.AminoAcid].body;
const PEPTIDE_AUTOCHAIN_PREVIEW_ELEMENT_ID = constants.MONOMER_SYMBOLS_IDS[monomers.KetMonomerClass.AminoAcid].autochainPreview;
class PeptideRenderer extends BaseMonomerRenderer.BaseMonomerRenderer {
  monomer;
  CHAIN_START_TERMINAL_INDICATOR_TEXT = 'N';
  CHAIN_END_TERMINAL_INDICATOR_TEXT = 'C';
  constructor(monomer, scale) {
    super(monomer, PEPTIDE_HOVERED_ELEMENT_ID, PEPTIDE_SYMBOL_ELEMENT_ID, PEPTIDE_AUTOCHAIN_PREVIEW_ELEMENT_ID, scale);
    this.monomer = monomer;
  }
  getHighlightPath(offset = 0) {
    const {
      width,
      height
    } = this.monomerSize;
    return monomerHighlightShapes.createHexagonHighlightPath(this.center, width, height, offset);
  }
  get modificationConfig() {
    if (this.monomer.monomerItem.props.unresolved) {
      return undefined;
    }
    return {
      backgroundId: '#modified-background',
      requiresFill: true
    };
  }
  appendBody(rootElement, theme) {
    const isUnresolved = this.monomer.monomerItem.props.unresolved;
    let color;
    if (isUnresolved) {
      color = constants.UNRESOLVED_MONOMER_COLOR;
    } else {
      const isPeptide = this.monomer.monomerItem.props?.MonomerType === 'PEPTIDE';
      color = isPeptide ? this.getPeptideColor(theme) : this.getMonomerColor(theme);
    }
    return rootElement.append('use').data([this]).attr('href', PEPTIDE_SYMBOL_ELEMENT_ID).attr('fill', color);
  }
  get textColor() {
    const LIGHT_COLOR = 'white';
    const DARK_COLOR = '#333333';
    if (this.monomer.monomerItem.props.unresolved) {
      return LIGHT_COLOR;
    }
    const peptideColorsMap = {
      D: DARK_COLOR,
      E: LIGHT_COLOR,
      K: DARK_COLOR,
      H: LIGHT_COLOR,
      O: LIGHT_COLOR,
      R: LIGHT_COLOR,
      Q: DARK_COLOR,
      Y: LIGHT_COLOR,
      U: DARK_COLOR,
      S: LIGHT_COLOR,
      C: LIGHT_COLOR,
      N: LIGHT_COLOR,
      T: LIGHT_COLOR,
      L: DARK_COLOR,
      I: LIGHT_COLOR,
      F: LIGHT_COLOR,
      A: LIGHT_COLOR,
      W: DARK_COLOR,
      P: DARK_COLOR,
      G: DARK_COLOR,
      M: DARK_COLOR,
      V: DARK_COLOR
    };
    const monomerCode = this.monomer.monomerItem.props.MonomerNaturalAnalogCode;
    let baseColor = peptideColorsMap[monomerCode] ?? super.textColor;
    if (this.monomer.isModification) {
      baseColor = baseColor === LIGHT_COLOR ? DARK_COLOR : LIGHT_COLOR;
    }
    return baseColor;
  }
  show(theme) {
    super.show(theme);
    this.appendEnumeration();
  }
  get enumerationElementPosition() {
    return {
      x: 10,
      y: -1
    };
  }
  get beginningElementPosition() {
    return {
      x: -6,
      y: 10
    };
  }
}

exports.PeptideRenderer = PeptideRenderer;
//# sourceMappingURL=PeptideRenderer.js.map
