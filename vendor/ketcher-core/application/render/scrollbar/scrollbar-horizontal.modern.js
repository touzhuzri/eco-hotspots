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
import { clamp } from 'lodash';
import { Scrollbar } from './scrollbar.modern.js';
import { getUserFriendlyScrollOffset, getZoomedValue, getUserFriendlyViewBoxDelta } from './utils.modern.js';

class HorizontalScrollbar extends Scrollbar {
  #scrollOffset;
  constructor(render, scrollOffset) {
    super(render);
    this.#scrollOffset = scrollOffset;
  }
  hasOffset() {
    return this.#scrollOffset.hasHorizontalOffset();
  }
  getDynamicAttr() {
    const minX = this.render.viewBox.minX + clamp(getUserFriendlyScrollOffset(this.#scrollOffset.left), getZoomedValue(this.MARGIN, this.render.options), this.render.viewBox.width - getZoomedValue(this.MIN_LENGTH + this.MARGIN, this.render.options));
    const minY = this.render.viewBox.minY + this.render.viewBox.height - getZoomedValue(this.DIST_TO_EDGE, this.render.options);
    const maxX = this.render.viewBox.minX + this.render.viewBox.width - clamp(getUserFriendlyScrollOffset(this.#scrollOffset.right), getZoomedValue(this.MARGIN, this.render.options), this.render.viewBox.width);
    const length = Math.max(maxX - minX, getZoomedValue(this.MIN_LENGTH, this.render.options));
    return {
      x: minX,
      y: minY,
      width: length,
      height: getZoomedValue(this.WIDTH, this.render.options),
      r: getZoomedValue(this.RADIUS, this.render.options)
    };
  }
  onDragMove(dx, _dy, _x, _y, _event) {
    if (!this.viewBoxBeforeDrag) {
      return;
    }
    this.render.setViewBox({
      ...this.viewBoxBeforeDrag,
      minX: this.viewBoxBeforeDrag.minX + getUserFriendlyViewBoxDelta(dx)
    });
  }
}

export { HorizontalScrollbar };
//# sourceMappingURL=scrollbar-horizontal.modern.js.map
