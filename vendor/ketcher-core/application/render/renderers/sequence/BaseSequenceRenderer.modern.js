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
import { BaseRenderer } from '../BaseRenderer.modern.js';
import { Vec2 } from '../../../../domain/entities/vec2.modern.js';

class BaseSequenceRenderer extends BaseRenderer {
  appendHover(_hoverArea) {
    return undefined;
  }
  appendHoverAreaElement() {
  }
  drawSelection() {
  }
  moveSelection() {
  }
  removeHover() {
  }
  show(_theme) {
  }
  get center() {
    return new Vec2(0, 0, 0);
  }
  get selectionPoints() {
    return [this.center];
  }
}

export { BaseSequenceRenderer };
//# sourceMappingURL=BaseSequenceRenderer.modern.js.map
