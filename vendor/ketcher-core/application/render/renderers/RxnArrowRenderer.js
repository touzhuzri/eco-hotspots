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
var scale = require('../../../domain/helpers/scale.js');
require('../../../domain/constants/generics.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
var rxnArrow = require('../../../domain/entities/rxnArrow.js');
var vec2 = require('../../../domain/entities/vec2.js');
var constants = require('./constants.js');
var OpenAngleArrowRenderer = require('./RxnArrowPathRenderer/OpenAngleArrowRenderer.js');
var FilledTriangleArrowRenderer = require('./RxnArrowPathRenderer/FilledTriangleArrowRenderer.js');
var FilledBowArrowRenderer = require('./RxnArrowPathRenderer/FilledBowArrowRenderer.js');
var DashedOpenAngleArrowRenderer = require('./RxnArrowPathRenderer/DashedOpenAngleArrowRenderer.js');
var FailedArrowRenderer = require('./RxnArrowPathRenderer/FailedArrowRenderer.js');
var RetrosyntheticArrowRenderer = require('./RxnArrowPathRenderer/RetrosyntheticArrowRenderer.js');
var BothEndsFilledArrowRenderer = require('./RxnArrowPathRenderer/BothEndsFilledArrowRenderer.js');
var EquilibriumFilledHalfBowArrowRenderer = require('./RxnArrowPathRenderer/EquilibriumFilledHalfBowArrowRenderer.js');
var EquilibriumFilledTriangleArrowRenderer = require('./RxnArrowPathRenderer/EquilibriumFilledTriangleArrowRenderer.js');
var EquilibriumOpenAngleArrowRenderer = require('./RxnArrowPathRenderer/EquilibriumOpenAngleArrowRenderer.js');
var UnbalancedEquilibriumFilledHalfBowArrowRenderer = require('./RxnArrowPathRenderer/UnbalancedEquilibriumFilledHalfBowArrowRenderer.js');
var UnbalancedEquilibriumOpenHalfAngleArrowRenderer = require('./RxnArrowPathRenderer/UnbalancedEquilibriumOpenHalfAngleArrowRenderer.js');
var UnbalancedEquilibriumFilledHalfTriangleArrowRenderer = require('./RxnArrowPathRenderer/UnbalancedEquilibriumFilledHalfTriangleArrowRenderer.js');
var EllipticalArcFilledBowArrowRenderer = require('./RxnArrowPathRenderer/EllipticalArcFilledBowArrowRenderer.js');
var editorSettings = require('../../editor/editorSettings.js');
var EllipticalArcFilledTriangleArrowRenderer = require('./RxnArrowPathRenderer/EllipticalArcFilledTriangleArrowRenderer.js');
var EllipticalArcOpenAngleArrowRenderer = require('./RxnArrowPathRenderer/EllipticalArcOpenAngleArrowRenderer.js');
var EllipticalArcOpenHalfAngleArrowRenderer = require('./RxnArrowPathRenderer/EllipticalArcOpenHalfAngleArrowRenderer.js');
var toFixed = require('../../../utilities/toFixed.js');
require('../../../utilities/runAsyncAction.js');
var KetcherLogger = require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
var UnbalancedEquilibriumLargeFilledHalfBowArrowRenderer = require('./RxnArrowPathRenderer/UnbalancedEquilibriumLargeFilledHalfBowArrowRenderer.js');
var svgPath = require('svgpath');

function _interopDefaultLegacy (e) { return e && typeof e === 'object' && 'default' in e ? e : { 'default': e }; }

var svgPath__default = /*#__PURE__*/_interopDefaultLegacy(svgPath);

const ARROW_STROKE_WIDTH = 2;
class RxnArrowRenderer extends BaseRenderer.BaseRenderer {
  arrow;
  selectionElement;
  constructor(arrow) {
    super(arrow);
    this.arrow = arrow;
    this.arrow.setRenderer(this);
  }
  get scaledPosition() {
    const startPositionInPixels = scale.Scale.modelToCanvas(this.arrow.startPosition, this.editorSettings);
    const endPositionInPixels = scale.Scale.modelToCanvas(this.arrow.endPosition, this.editorSettings);
    return {
      startPosition: startPositionInPixels,
      endPosition: endPositionInPixels
    };
  }
  getArrowParams() {
    const {
      startPosition,
      endPosition
    } = this.scaledPosition;
    const length = Math.hypot(endPosition.x - startPosition.x, endPosition.y - startPosition.y);
    const angle = vec2.Vec2.radiansToDegrees(vec2.Vec2.oxAngleForVector(new vec2.Vec2(startPosition.x, startPosition.y), new vec2.Vec2(endPosition.x, endPosition.y)));
    return {
      length,
      angle
    };
  }
  generateArrowPath() {
    const {
      length,
      angle
    } = this.getArrowParams();
    const startPosition = new vec2.Vec2(0, 0);
    const macroModeScale = editorSettings.provideEditorSettings().macroModeScale;
    const height = (this.arrow.height ?? 0) * macroModeScale;
    let paths = [];
    switch (this.arrow.type) {
      case rxnArrow.RxnArrowMode.OpenAngle:
        paths = OpenAngleArrowRenderer.OpenAngleArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case rxnArrow.RxnArrowMode.FilledTriangle:
        paths = FilledTriangleArrowRenderer.FilledTriangleArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case rxnArrow.RxnArrowMode.FilledBow:
        paths = FilledBowArrowRenderer.FilledBowArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case rxnArrow.RxnArrowMode.DashedOpenAngle:
        paths = DashedOpenAngleArrowRenderer.DashedOpenAngleArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case rxnArrow.RxnArrowMode.Failed:
        paths = FailedArrowRenderer.FailedArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case rxnArrow.RxnArrowMode.Retrosynthetic:
        paths = RetrosyntheticArrowRenderer.RetrosyntheticArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case rxnArrow.RxnArrowMode.BothEndsFilledTriangle:
        paths = BothEndsFilledArrowRenderer.BothEndsFilledArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case rxnArrow.RxnArrowMode.EquilibriumFilledHalfBow:
        paths = EquilibriumFilledHalfBowArrowRenderer.EquilibriumFilledHalfBowArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case rxnArrow.RxnArrowMode.EquilibriumFilledTriangle:
        paths = EquilibriumFilledTriangleArrowRenderer.EquilibriumFilledTriangleArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case rxnArrow.RxnArrowMode.EquilibriumOpenAngle:
        paths = EquilibriumOpenAngleArrowRenderer.EquilibriumOpenAngleArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case rxnArrow.RxnArrowMode.UnbalancedEquilibriumFilledHalfBow:
        paths = UnbalancedEquilibriumFilledHalfBowArrowRenderer.UnbalancedEquilibriumFilledHalfBowArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case rxnArrow.RxnArrowMode.UnbalancedEquilibriumOpenHalfAngle:
        paths = UnbalancedEquilibriumOpenHalfAngleArrowRenderer.UnbalancedEquilibriumOpenHalfAngleArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case rxnArrow.RxnArrowMode.UnbalancedEquilibriumLargeFilledHalfBow:
        paths = UnbalancedEquilibriumLargeFilledHalfBowArrowRenderer.UnbalancedEquilibriumLargeFilledHalfBowArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case rxnArrow.RxnArrowMode.UnbalancedEquilibriumFilledHalfTriangle:
        paths = UnbalancedEquilibriumFilledHalfTriangleArrowRenderer.UnbalancedEquilibriumFilledHalfTriangleArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case rxnArrow.RxnArrowMode.EllipticalArcFilledBow:
        paths = EllipticalArcFilledBowArrowRenderer.EllipticalArcFilledBowArrowRenderer.preparePaths(startPosition, length, angle, height);
        break;
      case rxnArrow.RxnArrowMode.EllipticalArcFilledTriangle:
        paths = EllipticalArcFilledTriangleArrowRenderer.EllipticalArcFilledTriangleArrowRenderer.preparePaths(startPosition, length, angle, height);
        break;
      case rxnArrow.RxnArrowMode.EllipticalArcOpenAngle:
        paths = EllipticalArcOpenAngleArrowRenderer.EllipticalArcOpenAngleArrowRenderer.preparePaths(startPosition, length, angle, height);
        break;
      case rxnArrow.RxnArrowMode.EllipticalArcOpenHalfAngle:
        paths = EllipticalArcOpenHalfAngleArrowRenderer.EllipticalArcOpenHalfAngleArrowRenderer.preparePaths(startPosition, length, angle, height);
        break;
      default:
        KetcherLogger.KetcherLogger.error('Unknown RxnArrow arrow type: ', this.arrow.type);
        break;
    }
    return paths;
  }
  getSelectionContour(startPosition) {
    const macroModeScale = editorSettings.provideEditorSettings().macroModeScale;
    const {
      length,
      angle
    } = this.getArrowParams();
    const height = (this.arrow.height ?? 0) * macroModeScale;
    const start = startPosition ?? new vec2.Vec2(0, 0);
    const endX = start.x + length;
    const normalizedHeight = height === 0 ? undefined : height;
    const [wOffset, hOffset] = [5, normalizedHeight ?? 8];
    const path = `M${toFixed.toFixed(start.x - wOffset)},${toFixed.toFixed(start.y)}` + `L${toFixed.toFixed(start.x - wOffset)},${toFixed.toFixed(start.y - hOffset)}` + `L${toFixed.toFixed(endX + wOffset)},${toFixed.toFixed(start.y - hOffset)}` + `L${toFixed.toFixed(endX + wOffset)},${toFixed.toFixed(start.y + (height ? 0 : hOffset))}` + `L${toFixed.toFixed(start.x - wOffset)},${toFixed.toFixed(start.y + (height ? 0 : hOffset))}Z`;
    return svgPath__default["default"](path).rotate(angle, start.x, start.y).toString();
  }
  show() {
    this.rootElement = this.canvas.insert('g', `.monomer`).data([this]).attr('transform', `translate(${this.scaledPosition.startPosition.x}, ${this.scaledPosition.startPosition.y})`);
    const paths = this.generateArrowPath();
    paths.forEach(({
      d,
      attrs
    }) => {
      const path = this.rootElement?.append('path').attr('d', d).attr('data-testid', 'rxn-arrow').attr('data-arrowtype', this.arrow.type + '-arrow').attr('fill', 'none').attr('stroke', '#000').attr('stroke-width', ARROW_STROKE_WIDTH).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
      if (typeof this.arrow.arrowId === 'number') {
        path?.attr('data-arrow-id', String(this.arrow.arrowId));
      }
      Object.entries(attrs).forEach(([key, value]) => {
        path?.attr(key, value);
      });
    });
    this.appendHoverAreaElement();
    this.drawSelection();
  }
  appendHover() {
    const selectionPathDAttr = this.getSelectionContour();
    this.hoverElement = this.rootElement?.insert('path', ':first-child').attr('d', selectionPathDAttr).attr('fill', 'none').attr('stroke', '#0097A8').attr('stroke-width', 1.2).attr('class', 'dynamic-element');
  }
  appendHoverAreaElement() {
    const selectionPathDAttr = this.getSelectionContour();
    this.hoverAreaElement = this.rootElement?.append('path').attr('d', selectionPathDAttr).attr('fill', 'none').attr('stroke', 'none').attr('pointer-events', 'all').attr('class', 'dynamic-element');
    this.hoverAreaElement?.on('mouseover', () => {
      this.appendHover();
    }).on('mouseout', () => {
      this.removeHover();
    });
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
    const selectionPathDAttr = this.getSelectionContour(this.scaledPosition.startPosition);
    this.selectionElement = this.canvas?.insert('path', ':first-child').attr('d', selectionPathDAttr).attr('fill', constants.SELECTION_COLOR).attr('stroke', constants.SELECTION_COLOR).attr('class', 'dynamic-element');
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

exports.RxnArrowRenderer = RxnArrowRenderer;
//# sourceMappingURL=RxnArrowRenderer.js.map
