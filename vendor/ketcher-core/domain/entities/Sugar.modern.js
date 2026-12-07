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
import { RnaSubChain } from './monomer-chains/RnaSubChain.modern.js';
import { PhosphateSubChain } from './monomer-chains/PhosphateSubChain.modern.js';
import { isPhosphateOrAmbiguousPhosphate, isRnaBaseOrAmbiguousRnaBase } from '../helpers/monomers.modern.js';
import { PolymerBond } from './PolymerBond.modern.js';

class Sugar extends BaseMonomer {
  getValidSourcePoint(secondMonomer) {
    if (!secondMonomer) {
      return this.firstFreeAttachmentPoint;
    }
    return Sugar.getValidPoint(this, secondMonomer, secondMonomer.potentialSecondAttachmentPointForBond);
  }
  getValidTargetPoint(firstMonomer) {
    if (!firstMonomer) {
      return this.firstFreeAttachmentPoint;
    }
    return Sugar.getValidPoint(this, firstMonomer, firstMonomer.chosenFirstAttachmentPointForBond);
  }
  static getValidPoint(self, otherMonomer, potentialPointOnOther) {
    if (self.chosenFirstAttachmentPointForBond) {
      return self.chosenFirstAttachmentPointForBond;
    }
    if (self.potentialSecondAttachmentPointForBond) {
      return self.potentialSecondAttachmentPointForBond;
    }
    if (self.unUsedAttachmentPointsNamesList.length === 1) {
      return self.unUsedAttachmentPointsNamesList[0];
    }
    if (!isPhosphateOrAmbiguousPhosphate(otherMonomer) && !isRnaBaseOrAmbiguousRnaBase(otherMonomer)) {
      return;
    }
    if (isRnaBaseOrAmbiguousRnaBase(otherMonomer)) {
      if (self.isAttachmentPointExistAndFree(AttachmentPointName.R3)) {
        return AttachmentPointName.R3;
      } else return;
    }
    if (potentialPointOnOther) {
      if (potentialPointOnOther === AttachmentPointName.R1 && self.isAttachmentPointExistAndFree(AttachmentPointName.R2)) {
        return AttachmentPointName.R2;
      } else if (potentialPointOnOther !== AttachmentPointName.R1 && self.isAttachmentPointExistAndFree(AttachmentPointName.R1)) {
        return AttachmentPointName.R1;
      } else {
        return;
      }
    }
    if (otherMonomer.isAttachmentPointExistAndFree(AttachmentPointName.R1) && self.isAttachmentPointExistAndFree(AttachmentPointName.R2)) {
      return AttachmentPointName.R2;
    }
    if (otherMonomer.isAttachmentPointExistAndFree(AttachmentPointName.R2) && self.isAttachmentPointExistAndFree(AttachmentPointName.R1)) {
      return AttachmentPointName.R1;
    }
    if (!otherMonomer.isAttachmentPointExistAndFree(AttachmentPointName.R1) && self.isAttachmentPointExistAndFree(AttachmentPointName.R1)) {
      return AttachmentPointName.R1;
    }
    return undefined;
  }
  get SubChainConstructor() {
    return RnaSubChain;
  }
  isMonomerTypeDifferentForChaining(monomerToChain) {
    return ![PhosphateSubChain, RnaSubChain].includes(monomerToChain.SubChainConstructor);
  }
  get isPartOfRNA() {
    const r3PolymerBond = this.attachmentPointsToBonds.R3;
    return r3PolymerBond instanceof PolymerBond && isRnaBaseOrAmbiguousRnaBase(r3PolymerBond?.getAnotherMonomer(this));
  }
}

export { Sugar };
//# sourceMappingURL=Sugar.modern.js.map
