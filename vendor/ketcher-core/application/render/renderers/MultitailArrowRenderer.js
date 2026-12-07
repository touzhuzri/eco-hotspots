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

var BaseRenderer = require('./BaseRenderer.js');
var pool = require('../../../domain/entities/pool.js');
var vec2 = require('../../../domain/entities/vec2.js');
var coordinates = require('../../editor/shared/coordinates.js');
var editorSettings = require('../../editor/editorSettings.js');
var constants = require('./constants.js');
var pathBuilder = require('../pathBuilder.js');
var draw = require('../draw.js');
var remultitailArrow = require('../restruct/remultitailArrow.js');

const ARROW_STROKE_WIDTH = 2;
const MULTITAIL_ARROW_TEST_ID = 'multitail-arrow';
const RXN_ARROW_TEST_ID = 'rxn-arrow';
class MultitailArrowRenderer extends BaseRenderer.BaseRenderer {
  arrow;
  selectionElement;
  constructor(arrow) {
    super(arrow);
    this.arrow = arrow;
    this.arrow.setRenderer(this);
  }
  get selectionPoints() {
    return this.getReferencePositionsArray();
  }
  getReferencePositionsArray() {
    const {
      tails,
      ...positions
    } = this.getReferencePositions();
    return Object.values(positions).concat(Array.from(tails.values()));
  }
  getReferencePositions() {
    const positions = this.arrow.getReferencePositions();
    const tails = new pool.Pool();
    positions.tails.forEach((item, key) => {
      tails.set(key, coordinates.Coordinates.modelToCanvas(item));
    });
    return {
      head: coordinates.Coordinates.modelToCanvas(positions.head),
      topTail: coordinates.Coordinates.modelToCanvas(positions.topTail),
      bottomTail: coordinates.Coordinates.modelToCanvas(positions.bottomTail),
      topSpine: coordinates.Coordinates.modelToCanvas(positions.topSpine),
      bottomSpine: coordinates.Coordinates.modelToCanvas(positions.bottomSpine),
      tails
    };
  }
  getArrowPaths() {
    const macroModeScale = editorSettings.provideEditorSettings().macroModeScale;
    const pathBuilder$1 = new pathBuilder.PathBuilder();
    const headPathBuilder = new pathBuilder.PathBuilder();
    const {
      topTail,
      topSpine,
      bottomSpine,
      head,
      tails
    } = this.getReferencePositions();
    const topTailOffsetX = topSpine.sub(topTail).x;
    const headLineStartOffset = Math.min(remultitailArrow.ReMultitailArrow.HEAD_LINE_START_OFFSET, Math.max(0, head.x - topSpine.x));
    const arrowStart = new vec2.Vec2(topSpine.x + headLineStartOffset, head.y);
    const arrowLength = head.x - arrowStart.x;
    const arrowHeadLength = draw.ARROW_HEAD_LENGHT * macroModeScale;
    const arrowHeadWidth = draw.ARROW_HEAD_WIDTH * macroModeScale;
    pathBuilder$1.addMultitailArrowBase(topSpine.y, bottomSpine.y, topSpine.x, topTailOffsetX);
    headPathBuilder.addFilledTriangleArrowPathParts(arrowStart, arrowLength, arrowHeadLength, arrowHeadWidth);
    tails.forEach(tail => {
      pathBuilder$1.addLine(tail, {
        x: topSpine.x,
        y: tail.y
      });
    });
    return {
      arrowBody: pathBuilder$1.build(),
      arrowHead: headPathBuilder.build()
    };
  }
  getSelectionContour() {
    const macroModeScale = editorSettings.provideEditorSettings().macroModeScale;
    const offset = remultitailArrow.ReMultitailArrow.FRAME_OFFSET * macroModeScale;
    const {
      topSpine,
      bottomSpine,
      topTail,
      bottomTail,
      head,
      tails
    } = this.getReferencePositions();
    const builder = new pathBuilder.PathBuilder();
    const tailsPoints = Array.from(tails.values()).sort((a, b) => a.y - b.y);
    const start = topSpine.add(new vec2.Vec2(offset, offset));
    builder.addMovement(start).addLine(topSpine.add(new vec2.Vec2(offset, -offset + remultitailArrow.ReMultitailArrow.CUBIC_BEZIER_OFFSET))).addQuadraticBezierCurve(topSpine.add(new vec2.Vec2(offset, -offset)), topSpine.add(new vec2.Vec2(offset - remultitailArrow.ReMultitailArrow.CUBIC_BEZIER_OFFSET, -offset)));
    remultitailArrow.ReMultitailArrow.drawSingleLineHover(builder, offset, topSpine, topTail, -1, -1);
    tailsPoints.forEach(tailPoint => {
      remultitailArrow.ReMultitailArrow.drawSingleLineHover(builder, offset, new vec2.Vec2(topSpine.x, tailPoint.y), tailPoint, -1, -1);
    });
    remultitailArrow.ReMultitailArrow.drawSingleLineHover(builder, offset, bottomSpine, bottomTail, -1, -1);
    builder.addLine(bottomSpine.add(new vec2.Vec2(offset - remultitailArrow.ReMultitailArrow.CUBIC_BEZIER_OFFSET, offset))).addQuadraticBezierCurve(bottomSpine.add(new vec2.Vec2(offset, offset)), bottomSpine.add(new vec2.Vec2(offset, offset - remultitailArrow.ReMultitailArrow.CUBIC_BEZIER_OFFSET)));
    remultitailArrow.ReMultitailArrow.drawSingleLineHover(builder, offset, new vec2.Vec2(topSpine.x, head.y), head, 1, 1);
    builder.addLine(start);
    return builder.build();
  }
  show() {
    const arrowId = typeof this.arrow.arrowId === 'number' ? String(this.arrow.arrowId) : undefined;
    this.rootElement = this.canvas.insert('g', `.monomer`).data([this]).attr('data-testid', MULTITAIL_ARROW_TEST_ID);
    if (arrowId) {
      this.rootElement.attr('data-arrow-id', arrowId);
    }
    const arrowPaths = this.getArrowPaths();
    const bodyPath = this.rootElement.append('path').attr('data-testid', RXN_ARROW_TEST_ID).attr('data-arrowtype', MULTITAIL_ARROW_TEST_ID).attr('stroke', '#000').attr('stroke-width', ARROW_STROKE_WIDTH).attr('fill', 'none').attr('d', arrowPaths.arrowBody);
    if (arrowId) {
      bodyPath.attr('data-arrow-id', arrowId);
    }
    const headPath = this.rootElement.append('path').attr('d', arrowPaths.arrowHead).attr('stroke', '#000').attr('stroke-width', ARROW_STROKE_WIDTH).attr('fill', '#000');
    if (arrowId) {
      headPath.attr('data-arrow-id', arrowId);
    }
    this.appendHoverAreaElement();
    this.drawSelection();
  }
  appendHover() {
    const selectionPathDAttr = this.getSelectionContour();
    const arrowId = typeof this.arrow.arrowId === 'number' ? String(this.arrow.arrowId) : undefined;
    this.hoverElement = this.rootElement?.insert('path', ':first-child').attr('d', selectionPathDAttr).attr('fill', 'none').attr('stroke', '#0097A8').attr('stroke-width', 1.2).attr('class', 'dynamic-element');
    if (arrowId) {
      this.hoverElement?.attr('data-arrow-id', arrowId);
    }
  }
  appendHoverAreaElement() {
    const selectionPathDAttr = this.getSelectionContour();
    const arrowId = typeof this.arrow.arrowId === 'number' ? String(this.arrow.arrowId) : undefined;
    this.hoverAreaElement = this.rootElement?.append('path').attr('d', selectionPathDAttr).attr('fill', 'none').attr('stroke', 'none').attr('pointer-events', 'all').attr('class', 'dynamic-element');
    if (arrowId) {
      this.hoverAreaElement?.attr('data-arrow-id', arrowId);
    }
    this.hoverAreaElement?.on('mouseover', () => {
      this.appendHover();
    }).on('mouseout', () => {
      this.removeHover();
    });
    this.hoverAreaElement?.data([this]);
  }
  drawSelection() {
    if (!this.rootElement) {
      return;
    }
    if (this.arrow.selected) {
      this.appendSelection();
    } else {
      this.removeSelection();
    }
  }
  appendSelection() {
    const selectionPathDAttr = this.getSelectionContour();
    const arrowId = typeof this.arrow.arrowId === 'number' ? String(this.arrow.arrowId) : undefined;
    this.selectionElement = this.canvas?.insert('path', ':first-child').attr('stroke', constants.SELECTION_COLOR).attr('fill', constants.SELECTION_COLOR).attr('d', selectionPathDAttr);
    if (arrowId) {
      this.selectionElement?.attr('data-arrow-id', arrowId);
    }
  }
  removeSelection() {
    this.selectionElement?.remove();
    this.selectionElement = undefined;
  }
  move() {
    if (!this.rootElement) {
      return;
    }
    this.remove();
    this.show();
  }
  removeHover() {
    this.hoverElement?.remove();
    this.hoverElement = undefined;
  }
  remove() {
    super.remove();
    this.removeHover();
    this.removeSelection();
  }
  moveSelection() {
  }
}

exports.MultitailArrowRenderer = MultitailArrowRenderer;
//# sourceMappingURL=MultitailArrowRenderer.js.map
