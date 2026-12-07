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
import { DrawingEntity } from './DrawingEntity.modern.js';
import { Vec2 } from './vec2.modern.js';

class SGroupDrawingEntity extends DrawingEntity {
  sgroup;
  monomer;
  sgroupIdInMicroMode;
  renderer;
  constructor(sgroup, monomer, sgroupIdInMicroMode) {
    super(SGroupDrawingEntity.getCenter(sgroup, monomer));
    this.sgroup = sgroup;
    this.monomer = monomer;
    this.sgroupIdInMicroMode = sgroupIdInMicroMode;
  }
  get center() {
    return SGroupDrawingEntity.getCenter(this.sgroup, this.monomer);
  }
  setRenderer(renderer) {
    super.setBaseRenderer(renderer);
    this.renderer = renderer;
  }
  static getCenter(sgroup, monomer) {
    const atoms = sgroup.atoms.map(atomId => monomer.monomerItem.struct.atoms.get(atomId)?.pp).filter(position => position instanceof Vec2);
    if (atoms.length === 0) {
      return monomer.position;
    }
    const atomWeight = 1 / atoms.length;
    return atoms.reduce((center, position) => center.addScaled(position, atomWeight), new Vec2());
  }
}

export { SGroupDrawingEntity };
//# sourceMappingURL=SGroupDrawingEntity.modern.js.map
