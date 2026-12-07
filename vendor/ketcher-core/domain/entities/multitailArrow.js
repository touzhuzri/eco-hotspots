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
var pool = require('./pool.js');
var helpers = require('../serializers/ket/helpers.js');
require('../constants/elements.js');
require('../constants/element.types.js');
require('../constants/generics.js');
var multitailArrow = require('../constants/multitailArrow.js');
require('../constants/chains.js');
require('../constants/monomers.js');
var fixedPrecision = require('./fixedPrecision.js');

var MultitailValidationErrors;
(function (MultitailValidationErrors) {
  MultitailValidationErrors["INCORRECT_SPINE"] = "INCORRECT_SPINE";
  MultitailValidationErrors["INCORRECT_HEAD"] = "INCORRECT_HEAD";
  MultitailValidationErrors["INCORRECT_TAILS"] = "INCORRECT_TAILS";
})(MultitailValidationErrors || (MultitailValidationErrors = {}));
class MultitailArrow extends BaseMicromoleculeEntity.BaseMicromoleculeEntity {
  spineTopX;
  spineTopY;
  height;
  headOffsetX;
  headOffsetY;
  tailLength;
  tailsYOffset;
  static KET_MIN_DISTANCE = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(0.01);
  static MIN_TAIL_DISTANCE = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(0.35);
  static MIN_HEAD_LENGTH = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(0.5);
  static MIN_TAIL_LENGTH = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(0.4);
  static MIN_TOP_BOTTOM_OFFSET = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(0.15);
  static MIN_HEIGHT = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(0.5);
  static TOP_TAIL_NAME = 'topTail';
  static BOTTOM_TAIL_NAME = 'bottomTail';
  static TAILS_NAME = 'tails';
  arrowId;
  static canAddTail(distance) {
    return distance >= MultitailArrow.MIN_TAIL_DISTANCE.multiply(2).getFloatingPrecision();
  }
  static fromTwoPoints(topLeft, bottomRight) {
    const center = vec2.Vec2.centre(topLeft, bottomRight);
    const tailLength = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(Math.max((bottomRight.x - topLeft.x) / 3, MultitailArrow.MIN_TAIL_LENGTH.getFloatingPrecision()));
    const topSpineX = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(topLeft.x).add(tailLength);
    const topSpineY = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(topLeft.y);
    const height = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(Math.max(bottomRight.y - topLeft.y, MultitailArrow.MIN_HEIGHT.getFloatingPrecision()));
    const headOffsetX = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(bottomRight.x).sub(topSpineX);
    const headOffsetY = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(center.y).sub(topSpineY);
    return new MultitailArrow(topSpineX, topSpineY, height, headOffsetX, headOffsetY, tailLength, new pool.Pool());
  }
  static validateKetNode(ketFileData) {
    const {
      head,
      spine,
      tails
    } = ketFileData;
    const [spineStart, spineEnd] = spine.pos;
    const spineStartX = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(spineStart.x);
    const spineStartY = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(spineStart.y);
    const spineEndX = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(spineEnd.x);
    const spineEndY = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(spineEnd.y);
    const headX = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(head.position.x);
    const headY = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(head.position.y);
    const tailsFixedPrecision = tails.pos.map(tail => ({
      x: fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(tail.x),
      y: fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(tail.y)
    }));
    tailsFixedPrecision.sort((a, b) => b.y.value - a.y.value);
    if (spineStartX.value !== spineEndX.value || spineStartY.value < spineEndY.sub(MultitailArrow.KET_MIN_DISTANCE).value) {
      return MultitailValidationErrors.INCORRECT_SPINE;
    }
    if (headX.value < spineStartX.add(MultitailArrow.KET_MIN_DISTANCE).value || headY.sub(MultitailArrow.KET_MIN_DISTANCE).value < spineEndY.value || headY.add(MultitailArrow.KET_MIN_DISTANCE).value > spineStartY.value) {
      return MultitailValidationErrors.INCORRECT_HEAD;
    }
    if (tailsFixedPrecision.at(0)?.y.value !== spineStartY.value || tailsFixedPrecision.at(-1)?.y.value !== spineEndY.value) {
      return MultitailValidationErrors.INCORRECT_TAILS;
    }
    const firstTailX = tailsFixedPrecision[0].x;
    if (firstTailX.value > spineStartX.sub(MultitailArrow.KET_MIN_DISTANCE).value) {
      return MultitailValidationErrors.INCORRECT_TAILS;
    }
    const result = tailsFixedPrecision.every((tail, index, allTails) => {
      if (index > 0 && allTails[index - 1].y.value < tail.y.add(MultitailArrow.KET_MIN_DISTANCE).value) {
        return false;
      }
      return tail.x.value === firstTailX.value && tail.y.value >= spineEndY.value && tail.y.value <= spineStartY.value;
    });
    return !result ? MultitailValidationErrors.INCORRECT_TAILS : null;
  }
  static getConstructorParamsFromKetNode(ketFileNode) {
    const data = helpers.getNodeWithInvertedYCoord(ketFileNode.data);
    const [spineStart, spineEnd] = data.spine.pos;
    const head = data.head.position;
    const spineTopX = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(spineStart.x);
    const spineTopY = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(spineStart.y);
    const height = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(spineEnd.y).sub(spineTopY);
    const headOffsetX = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(head.x).sub(spineTopX);
    const headOffsetY = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(head.y).sub(spineTopY);
    const tailsYOffset = new pool.Pool();
    const tails = [...data.tails.pos];
    tails.sort((a, b) => a.y - b.y);
    const tailsLength = spineTopX.sub(fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(tails[0].x));
    tails.slice(1, -1).forEach(tail => {
      tailsYOffset.add(fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(tail.y).sub(spineTopY));
    });
    return {
      spineTopX,
      spineTopY,
      height,
      headOffsetX,
      headOffsetY,
      tailsLength,
      tailsYOffset
    };
  }
  static fromKetNode(ketFileNode) {
    const {
      spineTopX,
      spineTopY,
      height,
      headOffsetX,
      headOffsetY,
      tailsLength,
      tailsYOffset
    } = MultitailArrow.getConstructorParamsFromKetNode(ketFileNode);
    return new MultitailArrow(spineTopX, spineTopY, height, headOffsetX, headOffsetY, tailsLength, tailsYOffset);
  }
  static fromFloatingPointCoordinates(spineTop, height, headOffset, tailLength, tailsYOffset) {
    const tailsYOffsetFixedPrecision = tailsYOffset.clone();
    tailsYOffsetFixedPrecision.forEach((item, key, map) => {
      const pool = map;
      pool.set(key, fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(item));
    });
    return new MultitailArrow(fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(spineTop.x), fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(spineTop.y), fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(height), fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(headOffset.x), fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(headOffset.y), fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(tailLength), tailsYOffsetFixedPrecision);
  }
  constructor(spineTopX, spineTopY, height, headOffsetX, headOffsetY, tailLength, tailsYOffset, arrowId) {
    super();
    this.spineTopX = spineTopX;
    this.spineTopY = spineTopY;
    this.height = height;
    this.headOffsetX = headOffsetX;
    this.headOffsetY = headOffsetY;
    this.tailLength = tailLength;
    this.tailsYOffset = tailsYOffset;
    this.arrowId = arrowId;
  }
  static getReferencePositions(spineTopX, spineTopY, height, headOffsetX, headOffsetY, tailLength, tailsYOffset) {
    const tailX = spineTopX.sub(tailLength);
    const bottomY = spineTopY.add(height);
    const tails = new pool.Pool();
    tailsYOffset.forEach((tailYOffset, key) => {
      tails.set(key, new vec2.Vec2(tailX.getFloatingPrecision(), spineTopY.add(tailYOffset).getFloatingPrecision()));
    });
    return {
      head: new vec2.Vec2(spineTopX.add(headOffsetX).getFloatingPrecision(), spineTopY.add(headOffsetY).getFloatingPrecision()),
      topTail: new vec2.Vec2(tailX.getFloatingPrecision(), spineTopY.getFloatingPrecision()),
      bottomTail: new vec2.Vec2(tailX.getFloatingPrecision(), bottomY.getFloatingPrecision()),
      topSpine: new vec2.Vec2(spineTopX.getFloatingPrecision(), spineTopY.getFloatingPrecision()),
      bottomSpine: new vec2.Vec2(spineTopX.getFloatingPrecision(), bottomY.getFloatingPrecision()),
      tails
    };
  }
  getReferencePositions() {
    return MultitailArrow.getReferencePositions(this.spineTopX, this.spineTopY, this.height, this.headOffsetX, this.headOffsetY, this.tailLength, this.tailsYOffset);
  }
  getReferencePositionsArray() {
    const {
      tails,
      ...positions
    } = this.getReferencePositions();
    return Object.values(positions).concat(Array.from(tails.values()));
  }
  getReferenceLines(referencePositions) {
    const spineX = referencePositions.topSpine.x;
    const headSpinePosition = new vec2.Vec2(spineX, referencePositions.head.y);
    const tails = new pool.Pool();
    referencePositions.tails.forEach((tail, key) => {
      tails.set(key, [tail, new vec2.Vec2(spineX, tail.y)]);
    });
    return {
      topTail: [referencePositions.topTail, referencePositions.topSpine],
      bottomTail: [referencePositions.bottomTail, referencePositions.bottomSpine],
      spine: [referencePositions.topSpine, referencePositions.bottomSpine],
      head: [headSpinePosition, referencePositions.head],
      tails
    };
  }
  getTailsDistance(tailsYOffsets) {
    const allTailsOffsets = tailsYOffsets.concat([new fixedPrecision.FixedPrecisionCoordinates(0), this.height]);
    allTailsOffsets.sort((a, b) => a.sub(b).getFloatingPrecision());
    return allTailsOffsets.reduce((acc, item, index, array) => {
      if (index === 0) {
        return acc;
      }
      const distance = item.sub(array[index - 1]);
      const centerFloatingPoint = item.sub(distance.divide(2));
      return acc.concat({
        distance: distance.getFloatingPrecision(),
        center: centerFloatingPoint.getFloatingPrecision()
      });
    }, []);
  }
  getTailsMaxDistance() {
    return this.getTailsDistance(Array.from(this.tailsYOffset.values())).reduce((acc, item) => {
      return item.distance > acc.distance ? item : acc;
    }, {
      distance: 0,
      center: 0
    });
  }
  getTailCoordinate(id) {
    return this.tailsYOffset.get(id);
  }
  addTail(id, coordinate) {
    if (typeof id === 'number' && coordinate) {
      this.tailsYOffset.set(id, coordinate);
      return id;
    }
    const {
      center,
      distance
    } = this.getTailsMaxDistance();
    if (!MultitailArrow.canAddTail(distance)) {
      throw new Error('Cannot add tail because no minimal distance found');
    }
    const centerFixedPrecision = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(center);
    if (typeof id === 'number') {
      this.tailsYOffset.set(id, centerFixedPrecision);
      return id;
    } else {
      return this.tailsYOffset.add(centerFixedPrecision);
    }
  }
  removeTail(id) {
    this.tailsYOffset.delete(id);
  }
  center() {
    return vec2.Vec2.centre(new vec2.Vec2(this.spineTopX.sub(this.tailLength).getFloatingPrecision(), this.spineTopY.getFloatingPrecision()), new vec2.Vec2(this.spineTopX.add(this.headOffsetX).getFloatingPrecision(), this.spineTopY.add(this.height).getFloatingPrecision()));
  }
  clone() {
    return new MultitailArrow(this.spineTopX, this.spineTopY, this.height, this.headOffsetX, this.headOffsetY, this.tailLength, this.tailsYOffset, this.arrowId);
  }
  rescaleSize(scale) {
    this.spineTopX = this.spineTopX.multiply(scale);
    this.spineTopY = this.spineTopY.multiply(scale);
    this.headOffsetX = this.headOffsetX.multiply(scale);
    this.headOffsetY = this.headOffsetY.multiply(scale);
    this.height = this.height.multiply(scale);
    this.tailLength = this.tailLength.multiply(scale);
    this.tailsYOffset.forEach((item, index) => {
      this.tailsYOffset.set(index, item.multiply(scale));
    });
  }
  resizeHead(offset) {
    const fixedPrecisionOffset = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(offset);
    const headOffsetX = new fixedPrecision.FixedPrecisionCoordinates(Math.max(this.headOffsetX.add(fixedPrecisionOffset).value, MultitailArrow.MIN_HEAD_LENGTH.value));
    const realOffset = headOffsetX.sub(this.headOffsetX);
    this.headOffsetX = headOffsetX;
    return realOffset.getFloatingPrecision();
  }
  moveHead(offset) {
    const fixedPrecisionOffset = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(offset);
    const headOffsetY = new fixedPrecision.FixedPrecisionCoordinates(Math.min(Math.max(MultitailArrow.MIN_TOP_BOTTOM_OFFSET.value, this.headOffsetY.add(fixedPrecisionOffset).value), this.height.sub(MultitailArrow.MIN_TOP_BOTTOM_OFFSET).value));
    const realOffset = headOffsetY.sub(this.headOffsetY);
    this.headOffsetY = headOffsetY;
    return realOffset.getFloatingPrecision();
  }
  resizeTails(offset) {
    const fixedPrecisionOffset = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(offset);
    const updatedLength = new fixedPrecision.FixedPrecisionCoordinates(Math.max(this.tailLength.sub(fixedPrecisionOffset).value, MultitailArrow.MIN_TAIL_LENGTH.value));
    const realOffset = this.tailLength.sub(updatedLength);
    this.tailLength = updatedLength;
    return realOffset.getFloatingPrecision();
  }
  normalizeTailPosition(proposedPosition, tailId) {
    const proposedPositionFloatingPrecision = proposedPosition.getFloatingPrecision();
    const getDistanceToTailDistance = tailDistance => Math.abs(tailDistance.center - proposedPositionFloatingPrecision) - tailDistance.distance / 2;
    const tailsWithoutCurrent = Array.from(this.tailsYOffset.entries()).filter(([key]) => key !== tailId).map(([_, value]) => value);
    const tailDistances = this.getTailsDistance(tailsWithoutCurrent).filter(item => MultitailArrow.canAddTail(item.distance));
    tailDistances.sort((a, b) => getDistanceToTailDistance(a) - getDistanceToTailDistance(b));
    const tailMinDistance = tailDistances.at(0);
    if (!tailMinDistance) {
      return null;
    }
    const positionCenter = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(tailMinDistance.center);
    const positionDistance = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(tailMinDistance.distance);
    const maxDistanceFromCenter = positionDistance.divide(2).sub(MultitailArrow.MIN_TAIL_DISTANCE);
    if (Math.abs(positionCenter.sub(proposedPosition).value) >= maxDistanceFromCenter.value) {
      const distanceFromCenter = positionCenter.value > proposedPosition.value ? maxDistanceFromCenter.multiply(-1) : maxDistanceFromCenter;
      return positionCenter.add(distanceFromCenter);
    }
    return proposedPosition;
  }
  moveTail(offset, second, normalize) {
    const offsetFixedPrecision = fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(offset);
    const minHeight = new fixedPrecision.FixedPrecisionCoordinates(Math.max(MultitailArrow.MIN_TAIL_DISTANCE.multiply(this.tailsYOffset.size + 1).value, MultitailArrow.MIN_HEIGHT.value));
    const tailsOffset = Array.from(this.tailsYOffset.values());
    tailsOffset.sort((a, b) => a.value - b.value);
    const lastTail = tailsOffset.at(-1) || new fixedPrecision.FixedPrecisionCoordinates(0);
    const firstTail = tailsOffset.at(0) || new fixedPrecision.FixedPrecisionCoordinates(Infinity);
    const closestTopLimit = new fixedPrecision.FixedPrecisionCoordinates(Math.min(firstTail.sub(MultitailArrow.MIN_TAIL_DISTANCE).value, this.headOffsetY.sub(MultitailArrow.MIN_TOP_BOTTOM_OFFSET).value));
    const closestBottomLimit = new fixedPrecision.FixedPrecisionCoordinates(Math.max(lastTail.add(MultitailArrow.MIN_TAIL_DISTANCE).value, this.headOffsetY.add(MultitailArrow.MIN_TOP_BOTTOM_OFFSET).value));
    if (typeof second === 'number') {
      const originalValue = this.tailsYOffset.get(second);
      let updatedHeight = new fixedPrecision.FixedPrecisionCoordinates(Math.max(MultitailArrow.MIN_TAIL_DISTANCE.value, Math.min(originalValue.add(offsetFixedPrecision).value, this.height.sub(MultitailArrow.MIN_TAIL_DISTANCE).value)));
      if (normalize) {
        const result = this.normalizeTailPosition(updatedHeight, second);
        if (result === null) {
          return originalValue.getFloatingPrecision();
        }
        updatedHeight = result;
      }
      const realOffset = updatedHeight.sub(originalValue);
      this.tailsYOffset.set(second, updatedHeight);
      return realOffset.getFloatingPrecision();
    } else if (second === MultitailArrow.BOTTOM_TAIL_NAME) {
      const updatedHeight = new fixedPrecision.FixedPrecisionCoordinates(Math.max(minHeight.value, this.height.add(offsetFixedPrecision).value, closestBottomLimit.value));
      const realOffset = updatedHeight.sub(this.height);
      this.height = updatedHeight;
      return realOffset.getFloatingPrecision();
    } else {
      const realOffset = new fixedPrecision.FixedPrecisionCoordinates(Math.min(offsetFixedPrecision.value, closestTopLimit.value, this.height.sub(minHeight).value));
      if (realOffset.value !== 0) {
        this.spineTopY = this.spineTopY.add(realOffset);
        this.headOffsetY = this.headOffsetY.sub(realOffset);
        this.height = this.height.sub(realOffset);
        const updatedTails = this.tailsYOffset.clone();
        updatedTails.forEach((item, key) => {
          updatedTails.set(key, item.sub(realOffset));
        });
        this.tailsYOffset = updatedTails;
      }
      return realOffset.getFloatingPrecision();
    }
  }
  move(offset) {
    this.spineTopX = this.spineTopX.add(fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(offset.x));
    this.spineTopY = this.spineTopY.add(fixedPrecision.FixedPrecisionCoordinates.fromFloatingPrecision(offset.y));
  }
  static getParametersForKetNode(spineTopX, spineTopY, headOffsetX, headOffsetY, tailLength, tailsYOffset, height, center, isInitiallySelected) {
    const head = new vec2.Vec2(spineTopX.add(headOffsetX).getFloatingPrecision(), spineTopY.add(headOffsetY).getFloatingPrecision());
    const bottomY = spineTopY.add(height);
    const spine = [new vec2.Vec2(spineTopX.getFloatingPrecision(), spineTopY.getFloatingPrecision()), new vec2.Vec2(spineTopX.getFloatingPrecision(), bottomY.getFloatingPrecision())];
    const tailX = spineTopX.sub(tailLength);
    const nonBorderTails = Array.from(tailsYOffset.values()).map(yOffset => spineTopY.add(yOffset));
    const convertTail = y => new vec2.Vec2(tailX.getFloatingPrecision(), y.getFloatingPrecision());
    const tails = [spineTopY].concat(nonBorderTails).concat(bottomY).map(convertTail);
    return {
      type: multitailArrow.MULTITAIL_ARROW_SERIALIZE_KEY,
      center,
      selected: isInitiallySelected,
      data: helpers.getNodeWithInvertedYCoord({
        head: {
          position: head
        },
        spine: {
          pos: spine
        },
        tails: {
          pos: tails
        },
        zOrder: 0
      })
    };
  }
  toKetNode() {
    return MultitailArrow.getParametersForKetNode(this.spineTopX, this.spineTopY, this.headOffsetX, this.headOffsetY, this.tailLength, this.tailsYOffset, this.height, this.center(), this.getInitiallySelected());
  }
}

exports.MultitailArrow = MultitailArrow;
//# sourceMappingURL=multitailArrow.js.map
