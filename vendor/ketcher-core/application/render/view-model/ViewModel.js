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

var HalfEdge = require('./HalfEdge.js');
require('../../../utilities/runAsyncAction.js');
var KetcherLogger = require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
var box2Abs = require('../../../domain/entities/box2Abs.js');
var pile = require('../../../domain/entities/pile.js');
var vec2 = require('../../../domain/entities/vec2.js');
var Loop = require('./Loop.js');

class ViewModel {
  halfEdges = new Map();
  atomsToHalfEdges = new Map();
  bondsToHalfEdges = new Map();
  loops = new Map();
  setHalfBondProperties(halfEdge, oppositeHalfEdge) {
    const coordsDifference = vec2.Vec2.diff(halfEdge.secondAtom.position, halfEdge.firstAtom.position).normalized();
    halfEdge.oppositeHalfEdge = oppositeHalfEdge;
    halfEdge.direction = vec2.Vec2.dist(halfEdge.secondAtom.position, halfEdge.firstAtom.position) > 1e-4 ? coordsDifference : new vec2.Vec2(1, 0);
    if (halfEdge.loopId < 0) halfEdge.loopId = -1;
  }
  setAtomsToHalfEdgesMap(atom, halfEdge) {
    const atomHalfEdges = this.atomsToHalfEdges.get(atom);
    if (!atomHalfEdges) {
      this.atomsToHalfEdges.set(atom, [halfEdge]);
    } else {
      atomHalfEdges.push(halfEdge);
    }
  }
  setBondsToHalfEdgesMap(bond, halfEdge) {
    const bondsToHalfEdges = this.bondsToHalfEdges.get(bond);
    if (!bondsToHalfEdges) {
      this.bondsToHalfEdges.set(bond, [halfEdge]);
    } else {
      bondsToHalfEdges.push(halfEdge);
    }
  }
  initHalfEdge(bond) {
    const firstHalfEdgeId = 2 * bond.id;
    const secondHalfEdgeId = 2 * bond.id + 1;
    const firstHalfEdge = new HalfEdge.HalfEdge(firstHalfEdgeId, bond.firstAtom, bond.secondAtom, bond);
    const secondHalfEdge = new HalfEdge.HalfEdge(secondHalfEdgeId, bond.secondAtom, bond.firstAtom, bond);
    this.halfEdges.set(firstHalfEdgeId, firstHalfEdge);
    this.halfEdges.set(secondHalfEdgeId, secondHalfEdge);
    this.setAtomsToHalfEdgesMap(bond.firstAtom, firstHalfEdge);
    this.setAtomsToHalfEdgesMap(bond.secondAtom, secondHalfEdge);
    this.setBondsToHalfEdgesMap(bond, firstHalfEdge);
    this.setBondsToHalfEdgesMap(bond, secondHalfEdge);
    this.setHalfBondProperties(firstHalfEdge, secondHalfEdge);
    this.setHalfBondProperties(secondHalfEdge, firstHalfEdge);
  }
  initHalfEdges(bonds) {
    bonds.forEach(bond => {
      this.initHalfEdge(bond);
    });
  }
  setHalfEdgesAngle(halfEdge, nextHalfEdge) {
    halfEdge.cosToRightNeighborHalfEdge = vec2.Vec2.dot(halfEdge.direction, nextHalfEdge.direction);
    nextHalfEdge.cosToLeftNeighborHalfEdge = vec2.Vec2.dot(halfEdge.direction, nextHalfEdge.direction);
    halfEdge.sinToRightNeighborHalfEdge = vec2.Vec2.cross(halfEdge.direction, nextHalfEdge.direction);
    nextHalfEdge.sinToLeftNeighborHalfEdge = vec2.Vec2.cross(halfEdge.direction, nextHalfEdge.direction);
    nextHalfEdge.leftNeighborHalfEdge = halfEdge;
    halfEdge.rightNeighborHalfEdge = nextHalfEdge;
  }
  sortAtomsHalfEdges() {
    this.atomsToHalfEdges.forEach((atomHalfEdges, atom) => {
      atomHalfEdges.sort((halfEdge1, halfEdge2) => halfEdge1.angle - halfEdge2.angle);
      atomHalfEdges.forEach((halfEdge, halfEdgeIndex) => {
        const nextHalfEdge = atomHalfEdges[(halfEdgeIndex + 1) % atomHalfEdges.length];
        if (!halfEdge.oppositeHalfEdge) {
          KetcherLogger.KetcherLogger.warn(`Failed to sort HalfEdges for atom ${atom.id}. HalfEdge ${halfEdge.id} has no opposite halfEdge`);
          return;
        }
        halfEdge.oppositeHalfEdge.nextHalfEdge = nextHalfEdge;
        this.setHalfEdgesAngle(halfEdge, nextHalfEdge);
      });
    });
  }
  partitionLoop(halfEdgesInLoop) {
    const subloops = [];
    let continueFlag = true;
    while (continueFlag) {
      const atomToHalfBond = {};
      continueFlag = false;
      for (let l = 0; l < halfEdgesInLoop.length; ++l) {
        const halfEdge = halfEdgesInLoop[l];
        const firstAtomId = halfEdge.firstAtom.id;
        const secondAtomId = halfEdge.secondAtom.id;
        if (secondAtomId in atomToHalfBond) {
          const s = atomToHalfBond[secondAtomId];
          const subloop = halfEdgesInLoop.slice(s, l + 1);
          subloops.push(subloop);
          if (l < halfEdgesInLoop.length) {
            halfEdgesInLoop.splice(s, l - s + 1);
          }
          continueFlag = true;
          break;
        }
        atomToHalfBond[firstAtomId] = l;
      }
      if (!continueFlag) subloops.push(halfEdgesInLoop);
    }
    return subloops;
  }
  getAngleBetweenHalfEdges(firstHalfEdge, secondHalfEdge) {
    return Math.atan2(vec2.Vec2.cross(firstHalfEdge.direction, secondHalfEdge.direction), vec2.Vec2.dot(firstHalfEdge.direction, secondHalfEdge.direction));
  }
  loopIsInner(halfEdgesInLoop) {
    let totalAngle = 2 * Math.PI;
    halfEdgesInLoop.forEach((halfEdge, i, loopArr) => {
      const nextHalfEdge = loopArr[(i + 1) % loopArr.length];
      const angle = this.getAngleBetweenHalfEdges(halfEdge, nextHalfEdge);
      totalAngle += nextHalfEdge.oppositeHalfEdge === halfEdge ? Math.PI : angle;
    });
    return Math.abs(totalAngle) < Math.PI;
  }
  loopHasSelfIntersections(halfEdges) {
    for (let i = 0; i < halfEdges.length; ++i) {
      const halfEdge = halfEdges[i];
      const set = new pile.Pile([halfEdge.firstAtom, halfEdge.secondAtom]);
      for (let j = i + 2; j < halfEdges.length; ++j) {
        const nextNextHalfEdge = halfEdges[j];
        if (set.has(nextNextHalfEdge.firstAtom) || set.has(nextNextHalfEdge.secondAtom)) continue;
        if (box2Abs.Box2Abs.segmentIntersection(halfEdge.firstAtom.position, halfEdge.secondAtom.position, nextNextHalfEdge.firstAtom.position, nextNextHalfEdge.secondAtom.position)) return true;
      }
    }
    return false;
  }
  loopIsConvex(loop) {
    return loop.every((halfEdge, k, loopArr) => {
      const angle = this.getAngleBetweenHalfEdges(halfEdge, loopArr[(k + 1) % loopArr.length]);
      return angle <= 0;
    });
  }
  findLoops() {
    const newLoops = [];
    const bondsToMark = new pile.Pile();
    let currentHalfEdge;
    let index = 0;
    let halfEdgesInPotentialLoop = [];
    this.halfEdges.forEach(halfEdge => {
      if (halfEdge.loopId !== -1) return;
      for (currentHalfEdge = halfEdge, index = 0, halfEdgesInPotentialLoop = []; index <= this.halfEdges.size; currentHalfEdge = currentHalfEdge.nextHalfEdge, ++index) {
        if (!(index > 0 && currentHalfEdge === halfEdge)) {
          halfEdgesInPotentialLoop.push(currentHalfEdge);
          continue;
        }
        const subloops = this.partitionLoop(halfEdgesInPotentialLoop);
        subloops.forEach(halfEdgesInSubLoop => {
          let loopId;
          if (this.loopIsInner(halfEdgesInSubLoop) && !this.loopHasSelfIntersections(halfEdgesInSubLoop)) {
            loopId = Math.min(...halfEdgesInSubLoop.map(halfEdge => halfEdge.id));
            this.loops.set(loopId, new Loop.Loop(halfEdgesInSubLoop, this.loopIsConvex(halfEdgesInSubLoop)));
          } else {
            loopId = -2;
          }
          halfEdgesInSubLoop.forEach(halfEdge => {
            halfEdge.loopId = loopId;
            bondsToMark.add(halfEdge.bond.id);
          });
          if (loopId >= 0) newLoops.push(loopId);
        });
        break;
      }
    });
    return {
      newLoops,
      bondsToMark: Array.from(bondsToMark)
    };
  }
  getLargestSectorFromAtomNeighbours(atom) {
    const atomHalfEdges = this.atomsToHalfEdges.get(atom);
    if (!atomHalfEdges || atomHalfEdges.length === 0) {
      KetcherLogger.KetcherLogger.warn(`No half-edges found for atom ${atom.id}`);
      return {
        neighborAngle: 0,
        largestAngle: 0
      };
    }
    const angles = atomHalfEdges.map(halfEdge => halfEdge.angle);
    angles.sort((a, b) => a - b);
    const largeAngles = [];
    for (let i = 0; i < angles.length - 1; ++i) {
      largeAngles.push(angles[(i + 1) % angles.length] - angles[i]);
    }
    largeAngles.push(angles[0] - angles[angles.length - 1] + 2 * Math.PI);
    let largestAngle = 0;
    let neighborAngle = -Math.PI / 2;
    for (let i = 0; i < angles.length; ++i) {
      if (largeAngles[i] > largestAngle) {
        largestAngle = largeAngles[i];
        neighborAngle = angles[i];
      }
    }
    return {
      neighborAngle,
      largestAngle
    };
  }
  clearState() {
    this.halfEdges.clear();
    this.loops.clear();
    this.atomsToHalfEdges.clear();
    this.bondsToHalfEdges.clear();
  }
  initialize(bonds) {
    this.clearState();
    this.initHalfEdges(bonds);
    this.sortAtomsHalfEdges();
    this.findLoops();
  }
}

exports.ViewModel = ViewModel;
//# sourceMappingURL=ViewModel.js.map
