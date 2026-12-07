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

var editorSettings = require('../../editor/editorSettings.js');
var Zoom = require('../../editor/tools/Zoom.js');
var d3 = require('d3');
var constants = require('../../editor/constants.js');

class BaseRenderer {
  drawingEntity;
  rootElement;
  bodyElement;
  hoverElement;
  hoverAreaElement;
  hoverCircleAreaElement;
  canvasWrapper;
  canvas;
  constructor(drawingEntity) {
    this.drawingEntity = drawingEntity;
    this.canvasWrapper = Zoom.ZoomTool.instance?.canvasWrapper ?? d3.select(constants.canvasSelector);
    this.canvas = Zoom.ZoomTool.instance?.canvas ?? d3.select(constants.drawnStructuresSelector);
  }
  get editorSettings() {
    return editorSettings.provideEditorSettings();
  }
  get rootBBox() {
    const rootNode = this.rootElement?.node();
    if (!rootNode) return undefined;
    return rootNode.getBBox();
  }
  get rootBoundingClientRect() {
    const rootNode = this.rootElement?.node();
    if (!rootNode) return undefined;
    return rootNode.getBoundingClientRect();
  }
  get labelTooltipText() {
    return null;
  }
  get width() {
    return this.rootBBox?.width ?? 0;
  }
  get height() {
    return this.rootBBox?.height ?? 0;
  }
  get x() {
    return this.rootBBox?.x ?? 0;
  }
  get y() {
    return this.rootBBox?.y ?? 0;
  }
  get selectionPoints() {
    return undefined;
  }
  remove() {
    this.rootElement?.remove();
    this.rootElement = undefined;
  }
  redrawHover() {
    if (this.drawingEntity.hovered) {
      const hoverElement = this.appendHover(this.hoverAreaElement);
      if (hoverElement) {
        this.hoverElement = hoverElement;
      }
    } else {
      this.removeHover();
      this.hoverElement = undefined;
    }
  }
  setVisibility(isVisible) {
    this.rootElement?.style('opacity', isVisible ? 1 : 0);
  }
  move() {
  }
}

exports.BaseRenderer = BaseRenderer;
//# sourceMappingURL=BaseRenderer.js.map
