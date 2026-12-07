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

var generalEnumTypes = require('./generalEnumTypes.js');
var reobject = require('./reobject.js');
var scale = require('../../../domain/helpers/scale.js');
require('../../../domain/constants/generics.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
var box2Abs = require('../../../domain/entities/box2Abs.js');
var vec2 = require('../../../domain/entities/vec2.js');
var draw = require('../draw.js');
require('../../../domain/constants/elements.js');
require('../../../domain/constants/element.types.js');
var image = require('../../../domain/constants/image.js');
require('../../../domain/constants/chains.js');
require('../../../domain/constants/monomers.js');

const REFERENCE_POINT_LINE_WIDTH_MULTIPLIER = 0.4;
class ReImage extends reobject["default"] {
  image;
  selectionPointsSet;
  selectionHitTargetsSet;
  setSelectionPointsVisibility(visible) {
    this.selectionPointsSet?.attr({
      opacity: visible ? 1 : 0,
      'pointer-events': visible ? 'all' : 'none'
    });
  }
  static isSelectable() {
    return true;
  }
  constructor(image$1) {
    super(image.IMAGE_KEY);
    this.image = image$1;
  }
  getScaledPointWithOffset(originalPoint, renderOptions) {
    const scaledPoint = scale.Scale.modelToCanvas(originalPoint, renderOptions);
    return scaledPoint.add(renderOptions.offset);
  }
  getScale(renderOptions) {
    return renderOptions.microModeScale / 8;
  }
  getDimensions(renderOptions) {
    return vec2.Vec2.diff(this.getScaledPointWithOffset(this.image.getBottomRightPosition(), renderOptions), this.getScaledPointWithOffset(this.image.getTopLeftPosition(), renderOptions));
  }
  getSelectionReferencePositions(renderOptions) {
    const scale$1 = this.getScale(renderOptions) + 1;
    const [topLeftPosition, topRightPosition, bottomRightPosition, bottomLeftPosition] = this.image.getCornerPositions().map(position => scale.Scale.modelToCanvas(position, renderOptions));
    const selectionTopLeftPosition = topLeftPosition.sub(new vec2.Vec2(scale$1, scale$1));
    const selectionTopRightPosition = topRightPosition.add(new vec2.Vec2(scale$1, -1 * scale$1));
    const selectionBottomRightPosition = bottomRightPosition.add(new vec2.Vec2(scale$1, scale$1));
    const selectionBottomLeftPosition = bottomLeftPosition.add(new vec2.Vec2(-1 * scale$1, scale$1));
    return {
      topLeftPosition: selectionTopLeftPosition,
      topMiddlePosition: vec2.Vec2.centre(selectionTopLeftPosition, selectionTopRightPosition),
      topRightPosition: selectionTopRightPosition,
      rightMiddlePosition: vec2.Vec2.centre(selectionTopRightPosition, selectionBottomRightPosition),
      bottomRightPosition: selectionBottomRightPosition,
      bottomMiddlePosition: vec2.Vec2.centre(selectionBottomLeftPosition, selectionBottomRightPosition),
      bottomLeftPosition: selectionBottomLeftPosition,
      leftMiddlePosition: vec2.Vec2.centre(selectionTopLeftPosition, selectionBottomLeftPosition)
    };
  }
  drawSelectionLine(paper, renderOptions) {
    const selectionSet = paper.set();
    const scale = this.getScale(renderOptions);
    const {
      topLeftPosition,
      topRightPosition,
      bottomRightPosition,
      bottomLeftPosition
    } = this.getSelectionReferencePositions(renderOptions);
    const polygon = [topLeftPosition, topRightPosition, bottomRightPosition, bottomLeftPosition];
    const styleOptions = renderOptions.selectionStyleSimpleObject;
    const strokeWidth = Number(styleOptions['stroke-width']) + scale * REFERENCE_POINT_LINE_WIDTH_MULTIPLIER;
    selectionSet.push(draw["default"].selectionPolygon(paper, polygon, renderOptions).attr({
      ...renderOptions.selectionStyleSimpleObject,
      'stroke-linecap': 'square',
      'stroke-width': strokeWidth
    }));
    return selectionSet;
  }
  drawSelectionPoints(reStruct, paper, renderOptions) {
    this.selectionPointsSet = paper.set();
    this.selectionHitTargetsSet = paper.set();
    const scale = this.getScale(renderOptions);
    const strokeWidth = scale * REFERENCE_POINT_LINE_WIDTH_MULTIPLIER;
    const imageId = reStruct.molecule.images.keyOf(this.image);
    const visibleHandleReferencePositions = this.getSelectionReferencePositions(renderOptions);
    Object.keys(visibleHandleReferencePositions).forEach(key => {
      const visiblePosition = visibleHandleReferencePositions[key];
      const element = paper.circle(visiblePosition.x, visiblePosition.y, scale).attr({
        fill: 'transparent',
        stroke: '#000',
        'stroke-width': strokeWidth,
        opacity: 0
      });
      const hitTarget = paper.circle(visiblePosition.x, visiblePosition.y, scale).attr({
        fill: '#000',
        stroke: '#000',
        'stroke-width': 0,
        'fill-opacity': 0,
        'stroke-opacity': 0,
        opacity: 1,
        'pointer-events': 'all'
      });
      if (element.node?.setAttribute) {
        element.node.setAttribute('pointer-events', 'none');
      }
      if (hitTarget.node?.setAttribute) {
        hitTarget.node.setAttribute('data-testid', `imageResize-${key}`);
        hitTarget.node.setAttribute('data-image-id', imageId);
        hitTarget.node.setAttribute('pointer-events', 'all');
      }
      this.selectionPointsSet.push(element);
      this.selectionHitTargetsSet.push(hitTarget);
    });
    this.setSelectionPointsVisibility(false);
    reStruct.addReObjectPath(generalEnumTypes.LayerMap.indices, this.visel, this.selectionHitTargetsSet);
    reStruct.addReObjectPath(generalEnumTypes.LayerMap.indices, this.visel, this.selectionPointsSet);
  }
  show(restruct, renderOptions, nextPath) {
    const scaledTopLeftWithOffset = this.getScaledPointWithOffset(this.image.getTopLeftPosition(), renderOptions);
    const dimensions = this.getDimensions(renderOptions);
    this.drawSelectionPoints(restruct, restruct.render.paper, renderOptions);
    const image = restruct.render.paper.image(this.image.bitmap, scaledTopLeftWithOffset.x, scaledTopLeftWithOffset.y, dimensions.x, dimensions.y);
    image.node.setAttribute('data-testid', 'image');
    image.node.setAttribute('data-image-id', restruct.molecule.images.keyOf(this.image));
    restruct.addReObjectPath(generalEnumTypes.LayerMap.images, this.visel, image);
    if (nextPath) {
      image.insertBefore(nextPath);
    }
  }
  drawHover(render) {
    const offset = this.getScale(render.options) * (1 + REFERENCE_POINT_LINE_WIDTH_MULTIPLIER);
    const STROKE_WIDTH = 0.6;
    const FILL_WIDTH = 2 * offset - STROKE_WIDTH;
    const {
      topLeftPosition,
      bottomRightPosition
    } = this.getSelectionReferencePositions(render.options);
    const outerBorderOffset = new vec2.Vec2(offset, offset);
    const topLeftCorner = topLeftPosition.sub(outerBorderOffset);
    const dimensions = bottomRightPosition.sub(topLeftPosition);
    const dimensionsWithBorders = dimensions.add(outerBorderOffset.scaled(2));
    const paths = [render.paper.rect(topLeftCorner.x, topLeftCorner.y, dimensionsWithBorders.x, dimensionsWithBorders.y).attr({
      ...render.options.hoverStyle,
      fill: 'none'
    }), render.paper.rect(topLeftPosition.x, topLeftPosition.y, dimensions.x, dimensions.y).attr({
      ...render.options.innerHoverStyle,
      'stroke-width': FILL_WIDTH
    })];
    render.ctab.addReObjectPath(generalEnumTypes.LayerMap.hovering, this.visel, paths);
    return paths;
  }
  makeSelectionPlate(_reStruct, paper, options) {
    return this.drawSelectionLine(paper, options);
  }
  getVBoxObj() {
    return new box2Abs.Box2Abs(this.image.getTopLeftPosition(), this.image.getBottomRightPosition());
  }
  showPoints() {
    this.setSelectionPointsVisibility(true);
  }
  hidePoints() {
    this.setSelectionPointsVisibility(false);
  }
  calculateDistanceToPoint(point, renderOptions) {
    if (this.isPointInsidePolygon(point, renderOptions)) {
      return 0;
    }
    const {
      topLeftPosition,
      topRightPosition,
      bottomRightPosition,
      bottomLeftPosition
    } = this.getSelectionReferencePositions(renderOptions);
    return Math.min(point.calculateDistanceToLine([topLeftPosition, topRightPosition]), point.calculateDistanceToLine([topRightPosition, bottomRightPosition]), point.calculateDistanceToLine([bottomRightPosition, bottomLeftPosition]), point.calculateDistanceToLine([bottomLeftPosition, topLeftPosition]));
  }
  calculateClosestReferencePosition(point, renderOptions) {
    const entries = Object.entries(this.getSelectionReferencePositions(renderOptions));
    return entries.reduce((acc, [key, position]) => {
      const offset = vec2.Vec2.diff(position, point);
      const distance = offset.length();
      if (distance < acc.distance) {
        return {
          distance,
          ref: {
            name: key,
            offset: scale.Scale.canvasToModel(offset, renderOptions)
          }
        };
      } else {
        return acc;
      }
    }, {
      ref: null,
      distance: Number.POSITIVE_INFINITY
    });
  }
  isPointInsidePolygon(point, renderOptions) {
    const referencePositions = this.getSelectionReferencePositions(renderOptions);
    return point.isInsidePolygon([referencePositions.topLeftPosition, referencePositions.topRightPosition, referencePositions.bottomRightPosition, referencePositions.bottomLeftPosition]);
  }
}

exports.ReImage = ReImage;
//# sourceMappingURL=reImage.js.map
