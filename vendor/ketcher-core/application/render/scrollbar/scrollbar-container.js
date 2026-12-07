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

var scrollOffset = require('./scroll-offset.js');
var scrollbarVertical = require('./scrollbar-vertical.js');
var scrollbarHorizontal = require('./scrollbar-horizontal.js');

class ScrollbarContainer {
  #scrollOffset;
  #verticalBar;
  #horizontalBar;
  constructor(render) {
    this.#scrollOffset = new scrollOffset.ScrollOffset(render);
    this.#verticalBar = new scrollbarVertical.VerticalScrollbar(render, this.#scrollOffset);
    this.#horizontalBar = new scrollbarHorizontal.HorizontalScrollbar(render, this.#scrollOffset);
  }
  destroy() {
    this.#verticalBar.destroy();
    this.#horizontalBar.destroy();
  }
  update() {
    this.#scrollOffset.update();
    this.#verticalBar.update();
    this.#horizontalBar.update();
  }
}

exports.ScrollbarContainer = ScrollbarContainer;
//# sourceMappingURL=scrollbar-container.js.map
