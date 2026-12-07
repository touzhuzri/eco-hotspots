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
import { MultitailArrow as MultitailArrow$1 } from './multitailArrow.modern.js';
import { FixedPrecisionCoordinates } from './fixedPrecision.modern.js';
import { Vec2 } from './vec2.modern.js';

class MultitailArrow extends DrawingEntity {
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
    return Vec2.centre(new Vec2(this.spineTopX.sub(this.tailLength).getFloatingPrecision(), this.spineTopY.getFloatingPrecision()), new Vec2(this.spineTopX.add(this.headOffsetX).getFloatingPrecision(), this.spineTopY.add(this.height).getFloatingPrecision()));
  }
  setRenderer(renderer) {
    super.setBaseRenderer(renderer);
    this.renderer = renderer;
  }
  moveRelative(delta) {
    this.spineTopX = this.spineTopX.add(FixedPrecisionCoordinates.fromFloatingPrecision(delta.x));
    this.spineTopY = this.spineTopY.add(FixedPrecisionCoordinates.fromFloatingPrecision(delta.y));
  }
  moveAbsolute(position) {
    const delta = Vec2.diff(position, new Vec2(this.spineTopX.value, this.spineTopY.value));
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
    } = MultitailArrow$1.getConstructorParamsFromKetNode(multitailArrowKetNode);
    return new MultitailArrow(spineTopX, spineTopY, height, headOffsetX, headOffsetY, tailsLength, tailsYOffset);
  }
  toKetNode() {
    return MultitailArrow$1.getParametersForKetNode(this.spineTopX, this.spineTopY, this.headOffsetX, this.headOffsetY, this.tailLength, this.tailsYOffset, this.height, this.center, false);
  }
  getReferencePositions() {
    return MultitailArrow$1.getReferencePositions(this.spineTopX, this.spineTopY, this.height, this.headOffsetX, this.headOffsetY, this.tailLength, this.tailsYOffset);
  }
}

export { MultitailArrow };
//# sourceMappingURL=CoreMultitailArrow.modern.js.map
