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

var DrawingEntity = require('./DrawingEntity.js');
var multitailArrow = require('./multitailArrow.js');
var fixedPrecision = require('./fixedPrecision.js');
var vec2 = require('./vec2.js');

class MultitailArrow extends DrawingEntity.DrawingEntity {
  spineTopX;
  spineTopY;
  height;
  headOffsetX;
  headOffsetY;
  tailLength;
  tailsYOffset;
  renderer = undefined;
  arrowId;
  constructor(spineTopX, spineTopY, height, headOffsetX, headOffsetY, tailLength, tailsYOffset) {
    super();
    this.spineTopX = spineTopX;
    this.spineTopY = spineTopY;
    this.height = height;
    this.headOffsetX = headOffsetX;
    this.headOffsetY = headOffsetY;
    this.tailLength = tailLength;
    this.tailsYOffset = tailsYOffset;
  }
  get center() {
    return vec2.Vec2.centre(new vec2.Vec2(this.spineTopX.sub(this.tailLength).getFloatingPrecision(), this.spineTopY.getFloatingPrecision()), new vec2.Vec2(this.spineTopX.add(this.headOffsetX).getFloatingPrecision(), this.spineTopY.add(this.height).getFloatingPrecision()));
  }
  setRenderer(renderer) {
    super.setBaseRenderer(renderer);
    this.renderer = renderer;
  }
  moveRelative(delta) {
    this.spineTopX = this.spineTopX.add(fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(delta.x));
    this.spineTopY = this.spineTopY.add(fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(delta.y));
  }
  moveAbsolute(position) {
    const delta = vec2.Vec2.diff(position, new vec2.Vec2(this.spineTopX.value, this.spineTopY.value));
    this.moveRelative(delta);
  }
  static fromKet(multitailArrowKetNode) {
    const {
      spineTopX,
      spineTopY,
      height,
      headOffsetX,
      headOffsetY,
      tailsLength,
      tailsYOffset
    } = multitailArrow.MultitailArrow.getConstructorParamsFromKetNode(multitailArrowKetNode);
    return new MultitailArrow(spineTopX, spineTopY, height, headOffsetX, headOffsetY, tailsLength, tailsYOffset);
  }
  toKetNode() {
    return multitailArrow.MultitailArrow.getParametersForKetNode(this.spineTopX, this.spineTopY, this.headOffsetX, this.headOffsetY, this.tailLength, this.tailsYOffset, this.height, this.center, false);
  }
  getReferencePositions() {
    return multitailArrow.MultitailArrow.getReferencePositions(this.spineTopX, this.spineTopY, this.height, this.headOffsetX, this.headOffsetY, this.tailLength, this.tailsYOffset);
  }
}

exports.MultitailArrow = MultitailArrow;
//# sourceMappingURL=CoreMultitailArrow.js.map
