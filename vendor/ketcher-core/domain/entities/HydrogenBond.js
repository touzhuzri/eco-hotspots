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

var BaseBond = require('./BaseBond.js');

class HydrogenBond extends BaseBond.BaseBond {
  firstMonomer;
  secondMonomer;
  renderer = undefined;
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
  get isBackBoneChainConnection() {
    return false;
  }
  get firstMonomerAttachmentPoint() {
    return this.firstMonomer.getAttachmentPointByBond(this);
  }
  get secondMonomerAttachmentPoint() {
    return this.secondMonomer?.getAttachmentPointByBond(this);
  }
  get isSideChainConnection() {
    return true;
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
    return false;
  }
  get isVertical() {
    return false;
  }
}

exports.HydrogenBond = HydrogenBond;
//# sourceMappingURL=HydrogenBond.js.map
