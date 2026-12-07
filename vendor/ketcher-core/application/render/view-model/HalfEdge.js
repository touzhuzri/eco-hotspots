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

var vec2 = require('../../../domain/entities/vec2.js');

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
    this.direction = new vec2.Vec2();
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
    return this.firstAtom.position || new vec2.Vec2(0, 0);
  }
}

exports.HalfEdge = HalfEdge;
//# sourceMappingURL=HalfEdge.js.map
