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

var BaseOperation = require('../BaseOperation.js');
var vec2 = require('../../../../domain/entities/vec2.js');
var OperationType = require('../OperationType.js');

const moveLeftPositions = ['topLeftPosition', 'leftMiddlePosition', 'bottomLeftPosition'];
const moveRightPositions = ['topRightPosition', 'rightMiddlePosition', 'bottomRightPosition'];
const moveTopPositions = ['topLeftPosition', 'topMiddlePosition', 'topRightPosition'];
const moveBottomPositions = ['bottomLeftPosition', 'bottomMiddlePosition', 'bottomRightPosition'];
class ImageResize extends BaseOperation.BaseOperation {
  id;
  position;
  referencePositionName;
  previousPosition = null;
  constructor(id, position, referencePositionName) {
    super(OperationType.OperationType.IMAGE_RESIZE);
    this.id = id;
    this.position = position;
    this.referencePositionName = referencePositionName;
  }
  execute(reStruct) {
    const item = reStruct.molecule.images.get(this.id);
    const renderItem = reStruct.images.get(this.id);
    if (!item || !renderItem) {
      return;
    }
    const referencePositions = item.getReferencePositions();
    this.previousPosition = referencePositions[this.referencePositionName];
    const diff = vec2.Vec2.diff(this.position, this.previousPosition);
    const topLeftPosition = new vec2.Vec2(referencePositions.topLeftPosition);
    const bottomRightPosition = new vec2.Vec2(referencePositions.bottomRightPosition);
    if (moveTopPositions.includes(this.referencePositionName)) {
      topLeftPosition.add_(new vec2.Vec2(0, diff.y));
    } else if (moveBottomPositions.includes(this.referencePositionName)) {
      bottomRightPosition.add_(new vec2.Vec2(0, diff.y));
    }
    if (moveLeftPositions.includes(this.referencePositionName)) {
      topLeftPosition.add_(new vec2.Vec2(diff.x, 0));
    } else if (moveRightPositions.includes(this.referencePositionName)) {
      bottomRightPosition.add_(new vec2.Vec2(diff.x, 0));
    }
    item.resize(topLeftPosition, bottomRightPosition);
    const next = renderItem.visel.paths[0].next;
    reStruct.clearVisel(renderItem.visel);
    renderItem.show(reStruct, reStruct.render.options, next);
  }
  invert() {
    if (!this.previousPosition) {
      throw new Error('ImageResize: cannot invert an operation that has not been executed yet');
    }
    return new ImageResize(this.id, this.previousPosition, this.referencePositionName);
  }
  isDummy(restruct) {
    if (!restruct) return false;
    const item = restruct.molecule.images.get(this.id);
    if (!item) return false;
    const currentPosition = item.getReferencePositions()[this.referencePositionName];
    return this.position.x === currentPosition.x && this.position.y === currentPosition.y;
  }
}

exports.ImageResize = ImageResize;
//# sourceMappingURL=imageResize.js.map
