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

var rxnArrow = require('../../../../domain/entities/rxnArrow.js');
var vec2 = require('../../../../domain/entities/vec2.js');
var scale = require('../../../../domain/helpers/scale.js');
require('../../../../domain/constants/generics.js');
require('../../../../domain/helpers/attachmentPointCalculations.js');
var toFixed = require('../../../../utilities/toFixed.js');
require('../../../../utilities/runAsyncAction.js');
require('../../../../utilities/KetcherLogger.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');
var assert = require('../../../../utilities/assert.js');
var OperationType = require('../OperationType.js');
var BaseOperation = require('../BaseOperation.js');

const ARROW_MAX_SNAPPING_ANGLE = Math.PI / 36;
class RxnArrowResize extends BaseOperation.BaseOperation {
  data;
  isSnappingEnabled;
  constructor(id, d, current, anchor, noinvalidate, isSnappingEnabled) {
    super(OperationType.OperationType.RXN_ARROW_RESIZE);
    this.data = {
      id,
      d,
      current,
      anchor,
      noinvalidate
    };
    this.isSnappingEnabled = isSnappingEnabled;
  }
  execute(restruct) {
    const struct = restruct.molecule;
    const id = this.data.id;
    let d = this.data.d;
    const current = this.data.current;
    const item = struct.rxnArrows.get(id);
    const reItem = restruct.rxnArrows.get(id);
    assert.assert(item != null && reItem != null);
    const anchor = this.data.anchor;
    if (anchor) {
      const previousPos0 = item.pos[0].get_xy0();
      const previousPos1 = item.pos[1].get_xy0();
      let middlePoint;
      if (rxnArrow.RxnArrow.isElliptical(item)) {
        [,, middlePoint] = reItem.getReferencePoints();
      }
      if (
      toFixed.toFixed(anchor.x) === toFixed.toFixed(item.pos[1].x) && toFixed.toFixed(anchor.y) === toFixed.toFixed(item.pos[1].y)) {
        if (this.isSnappingEnabled) {
          const currentArrowVector = current.sub(item.pos[0]);
          const snappedArrowVector = getSnappedArrowVector(currentArrowVector);
          const snappedCurrent = item.pos[0].add(snappedArrowVector);
          current.x = snappedCurrent.x;
          current.y = snappedCurrent.y;
        }
        item.pos[1].x = anchor.x = current.x;
        current.x = previousPos1.x;
        item.pos[1].y = anchor.y = current.y;
        current.y = previousPos1.y;
      }
      if (
      toFixed.toFixed(anchor.x) === toFixed.toFixed(item.pos[0].x) && toFixed.toFixed(anchor.y) === toFixed.toFixed(item.pos[0].y)) {
        if (this.isSnappingEnabled) {
          const currentArrowVector = current.sub(item.pos[1]);
          const snappedArrowVector = getSnappedArrowVector(currentArrowVector);
          const snappedCurrent = item.pos[1].add(snappedArrowVector);
          current.x = snappedCurrent.x;
          current.y = snappedCurrent.y;
        }
        item.pos[0].x = anchor.x = current.x;
        current.x = previousPos0.x;
        item.pos[0].y = anchor.y = current.y;
        current.y = previousPos0.y;
      }
      if (middlePoint && toFixed.toFixed(anchor.x) === toFixed.toFixed(middlePoint.x) && toFixed.toFixed(anchor.y) === toFixed.toFixed(middlePoint.y)) {
        const {
          angle
        } = reItem.getArrowParams(item.pos[0].x, item.pos[0].y, item.pos[1].x, item.pos[1].y);
        const angleInRadians = angle * Math.PI / 180;
        const cosAngle = Math.cos(angleInRadians);
        const sinAngle = Math.sin(angleInRadians);
        const diffX = current.x - anchor.x;
        const diffY = current.y - anchor.y;
        const diff = diffY * cosAngle - diffX * sinAngle;
        if (item.height !== undefined) {
          item.height -= diff;
        }
        const [,, newMiddlePoint] = reItem.getReferencePoints();
        anchor.y = newMiddlePoint.y;
        anchor.x = newMiddlePoint.x;
      }
    } else {
      if (this.isSnappingEnabled) {
        d = getSnappedArrowVector(d);
      }
      item.pos[1].add_(d);
    }
    reItem.visel.translate(scale.Scale.modelToCanvas(d, restruct.render.options));
    this.data.d = d.negated();
    if (!this.data.noinvalidate) {
      BaseOperation.BaseOperation.invalidateItem(restruct, 'rxnArrows', id, 1);
    }
  }
  invert() {
    return new RxnArrowResize(this.data.id, this.data.d, this.data.current, this.data.anchor, this.data.noinvalidate, this.isSnappingEnabled);
  }
  isDummy() {
    const {
      d
    } = this.data;
    return d.x === 0 && d.y === 0;
  }
}
function getSnappedArrowVector(arrow) {
  const AXIS = {
    POSITIVE_X: 0,
    POSITIVE_Y: Math.PI / 2,
    NEGATIVE_X: [Math.PI, -Math.PI],
    NEGATIVE_Y: -Math.PI / 2
  };
  const oxAngle = arrow.oxAngle();
  const arrowLength = arrow.length();
  const isSnappingToPositiveXAxis = Math.abs(oxAngle - AXIS.POSITIVE_X) <= ARROW_MAX_SNAPPING_ANGLE;
  if (isSnappingToPositiveXAxis) {
    return new vec2.Vec2(arrowLength, 0);
  }
  const isSnappingToPositiveYAxis = Math.abs(oxAngle - AXIS.POSITIVE_Y) <= ARROW_MAX_SNAPPING_ANGLE;
  if (isSnappingToPositiveYAxis) {
    return new vec2.Vec2(0, arrowLength);
  }
  const isSnappingToNegativeXAxis = Math.abs(oxAngle - AXIS.NEGATIVE_X[0]) <= ARROW_MAX_SNAPPING_ANGLE || Math.abs(oxAngle - AXIS.NEGATIVE_X[1]) <= ARROW_MAX_SNAPPING_ANGLE;
  if (isSnappingToNegativeXAxis) {
    return new vec2.Vec2(-arrowLength, 0);
  }
  const isSnappingToNegativeYAxis = Math.abs(oxAngle - AXIS.NEGATIVE_Y) <= ARROW_MAX_SNAPPING_ANGLE;
  if (isSnappingToNegativeYAxis) {
    return new vec2.Vec2(0, -arrowLength);
  }
  return arrow;
}

exports.ARROW_MAX_SNAPPING_ANGLE = ARROW_MAX_SNAPPING_ANGLE;
exports.RxnArrowResize = RxnArrowResize;
exports.getSnappedArrowVector = getSnappedArrowVector;
//# sourceMappingURL=RxnArrowResize.js.map
