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
import { AttachmentPointName } from '../types/monomers.modern.js';
import '../types/entities.modern.js';
import { getSugarFromRnaBase } from '../helpers/monomers.modern.js';
import { MonomerToAtomBond } from './MonomerToAtomBond.modern.js';

class RNABase extends BaseMonomer {
  getValidSourcePoint() {
    if (this.chosenFirstAttachmentPointForBond) {
      return this.chosenFirstAttachmentPointForBond;
    }
    return this.firstFreeAttachmentPoint;
  }
  getValidTargetPoint() {
    if (this.potentialSecondAttachmentPointForBond) {
      return this.potentialSecondAttachmentPointForBond;
    }
    return this.firstFreeAttachmentPoint;
  }
  get SubChainConstructor() {
    return ChemSubChain;
  }
  get sideConnections() {
    const sideConnections = [];
    this.forEachBond((polymerBond, attachmentPointName) => {
      if (!(polymerBond instanceof MonomerToAtomBond) && (attachmentPointName !== AttachmentPointName.R1 || !getSugarFromRnaBase(this))) {
        sideConnections.push(polymerBond);
      }
    });
    return sideConnections;
  }
}

export { RNABase };
//# sourceMappingURL=RNABase.modern.js.map
