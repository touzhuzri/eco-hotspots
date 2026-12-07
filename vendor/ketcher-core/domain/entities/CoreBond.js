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

var DrawingEntity = require('./DrawingEntity.js');
var vec2 = require('./vec2.js');

exports.BondType = void 0;
(function (BondType) {
  BondType[BondType["None"] = 0] = "None";
  BondType[BondType["Single"] = 1] = "Single";
  BondType[BondType["Double"] = 2] = "Double";
  BondType[BondType["Triple"] = 3] = "Triple";
  BondType[BondType["Aromatic"] = 4] = "Aromatic";
  BondType[BondType["SingleDouble"] = 5] = "SingleDouble";
  BondType[BondType["SingleAromatic"] = 6] = "SingleAromatic";
  BondType[BondType["DoubleAromatic"] = 7] = "DoubleAromatic";
  BondType[BondType["Any"] = 8] = "Any";
  BondType[BondType["Dative"] = 9] = "Dative";
  BondType[BondType["Hydrogen"] = 10] = "Hydrogen";
})(exports.BondType || (exports.BondType = {}));
exports.BondStereo = void 0;
(function (BondStereo) {
  BondStereo[BondStereo["None"] = 0] = "None";
  BondStereo[BondStereo["Up"] = 1] = "Up";
  BondStereo[BondStereo["Either"] = 4] = "Either";
  BondStereo[BondStereo["Down"] = 6] = "Down";
  BondStereo[BondStereo["CisTrans"] = 3] = "CisTrans";
})(exports.BondStereo || (exports.BondStereo = {}));
class Bond extends DrawingEntity.DrawingEntity {
  firstAtom;
  secondAtom;
  bondIdInMicroMode;
  type;
  stereo;
  cip;
  endPosition = new vec2.Vec2();
  renderer = undefined;
  constructor(firstAtom, secondAtom, bondIdInMicroMode, type = exports.BondType.Single, stereo = exports.BondStereo.None, cip = null) {
    super(firstAtom.position);
    this.firstAtom = firstAtom;
    this.secondAtom = secondAtom;
    this.bondIdInMicroMode = bondIdInMicroMode;
    this.type = type;
    this.stereo = stereo;
    this.cip = cip;
    this.endPosition = secondAtom.position;
  }
  setRenderer(renderer) {
    super.setBaseRenderer(renderer);
    this.renderer = renderer;
  }
  get startPosition() {
    return this.position;
  }
  get center() {
    return vec2.Vec2.centre(this.startPosition, this.endPosition);
  }
  moveBondStartAbsolute(x, y) {
    this.moveAbsolute(new vec2.Vec2(x, y));
  }
  moveBondEndAbsolute(x, y) {
    this.endPosition = new vec2.Vec2(x, y);
  }
  moveToLinkedAtoms() {
    const firstAtomCenter = this.firstAtom.position;
    const secondAtomCenter = this.secondAtom.position;
    this.moveBondStartAbsolute(firstAtomCenter.x, firstAtomCenter.y);
    if (secondAtomCenter) {
      this.moveBondEndAbsolute(secondAtomCenter.x, secondAtomCenter.y);
    }
  }
  moveToLinkedEntities() {
    this.moveToLinkedAtoms();
  }
}

exports.Bond = Bond;
//# sourceMappingURL=CoreBond.js.map
