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

var toFixed = require('../../utilities/toFixed.js');
require('../../utilities/runAsyncAction.js');
require('../../utilities/KetcherLogger.js');
require('../../utilities/keynorm.js');
require('react-device-detect');
require('../../utilities/clipboardUtils.js');
var assert = require('../../utilities/assert.js');

function toNumber(value) {
  return typeof value === 'number' ? value : Number.parseFloat(value);
}
class Vec2 {
  static ZERO = new Vec2(0, 0);
  static UNIT = new Vec2(1, 1);
  x;
  y;
  z;
  constructor(...args) {
    if (args.length === 0) {
      this.x = 0;
      this.y = 0;
      this.z = 0;
    } else if (arguments.length === 1) {
      const point = args[0];
      this.x = toNumber(point.x || 0);
      this.y = toNumber(point.y || 0);
      this.z = toNumber(point.z || 0);
    } else if (arguments.length === 2) {
      this.x = toNumber(args[0] || 0);
      this.y = toNumber(args[1] || 0);
      this.z = 0;
    } else if (arguments.length === 3) {
      this.x = toNumber(args[0]);
      this.y = toNumber(args[1]);
      this.z = toNumber(args[2]);
    } else {
      throw new Error('Vec2(): invalid arguments');
    }
  }
  static dist(a, b) {
    return Vec2.diff(a, b).length();
  }
  static max(v1, v2) {
    return new Vec2(Math.max(v1.x, v2.x), Math.max(v1.y, v2.y), Math.max(v1.z, v2.z));
  }
  static min(v1, v2) {
    return new Vec2(Math.min(v1.x, v2.x), Math.min(v1.y, v2.y), Math.min(v1.z, v2.z));
  }
  static sum(v1, v2) {
    return new Vec2(v1.x + v2.x, v1.y + v2.y, v1.z + v2.z);
  }
  static dot(v1, v2) {
    return v1.x * v2.x + v1.y * v2.y;
  }
  static cross(v1, v2) {
    return v1.x * v2.y - v1.y * v2.x;
  }
  static angle(v1, v2) {
    return Math.atan2(Vec2.cross(v1, v2), Vec2.dot(v1, v2));
  }
  static diff(v1, v2) {
    return new Vec2(v1.x - v2.x, v1.y - v2.y, v1.z - v2.z);
  }
  static lc(...args) {
    let v = new Vec2();
    for (let i = 0; i < arguments.length / 2; ++i) {
      v = v.addScaled(args[2 * i], args[2 * i + 1]);
    }
    return v;
  }
  static lc2(v1, f1, v2, f2) {
    return new Vec2(v1.x * f1 + v2.x * f2, v1.y * f1 + v2.y * f2, v1.z * f1 + v2.z * f2);
  }
  static centre(v1, v2) {
    return Vec2.lc2(v1, 0.5, v2, 0.5);
  }
  static getLinePoint(lineStart, lineEnd, length) {
    const difference = lineStart.sub(lineEnd);
    const distance = difference.length();
    const ratio = length / distance;
    return new Vec2(lineStart.x + difference.x * ratio, lineStart.y + difference.y * ratio);
  }
  static crossProduct(v1, v2) {
    return v1.x * v2.y - v1.y * v2.x;
  }
  length() {
    return Math.hypot(this.x, this.y);
  }
  equals(v) {
    return this.x === v.x && this.y === v.y && this.z === v.z;
  }
  add(v) {
    return new Vec2(this.x + v.x, this.y + v.y, this.z + v.z);
  }
  add_(v) {
    this.x += v.x;
    this.y += v.y;
    this.z += v.z;
  }
  get_xy0() {
    return new Vec2(this.x, this.y);
  }
  sub(v) {
    return new Vec2(this.x - v.x, this.y - v.y, this.z - v.z);
  }
  scaled(sInitial) {
    const s = Number.isFinite(sInitial) ? sInitial : 1;
    return new Vec2(this.x * s, this.y * s, this.z * s);
  }
  negated() {
    return new Vec2(-this.x, -this.y, -this.z);
  }
  yComplement(y1) {
    y1 = y1 || 0;
    return new Vec2(this.x, y1 - this.y, this.z);
  }
  addScaled(v, f) {
    return new Vec2(this.x + v.x * f, this.y + v.y * f, this.z + v.z * f);
  }
  normalized() {
    return this.scaled(1 / this.length());
  }
  normalize() {
    const l = this.length();
    if (l < 0.000001) return false;
    this.x /= l;
    this.y /= l;
    return true;
  }
  turnLeft() {
    return new Vec2(-this.y, this.x, this.z);
  }
  coordStr() {
    return this.x.toString() + ' , ' + this.y.toString();
  }
  toString() {
    return '(' + this.x.toFixed(2) + ',' + this.y.toFixed(2) + ')';
  }
  max(v) {
    assert.assert(v != null);
    return Vec2.max(this, v);
  }
  min(v) {
    return Vec2.min(this, v);
  }
  ceil() {
    return new Vec2(Math.ceil(this.x), Math.ceil(this.y), Math.ceil(this.z));
  }
  floor() {
    return new Vec2(Math.floor(this.x), Math.floor(this.y), Math.floor(this.z));
  }
  rotate(angle) {
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    return this.rotateSC(sin, cos);
  }
  rotateSC(sin, cos) {
    assert.assert(sin === 0 || !!sin);
    assert.assert(cos === 0 || !!cos);
    return new Vec2(this.x * cos - this.y * sin, this.x * sin + this.y * cos, this.z);
  }
  rotateAroundOrigin(angleInDegrees, origin) {
    const angleInRadians = angleInDegrees * Math.PI / 180;
    const offsetX = this.x - origin.x;
    const offsetY = this.y - origin.y;
    const rotatedX = Math.cos(angleInRadians) * offsetX - Math.sin(angleInRadians) * offsetY;
    const rotatedY = Math.sin(angleInRadians) * offsetX + Math.cos(angleInRadians) * offsetY;
    const x = rotatedX + origin.x;
    const y = rotatedY + origin.y;
    return new Vec2(Number(toFixed.toFixed(x)), Number(toFixed.toFixed(y)), this.z || 0);
  }
  isInsidePolygon(points) {
    const {
      x,
      y
    } = this;
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const xi = points[i].x || 0;
      const yi = points[i].y || 0;
      const xj = points[j].x || 0;
      const yj = points[j].y || 0;
      const intersect = yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }
  calculateDistanceToLine(line) {
    const lineVec = Vec2.diff(line[1], line[0]);
    const pointVec = Vec2.diff(this, line[0]);
    const lineLength = Vec2.dist(line[0], line[1]);
    const lineUnitVec = lineVec.normalized();
    const projectionLength = Vec2.dot(lineUnitVec, pointVec);
    const clampedProjectionLength = Math.max(0, Math.min(lineLength, projectionLength));
    const closestPoint = Vec2.sum(line[0], lineUnitVec.scaled(clampedProjectionLength));
    return Vec2.dist(closestPoint, this);
  }
  oxAngle() {
    return Math.atan2(this.y, this.x);
  }
  static radiansToDegrees(radians) {
    return radians * (180 / Math.PI);
  }
  static degrees_to_radians(degrees) {
    return degrees * Math.PI / 180;
  }
  static oxAngleForVector(v1, v2) {
    return Math.atan2(v2.y - v1.y, v2.x - v1.x);
  }
  static findSecondPoint(startPoint, lineLength, lineAngleRadians) {
    const cos = Math.cos(lineAngleRadians);
    const sin = Math.sin(lineAngleRadians);
    const deltaX = lineLength * cos;
    const deltaY = lineLength * sin;
    const endPoint = {
      x: startPoint.x + deltaX,
      y: startPoint.y + deltaY
    };
    return endPoint;
  }
}

exports.Vec2 = Vec2;
//# sourceMappingURL=vec2.js.map
