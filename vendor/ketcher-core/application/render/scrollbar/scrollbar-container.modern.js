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
import { ScrollOffset } from './scroll-offset.modern.js';
import { VerticalScrollbar } from './scrollbar-vertical.modern.js';
import { HorizontalScrollbar } from './scrollbar-horizontal.modern.js';

class ScrollbarContainer {
  #scrollOffset;
  #verticalBar;
  #horizontalBar;
  constructor(render) {
    this.#scrollOffset = new ScrollOffset(render);
    this.#verticalBar = new VerticalScrollbar(render, this.#scrollOffset);
    this.#horizontalBar = new HorizontalScrollbar(render, this.#scrollOffset);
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

export { ScrollbarContainer };
//# sourceMappingURL=scrollbar-container.modern.js.map
