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

var DrawingEntity = require('./DrawingEntity.js');
var vec2 = require('./vec2.js');

class RxnArrow extends DrawingEntity.DrawingEntity {
  type;
  startEndPosition;
  height;
  initiallySelected;
  renderer = undefined;
  arrowId;
  constructor(type, startEndPosition, height, initiallySelected) {
    super();
    this.type = type;
    this.startEndPosition = startEndPosition;
    this.height = height;
    this.initiallySelected = initiallySelected;
  }
  get startPosition() {
    return this.startEndPosition[0];
  }
  set startPosition(newStartPosition) {
    this.startEndPosition[0] = newStartPosition;
  }
  get endPosition() {
    return this.startEndPosition[1];
  }
  set endPosition(newEndPosition) {
    this.startEndPosition[1] = newEndPosition;
  }
  get center() {
    return new vec2.Vec2((this.startPosition.x + this.endPosition.x) / 2, (this.startPosition.y + this.endPosition.y) / 2);
  }
  setRenderer(renderer) {
    super.setBaseRenderer(renderer);
    this.renderer = renderer;
  }
  moveRelative(delta) {
    this.startPosition = this.startPosition.add(delta);
    this.endPosition = this.endPosition.add(delta);
  }
  moveAbsolute(position) {
    const delta = vec2.Vec2.diff(position, this.startPosition);
    this.moveRelative(delta);
  }
}

exports.RxnArrow = RxnArrow;
//# sourceMappingURL=CoreRxnArrow.js.map
