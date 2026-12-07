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

class Scrollbar {
  bar = null;
  render;
  viewBoxBeforeDrag = null;
  MIN_LENGTH = 40;
  RADIUS = 2;
  MARGIN = 5;
  WIDTH = 4;
  DIST_TO_EDGE = 5;
  COLOR = '#b2bbc3';
  constructor(render) {
    this.render = render;
  }
  destroy() {
    this.hide();
  }
  update() {
    this.bar = this.hasOffset() ? this.redraw() : this.hide();
  }
  redraw() {
    return this.bar ? this.updateAttr() : this.draw();
  }
  updateAttr() {
    if (!this.bar) throw new Error('Unexpected state no bar');
    const attr = this.getDynamicAttr();
    return this.bar.attr(attr);
  }
  hide() {
    this.bar?.undrag();
    this.bar?.remove();
    return null;
  }
  draw() {
    const {
      x,
      y,
      width,
      height,
      r
    } = this.getDynamicAttr();
    const bar = this.render.paper.rect(x, y, width, height, r).attr({
      stroke: this.COLOR,
      fill: this.COLOR
    });
    bar.drag(this.onDragMove, this.onDragStart, this.onDragEnd, this, this, this);
    return bar;
  }
  onDragStart(_x, _y, event) {
    this.viewBoxBeforeDrag = {
      ...this.render.viewBox
    };
    event.stopPropagation();
  }
  onDragEnd(event) {
    event.stopPropagation();
  }
}

exports.Scrollbar = Scrollbar;
//# sourceMappingURL=scrollbar.js.map
