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

var _ = require('lodash');
var scrollbar = require('./scrollbar.js');
var utils = require('./utils.js');

class HorizontalScrollbar extends scrollbar.Scrollbar {
  #scrollOffset;
  constructor(render, scrollOffset) {
    super(render);
    this.#scrollOffset = scrollOffset;
  }
  hasOffset() {
    return this.#scrollOffset.hasHorizontalOffset();
  }
  getDynamicAttr() {
    const minX = this.render.viewBox.minX + _.clamp(utils.getUserFriendlyScrollOffset(this.#scrollOffset.left), utils.getZoomedValue(this.MARGIN, this.render.options), this.render.viewBox.width - utils.getZoomedValue(this.MIN_LENGTH + this.MARGIN, this.render.options));
    const minY = this.render.viewBox.minY + this.render.viewBox.height - utils.getZoomedValue(this.DIST_TO_EDGE, this.render.options);
    const maxX = this.render.viewBox.minX + this.render.viewBox.width - _.clamp(utils.getUserFriendlyScrollOffset(this.#scrollOffset.right), utils.getZoomedValue(this.MARGIN, this.render.options), this.render.viewBox.width);
    const length = Math.max(maxX - minX, utils.getZoomedValue(this.MIN_LENGTH, this.render.options));
    return {
      x: minX,
      y: minY,
      width: length,
      height: utils.getZoomedValue(this.WIDTH, this.render.options),
      r: utils.getZoomedValue(this.RADIUS, this.render.options)
    };
  }
  onDragMove(dx, _dy, _x, _y, _event) {
    if (!this.viewBoxBeforeDrag) {
      return;
    }
    this.render.setViewBox({
      ...this.viewBoxBeforeDrag,
      minX: this.viewBoxBeforeDrag.minX + utils.getUserFriendlyViewBoxDelta(dx)
    });
  }
}

exports.HorizontalScrollbar = HorizontalScrollbar;
//# sourceMappingURL=scrollbar-horizontal.js.map
