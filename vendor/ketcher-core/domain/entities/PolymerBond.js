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

var polymerBondMonomerConnections = require('../helpers/polymerBondMonomerConnections.js');
var monomers = require('../types/monomers.js');
require('../types/entities.js');
var BaseBond = require('./BaseBond.js');
require('../constants/elements.js');
require('../constants/element.types.js');
require('../constants/generics.js');
require('../constants/chains.js');
var monomers$1 = require('../constants/monomers.js');

class PolymerBond extends BaseBond.BaseBond {
  firstMonomer;
  secondMonomer;
  renderer = undefined;
  hasAntisenseInRow = false;
  nextRowPositionX;
  constructor(firstMonomer, secondMonomer) {
    super();
    this.firstMonomer = firstMonomer;
    this.firstMonomer = firstMonomer;
    this.secondMonomer = secondMonomer;
  }
  setFirstMonomer(monomer) {
    this.firstMonomer = monomer;
  }
  setSecondMonomer(monomer) {
    this.secondMonomer = monomer;
  }
  setRenderer(renderer) {
    super.setBaseRenderer(renderer);
    this.renderer = renderer;
  }
  static get backBoneChainAttachmentPoints() {
    return [monomers.AttachmentPointName.R1, monomers.AttachmentPointName.R2];
  }
  get isBackBoneChainConnection() {
    return !this.isSideChainConnection;
  }
  get firstMonomerAttachmentPoint() {
    return this.firstMonomer.getAttachmentPointByBond(this);
  }
  get secondMonomerAttachmentPoint() {
    return this.secondMonomer?.getAttachmentPointByBond(this);
  }
  get isSideChainConnection() {
    const firstMonomerAttachmentPoint = this.firstMonomerAttachmentPoint;
    const secondMonomerAttachmentPoint = this.secondMonomerAttachmentPoint;
    if (!firstMonomerAttachmentPoint || !secondMonomerAttachmentPoint) {
      return false;
    }
    return (!(PolymerBond.backBoneChainAttachmentPoints.includes(firstMonomerAttachmentPoint) && PolymerBond.backBoneChainAttachmentPoints.includes(secondMonomerAttachmentPoint)) || polymerBondMonomerConnections.isMonomerConnectedToR2RnaBase(this.firstMonomer) && polymerBondMonomerConnections.isRnaBaseOrAmbiguousRnaBase(this.secondMonomer) || polymerBondMonomerConnections.isMonomerConnectedToR2RnaBase(this.secondMonomer) && polymerBondMonomerConnections.isRnaBaseOrAmbiguousRnaBase(this.firstMonomer) || firstMonomerAttachmentPoint === secondMonomerAttachmentPoint) && !polymerBondMonomerConnections.isBondBetweenSugarAndBaseOfRna(this);
  }
  get firstEndEntity() {
    return this.firstMonomer;
  }
  get secondEndEntity() {
    return this.secondMonomer;
  }
  getAnotherMonomer(monomer) {
    return super.getAnotherEntity(monomer);
  }
  get isHorizontal() {
    if (!this.secondMonomer) {
      return false;
    }
    return Math.abs(this.firstMonomer.position.y - this.secondMonomer.position.y) < monomers$1.HalfMonomerSize;
  }
  get isVertical() {
    if (!this.secondMonomer) {
      return false;
    }
    return Math.abs(this.firstMonomer.position.x - this.secondMonomer.position.x) < monomers$1.HalfMonomerSize;
  }
}

exports.PolymerBond = PolymerBond;
//# sourceMappingURL=PolymerBond.js.map
