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
var coordinates = require('../../editor/shared/coordinates.js');
var editorSettings = require('../../editor/editorSettings.js');
var vec2 = require('../../../domain/entities/vec2.js');
var constants = require('./constants.js');

class RxnPlusRenderer extends BaseRenderer.BaseRenderer {
  rxnPlus;
  selectionElement;
  constructor(rxnPlus) {
    super(rxnPlus);
    this.rxnPlus = rxnPlus;
    this.rxnPlus.setRenderer(this);
  }
  get scaledPosition() {
    return coordinates.Coordinates.modelToCanvas(this.rxnPlus.position);
  }
  get halfOfLineLength() {
    const macroModeScale = editorSettings.provideEditorSettings().macroModeScale;
    return macroModeScale / 5;
  }
  setSelectionContourAttributes(selectionContourElement, position = new vec2.Vec2(0, 0)) {
    const macroModeScale = editorSettings.provideEditorSettings().macroModeScale;
    return selectionContourElement.attr('x', position.x - macroModeScale / 4).attr('y', position.y - macroModeScale / 4).attr('width', macroModeScale / 2).attr('height', macroModeScale / 2).attr('rx', macroModeScale / 8);
  }
  show() {
    this.rootElement = this.canvas.insert('g', `.monomer`).data([this]).attr('data-testid', 'rxn-plus').attr('transform', `translate(${this.scaledPosition.x}, ${this.scaledPosition.y})`);
    const halfOfLineLength = this.halfOfLineLength;
    const pathDAttr = `M0,${-halfOfLineLength}L0,${halfOfLineLength}M${-halfOfLineLength},0L${halfOfLineLength},0`;
    this.rootElement.append('path').attr('d', pathDAttr).attr('fill', 'none').attr('stroke', '#000').attr('stroke-width', 2);
    this.appendHoverAreaElement();
    this.drawSelection();
  }
  appendHover() {
    if (!this.rootElement) {
      return;
    }
    this.hoverElement = this.rootElement.insert('rect', ':first-child').attr('fill', 'none').attr('stroke', '#0097A8').attr('stroke-width', 1.2).attr('class', 'dynamic-element');
    this.setSelectionContourAttributes(this.hoverElement);
  }
  appendHoverAreaElement() {
    if (!this.rootElement) {
      return;
    }
    this.hoverAreaElement = this.rootElement.append('rect').attr('fill', 'none').attr('stroke', 'none').attr('pointer-events', 'all').attr('class', 'dynamic-element');
    this.setSelectionContourAttributes(this.hoverAreaElement);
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
    if (this.rxnPlus.selected) {
      this.appendSelection();
    } else {
      this.removeSelection();
    }
  }
  appendSelection() {
    if (!this.rootElement) {
      return;
    }
    this.selectionElement = this.canvas?.insert('rect', ':first-child').attr('fill', constants.SELECTION_COLOR).attr('stroke', constants.SELECTION_COLOR).attr('class', 'dynamic-element');
    this.setSelectionContourAttributes(this.selectionElement, this.scaledPosition);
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

exports.RxnPlusRenderer = RxnPlusRenderer;
//# sourceMappingURL=RxnPlusRenderer.js.map
