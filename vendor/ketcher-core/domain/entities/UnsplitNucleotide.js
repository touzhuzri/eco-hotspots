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

var BaseMonomer = require('./BaseMonomer.js');
var Peptide = require('./Peptide.js');
var RnaSubChain = require('./monomer-chains/RnaSubChain.js');

class UnsplitNucleotide extends BaseMonomer.BaseMonomer {
  getValidSourcePoint(monomer) {
    return Peptide.Peptide.prototype.getValidSourcePoint.call(this, monomer);
  }
  getValidTargetPoint(monomer) {
    return Peptide.Peptide.prototype.getValidTargetPoint.call(this, monomer);
  }
  get SubChainConstructor() {
    return RnaSubChain.RnaSubChain;
  }
  isMonomerTypeDifferentForChaining(monomerToChain) {
    return ![RnaSubChain.RnaSubChain].includes(monomerToChain.SubChainConstructor);
  }
}

exports.UnsplitNucleotide = UnsplitNucleotide;
//# sourceMappingURL=UnsplitNucleotide.js.map
