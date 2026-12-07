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

var BaseMicromoleculeEntity = require('./BaseMicromoleculeEntity.js');
var vec2 = require('./vec2.js');
var helpers = require('../serializers/ket/helpers.js');
require('../constants/elements.js');
require('../constants/element.types.js');
require('../constants/generics.js');
var image = require('../constants/image.js');
require('../constants/chains.js');
require('../constants/monomers.js');

class Image extends BaseMicromoleculeEntity.BaseMicromoleculeEntity {
  bitmap;
  _center;
  halfSize;
  constructor(bitmap, _center, halfSize) {
    super();
    this.bitmap = bitmap;
    this._center = _center;
    this.halfSize = halfSize;
  }
  getTopLeftPosition() {
    return this._center.sub(this.halfSize);
  }
  getTopRightPosition() {
    return new vec2.Vec2(this._center.x + this.halfSize.x, this._center.y - this.halfSize.y);
  }
  getBottomRightPosition() {
    return this._center.add(this.halfSize);
  }
  getBottomLeftPosition() {
    return new vec2.Vec2(this._center.x - this.halfSize.x, this._center.y + this.halfSize.y);
  }
  getCornerPositions() {
    return [this.getTopLeftPosition(), this.getTopRightPosition(), this.getBottomRightPosition(), this.getBottomLeftPosition()];
  }
  getReferencePositions() {
    const [topLeftPosition, topRightPosition, bottomRightPosition, bottomLeftPosition] = this.getCornerPositions();
    return {
      topLeftPosition,
      topMiddlePosition: vec2.Vec2.centre(topLeftPosition, topRightPosition),
      topRightPosition,
      rightMiddlePosition: vec2.Vec2.centre(topRightPosition, bottomRightPosition),
      bottomRightPosition,
      bottomMiddlePosition: vec2.Vec2.centre(bottomLeftPosition, bottomRightPosition),
      bottomLeftPosition,
      leftMiddlePosition: vec2.Vec2.centre(topLeftPosition, bottomLeftPosition)
    };
  }
  clone() {
    return new Image(this.bitmap, new vec2.Vec2(this._center), new vec2.Vec2(this.halfSize));
  }
  addPositionOffset(offset) {
    this._center = this._center.add(offset);
  }
  resize(topLeftPosition, bottomRightPosition) {
    this._center = vec2.Vec2.centre(topLeftPosition, bottomRightPosition);
    const halfSize = vec2.Vec2.diff(bottomRightPosition, topLeftPosition).scaled(0.5);
    this.halfSize = new vec2.Vec2(Math.abs(halfSize.x), Math.abs(halfSize.y));
  }
  rescaleSize(scale) {
    this.halfSize = this.halfSize.scaled(scale);
  }
  center() {
    return this._center;
  }
  toKetNode() {
    const topLeftCorner = this.getTopLeftPosition();
    const base64Data = this.bitmap.replace(/^.*;base64,/, '');
    const format = /^data:(image\/.*);base64,/.exec(this.bitmap)?.[1];
    return {
      type: image.IMAGE_SERIALIZE_KEY,
      center: helpers.getNodeWithInvertedYCoord(this._center),
      format,
      boundingBox: {
        ...helpers.getNodeWithInvertedYCoord(topLeftCorner),
        width: this.halfSize.x * 2,
        height: this.halfSize.y * 2
      },
      data: base64Data,
      selected: this.getInitiallySelected()
    };
  }
  static fromKetNode(ketFileNode) {
    const {
      width,
      height,
      ...point
    } = helpers.getNodeWithInvertedYCoord(ketFileNode.boundingBox);
    const halfSize = new vec2.Vec2(width / 2, height / 2);
    const topLeftCorner = new vec2.Vec2(point);
    const center = topLeftCorner.add(halfSize);
    const imageSrc = `data:${ketFileNode.format};base64,${ketFileNode.data}`;
    const image = new Image(imageSrc, center, halfSize);
    image.setInitiallySelected(ketFileNode.selected);
    return image;
  }
}

exports.Image = Image;
//# sourceMappingURL=image.js.map
