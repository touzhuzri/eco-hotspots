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
import { provideEditorSettings } from '../../editor/editorSettings.modern.js';
import { ZoomTool } from '../../editor/tools/Zoom.modern.js';
import { select } from 'd3';
import { canvasSelector, drawnStructuresSelector } from '../../editor/constants.modern.js';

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
    this.canvasWrapper = ZoomTool.instance?.canvasWrapper ?? select(canvasSelector);
    this.canvas = ZoomTool.instance?.canvas ?? select(drawnStructuresSelector);
  }
  get editorSettings() {
    return provideEditorSettings();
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

export { BaseRenderer };
//# sourceMappingURL=BaseRenderer.modern.js.map
