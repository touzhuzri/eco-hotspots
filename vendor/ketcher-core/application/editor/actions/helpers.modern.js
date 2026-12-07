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
import { StereoLabel, Atom } from '../../../domain/entities/atom.modern.js';
import { Bond } from '../../../domain/entities/bond.modern.js';
import { StereoValidator } from '../../../domain/helpers/stereoValidator.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/helpers/attachmentPointCalculations.modern.js';

function resetStereoAtomIfNotCorrect(stereoAtomsMap, correctAtomIds, atomId) {
  if (!correctAtomIds.includes(atomId)) {
    stereoAtomsMap.set(atomId, {
      stereoParity: Atom.PATTERN.STEREO_PARITY.NONE,
      stereoLabel: null
    });
  }
}
function getStereoAtomsMap(struct, bonds, bond) {
  const stereoAtomsMap = new Map();
  const correctAtomIds = [];
  bonds.forEach(bond => {
    if (bond) {
      const beginNeighs = struct.atomGetNeighbors(bond.begin);
      const endNeighs = struct.atomGetNeighbors(bond.end);
      if (StereoValidator.isCorrectStereoCenter(bond, beginNeighs, endNeighs, struct)) {
        const stereoLabel = struct.atoms.get(bond.begin)?.stereoLabel;
        if (stereoLabel == null || stereoAtomsMap.get(bond.begin)?.stereoLabel == null) {
          stereoAtomsMap.set(bond.begin, {
            stereoParity: getStereoParity(bond.stereo),
            stereoLabel: stereoLabel ?? `${StereoLabel.Abs}`
          });
        }
        correctAtomIds.push(bond.begin);
      } else {
        resetStereoAtomIfNotCorrect(stereoAtomsMap, correctAtomIds, bond.begin);
        resetStereoAtomIfNotCorrect(stereoAtomsMap, correctAtomIds, bond.end);
      }
    }
  });
  if (bond) {
    resetStereoAtomIfNotCorrect(stereoAtomsMap, correctAtomIds, bond.begin);
    resetStereoAtomIfNotCorrect(stereoAtomsMap, correctAtomIds, bond.end);
  }
  return stereoAtomsMap;
}
function getStereoParity(stereo) {
  let newAtomParity = null;
  switch (stereo) {
    case Bond.PATTERN.STEREO.UP:
      newAtomParity = Atom.PATTERN.STEREO_PARITY.ODD;
      break;
    case Bond.PATTERN.STEREO.EITHER:
      newAtomParity = Atom.PATTERN.STEREO_PARITY.EITHER;
      break;
    case Bond.PATTERN.STEREO.DOWN:
      newAtomParity = Atom.PATTERN.STEREO_PARITY.EVEN;
      break;
  }
  return newAtomParity;
}

export { getStereoAtomsMap };
//# sourceMappingURL=helpers.modern.js.map
