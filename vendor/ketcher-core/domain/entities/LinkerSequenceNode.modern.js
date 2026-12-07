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
import { getNextMonomerInChain, isValidNucleotide, isValidNucleoside, getPreviousMonomerInChain } from '../helpers/monomers.modern.js';
import { Chem } from './Chem.modern.js';
import { Phosphate } from './Phosphate.modern.js';
import { RNABase } from './RNABase.modern.js';
import { Sugar } from './Sugar.modern.js';
import { AmbiguousMonomer } from './AmbiguousMonomer.modern.js';
import { KetMonomerClass } from '../constants/monomers.modern.js';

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
    const monomers = [this.firstMonomerInNode];
    const firstMonomer = this.firstMonomerInNode;
    let nextMonomer = getNextMonomerInChain(this.firstMonomerInNode);
    while (nextMonomer !== this.firstMonomerInChain && LinkerSequenceNode.isValidPartForLinker(nextMonomer)) {
      monomers.push(nextMonomer);
      nextMonomer = getNextMonomerInChain(nextMonomer, firstMonomer);
    }
    return monomers;
  }
  get renderer() {
    return this.monomer.renderer;
  }
  get modified() {
    return false;
  }
  static isValidPartForLinker(monomer) {
    return monomer instanceof Chem || monomer instanceof Phosphate || monomer instanceof RNABase || monomer instanceof Sugar && !isValidNucleotide(monomer) && !isValidNucleoside(monomer) || monomer instanceof AmbiguousMonomer && (monomer.monomerClass === KetMonomerClass.CHEM || monomer.monomerClass === KetMonomerClass.Sugar || monomer.monomerClass === KetMonomerClass.Phosphate || monomer.monomerClass === KetMonomerClass.Base);
  }
  static isPartOfLinker(monomer) {
    if (!monomer) {
      return false;
    }
    const previousMonomerInChain = getPreviousMonomerInChain(monomer);
    const nextMonomerInChain = getNextMonomerInChain(monomer);
    return LinkerSequenceNode.isValidPartForLinker(monomer) && (LinkerSequenceNode.isValidPartForLinker(previousMonomerInChain) || LinkerSequenceNode.isValidPartForLinker(nextMonomerInChain));
  }
}

export { LinkerSequenceNode };
//# sourceMappingURL=LinkerSequenceNode.modern.js.map
