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

var reobject = require('./reobject.js');
var multitailArrow$1 = require('../../../domain/entities/multitailArrow.js');
var multitailArrow = require('../../../domain/constants/multitailArrow.js');
var generalEnumTypes = require('./generalEnumTypes.js');
var draw = require('../draw.js');
var pathBuilder = require('../pathBuilder.js');
var scale = require('../../../domain/helpers/scale.js');
require('../../../domain/constants/generics.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
var pool = require('../../../domain/entities/pool.js');
var vec2 = require('../../../domain/entities/vec2.js');

const MULTITAIL_ARROW_TEST_ID = 'multitail-arrow';
const RXN_ARROW_TEST_ID = 'rxn-arrow';
exports.MultitailArrowRefName = void 0;
(function (MultitailArrowRefName) {
  MultitailArrowRefName["HEAD"] = "head";
  MultitailArrowRefName["TAILS"] = "tails";
  MultitailArrowRefName["TOP_TAIL"] = "topTail";
  MultitailArrowRefName["BOTTOM_TAIL"] = "bottomTail";
  MultitailArrowRefName["SPINE"] = "spine";
})(exports.MultitailArrowRefName || (exports.MultitailArrowRefName = {}));
class ReMultitailArrow extends reobject["default"] {
  multitailArrow;
  static CUBIC_BEZIER_OFFSET = 6;
  static FRAME_OFFSET = 0.175;
  static SELECTION_POINT_OFFSET_FROM_SPINE = 0.1;
  static SPINE_MOVE_POINT_X_OFFSET = -1;
  static HEAD_LINE_START_OFFSET = 1;
  static SELECTION_POINT_RADIUS = 1;
  static HIDDEN_SELECTION_POINT_OPACITY = 0;
  static VISIBLE_SELECTION_POINT_OPACITY = 1;
  testSelectionPoints = [];
  static isSelectable() {
    return true;
  }
  static getTailIdFromRefName(name) {
    if (name.startsWith(exports.MultitailArrowRefName.TAILS)) {
      return Number.parseInt(name.replace(`${exports.MultitailArrowRefName.TAILS}-`, ''));
    }
    return null;
  }
  constructor(multitailArrow$1) {
    super(multitailArrow.MULTITAIL_ARROW_KEY);
    this.multitailArrow = multitailArrow$1;
  }
  getFrameOffset(options) {
    return ReMultitailArrow.FRAME_OFFSET * options.microModeScale;
  }
  getSelectionPointOffset(options) {
    return ReMultitailArrow.SELECTION_POINT_OFFSET_FROM_SPINE * options.microModeScale;
  }
  getReferencePositions(renderOptions) {
    const positions = this.multitailArrow.getReferencePositions();
    const tails = new pool.Pool();
    positions.tails.forEach((item, key) => {
      tails.set(key, scale.Scale.modelToCanvas(item, renderOptions));
    });
    return {
      head: scale.Scale.modelToCanvas(positions.head, renderOptions),
      topTail: scale.Scale.modelToCanvas(positions.topTail, renderOptions),
      bottomTail: scale.Scale.modelToCanvas(positions.bottomTail, renderOptions),
      topSpine: scale.Scale.modelToCanvas(positions.topSpine, renderOptions),
      bottomSpine: scale.Scale.modelToCanvas(positions.bottomSpine, renderOptions),
      tails
    };
  }
  getReferenceLines(renderOptions, referencePositions = this.getReferencePositions(renderOptions)) {
    return this.multitailArrow.getReferenceLines(referencePositions);
  }
  static drawSingleLineHover(builder, offset, lineStart, lineEnd, verticalDirection, horizontalDirection) {
    const cubicBezierOffset = horizontalDirection * ReMultitailArrow.CUBIC_BEZIER_OFFSET;
    const start = lineStart.add(new vec2.Vec2(offset * horizontalDirection, offset * verticalDirection));
    const end = start.add(new vec2.Vec2(0, 2 * offset * -verticalDirection));
    builder.addLine(start).addLine(lineEnd.add(new vec2.Vec2(0, offset * verticalDirection))).addQuadraticBezierCurve(lineEnd.add(new vec2.Vec2(cubicBezierOffset, offset * verticalDirection)), lineEnd.add(new vec2.Vec2(cubicBezierOffset, 0))).addQuadraticBezierCurve(lineEnd.add(new vec2.Vec2(cubicBezierOffset, offset * -verticalDirection)), lineEnd.add(new vec2.Vec2(0, offset * -verticalDirection))).addLine(end);
  }
  buildFrame(renderOptions) {
    const offset = this.getFrameOffset(renderOptions);
    const {
      topSpine,
      bottomSpine,
      topTail,
      bottomTail,
      head,
      tails
    } = this.getReferencePositions(renderOptions);
    const builder = new pathBuilder.PathBuilder();
    const tailsPoints = Array.from(tails.values()).sort((a, b) => a.y - b.y);
    const start = topSpine.add(new vec2.Vec2(offset, offset));
    builder.addMovement(start).addLine(topSpine.add(new vec2.Vec2(offset, -offset + ReMultitailArrow.CUBIC_BEZIER_OFFSET))).addQuadraticBezierCurve(topSpine.add(new vec2.Vec2(offset, -offset)), topSpine.add(new vec2.Vec2(offset - ReMultitailArrow.CUBIC_BEZIER_OFFSET, -offset)));
    ReMultitailArrow.drawSingleLineHover(builder, offset, topSpine, topTail, -1, -1);
    tailsPoints.forEach(tailPoint => {
      ReMultitailArrow.drawSingleLineHover(builder, offset, new vec2.Vec2(topSpine.x, tailPoint.y), tailPoint, -1, -1);
    });
    ReMultitailArrow.drawSingleLineHover(builder, offset, bottomSpine, bottomTail, -1, -1);
    builder.addLine(bottomSpine.add(new vec2.Vec2(offset - ReMultitailArrow.CUBIC_BEZIER_OFFSET, offset))).addQuadraticBezierCurve(bottomSpine.add(new vec2.Vec2(offset, offset)), bottomSpine.add(new vec2.Vec2(offset, offset - ReMultitailArrow.CUBIC_BEZIER_OFFSET)));
    ReMultitailArrow.drawSingleLineHover(builder, offset, new vec2.Vec2(topSpine.x, head.y), head, 1, 1);
    builder.addLine(start);
    return builder.build();
  }
  drawHover(render) {
    const path = this.buildFrame(render.options);
    const paths = render.ctab.render.paper.path(path).attr({
      ...render.options.hoverStyle
    });
    if (typeof this.multitailArrow.arrowId === 'number') {
      paths.node?.setAttribute('data-arrow-id', String(this.multitailArrow.arrowId));
    }
    render.ctab.addReObjectPath(generalEnumTypes.LayerMap.hovering, this.visel, paths);
    return paths;
  }
  getSelectionPointsFromReferencePoint(point, topSpine, name, spineOffset) {
    const spineOffsetWithDirection = topSpine.x > point.x ? -spineOffset : spineOffset;
    return {
      [`${name}-resize`]: point,
      [`${name}-move`]: new vec2.Vec2(topSpine.x + spineOffsetWithDirection, point.y)
    };
  }
  addTestSelectionPoints(reStruct, paper, renderOptions) {
    const OFFSET = this.getSelectionPointOffset(renderOptions);
    const {
      topTail,
      bottomTail,
      tails,
      head,
      topSpine
    } = this.getReferencePositions(renderOptions);
    const headLineStartOffset = Math.min(ReMultitailArrow.HEAD_LINE_START_OFFSET, Math.max(0, head.x - topSpine.x));
    const headLineStartX = topSpine.x + headLineStartOffset;
    const spineMovePoint = new vec2.Vec2(topSpine.x + ReMultitailArrow.SPINE_MOVE_POINT_X_OFFSET, head.y);
    const headMovePoint = new vec2.Vec2(headLineStartX + (head.x - headLineStartX) / 2, head.y);
    const selectionPointSet = paper.set();
    const selectionPoints = [];
    let spineMoveSelectionPoint = null;
    const points = {
      'spine-move': spineMovePoint,
      ...this.getSelectionPointsFromReferencePoint(topTail, topSpine, 'topTail', OFFSET),
      ...this.getSelectionPointsFromReferencePoint(bottomTail, topSpine, 'bottomTail', OFFSET),
      ...this.getSelectionPointsFromReferencePoint(head, topSpine, 'head', OFFSET),
      ...Array.from(tails.entries()).reduce((acc, [key, value]) => ({
        ...acc,
        ...this.getSelectionPointsFromReferencePoint(value, topSpine, `${multitailArrow$1.MultitailArrow.TAILS_NAME}-${key}`, OFFSET)
      }), {})
    };
    points['head-move'] = headMovePoint;
    Object.entries(points).forEach(([key, point]) => {
      const isSpineMovePoint = key === 'spine-move';
      const selectionPointRadius = ReMultitailArrow.SELECTION_POINT_RADIUS;
      const element = paper.circle(point.x, point.y, selectionPointRadius).attr({
        fill: '#000',
        stroke: '#000',
        'stroke-width': 0,
        'fill-opacity': isSpineMovePoint ? 0 : 1,
        'stroke-opacity': isSpineMovePoint ? 0 : 1,
        opacity: ReMultitailArrow.HIDDEN_SELECTION_POINT_OPACITY,
        'pointer-events': 'all'
      });
      if (isSpineMovePoint) {
        spineMoveSelectionPoint = element;
      }
      if (element.node?.setAttribute) {
        element.node.setAttribute('data-testid', key);
        element.node.setAttribute('pointer-events', 'all');
        if (typeof this.multitailArrow.arrowId === 'number') {
          element.node.setAttribute('data-arrow-id', String(this.multitailArrow.arrowId));
        }
      }
      selectionPoints.push(element);
      selectionPointSet.push(element);
    });
    this.testSelectionPoints = selectionPoints;
    reStruct.addReObjectPath(generalEnumTypes.LayerMap.indices, this.visel, selectionPointSet);
    if (spineMoveSelectionPoint) {
      reStruct.movePathOnTopOfLayer(spineMoveSelectionPoint, generalEnumTypes.LayerMap.indices);
    }
  }
  makeSelectionPlate(reStruct, paper, options) {
    const path = this.buildFrame(options);
    const selectionSet = paper.set();
    const paths = reStruct.render.paper.path(path).attr({
      ...options.selectionStyle
    });
    if (typeof this.multitailArrow.arrowId === 'number') {
      paths.node?.setAttribute('data-arrow-id', String(this.multitailArrow.arrowId));
    }
    selectionSet.push(paths);
    return selectionSet;
  }
  show(reStruct, renderOptions) {
    reStruct.clearVisel(this.visel);
    this.testSelectionPoints = [];
    const pathBuilder$1 = new pathBuilder.PathBuilder();
    const headPathBuilder = new pathBuilder.PathBuilder();
    const {
      topTail,
      topSpine,
      bottomSpine,
      head,
      tails
    } = this.getReferencePositions(renderOptions);
    const topTailOffsetX = topSpine.sub(topTail).x;
    const headLineStartOffset = Math.min(ReMultitailArrow.HEAD_LINE_START_OFFSET, Math.max(0, head.x - topSpine.x));
    const arrowStart = new vec2.Vec2(topSpine.x + headLineStartOffset, head.y);
    const arrowLength = head.x - arrowStart.x;
    const {
      arrowHeadLength,
      arrowHeadWidth
    } = draw.getArrowHeadDimensions(renderOptions);
    pathBuilder$1.addMultitailArrowBase(topSpine.y, bottomSpine.y, topSpine.x, topTailOffsetX);
    headPathBuilder.addFilledTriangleArrowPathParts(arrowStart, arrowLength, arrowHeadLength, arrowHeadWidth);
    tails.forEach(tail => {
      pathBuilder$1.addLine(tail, {
        x: topSpine.x,
        y: tail.y
      });
    });
    const path = reStruct.render.paper.path(pathBuilder$1.build());
    const header = reStruct.render.paper.path(headPathBuilder.build());
    path.node?.setAttribute('data-testid', RXN_ARROW_TEST_ID);
    path.node?.setAttribute('data-arrowtype', MULTITAIL_ARROW_TEST_ID);
    if (typeof this.multitailArrow.arrowId === 'number') {
      path.node?.setAttribute('data-arrow-id', String(this.multitailArrow.arrowId));
      header.node?.setAttribute('data-arrow-id', String(this.multitailArrow.arrowId));
    }
    path.attr(renderOptions.lineattr);
    header.attr({
      ...renderOptions.lineattr,
      fill: '#000'
    });
    reStruct.addReObjectPath(generalEnumTypes.LayerMap.data, this.visel, [path, header], null, true);
    this.addTestSelectionPoints(reStruct, reStruct.render.paper, renderOptions);
  }
  showPoints() {
    this.testSelectionPoints.forEach(point => {
      point.attr({
        opacity: ReMultitailArrow.VISIBLE_SELECTION_POINT_OPACITY
      });
    });
  }
  hidePoints() {
    this.testSelectionPoints.forEach(point => {
      point.attr({
        opacity: ReMultitailArrow.HIDDEN_SELECTION_POINT_OPACITY
      });
    });
  }
  getClosestArrowPartPosition(point, entities, isLine) {
    return entities.reduce((acc, [name, value]) => {
      const distance = isLine ? point.calculateDistanceToLine(value) : vec2.Vec2.dist(point, value);
      const tailId = ReMultitailArrow.getTailIdFromRefName(name);
      let refName;
      if (typeof tailId === 'number') {
        refName = exports.MultitailArrowRefName.TAILS;
      } else if ([exports.MultitailArrowRefName.HEAD, exports.MultitailArrowRefName.BOTTOM_TAIL, exports.MultitailArrowRefName.TOP_TAIL].includes(name)) {
        refName = name;
      } else {
        refName = exports.MultitailArrowRefName.SPINE;
      }
      return distance < acc.distance ? {
        distance,
        ref: refName !== exports.MultitailArrowRefName.SPINE ? {
          name: refName,
          isLine,
          tailId
        } : null
      } : acc;
    }, {
      distance: Number.POSITIVE_INFINITY,
      ref: null
    });
  }
  getTailArrayFromPool(tails) {
    return Array.from(tails.entries()).map(([key, value]) => [`${multitailArrow$1.MultitailArrow.TAILS_NAME}-${key}`, value]);
  }
  calculateDistanceToPoint(point, renderOptions, maxDistanceToPoint) {
    const referencePositions = this.getReferencePositions(renderOptions);
    const referenceLines = this.getReferenceLines(renderOptions, referencePositions);
    const {
      tails,
      ...rest
    } = referenceLines;
    const tailsAndHeadLines = Object.entries(rest).concat(this.getTailArrayFromPool(tails));
    const lineResult = this.getClosestArrowPartPosition(point, tailsAndHeadLines, true);
    if (lineResult.distance < maxDistanceToPoint) {
      const {
        topSpine: _t,
        bottomSpine: _b,
        tails: tailsPoints,
        ...validReferencePositions
      } = referencePositions;
      const tailsAnddHeadPoints = Object.entries(validReferencePositions).concat(this.getTailArrayFromPool(tailsPoints));
      const pointsResult = this.getClosestArrowPartPosition(point, tailsAnddHeadPoints, false);
      if (pointsResult.distance < maxDistanceToPoint / 2 || pointsResult.distance < maxDistanceToPoint && pointsResult.distance <= lineResult.distance) {
        return pointsResult;
      }
    }
    return lineResult;
  }
}

exports.ReMultitailArrow = ReMultitailArrow;
//# sourceMappingURL=remultitailArrow.js.map
