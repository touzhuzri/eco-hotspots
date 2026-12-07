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
var monomers$1 = require('../types/monomers.js');
require('../types/entities.js');
var RnaSubChain = require('./monomer-chains/RnaSubChain.js');
var PhosphateSubChain = require('./monomer-chains/PhosphateSubChain.js');
var monomers = require('../helpers/monomers.js');
var PolymerBond = require('./PolymerBond.js');

class Sugar extends BaseMonomer.BaseMonomer {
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
    if (!monomers.isPhosphateOrAmbiguousPhosphate(otherMonomer) && !monomers.isRnaBaseOrAmbiguousRnaBase(otherMonomer)) {
      return;
    }
    if (monomers.isRnaBaseOrAmbiguousRnaBase(otherMonomer)) {
      if (self.isAttachmentPointExistAndFree(monomers$1.AttachmentPointName.R3)) {
        return monomers$1.AttachmentPointName.R3;
      } else return;
    }
    if (potentialPointOnOther) {
      if (potentialPointOnOther === monomers$1.AttachmentPointName.R1 && self.isAttachmentPointExistAndFree(monomers$1.AttachmentPointName.R2)) {
        return monomers$1.AttachmentPointName.R2;
      } else if (potentialPointOnOther !== monomers$1.AttachmentPointName.R1 && self.isAttachmentPointExistAndFree(monomers$1.AttachmentPointName.R1)) {
        return monomers$1.AttachmentPointName.R1;
      } else {
        return;
      }
    }
    if (otherMonomer.isAttachmentPointExistAndFree(monomers$1.AttachmentPointName.R1) && self.isAttachmentPointExistAndFree(monomers$1.AttachmentPointName.R2)) {
      return monomers$1.AttachmentPointName.R2;
    }
    if (otherMonomer.isAttachmentPointExistAndFree(monomers$1.AttachmentPointName.R2) && self.isAttachmentPointExistAndFree(monomers$1.AttachmentPointName.R1)) {
      return monomers$1.AttachmentPointName.R1;
    }
    if (!otherMonomer.isAttachmentPointExistAndFree(monomers$1.AttachmentPointName.R1) && self.isAttachmentPointExistAndFree(monomers$1.AttachmentPointName.R1)) {
      return monomers$1.AttachmentPointName.R1;
    }
    return undefined;
  }
  get SubChainConstructor() {
    return RnaSubChain.RnaSubChain;
  }
  isMonomerTypeDifferentForChaining(monomerToChain) {
    return ![PhosphateSubChain.PhosphateSubChain, RnaSubChain.RnaSubChain].includes(monomerToChain.SubChainConstructor);
  }
  get isPartOfRNA() {
    const r3PolymerBond = this.attachmentPointsToBonds.R3;
    return r3PolymerBond instanceof PolymerBond.PolymerBond && monomers.isRnaBaseOrAmbiguousRnaBase(r3PolymerBond?.getAnotherMonomer(this));
  }
}

exports.Sugar = Sugar;
//# sourceMappingURL=Sugar.js.map
