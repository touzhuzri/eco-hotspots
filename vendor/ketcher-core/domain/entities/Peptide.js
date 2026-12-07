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
var monomers = require('../types/monomers.js');
require('../types/entities.js');
var PeptideSubChain = require('./monomer-chains/PeptideSubChain.js');

class Peptide extends BaseMonomer.BaseMonomer {
  getValidSourcePoint(secondMonomer) {
    if (this.chosenFirstAttachmentPointForBond) {
      return this.chosenFirstAttachmentPointForBond;
    }
    if (this.unUsedAttachmentPointsNamesList.length === 1) {
      return this.unUsedAttachmentPointsNamesList[0];
    }
    if (secondMonomer?.potentialSecondAttachmentPointForBond) {
      if (secondMonomer?.potentialSecondAttachmentPointForBond === monomers.AttachmentPointName.R1 && this.isAttachmentPointExistAndFree(monomers.AttachmentPointName.R2)) {
        return monomers.AttachmentPointName.R2;
      }
      if (secondMonomer?.potentialSecondAttachmentPointForBond === monomers.AttachmentPointName.R2 && this.isAttachmentPointExistAndFree(monomers.AttachmentPointName.R1)) {
        return monomers.AttachmentPointName.R1;
      }
      return;
    }
    if ((!secondMonomer || secondMonomer.isAttachmentPointExistAndFree(monomers.AttachmentPointName.R1)) && this.isAttachmentPointExistAndFree(monomers.AttachmentPointName.R2)) {
      return monomers.AttachmentPointName.R2;
    }
    if (this.isAttachmentPointExistAndFree(monomers.AttachmentPointName.R1) && secondMonomer?.isAttachmentPointExistAndFree(monomers.AttachmentPointName.R2)) {
      return monomers.AttachmentPointName.R1;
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
      if (firstMonomer?.chosenFirstAttachmentPointForBond === monomers.AttachmentPointName.R1 && this.isAttachmentPointExistAndFree(monomers.AttachmentPointName.R2)) {
        return monomers.AttachmentPointName.R2;
      }
      if (firstMonomer?.chosenFirstAttachmentPointForBond === monomers.AttachmentPointName.R2 && this.isAttachmentPointExistAndFree(monomers.AttachmentPointName.R1)) {
        return monomers.AttachmentPointName.R1;
      }
      return;
    }
    if (this.isAttachmentPointExistAndFree(monomers.AttachmentPointName.R1) && firstMonomer.isAttachmentPointExistAndFree(monomers.AttachmentPointName.R2)) {
      return monomers.AttachmentPointName.R1;
    }
    if (firstMonomer.isAttachmentPointExistAndFree(monomers.AttachmentPointName.R1) && this.isAttachmentPointExistAndFree(monomers.AttachmentPointName.R2)) {
      return monomers.AttachmentPointName.R2;
    }
    return undefined;
  }
  get SubChainConstructor() {
    return PeptideSubChain.PeptideSubChain;
  }
  isMonomerTypeDifferentForChaining(monomerToChain) {
    return ![PeptideSubChain.PeptideSubChain].includes(monomerToChain.SubChainConstructor);
  }
}

exports.Peptide = Peptide;
//# sourceMappingURL=Peptide.js.map
