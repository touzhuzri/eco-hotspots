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

var box2Abs = require('../../../domain/entities/box2Abs.js');
var vec2 = require('../../../domain/entities/vec2.js');
var scale = require('../../../domain/helpers/scale.js');
require('../../../domain/constants/generics.js');
require('../../../domain/helpers/attachmentPointCalculations.js');

class ScrollOffset {
  #render;
  up = 0;
  down = 0;
  left = 0;
  right = 0;
  constructor(render) {
    this.#render = render;
  }
  getAbsViewBox() {
    const viewBox = this.#render.viewBox;
    const viewBoxMinXY = new vec2.Vec2(viewBox.minX, viewBox.minY);
    const viewBoxMaxXY = new vec2.Vec2(viewBox.minX + viewBox.width, viewBox.minY + viewBox.height);
    return new box2Abs.Box2Abs(viewBoxMinXY, viewBoxMaxXY);
  }
  getAbsBoundingBox() {
    const protoBoundingBox = this.#render.ctab.getVBoxObj();
    const boundingBoxMinXY = scale.Scale.modelToCanvas(protoBoundingBox.p0, this.#render.options);
    const boundingBoxMaxXY = scale.Scale.modelToCanvas(protoBoundingBox.p1, this.#render.options);
    return new box2Abs.Box2Abs(boundingBoxMinXY, boundingBoxMaxXY);
  }
  #calculateOffset() {
    const absBoundingBox = this.getAbsBoundingBox();
    if (absBoundingBox.hasZeroArea()) {
      this.up = 0;
      this.down = 0;
      this.left = 0;
      this.right = 0;
    } else {
      const absViewBox = this.getAbsViewBox();
      this.up = absViewBox.p0.y - absBoundingBox.p0.y;
      this.down = absBoundingBox.p1.y - absViewBox.p1.y;
      this.left = absViewBox.p0.x - absBoundingBox.p0.x;
      this.right = absBoundingBox.p1.x - absViewBox.p1.x;
    }
  }
  update() {
    this.#calculateOffset();
  }
  hasVerticalOffset() {
    return this.up > 0 || this.down > 0;
  }
  hasHorizontalOffset() {
    return this.left > 0 || this.right > 0;
  }
}

exports.ScrollOffset = ScrollOffset;
//# sourceMappingURL=scroll-offset.js.map
