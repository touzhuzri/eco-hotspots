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
import { BaseBond } from './BaseBond.modern.js';

class MonomerToAtomBond extends BaseBond {
  monomer;
  atom;
  renderer = undefined;
  constructor(monomer, atom) {
    super();
    this.monomer = monomer;
    this.atom = atom;
  }
  setRenderer(renderer) {
    super.setBaseRenderer(renderer);
    this.renderer = renderer;
  }
  get firstEndEntity() {
    return this.monomer;
  }
  get secondEndEntity() {
    return this.atom;
  }
  get isHorizontal() {
    return false;
  }
  get isVertical() {
    return false;
  }
}

export { MonomerToAtomBond };
//# sourceMappingURL=MonomerToAtomBond.modern.js.map
