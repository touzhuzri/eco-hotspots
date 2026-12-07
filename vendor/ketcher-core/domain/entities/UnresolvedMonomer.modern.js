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
import { ChemSubChain } from './monomer-chains/ChemSubChain.modern.js';
import { PeptideSubChain } from './monomer-chains/PeptideSubChain.modern.js';
import { Peptide } from './Peptide.modern.js';

class UnresolvedMonomer extends BaseMonomer {
  getValidSourcePoint(secondMonomer) {
    if (!secondMonomer) {
      return this.firstFreeAttachmentPoint;
    }
    return Peptide.prototype.getValidSourcePoint.call(this, secondMonomer);
  }
  getValidTargetPoint(firstMonomer) {
    if (!firstMonomer) {
      return this.firstFreeAttachmentPoint;
    }
    return Peptide.prototype.getValidTargetPoint.call(this, firstMonomer);
  }
  get SubChainConstructor() {
    return ChemSubChain;
  }
  isMonomerTypeDifferentForChaining(monomerToChain) {
    return ![PeptideSubChain, ChemSubChain].includes(monomerToChain.SubChainConstructor);
  }
}

export { UnresolvedMonomer };
//# sourceMappingURL=UnresolvedMonomer.modern.js.map
