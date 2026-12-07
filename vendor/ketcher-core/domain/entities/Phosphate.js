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
var PhosphateSubChain = require('./monomer-chains/PhosphateSubChain.js');
var RnaSubChain = require('./monomer-chains/RnaSubChain.js');
var monomers = require('../helpers/monomers.js');

class Phosphate extends BaseMonomer.BaseMonomer {
  constructor(monomerItem, _position) {
    super(monomerItem, _position);
  }
  getValidSourcePoint(secondMonomer) {
    if (!secondMonomer) {
      return this.firstFreeAttachmentPoint;
    }
    return Phosphate.getValidPoint(this, secondMonomer, secondMonomer.potentialSecondAttachmentPointForBond);
  }
  getValidTargetPoint(firstMonomer) {
    if (!firstMonomer) {
      return this.firstFreeAttachmentPoint;
    }
    return Phosphate.getValidPoint(this, firstMonomer, firstMonomer.chosenFirstAttachmentPointForBond);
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
    if (!monomers.isSugarOrAmbiguousSugar(otherMonomer)) {
      return;
    }
    if (potentialPointOnOther) {
      if (potentialPointOnOther === monomers$1.AttachmentPointName.R2 && self.isAttachmentPointExistAndFree(monomers$1.AttachmentPointName.R1)) {
        return monomers$1.AttachmentPointName.R1;
      } else if (potentialPointOnOther !== monomers$1.AttachmentPointName.R2 && self.isAttachmentPointExistAndFree(monomers$1.AttachmentPointName.R2)) {
        return monomers$1.AttachmentPointName.R2;
      } else {
        return;
      }
    }
    if (otherMonomer.isAttachmentPointExistAndFree(monomers$1.AttachmentPointName.R2) && self.isAttachmentPointExistAndFree(monomers$1.AttachmentPointName.R1)) {
      return monomers$1.AttachmentPointName.R1;
    }
    if (!otherMonomer.isAttachmentPointExistAndFree(monomers$1.AttachmentPointName.R2) && self.isAttachmentPointExistAndFree(monomers$1.AttachmentPointName.R2)) {
      return monomers$1.AttachmentPointName.R2;
    }
    return undefined;
  }
  isMonomerTypeDifferentForChaining(monomerToChain) {
    return ![PhosphateSubChain.PhosphateSubChain, RnaSubChain.RnaSubChain].includes(monomerToChain.SubChainConstructor);
  }
  get SubChainConstructor() {
    return PhosphateSubChain.PhosphateSubChain;
  }
}

exports.Phosphate = Phosphate;
//# sourceMappingURL=Phosphate.js.map
