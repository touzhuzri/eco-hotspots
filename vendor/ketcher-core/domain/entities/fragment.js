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

var vec2 = require('./vec2.js');
var bond = require('./bond.js');
var atom = require('./atom.js');

exports.StereoFlag = void 0;
(function (StereoFlag) {
  StereoFlag["Mixed"] = "MIXED";
  StereoFlag["Abs"] = "ABS";
  StereoFlag["And"] = "AND";
  StereoFlag["Or"] = "OR";
})(exports.StereoFlag || (exports.StereoFlag = {}));
function calcStereoFlag(struct, stereoAids) {
  if (!stereoAids || stereoAids.length === 0) return undefined;
  const filteredStereoAtoms = stereoAids.map(aid => struct.atoms.get(aid)).filter(atom => Boolean(atom?.stereoLabel));
  if (!filteredStereoAtoms.length) return undefined;
  const atom$1 = filteredStereoAtoms[0];
  const stereoLabel = atom$1?.stereoLabel;
  if (!stereoLabel) return undefined;
  const hasAnotherLabel = filteredStereoAtoms.some(atom => atom?.stereoLabel !== stereoLabel);
  let stereoFlag;
  if (hasAnotherLabel) {
    stereoFlag = exports.StereoFlag.Mixed;
  } else {
    const label = stereoLabel.match(/\D+/g)?.[0];
    switch (label) {
      case atom.StereoLabel.Abs:
        {
          stereoFlag = exports.StereoFlag.Abs;
          break;
        }
      case atom.StereoLabel.And:
        {
          stereoFlag = exports.StereoFlag.And;
          break;
        }
      case atom.StereoLabel.Or:
        {
          stereoFlag = exports.StereoFlag.Or;
          break;
        }
      default:
        {
          throw new Error(`Unsupported stereo label: ${label}.`);
        }
    }
  }
  return stereoFlag;
}
class Fragment {
  #enhancedStereoFlag;
  stereoFlagPosition;
  properties;
  #stereoAtoms;
  get stereoAtoms() {
    return [...this.#stereoAtoms];
  }
  get enhancedStereoFlag() {
    return this.#enhancedStereoFlag;
  }
  constructor(stereoAtoms = [], stereoFlagPosition, properties) {
    if (stereoFlagPosition) {
      this.stereoFlagPosition = new vec2.Vec2(stereoFlagPosition);
    }
    if (properties) {
      this.properties = properties;
    }
    this.#stereoAtoms = stereoAtoms;
  }
  static getDefaultStereoFlagPosition(struct, fragmentId) {
    const fragmentAtomIds = struct.getFragmentIds(fragmentId);
    if (fragmentAtomIds.size === 0) return undefined;
    const bb = struct.getCoordBoundingBox(fragmentAtomIds);
    return new vec2.Vec2(bb.max.x, bb.min.y - 1);
  }
  clone(aidMap) {
    const stereoAtoms = this.#stereoAtoms.map(aid => aidMap.get(aid)).filter(mappedId => mappedId !== undefined);
    const fr = new Fragment(stereoAtoms, this.stereoFlagPosition, this.properties);
    fr.#enhancedStereoFlag = this.#enhancedStereoFlag;
    return fr;
  }
  updateStereoFlag(struct) {
    this.#enhancedStereoFlag = calcStereoFlag(struct, this.stereoAtoms);
    return this.#enhancedStereoFlag;
  }
  updateStereoAtom(struct, aid, frId, isAdd) {
    if (isAdd && !this.#stereoAtoms.includes(aid)) this.#stereoAtoms.push(aid);
    if (!isAdd && (struct.atoms.get(aid)?.fragment !== frId || !Array.from(struct.bonds.values()).filter(bond$1 => bond$1.stereo && bond$1.type !== bond.Bond.PATTERN.TYPE.DOUBLE).some(bond => bond.begin === aid))) {
      this.#stereoAtoms = this.stereoAtoms.filter(item => item !== aid);
    }
    this.#enhancedStereoFlag = calcStereoFlag(struct, this.stereoAtoms);
  }
  addStereoAtom(atomId) {
    if (!this.#stereoAtoms.includes(atomId)) {
      this.stereoAtoms.push(atomId);
      return true;
    }
    return false;
  }
  deleteStereoAtom(struct, fragmentId, atomId) {
    if (struct.atoms.get(atomId)?.fragment !== fragmentId || !Array.from(struct.bonds.values()).filter(bond$1 => bond$1.stereo && bond$1.type !== bond.Bond.PATTERN.TYPE.DOUBLE).some(bond => bond.begin === atomId)) {
      this.#stereoAtoms = this.#stereoAtoms.filter(item => item !== atomId);
      return true;
    }
    return false;
  }
}

exports.Fragment = Fragment;
//# sourceMappingURL=fragment.js.map
