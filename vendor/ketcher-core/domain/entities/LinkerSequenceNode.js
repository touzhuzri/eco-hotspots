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

var monomers = require('../helpers/monomers.js');
var Chem = require('./Chem.js');
var Phosphate = require('./Phosphate.js');
var RNABase = require('./RNABase.js');
var Sugar = require('./Sugar.js');
var AmbiguousMonomer = require('./AmbiguousMonomer.js');
var monomers$1 = require('../constants/monomers.js');

class LinkerSequenceNode {
  monomer;
  firstMonomerInChain;
  constructor(monomer, firstMonomerInChain) {
    this.monomer = monomer;
    this.firstMonomerInChain = firstMonomerInChain;
  }
  get SubChainConstructor() {
    return this.monomer.SubChainConstructor;
  }
  get firstMonomerInNode() {
    return this.monomer;
  }
  get lastMonomerInNode() {
    return this.monomers[this.monomers.length - 1];
  }
  get monomers() {
    const monomers$1 = [this.firstMonomerInNode];
    const firstMonomer = this.firstMonomerInNode;
    let nextMonomer = monomers.getNextMonomerInChain(this.firstMonomerInNode);
    while (nextMonomer !== this.firstMonomerInChain && LinkerSequenceNode.isValidPartForLinker(nextMonomer)) {
      monomers$1.push(nextMonomer);
      nextMonomer = monomers.getNextMonomerInChain(nextMonomer, firstMonomer);
    }
    return monomers$1;
  }
  get renderer() {
    return this.monomer.renderer;
  }
  get modified() {
    return false;
  }
  static isValidPartForLinker(monomer) {
    return monomer instanceof Chem.Chem || monomer instanceof Phosphate.Phosphate || monomer instanceof RNABase.RNABase || monomer instanceof Sugar.Sugar && !monomers.isValidNucleotide(monomer) && !monomers.isValidNucleoside(monomer) || monomer instanceof AmbiguousMonomer.AmbiguousMonomer && (monomer.monomerClass === monomers$1.KetMonomerClass.CHEM || monomer.monomerClass === monomers$1.KetMonomerClass.Sugar || monomer.monomerClass === monomers$1.KetMonomerClass.Phosphate || monomer.monomerClass === monomers$1.KetMonomerClass.Base);
  }
  static isPartOfLinker(monomer) {
    if (!monomer) {
      return false;
    }
    const previousMonomerInChain = monomers.getPreviousMonomerInChain(monomer);
    const nextMonomerInChain = monomers.getNextMonomerInChain(monomer);
    return LinkerSequenceNode.isValidPartForLinker(monomer) && (LinkerSequenceNode.isValidPartForLinker(previousMonomerInChain) || LinkerSequenceNode.isValidPartForLinker(nextMonomerInChain));
  }
}

exports.LinkerSequenceNode = LinkerSequenceNode;
//# sourceMappingURL=LinkerSequenceNode.js.map
