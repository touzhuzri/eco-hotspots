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
require('../../utilities/runAsyncAction.js');
require('../../utilities/KetcherLogger.js');
require('../../utilities/keynorm.js');
require('react-device-detect');
require('../../utilities/clipboardUtils.js');
var assert = require('../../utilities/assert.js');

class Box2Abs {
  p0;
  p1;
  constructor(...args) {
    if (args.length === 1 && args[0] instanceof vec2.Vec2) {
      this.p0 = args[0];
      this.p1 = args[0];
    } else if (args.length === 1 && 'min' in args[0] && 'max' in args[0]) {
      const boxArg = args[0];
      this.p0 = boxArg.min;
      this.p1 = boxArg.max;
    } else if (args.length === 2) {
      this.p0 = args[0];
      this.p1 = args[1];
    } else if (args.length === 4) {
      this.p0 = new vec2.Vec2(args[0], args[1]);
      this.p1 = new vec2.Vec2(args[2], args[3]);
    } else if (args.length === 0) {
      this.p0 = new vec2.Vec2();
      this.p1 = new vec2.Vec2();
    } else {
      throw new Error('Box2Abs constructor only accepts a point, box bounds, 2 vectors, 4 numbers, or no args!');
    }
  }
  toString() {
    return this.p0.toString() + ' ' + this.p1.toString();
  }
  clone() {
    return new Box2Abs(this.p0, this.p1);
  }
  extend(lp, rb) {
    rb = rb || lp;
    return new Box2Abs(this.p0.sub(lp), this.p1.add(rb));
  }
  include(p) {
    assert.assert(p != null);
    return new Box2Abs(this.p0.min(p), this.p1.max(p));
  }
  contains(p, ext = 0) {
    assert.assert(p != null);
    return p.x >= this.p0.x - ext && p.x <= this.p1.x + ext && p.y >= this.p0.y - ext && p.y <= this.p1.y + ext;
  }
  translate(d) {
    return new Box2Abs(this.p0.add(d), this.p1.add(d));
  }
  transform(f, options) {
    assert.assert(typeof f === 'function');
    return new Box2Abs(f(this.p0, options), f(this.p1, options));
  }
  sz() {
    return this.p1.sub(this.p0);
  }
  centre() {
    return vec2.Vec2.centre(this.p0, this.p1);
  }
  pos() {
    return this.p0;
  }
  hasZeroArea() {
    const size = this.sz();
    return size.x === 0 && size.y === 0;
  }
  static fromRelBox(relBox) {
    return new Box2Abs(relBox.x, relBox.y, relBox.x + relBox.width, relBox.y + relBox.height);
  }
  static union(b1, b2) {
    return new Box2Abs(vec2.Vec2.min(b1.p0, b2.p0), vec2.Vec2.max(b1.p1, b2.p1));
  }
  static segmentIntersection(a, b, c, d) {
    const dc = (a.x - c.x) * (b.y - c.y) - (a.y - c.y) * (b.x - c.x);
    const dd = (a.x - d.x) * (b.y - d.y) - (a.y - d.y) * (b.x - d.x);
    const da = (c.x - a.x) * (d.y - a.y) - (c.y - a.y) * (d.x - a.x);
    const db = (c.x - b.x) * (d.y - b.y) - (c.y - b.y) * (d.x - b.x);
    if (dc === 0 && dd === 0 && da === 0 && db === 0) {
      return Box2Abs.#isPointOnSegment(a, b, c) || Box2Abs.#isPointOnSegment(a, b, d) || Box2Abs.#isPointOnSegment(c, d, a) || Box2Abs.#isPointOnSegment(c, d, b);
    } else return dc * dd < 0 && da * db < 0;
  }
  static #isPointOnSegment(segPointA, segPointB, point) {
    const minX = Math.min(segPointA.x, segPointB.x);
    const maxX = Math.max(segPointA.x, segPointB.x);
    const minY = Math.min(segPointA.y, segPointB.y);
    const maxY = Math.max(segPointA.y, segPointB.y);
    return point.x >= minX && point.x <= maxX && point.y >= minY && point.y <= maxY;
  }
}

exports.Box2Abs = Box2Abs;
//# sourceMappingURL=box2Abs.js.map
