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
var ChemSubChain = require('./monomer-chains/ChemSubChain.js');
var monomers = require('../types/monomers.js');
require('../types/entities.js');
var monomers$1 = require('../helpers/monomers.js');
var MonomerToAtomBond = require('./MonomerToAtomBond.js');

class RNABase extends BaseMonomer.BaseMonomer {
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
    return ChemSubChain.ChemSubChain;
  }
  get sideConnections() {
    const sideConnections = [];
    this.forEachBond((polymerBond, attachmentPointName) => {
      if (!(polymerBond instanceof MonomerToAtomBond.MonomerToAtomBond) && (attachmentPointName !== monomers.AttachmentPointName.R1 || !monomers$1.getSugarFromRnaBase(this))) {
        sideConnections.push(polymerBond);
      }
    });
    return sideConnections;
  }
}

exports.RNABase = RNABase;
//# sourceMappingURL=RNABase.js.map
