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
import { BaseRenderer } from './BaseRenderer.modern.js';
import { Scale } from '../../../domain/helpers/scale.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/helpers/attachmentPointCalculations.modern.js';
import { RxnArrowMode } from '../../../domain/entities/rxnArrow.modern.js';
import { Vec2 } from '../../../domain/entities/vec2.modern.js';
import { SELECTION_COLOR } from './constants.modern.js';
import { OpenAngleArrowRenderer } from './RxnArrowPathRenderer/OpenAngleArrowRenderer.modern.js';
import { FilledTriangleArrowRenderer } from './RxnArrowPathRenderer/FilledTriangleArrowRenderer.modern.js';
import { FilledBowArrowRenderer } from './RxnArrowPathRenderer/FilledBowArrowRenderer.modern.js';
import { DashedOpenAngleArrowRenderer } from './RxnArrowPathRenderer/DashedOpenAngleArrowRenderer.modern.js';
import { FailedArrowRenderer } from './RxnArrowPathRenderer/FailedArrowRenderer.modern.js';
import { RetrosyntheticArrowRenderer } from './RxnArrowPathRenderer/RetrosyntheticArrowRenderer.modern.js';
import { BothEndsFilledArrowRenderer } from './RxnArrowPathRenderer/BothEndsFilledArrowRenderer.modern.js';
import { EquilibriumFilledHalfBowArrowRenderer } from './RxnArrowPathRenderer/EquilibriumFilledHalfBowArrowRenderer.modern.js';
import { EquilibriumFilledTriangleArrowRenderer } from './RxnArrowPathRenderer/EquilibriumFilledTriangleArrowRenderer.modern.js';
import { EquilibriumOpenAngleArrowRenderer } from './RxnArrowPathRenderer/EquilibriumOpenAngleArrowRenderer.modern.js';
import { UnbalancedEquilibriumFilledHalfBowArrowRenderer } from './RxnArrowPathRenderer/UnbalancedEquilibriumFilledHalfBowArrowRenderer.modern.js';
import { UnbalancedEquilibriumOpenHalfAngleArrowRenderer } from './RxnArrowPathRenderer/UnbalancedEquilibriumOpenHalfAngleArrowRenderer.modern.js';
import { UnbalancedEquilibriumFilledHalfTriangleArrowRenderer } from './RxnArrowPathRenderer/UnbalancedEquilibriumFilledHalfTriangleArrowRenderer.modern.js';
import { EllipticalArcFilledBowArrowRenderer } from './RxnArrowPathRenderer/EllipticalArcFilledBowArrowRenderer.modern.js';
import { provideEditorSettings } from '../../editor/editorSettings.modern.js';
import { EllipticalArcFilledTriangleArrowRenderer } from './RxnArrowPathRenderer/EllipticalArcFilledTriangleArrowRenderer.modern.js';
import { EllipticalArcOpenAngleArrowRenderer } from './RxnArrowPathRenderer/EllipticalArcOpenAngleArrowRenderer.modern.js';
import { EllipticalArcOpenHalfAngleArrowRenderer } from './RxnArrowPathRenderer/EllipticalArcOpenHalfAngleArrowRenderer.modern.js';
import { toFixed } from '../../../utilities/toFixed.modern.js';
import '../../../utilities/runAsyncAction.modern.js';
import { KetcherLogger } from '../../../utilities/KetcherLogger.modern.js';
import '../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../utilities/clipboardUtils.modern.js';
import { UnbalancedEquilibriumLargeFilledHalfBowArrowRenderer } from './RxnArrowPathRenderer/UnbalancedEquilibriumLargeFilledHalfBowArrowRenderer.modern.js';
import svgPath from 'svgpath';

