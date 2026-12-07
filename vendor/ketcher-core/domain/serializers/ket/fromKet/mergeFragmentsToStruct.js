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

var atomBondToStruct = require('./atomBondToStruct.js');

function mergeFragmentsToStruct(ketItem, struct) {
  let atomsOffset = 0;
  if (ketItem.fragments) {
    ketItem.fragments.forEach(fragment => {
      fragment.atoms?.forEach(atom => struct.atoms.add(atomBondToStruct.atomToStruct(atom)));
      fragment.bonds?.forEach(bond => struct.bonds.add(atomBondToStruct.bondToStruct(bond, atomsOffset)));
      atomsOffset += fragment.atoms?.length ?? 0;
    });
  }
  return struct;
}

exports.mergeFragmentsToStruct = mergeFragmentsToStruct;
//# sourceMappingURL=mergeFragmentsToStruct.js.map
