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

class VerticalScrollbar extends scrollbar.Scrollbar {
  #scrollOffset;
  constructor(render, scrollOffset) {
    super(render);
    this.#scrollOffset = scrollOffset;
  }
  hasOffset() {
    return this.#scrollOffset.hasVerticalOffset();
  }
  getDynamicAttr() {
    const minX = this.render.viewBox.minX + this.render.viewBox.width - utils.getZoomedValue(this.DIST_TO_EDGE, this.render.options);
    const minY = this.render.viewBox.minY + _.clamp(utils.getUserFriendlyScrollOffset(this.#scrollOffset.up), utils.getZoomedValue(this.MARGIN, this.render.options), this.render.viewBox.height - utils.getZoomedValue(this.MIN_LENGTH + this.MARGIN, this.render.options));
    const maxY = this.render.viewBox.minY + this.render.viewBox.height - _.clamp(utils.getUserFriendlyScrollOffset(this.#scrollOffset.down), utils.getZoomedValue(this.MARGIN, this.render.options), this.render.viewBox.height);
    const length = Math.max(maxY - minY, utils.getZoomedValue(this.MIN_LENGTH, this.render.options));
    return {
      x: minX,
      y: minY,
      width: utils.getZoomedValue(this.WIDTH, this.render.options),
      height: length,
      r: utils.getZoomedValue(this.RADIUS, this.render.options)
    };
  }
  onDragMove(_dx, dy, _x, _y, _event) {
    if (!this.viewBoxBeforeDrag) {
      return;
    }
    this.render.setViewBox({
      ...this.viewBoxBeforeDrag,
      minY: this.viewBoxBeforeDrag.minY + utils.getUserFriendlyViewBoxDelta(dy)
    });
  }
}

exports.VerticalScrollbar = VerticalScrollbar;
//# sourceMappingURL=scrollbar-vertical.js.map
