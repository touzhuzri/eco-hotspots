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

var d3 = require('d3');
var constants = require('../constants.js');
var vec2 = require('../../../domain/entities/vec2.js');
var _ = require('lodash');
var notifyRenderComplete = require('../../render/notifyRenderComplete.js');

exports.SCROLL_POSITION = void 0;
(function (SCROLL_POSITION) {
  SCROLL_POSITION["CENTER"] = "CENTER";
  SCROLL_POSITION["BOTTOM"] = "BOTTOM";
})(exports.SCROLL_POSITION || (exports.SCROLL_POSITION = {}));
const AUTO_SCROLL_OFFSET_X = 10;
const AUTO_SCROLL_OFFSET_Y = 10;
class ZoomTool {
  canvas;
  canvasWrapper;
  zoom;
  zoomLevel;
  _zoomTransform;
  resizeObserver = null;
  drawingEntitiesManager;
  zoomEventHandlers = [];
  scrollBars;
  COLOR = '#a5afb9';
  MIN_LENGTH = 40;
  RADIUS = 2;
  MARGIN = 5;
  HORIZONTAL_DIST_TO_EDGE = 16;
  VERTICAL_DIST_TO_EDGE = 4;
  WIDTH = 4;
  MINZOOMSCALE = 0.2;
  MAXZOOMSCALE = 4;
  static _instance;
  static get instance() {
    return ZoomTool._instance;
  }
  static initInstance(drawingEntitiesManager) {
    ZoomTool._instance = new ZoomTool(drawingEntitiesManager);
    return ZoomTool._instance;
  }
  constructor(drawingEntitiesManager) {
    this.canvasWrapper = d3.select(constants.canvasSelector);
    this.canvas = d3.select(constants.drawnStructuresSelector);
    this.zoomLevel = 1;
    this._zoomTransform = new d3.ZoomTransform(1, 0, 0);
    this.drawingEntitiesManager = drawingEntitiesManager;
    this.initActions();
  }
  initActions() {
    this.zoom = d3.zoom().extent(() => {
      const rect = this.canvasWrapper.node()?.getBoundingClientRect();
      return [[0, 0], [rect?.width ?? 0, rect?.height ?? 0]];
    }).scaleExtent([this.MINZOOMSCALE, this.MAXZOOMSCALE]).wheelDelta(this.defaultWheelDelta).filter(e => {
      e.preventDefault();
      if (e.ctrlKey && e.type === 'wheel') {
        return true;
      }
      return false;
    }).on('zoom', this.zoomAction.bind(this)).on('end', () => {
      notifyRenderComplete.notifyRenderComplete();
    });
    this.canvasWrapper.call(this.zoom);
    this.canvasWrapper.on('wheel', event => {
      if (event.ctrlKey) {
        event.preventDefault();
      } else {
        this.mouseWheeled(event);
      }
    });
  }
  setZoomLevel(zoomLevel) {
    this.zoomLevel = zoomLevel;
  }
  getZoomLevel() {
    return this.zoomLevel;
  }
  setZoomTransform(transform) {
    this._zoomTransform = transform;
  }
  get zoomTransform() {
    return this._zoomTransform;
  }
  zoomAction({
    transform
  }) {
    this.canvas.attr('transform', transform);
    this.zoomLevel = transform.k;
    this._zoomTransform = transform;
    this.drawScrollBars();
    requestAnimationFrame(() => {
      this.dispatchZoomEventHandlers(transform);
    });
  }
  subscribeOnZoomEvent(zoomEventHandler) {
    this.zoomEventHandlers.push(zoomEventHandler);
  }
  unsubscribeOnZoomEvent(zoomEventHandler) {
    this.zoomEventHandlers = this.zoomEventHandlers.filter(handler => handler !== zoomEventHandler);
  }
  dispatchZoomEventHandlers(transform) {
    this.zoomEventHandlers.forEach(zoomEventHandler => {
      zoomEventHandler(transform);
    });
  }
  drawScrollBars(forceHide = false) {
    if (this.canvas.node() && this.canvasWrapper.node()) {
      this.initScrollBars();
      this.renderScrollBar(this.scrollBars.horizontal, forceHide);
      this.renderScrollBar(this.scrollBars.vertical, forceHide);
    }
  }
  renderScrollBar(scrollBar, forceHide = false) {
    const hasOffset = scrollBar.offsetStart < 0 || scrollBar.offsetEnd < 0;
    if (hasOffset && !forceHide) {
      if (scrollBar.bar) {
        this.updateScrollBarAttrs(scrollBar);
      } else {
        this.drawScrollBar(scrollBar);
      }
    } else {
      scrollBar.bar?.remove();
      scrollBar.bar = undefined;
    }
  }
  drawScrollBar(scrollBar) {
    scrollBar.bar = this.canvasWrapper.append('rect');
    const dragged = d3.drag().on('drag', this.dragged(scrollBar.name).bind(this));
    scrollBar.bar?.call(dragged);
    this.updateScrollBarAttrs(scrollBar);
  }
  updateScrollBarAttrs(scrollBar) {
    const {
      start,
      length
    } = this.calculateDynamicAttr(scrollBar);
    if (scrollBar.name === 'horizontal') {
      scrollBar.bar?.attr('x', start).attr('y', scrollBar.maxHeight - this.HORIZONTAL_DIST_TO_EDGE).attr('width', length).attr('height', this.WIDTH);
    } else {
      scrollBar.bar?.attr('x', scrollBar.maxHeight - this.VERTICAL_DIST_TO_EDGE).attr('y', start).attr('width', this.WIDTH).attr('height', length);
    }
    scrollBar.bar?.attr('rx', this.RADIUS).attr('draggable', true).attr('cursor', 'pointer').attr('stroke', this.COLOR).attr('fill', this.COLOR).attr('data-testid', scrollBar.name + '-bar').attr('class', 'dynamic-element');
  }
  calculateDynamicAttr(scrollBar) {
    const start = _.clamp(-scrollBar.offsetStart, this.MARGIN, scrollBar.maxWidth - this.MIN_LENGTH - this.MARGIN);
    const end = scrollBar.maxWidth - _.clamp(-scrollBar.offsetEnd, this.MARGIN, scrollBar.maxWidth);
    const length = Math.max(end - start, this.MIN_LENGTH);
    return {
      start,
      length
    };
  }
  dragged = name => event => {
    if (name === 'horizontal') {
      this.zoom?.translateBy(this.canvasWrapper, -event.dx, 0);
    } else {
      this.zoom?.translateBy(this.canvasWrapper, 0, -event.dy);
    }
  };
  scrollTo(position, stickToBottom = false, xOffset, yOffset, isOffsetInPercents = true, needScrollVertical = true) {
    const wrapperRect = this.canvasWrapper.node()?.getBoundingClientRect();
    const canvasWrapperHeight = wrapperRect?.height ?? 0;
    const canvasWrapperWidth = wrapperRect?.width ?? 0;
    let xOffsetValue;
    if (_.isNumber(xOffset) && !isOffsetInPercents) {
      xOffsetValue = xOffset;
    } else {
      const xOffsetOrDefault = _.isNumber(xOffset) ? xOffset : AUTO_SCROLL_OFFSET_X;
      xOffsetValue = canvasWrapperWidth * xOffsetOrDefault / 100;
    }
    let yOffsetValue;
    if (_.isNumber(yOffset) && !isOffsetInPercents) {
      yOffsetValue = yOffset;
    } else {
      const yOffsetOrDefault = _.isNumber(yOffset) ? yOffset : AUTO_SCROLL_OFFSET_Y;
      yOffsetValue = canvasWrapperHeight * yOffsetOrDefault / 100;
    }
    const offset = new vec2.Vec2(canvasWrapperWidth / 2 - xOffsetValue, canvasWrapperHeight / 2 - yOffsetValue);
    const currentY = this._zoomTransform?.y ?? 0;
    let yPosition;
    if (needScrollVertical) {
      const multiplier = stickToBottom ? -1 : 1;
      yPosition = position.y + this.unzoomValue(offset.y * multiplier);
    } else {
      yPosition = this.unzoomValue(canvasWrapperHeight / 2 - currentY);
    }
    this.zoom?.translateTo(this.canvasWrapper, position.x + this.unzoomValue(offset.x), yPosition);
  }
  scrollBy(x, y) {
    this.zoom?.translateBy(this.canvasWrapper, this.unzoomValue(x), this.unzoomValue(y));
  }
  scrollToVerticalCenter(structCenterY) {
    const centerPointOfModel = this.drawingEntitiesManager.getCurrentCenterPointOfCanvas();
    const offsetY = centerPointOfModel.y - structCenterY;
    this.zoom?.translateBy(this.canvasWrapper, 0, offsetY);
  }
  scrollToVerticalBottom() {
    this.drawScrollBars();
    if (this.scrollBars.vertical.offsetEnd < 0) {
      this.zoom?.translateBy(this.canvasWrapper, 0, this.scrollBars.vertical.offsetEnd / this.zoomLevel);
    }
  }
  mouseWheeled(event) {
    const isShiftKeydown = event.shiftKey;
    const boxNode = this.canvasWrapper.node();
    if (boxNode && (event.deltaX || event.deltaY)) {
      const x = -event.deltaX / this.zoomLevel;
      const y = -event.deltaY / this.zoomLevel;
      if (isShiftKeydown) {
        this.zoom?.translateBy(this.canvasWrapper, x - y, 0);
      } else {
        this.zoom?.translateBy(this.canvasWrapper, x, y);
      }
    }
  }
  initScrollBars() {
    const boundingBox = this.canvas.node()?.getBoundingClientRect();
    const wrapperBoundingBox = this.canvasWrapper.node()?.getBoundingClientRect();
    const canvasWrapperHeight = wrapperBoundingBox.height;
    const canvasWrapperWidth = wrapperBoundingBox.width;
    this.scrollBars = {
      horizontal: {
        name: 'horizontal',
        offsetStart: boundingBox.left - wrapperBoundingBox.left,
        offsetEnd: wrapperBoundingBox.width - boundingBox.right,
        maxWidth: canvasWrapperWidth,
        maxHeight: canvasWrapperHeight,
        bar: this.scrollBars?.horizontal?.bar
      },
      vertical: {
        name: 'vertical',
        offsetStart: boundingBox.top - wrapperBoundingBox.top,
        offsetEnd: wrapperBoundingBox.height - boundingBox.bottom,
        maxWidth: canvasWrapperHeight,
        maxHeight: canvasWrapperWidth,
        bar: this.scrollBars?.vertical?.bar
      }
    };
  }
  get zoomStep() {
    return 0.1;
  }
  zoomIn(zoomStep = this.zoomStep) {
    this.zoomToLeftTopCorner(this.zoomLevel + zoomStep);
  }
  zoomOut(zoomStep = this.zoomStep) {
    this.zoomToLeftTopCorner(this.zoomLevel - zoomStep);
  }
  zoomToLeftTopCorner(_newZoomLevel) {
    let newZoomLevel = _newZoomLevel;
    newZoomLevel = Math.min(newZoomLevel, this.MAXZOOMSCALE);
    newZoomLevel = Math.max(newZoomLevel, this.MINZOOMSCALE);
    const {
      x,
      y
    } = this._zoomTransform;
    const scaleFactor = newZoomLevel / this.zoomLevel;
    const newX = x * scaleFactor;
    const newY = y * scaleFactor;
    this.zoom?.transform(this.canvasWrapper, new d3.ZoomTransform(newZoomLevel, newX, newY));
  }
  zoomTo(zoomLevel) {
    this.zoomToLeftTopCorner(zoomLevel);
  }
  resetZoom() {
    const canvasWrapperNode = this.canvasWrapper.node();
    if (!canvasWrapperNode?.transform?.baseVal) {
      return;
    }
    this.zoom?.transform(this.canvasWrapper, new d3.ZoomTransform(1, 0, 0));
  }
  observeCanvasResize = () => {
    this.resizeObserver = new ResizeObserver(() => {
      this.drawScrollBars();
    });
    this.resizeObserver.observe(this.canvasWrapper.node());
  };
  defaultWheelDelta(event) {
    let wheelDeltaFactor = 0.002;
    if (event.deltaMode === 1) {
      wheelDeltaFactor = 0.05;
    } else if (event.deltaMode) {
      wheelDeltaFactor = 1;
    }
    return -event.deltaY * wheelDeltaFactor;
  }
  scaleCoordinates(position) {
    const newX = this._zoomTransform.applyX(position.x);
    const newY = this._zoomTransform.applyY(position.y);
    return new vec2.Vec2(newX, newY);
  }
  invertZoom(position) {
    const newX = this._zoomTransform.invertX(position.x);
    const newY = this._zoomTransform.invertY(position.y);
    return new vec2.Vec2(newX, newY);
  }
  unzoomValue(value) {
    return value / this.zoomLevel;
  }
  zoomValue(value) {
    return value * this.zoomLevel;
  }
  destroy() {
    this.scrollBars?.horizontal?.bar?.remove();
    this.scrollBars?.vertical?.bar?.remove();
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.zoom = null;
    this.zoomEventHandlers = [];
  }
  isFitToCanvasHeight(height) {
    const canvasWrapperHeight = this.canvasWrapperHeight;
    return height < this.unzoomValue(canvasWrapperHeight - canvasWrapperHeight * AUTO_SCROLL_OFFSET_Y / 100);
  }
  zoomStructureToFitHalfOfCanvas(structureBbox) {
    const MAX_AUTOSCALE = 2;
    const OFFSET_FROM_CANVAS_BORDER = 2;
    const canvasWrapperSize = this.canvasWrapperSize;
    if (structureBbox.width < canvasWrapperSize.width / 2) {
      const scale = canvasWrapperSize.width / 2 / structureBbox.width;
      this.zoomTo(Math.min(scale, MAX_AUTOSCALE));
      this.scrollTo(new vec2.Vec2(structureBbox.left, structureBbox.top), false, OFFSET_FROM_CANVAS_BORDER, OFFSET_FROM_CANVAS_BORDER);
    }
  }
  get canvasWrapperHeight() {
    const canvasWrapperBbox = this.canvasWrapper.node()?.getBoundingClientRect();
    return canvasWrapperBbox?.height ?? 0;
  }
  get canvasWrapperWidth() {
    const canvasWrapperBbox = this.canvasWrapper.node()?.getBoundingClientRect();
    return canvasWrapperBbox?.width ?? 0;
  }
  get canvasWrapperSize() {
    const canvasWrapperBbox = this.canvasWrapper.node()?.getBoundingClientRect();
    return {
      width: canvasWrapperBbox?.width ?? 0,
      height: canvasWrapperBbox?.height ?? 0
    };
  }
}

exports.ZoomTool = ZoomTool;
exports["default"] = ZoomTool;
//# sourceMappingURL=Zoom.js.map
