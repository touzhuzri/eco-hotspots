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
require('../../../formatters/types/ket.js');
var AmbiguousMonomer = require('../../../../domain/entities/AmbiguousMonomer.js');
var monomers = require('../../../../domain/constants/monomers.js');

class AmbiguousSequenceItemRenderer extends BaseSequenceItemRenderer.BaseSequenceItemRenderer {
  get symbolToDisplay() {
    if (this.node.monomer instanceof AmbiguousMonomer.AmbiguousMonomer && (this.node.monomer.monomerClass === monomers.KetMonomerClass.CHEM || this.node.monomer.monomerClass === monomers.KetMonomerClass.Sugar || this.node.monomer.monomerClass === monomers.KetMonomerClass.Phosphate || this.node.monomer.monomerClass === monomers.KetMonomerClass.Base)) {
      return '@';
    }
    return this.node.monomer.label;
  }
  drawModification() {
  }
}

exports.AmbiguousSequenceItemRenderer = AmbiguousSequenceItemRenderer;
//# sourceMappingURL=AmbiguousSequenceItemRenderer.js.map
