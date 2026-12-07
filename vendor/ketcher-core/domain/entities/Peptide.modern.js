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
import { AttachmentPointName } from '../types/monomers.modern.js';
import '../types/entities.modern.js';
import { PeptideSubChain } from './monomer-chains/PeptideSubChain.modern.js';

class Peptide extends BaseMonomer {
  getValidSourcePoint(secondMonomer) {
    if (this.chosenFirstAttachmentPointForBond) {
      return this.chosenFirstAttachmentPointForBond;
    }
    if (this.unUsedAttachmentPointsNamesList.length === 1) {
      return this.unUsedAttachmentPointsNamesList[0];
    }
    if (secondMonomer?.potentialSecondAttachmentPointForBond) {
      if (secondMonomer?.potentialSecondAttachmentPointForBond === AttachmentPointName.R1 && this.isAttachmentPointExistAndFree(AttachmentPointName.R2)) {
        return AttachmentPointName.R2;
      }
      if (secondMonomer?.potentialSecondAttachmentPointForBond === AttachmentPointName.R2 && this.isAttachmentPointExistAndFree(AttachmentPointName.R1)) {
        return AttachmentPointName.R1;
      }
      return;
    }
    if ((!secondMonomer || secondMonomer.isAttachmentPointExistAndFree(AttachmentPointName.R1)) && this.isAttachmentPointExistAndFree(AttachmentPointName.R2)) {
      return AttachmentPointName.R2;
    }
    if (this.isAttachmentPointExistAndFree(AttachmentPointName.R1) && secondMonomer?.isAttachmentPointExistAndFree(AttachmentPointName.R2)) {
      return AttachmentPointName.R1;
    }
    return undefined;
  }
  getValidTargetPoint(firstMonomer) {
    if (this.potentialSecondAttachmentPointForBond) {
      return this.potentialSecondAttachmentPointForBond;
    }
    if (this.unUsedAttachmentPointsNamesList.length === 1) {
      return this.unUsedAttachmentPointsNamesList[0];
    }
    if (firstMonomer?.chosenFirstAttachmentPointForBond) {
      if (firstMonomer?.chosenFirstAttachmentPointForBond === AttachmentPointName.R1 && this.isAttachmentPointExistAndFree(AttachmentPointName.R2)) {
        return AttachmentPointName.R2;
      }
      if (firstMonomer?.chosenFirstAttachmentPointForBond === AttachmentPointName.R2 && this.isAttachmentPointExistAndFree(AttachmentPointName.R1)) {
        return AttachmentPointName.R1;
      }
      return;
    }
    if (this.isAttachmentPointExistAndFree(AttachmentPointName.R1) && firstMonomer.isAttachmentPointExistAndFree(AttachmentPointName.R2)) {
      return AttachmentPointName.R1;
    }
    if (firstMonomer.isAttachmentPointExistAndFree(AttachmentPointName.R1) && this.isAttachmentPointExistAndFree(AttachmentPointName.R2)) {
      return AttachmentPointName.R2;
    }
    return undefined;
  }
  get SubChainConstructor() {
    return PeptideSubChain;
  }
  isMonomerTypeDifferentForChaining(monomerToChain) {
    return ![PeptideSubChain].includes(monomerToChain.SubChainConstructor);
  }
}

export { Peptide };
//# sourceMappingURL=Peptide.modern.js.map