const ARROW_STROKE_WIDTH = 2;
class RxnArrowRenderer extends BaseRenderer {
  arrow;
  selectionElement;
  constructor(arrow) {
    super(arrow);
    this.arrow = arrow;
    this.arrow.setRenderer(this);
  }
  get scaledPosition() {
    const startPositionInPixels = Scale.modelToCanvas(this.arrow.startPosition, this.editorSettings);
    const endPositionInPixels = Scale.modelToCanvas(this.arrow.endPosition, this.editorSettings);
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
    const angle = Vec2.radiansToDegrees(Vec2.oxAngleForVector(new Vec2(startPosition.x, startPosition.y), new Vec2(endPosition.x, endPosition.y)));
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
    const startPosition = new Vec2(0, 0);
    const macroModeScale = provideEditorSettings().macroModeScale;
    const height = (this.arrow.height ?? 0) * macroModeScale;
    let paths = [];
    switch (this.arrow.type) {
      case RxnArrowMode.OpenAngle:
        paths = OpenAngleArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case RxnArrowMode.FilledTriangle:
        paths = FilledTriangleArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case RxnArrowMode.FilledBow:
        paths = FilledBowArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case RxnArrowMode.DashedOpenAngle:
        paths = DashedOpenAngleArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case RxnArrowMode.Failed:
        paths = FailedArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case RxnArrowMode.Retrosynthetic:
        paths = RetrosyntheticArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case RxnArrowMode.BothEndsFilledTriangle:
        paths = BothEndsFilledArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case RxnArrowMode.EquilibriumFilledHalfBow:
        paths = EquilibriumFilledHalfBowArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case RxnArrowMode.EquilibriumFilledTriangle:
        paths = EquilibriumFilledTriangleArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case RxnArrowMode.EquilibriumOpenAngle:
        paths = EquilibriumOpenAngleArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case RxnArrowMode.UnbalancedEquilibriumFilledHalfBow:
        paths = UnbalancedEquilibriumFilledHalfBowArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case RxnArrowMode.UnbalancedEquilibriumOpenHalfAngle:
        paths = UnbalancedEquilibriumOpenHalfAngleArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case RxnArrowMode.UnbalancedEquilibriumLargeFilledHalfBow:
        paths = UnbalancedEquilibriumLargeFilledHalfBowArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case RxnArrowMode.UnbalancedEquilibriumFilledHalfTriangle:
        paths = UnbalancedEquilibriumFilledHalfTriangleArrowRenderer.preparePaths(startPosition, length, angle);
        break;
      case RxnArrowMode.EllipticalArcFilledBow:
        paths = EllipticalArcFilledBowArrowRenderer.preparePaths(startPosition, length, angle, height);
        break;
      case RxnArrowMode.EllipticalArcFilledTriangle:
        paths = EllipticalArcFilledTriangleArrowRenderer.preparePaths(startPosition, length, angle, height);
        break;
      case RxnArrowMode.EllipticalArcOpenAngle:
        paths = EllipticalArcOpenAngleArrowRenderer.preparePaths(startPosition, length, angle, height);
        break;
      case RxnArrowMode.EllipticalArcOpenHalfAngle:
        paths = EllipticalArcOpenHalfAngleArrowRenderer.preparePaths(startPosition, length, angle, height);
        break;
      default:
        KetcherLogger.error('Unknown RxnArrow arrow type: ', this.arrow.type);
        break;
    }
    return paths;
  }
  getSelectionContour(startPosition) {
    const macroModeScale = provideEditorSettings().macroModeScale;
    const {
      length,
      angle
    } = this.getArrowParams();
    const height = (this.arrow.height ?? 0) * macroModeScale;
    const start = startPosition ?? new Vec2(0, 0);
    const endX = start.x + length;
    const normalizedHeight = height === 0 ? undefined : height;
    const [wOffset, hOffset] = [5, normalizedHeight ?? 8];
    const path = `M${toFixed(start.x - wOffset)},${toFixed(start.y)}` + `L${toFixed(start.x - wOffset)},${toFixed(start.y - hOffset)}` + `L${toFixed(endX + wOffset)},${toFixed(start.y - hOffset)}` + `L${toFixed(endX + wOffset)},${toFixed(start.y + (height ? 0 : hOffset))}` + `L${toFixed(start.x - wOffset)},${toFixed(start.y + (height ? 0 : hOffset))}Z`;
    return svgPath(path).rotate(angle, start.x, start.y).toString();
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
    this.selectionElement = this.canvas?.insert('path', ':first-child').attr('d', selectionPathDAttr).attr('fill', SELECTION_COLOR).attr('stroke', SELECTION_COLOR).attr('class', 'dynamic-element');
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

export { RxnArrowRenderer };
//# sourceMappingURL=RxnArrowRenderer.modern.js.map
