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
import { Vec2 } from '../../../domain/entities/vec2.modern.js';

class HalfEdge {
  id;
  firstAtom;
  secondAtom;
  bond;
  direction;
  loopId;
  oppositeHalfEdge;
  nextHalfEdge;
  sinToLeftNeighborHalfEdge;
  cosToLeftNeighborHalfEdge;
  leftNeighborHalfEdge;
  sinToRightNeighborHalfEdge;
  cosToRightNeighborHalfEdge;
  rightNeighborHalfEdge;
  constructor(id, firstAtom, secondAtom, bond) {
    this.id = id;
    this.firstAtom = firstAtom;
    this.secondAtom = secondAtom;
    this.bond = bond;
    this.direction = new Vec2();
    this.loopId = -1;
    this.sinToLeftNeighborHalfEdge = 0;
    this.cosToLeftNeighborHalfEdge = 0;
    this.sinToRightNeighborHalfEdge = 0;
    this.cosToRightNeighborHalfEdge = 0;
  }
  get leftNormal() {
    return this.direction.turnLeft();
  }
  get angle() {
    return this.direction.oxAngle();
  }
  get position() {
    return this.firstAtom.position || new Vec2(0, 0);
  }
}

export { HalfEdge };
//# sourceMappingURL=HalfEdge.modern.js.map
