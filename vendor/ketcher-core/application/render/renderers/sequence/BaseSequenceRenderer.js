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

var BaseRenderer = require('../BaseRenderer.js');
var vec2 = require('../../../../domain/entities/vec2.js');

class BaseSequenceRenderer extends BaseRenderer.BaseRenderer {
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
    return new vec2.Vec2(0, 0, 0);
  }
  get selectionPoints() {
    return [this.center];
  }
}

exports.BaseSequenceRenderer = BaseSequenceRenderer;
//# sourceMappingURL=BaseSequenceRenderer.js.map
