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
import { BaseMicromoleculeEntity } from './BaseMicromoleculeEntity.modern.js';
import { Vec2 } from './vec2.modern.js';
import { getNodeWithInvertedYCoord } from '../serializers/ket/helpers.modern.js';
import '../constants/elements.modern.js';
import '../constants/element.types.modern.js';
import '../constants/generics.modern.js';
import { IMAGE_SERIALIZE_KEY } from '../constants/image.modern.js';
import '../constants/chains.modern.js';
import '../constants/monomers.modern.js';

class Image extends BaseMicromoleculeEntity {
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
    return new Vec2(this._center.x + this.halfSize.x, this._center.y - this.halfSize.y);
  }
  getBottomRightPosition() {
    return this._center.add(this.halfSize);
  }
  getBottomLeftPosition() {
    return new Vec2(this._center.x - this.halfSize.x, this._center.y + this.halfSize.y);
  }
  getCornerPositions() {
    return [this.getTopLeftPosition(), this.getTopRightPosition(), this.getBottomRightPosition(), this.getBottomLeftPosition()];
  }
  getReferencePositions() {
    const [topLeftPosition, topRightPosition, bottomRightPosition, bottomLeftPosition] = this.getCornerPositions();
    return {
      topLeftPosition,
      topMiddlePosition: Vec2.centre(topLeftPosition, topRightPosition),
      topRightPosition,
      rightMiddlePosition: Vec2.centre(topRightPosition, bottomRightPosition),
      bottomRightPosition,
      bottomMiddlePosition: Vec2.centre(bottomLeftPosition, bottomRightPosition),
      bottomLeftPosition,
      leftMiddlePosition: Vec2.centre(topLeftPosition, bottomLeftPosition)
    };
  }
  clone() {
    return new Image(this.bitmap, new Vec2(this._center), new Vec2(this.halfSize));
  }
  addPositionOffset(offset) {
    this._center = this._center.add(offset);
  }
  resize(topLeftPosition, bottomRightPosition) {
    this._center = Vec2.centre(topLeftPosition, bottomRightPosition);
    const halfSize = Vec2.diff(bottomRightPosition, topLeftPosition).scaled(0.5);
    this.halfSize = new Vec2(Math.abs(halfSize.x), Math.abs(halfSize.y));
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
      type: IMAGE_SERIALIZE_KEY,
      center: getNodeWithInvertedYCoord(this._center),
      format,
      boundingBox: {
        ...getNodeWithInvertedYCoord(topLeftCorner),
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
    } = getNodeWithInvertedYCoord(ketFileNode.boundingBox);
    const halfSize = new Vec2(width / 2, height / 2);
    const topLeftCorner = new Vec2(point);
    const center = topLeftCorner.add(halfSize);
    const imageSrc = `data:${ketFileNode.format};base64,${ketFileNode.data}`;
    const image = new Image(imageSrc, center, halfSize);
    image.setInitiallySelected(ketFileNode.selected);
    return image;
  }
}

export { Image };
//# sourceMappingURL=image.modern.js.map
