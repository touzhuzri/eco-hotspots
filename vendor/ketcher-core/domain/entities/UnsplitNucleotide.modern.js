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
import { BaseMonomer } from './BaseMonomer.modern.js';
import { Peptide } from './Peptide.modern.js';
import { RnaSubChain } from './monomer-chains/RnaSubChain.modern.js';

class UnsplitNucleotide extends BaseMonomer {
  getValidSourcePoint(monomer) {
    return Peptide.prototype.getValidSourcePoint.call(this, monomer);
  }
  getValidTargetPoint(monomer) {
    return Peptide.prototype.getValidTargetPoint.call(this, monomer);
  }
  get SubChainConstructor() {
    return RnaSubChain;
  }
  isMonomerTypeDifferentForChaining(monomerToChain) {
    return ![RnaSubChain].includes(monomerToChain.SubChainConstructor);
  }
}

export { UnsplitNucleotide };
//# sourceMappingURL=UnsplitNucleotide.modern.js.map
