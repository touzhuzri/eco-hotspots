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
import ReObject from './reobject.modern.js';
import { MultitailArrow } from '../../../domain/entities/multitailArrow.modern.js';
import { MULTITAIL_ARROW_KEY } from '../../../domain/constants/multitailArrow.modern.js';
import { LayerMap } from './generalEnumTypes.modern.js';
import { getArrowHeadDimensions } from '../draw.modern.js';
import { PathBuilder } from '../pathBuilder.modern.js';
import { Scale } from '../../../domain/helpers/scale.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/helpers/attachmentPointCalculations.modern.js';
import { Pool } from '../../../domain/entities/pool.modern.js';
import { Vec2 } from '../../../domain/entities/vec2.modern.js';

const MULTITAIL_ARROW_TEST_ID = 'multitail-arrow';
const RXN_ARROW_TEST_ID = 'rxn-arrow';
var MultitailArrowRefName;
(function (MultitailArrowRefName) {
  MultitailArrowRefName["HEAD"] = "head";
  MultitailArrowRefName["TAILS"] = "tails";
  MultitailArrowRefName["TOP_TAIL"] = "topTail";
  MultitailArrowRefName["BOTTOM_TAIL"] = "bottomTail";
  MultitailArrowRefName["SPINE"] = "spine";
})(MultitailArrowRefName || (MultitailArrowRefName = {}));
class ReMultitailArrow extends ReObject {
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
    if (name.startsWith(MultitailArrowRefName.TAILS)) {
      return Number.parseInt(name.replace(`${MultitailArrowRefName.TAILS}-`, ''));
    }
    return null;
  }
  constructor(multitailArrow) {
    super(MULTITAIL_ARROW_KEY);
    this.multitailArrow = multitailArrow;
  }
  getFrameOffset(options) {
    return ReMultitailArrow.FRAME_OFFSET * options.microModeScale;
  }
  getSelectionPointOffset(options) {
    return ReMultitailArrow.SELECTION_POINT_OFFSET_FROM_SPINE * options.microModeScale;
  }
  getReferencePositions(renderOptions) {
    const positions = this.multitailArrow.getReferencePositions();
    const tails = new Pool();
    positions.tails.forEach((item, key) => {
      tails.set(key, Scale.modelToCanvas(item, renderOptions));
    });
    return {
      head: Scale.modelToCanvas(positions.head, renderOptions),
      topTail: Scale.modelToCanvas(positions.topTail, renderOptions),
      bottomTail: Scale.modelToCanvas(positions.bottomTail, renderOptions),
      topSpine: Scale.modelToCanvas(positions.topSpine, renderOptions),
      bottomSpine: Scale.modelToCanvas(positions.bottomSpine, renderOptions),
      tails
    };
  }
  getReferenceLines(renderOptions, referencePositions = this.getReferencePositions(renderOptions)) {
    return this.multitailArrow.getReferenceLines(referencePositions);
  }
  static drawSingleLineHover(builder, offset, lineStart, lineEnd, verticalDirection, horizontalDirection) {
    const cubicBezierOffset = horizontalDirection * ReMultitailArrow.CUBIC_BEZIER_OFFSET;
    const start = lineStart.add(new Vec2(offset * horizontalDirection, offset * verticalDirection));
    const end = start.add(new Vec2(0, 2 * offset * -verticalDirection));
    builder.addLine(start).addLine(lineEnd.add(new Vec2(0, offset * verticalDirection))).addQuadraticBezierCurve(lineEnd.add(new Vec2(cubicBezierOffset, offset * verticalDirection)), lineEnd.add(new Vec2(cubicBezierOffset, 0))).addQuadraticBezierCurve(lineEnd.add(new Vec2(cubicBezierOffset, offset * -verticalDirection)), lineEnd.add(new Vec2(0, offset * -verticalDirection))).addLine(end);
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
    const builder = new PathBuilder();
    const tailsPoints = Array.from(tails.values()).sort((a, b) => a.y - b.y);
    const start = topSpine.add(new Vec2(offset, offset));
    builder.addMovement(start).addLine(topSpine.add(new Vec2(offset, -offset + ReMultitailArrow.CUBIC_BEZIER_OFFSET))).addQuadraticBezierCurve(topSpine.add(new Vec2(offset, -offset)), topSpine.add(new Vec2(offset - ReMultitailArrow.CUBIC_BEZIER_OFFSET, -offset)));
    ReMultitailArrow.drawSingleLineHover(builder, offset, topSpine, topTail, -1, -1);
    tailsPoints.forEach(tailPoint => {
      ReMultitailArrow.drawSingleLineHover(builder, offset, new Vec2(topSpine.x, tailPoint.y), tailPoint, -1, -1);
    });
    ReMultitailArrow.drawSingleLineHover(builder, offset, bottomSpine, bottomTail, -1, -1);
    builder.addLine(bottomSpine.add(new Vec2(offset - ReMultitailArrow.CUBIC_BEZIER_OFFSET, offset))).addQuadraticBezierCurve(bottomSpine.add(new Vec2(offset, offset)), bottomSpine.add(new Vec2(offset, offset - ReMultitailArrow.CUBIC_BEZIER_OFFSET)));
    ReMultitailArrow.drawSingleLineHover(builder, offset, new Vec2(topSpine.x, head.y), head, 1, 1);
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
    render.ctab.addReObjectPath(LayerMap.hovering, this.visel, paths);
    return paths;
  }
  getSelectionPointsFromReferencePoint(point, topSpine, name, spineOffset) {
    const spineOffsetWithDirection = topSpine.x > point.x ? -spineOffset : spineOffset;
    return {
      [`${name}-resize`]: point,
      [`${name}-move`]: new Vec2(topSpine.x + spineOffsetWithDirection, point.y)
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
    const spineMovePoint = new Vec2(topSpine.x + ReMultitailArrow.SPINE_MOVE_POINT_X_OFFSET, head.y);
    const headMovePoint = new Vec2(headLineStartX + (head.x - headLineStartX) / 2, head.y);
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
        ...this.getSelectionPointsFromReferencePoint(value, topSpine, `${MultitailArrow.TAILS_NAME}-${key}`, OFFSET)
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
    reStruct.addReObjectPath(LayerMap.indices, this.visel, selectionPointSet);
    if (spineMoveSelectionPoint) {
      reStruct.movePathOnTopOfLayer(spineMoveSelectionPoint, LayerMap.indices);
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
    const pathBuilder = new PathBuilder();
    const headPathBuilder = new PathBuilder();
    const {
      topTail,
      topSpine,
      bottomSpine,
      head,
      tails
    } = this.getReferencePositions(renderOptions);
    const topTailOffsetX = topSpine.sub(topTail).x;
    const headLineStartOffset = Math.min(ReMultitailArrow.HEAD_LINE_START_OFFSET, Math.max(0, head.x - topSpine.x));
    const arrowStart = new Vec2(topSpine.x + headLineStartOffset, head.y);
    const arrowLength = head.x - arrowStart.x;
    const {
      arrowHeadLength,
      arrowHeadWidth
    } = getArrowHeadDimensions(renderOptions);
    pathBuilder.addMultitailArrowBase(topSpine.y, bottomSpine.y, topSpine.x, topTailOffsetX);
    headPathBuilder.addFilledTriangleArrowPathParts(arrowStart, arrowLength, arrowHeadLength, arrowHeadWidth);
    tails.forEach(tail => {
      pathBuilder.addLine(tail, {
        x: topSpine.x,
        y: tail.y
      });
    });
    const path = reStruct.render.paper.path(pathBuilder.build());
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
    reStruct.addReObjectPath(LayerMap.data, this.visel, [path, header], null, true);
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
      const distance = isLine ? point.calculateDistanceToLine(value) : Vec2.dist(point, value);
      const tailId = ReMultitailArrow.getTailIdFromRefName(name);
      let refName;
      if (typeof tailId === 'number') {
        refName = MultitailArrowRefName.TAILS;
      } else if ([MultitailArrowRefName.HEAD, MultitailArrowRefName.BOTTOM_TAIL, MultitailArrowRefName.TOP_TAIL].includes(name)) {
        refName = name;
      } else {
        refName = MultitailArrowRefName.SPINE;
      }
      return distance < acc.distance ? {
        distance,
        ref: refName !== MultitailArrowRefName.SPINE ? {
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
    return Array.from(tails.entries()).map(([key, value]) => [`${MultitailArrow.TAILS_NAME}-${key}`, value]);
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

export { MultitailArrowRefName, ReMultitailArrow };
//# sourceMappingURL=remultitailArrow.modern.js.map
