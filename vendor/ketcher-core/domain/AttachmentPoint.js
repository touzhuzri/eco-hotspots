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

var editorSingleton = require('../application/editor/editorSingleton.js');
var vec2 = require('./entities/vec2.js');
var d3 = require('d3');
require('../utilities/runAsyncAction.js');
require('../utilities/KetcherLogger.js');
require('../utilities/keynorm.js');
require('react-device-detect');
require('../utilities/clipboardUtils.js');
var assert = require('../utilities/assert.js');
var attachmentPointCalculations = require('./helpers/attachmentPointCalculations.js');
var editorEvents = require('../application/editor/editorEvents.js');
var monomers = require('./types/monomers.js');
require('./types/entities.js');
var MonomerToAtomBond = require('./entities/MonomerToAtomBond.js');
var _ = require('lodash');
var monomers$1 = require('./helpers/monomers.js');

class AttachmentPoint {
  static attachmentPointVector = 6;
  static attachmentPointLength = Math.hypot(AttachmentPoint.attachmentPointVector, AttachmentPoint.attachmentPointVector);
  static labelOffset = 3.5;
  static radius = 3;
  static dragTargetRadius = 5;
  static labelSize = {
    x: 3.5,
    y: 2.5
  };
  static DRAG_TARGET_INDICATOR_FONT_SIZE = '5px';
  static colors = {
    fillUsed: '#0097A8',
    fill: 'white',
    fillPotentially: '#167782',
    strokeUsed: '#0097A8',
    stroke: '#167782',
    strokePotentially: '#167782'
  };
  rootElement;
  attachmentPoint;
  monomer;
  bodyWidth;
  bodyHeight;
  attachmentPointName;
  canvasOffset;
  centerOfMonomer;
  element;
  hoverableArea;
  initialAngle = 0;
  isUsed;
  isDragTarget;
  isDragCircleHover;
  isSnake;
  editorEvents;
  applyZoomForPositionCalculation;
  constructor(constructorParams, skipInit) {
    this.rootElement = constructorParams.rootElement;
    this.monomer = constructorParams.monomer;
    this.bodyWidth = constructorParams.bodyWidth;
    this.bodyHeight = constructorParams.bodyHeight;
    this.canvasOffset = constructorParams.canvas.node()?.getBoundingClientRect() || new DOMRect(0, 0, 0, 0);
    this.attachmentPointName = constructorParams.attachmentPointName;
    this.centerOfMonomer = constructorParams.monomer.renderer?.center ?? new vec2.Vec2(0, 0, 0);
    this.isSnake = constructorParams.isSnake;
    this.isUsed = constructorParams.isUsed;
    this.isDragTarget = constructorParams.isDragTarget ?? false;
    this.isDragCircleHover = constructorParams.isDragCircleHover ?? false;
    this.initialAngle = constructorParams.angle;
    this.applyZoomForPositionCalculation = constructorParams.applyZoomForPositionCalculation;
    this.editorEvents = editorEvents.editorEvents;
    this.attachmentPoint = null;
    if (!skipInit) {
      this.appendAttachmentPoint();
    }
  }
  get fill() {
    if (this.isDragTarget || this.monomer.isAttachmentPointPotentiallyUsed(this.attachmentPointName)) {
      return AttachmentPoint.colors.fillPotentially;
    } else if (this.monomer.isAttachmentPointUsed(this.attachmentPointName)) {
      return AttachmentPoint.colors.fillUsed;
    } else {
      return AttachmentPoint.colors.fill;
    }
  }
  get stroke() {
    if (this.monomer.isAttachmentPointPotentiallyUsed(this.attachmentPointName)) {
      return AttachmentPoint.colors.strokePotentially;
    } else if (this.monomer.isAttachmentPointUsed(this.attachmentPointName)) {
      return AttachmentPoint.colors.strokeUsed;
    } else {
      return AttachmentPoint.colors.stroke;
    }
  }
  removeAttachmentPoint() {
    this.element?.remove();
  }
  renderAttachmentPointByCoordinates(attachmentOnBorder, attachmentPointCoordinates, labelCoordinatesOnMonomer) {
    const fill = this.fill;
    const stroke = this.stroke;
    this.attachmentPoint = this.rootElement.append('g').data([this]).style('pointer-events', 'none').style('cursor', 'pointer').attr('class', 'dynamic-element');
    const attachmentPointElement = this.attachmentPoint.append('g');
    attachmentPointElement.append('line').attr('x1', attachmentOnBorder.x).attr('y1', attachmentOnBorder.y).attr('x2', attachmentPointCoordinates.x).attr('y2', attachmentPointCoordinates.y).attr('stroke', this.isDragTarget ? '#167782' : stroke).attr('stroke-linecap', 'round').attr('stroke-width', '1px');
    let circleStroke = 'white';
    if (this.isDragTarget) {
      circleStroke = '#167782';
    } else if (fill === 'white') {
      circleStroke = '#0097A8';
    }
    attachmentPointElement.append('circle').attr('r', this.isDragCircleHover ? AttachmentPoint.dragTargetRadius : AttachmentPoint.radius).attr('cx', attachmentPointCoordinates.x).attr('cy', attachmentPointCoordinates.y).attr('stroke', circleStroke).attr('stroke-width', '1px').attr('data-testid', 'monomer-attachment-point').attr('data-attachment-point-alias', this.attachmentPointName).attr('data-parent-monomer-id', this.monomer.id).attr('data-monomerid', this.monomer.id).attr('fill', this.isDragTarget ? 'white' : fill);
    const labelGroup = this.attachmentPoint.append('text');
    labelGroup.text(this.attachmentPointName).attr('x', labelCoordinatesOnMonomer.x).attr('y', labelCoordinatesOnMonomer.y).style('font-size', '6px').style('fill', '#585858').style('user-select', 'none');
    return this.attachmentPoint;
  }
  renderHoverableArea(monomerCenter, attachmentPointCenter, angleDegrees, hasBond) {
    if (!this.element) {
      return;
    }
    const rotation = angleDegrees + 90;
    const halfWidth = 8;
    const areaHeight = Math.hypot(monomerCenter.x - attachmentPointCenter.x, monomerCenter.y - attachmentPointCenter.y);
    const points = [{
      x: -AttachmentPoint.radius,
      y: AttachmentPoint.radius + 2
    }, {
      x: AttachmentPoint.radius,
      y: AttachmentPoint.radius + 2
    }, {
      x: halfWidth,
      y: -areaHeight + 10
    }, {
      x: -halfWidth,
      y: -areaHeight + 10
    }, {
      x: -AttachmentPoint.radius,
      y: AttachmentPoint.radius + 2
    }];
    const lineFunction = d3.line().x(({
      x
    }) => x).y(({
      y
    }) => y);
    const hoverableAreaElement = this.element.append('g');
    hoverableAreaElement.append('path').attr('d', lineFunction(points) + 'z').attr('stroke', 'black').attr('stroke-width', '1px').attr('fill', '#0097A8').style('opacity', '0').style('pointer-events', hasBond ? 'none' : 'auto').attr('transform', `translate(${attachmentPointCenter.x},${attachmentPointCenter.y})rotate(${rotation})`);
    hoverableAreaElement.on('mouseover', event => {
      event.attachmentPointName = this.attachmentPointName;
      this.editorEvents.mouseOverAttachmentPoint.dispatch(event);
    }).on('mouseleave', event => {
      this.editorEvents.mouseLeaveAttachmentPoint.dispatch(event);
    }).on('mousemove', event => {
      this.editorEvents.mouseMoveAttachmentPoint.dispatch(event);
    }).on('mousedown', event => {
      event.attachmentPointName = this.attachmentPointName;
      this.editorEvents.mouseDownAttachmentPoint.dispatch(event);
    }).on('mouseup', event => {
      event.attachmentPointName = this.attachmentPointName;
      this.editorEvents.mouseUpAttachmentPoint.dispatch(event);
    });
    return hoverableAreaElement;
  }
  appendAttachmentPoint() {
    let angleDegrees;
    let angleRadians;
    const polymerBond = this.monomer.attachmentPointsToBonds[this.attachmentPointName];
    const editor = editorSingleton.provideEditorInstance();
    const firstMonomer = polymerBond instanceof MonomerToAtomBond.MonomerToAtomBond ? polymerBond.monomer : polymerBond?.firstMonomer;
    const flip = this.monomer.id === firstMonomer?.id;
    const isAttachmentpointR1 = this.attachmentPointName === monomers.AttachmentPointName.R1;
    const isAttachmentpointR2 = this.attachmentPointName === monomers.AttachmentPointName.R2;
    if (!polymerBond) {
      angleDegrees = this.initialAngle;
    } else if (!(polymerBond instanceof MonomerToAtomBond.MonomerToAtomBond) && !monomers$1.isBondBetweenSugarAndBaseOfRna(polymerBond) && (this.isSnake && !polymerBond.isHorizontal || editor.mode.modeName === 'snake-layout-mode' && polymerBond.isSideChainConnection)) {
      const bondRenderer = polymerBond?.renderer;
      const sideConnectionEndpointDirection = bondRenderer.getSideConnectionEndpointAngle(this.monomer);
      if (isAttachmentpointR1) {
        angleRadians = Math.PI * 2;
      } else if (isAttachmentpointR2) {
        angleRadians = Math.PI;
      } else if (_.isNumber(sideConnectionEndpointDirection)) {
        angleRadians = sideConnectionEndpointDirection;
      } else {
        angleRadians = this.rotateToAngle(polymerBond, flip);
      }
      angleDegrees = vec2.Vec2.radiansToDegrees(angleRadians);
    } else {
      angleRadians = this.rotateToAngle(polymerBond, flip);
      angleDegrees = vec2.Vec2.radiansToDegrees(angleRadians);
    }
    const [attachmentToBorderCoordinates, attachmentPointCoordinates, labelCoordinates] = this.getCoordinates(angleDegrees);
    const attachmentToCenterCoordinates = attachmentPointCalculations.canvasToMonomerCoordinates(this.centerOfMonomer, this.centerOfMonomer, this.bodyWidth, this.bodyHeight);
    const attachmentPoint = this.renderAttachmentPointByCoordinates(attachmentToBorderCoordinates, attachmentPointCoordinates, labelCoordinates);
    this.element = attachmentPoint;
    const hoverableArea = this.renderHoverableArea(attachmentToCenterCoordinates, attachmentPointCoordinates, angleDegrees, Boolean(polymerBond));
    this.hoverableArea = hoverableArea;
    return attachmentPoint;
  }
  raise() {
    this.element?.raise();
  }
  updateAttachmentPointStyleForHover() {
    this.attachmentPoint?.select('line').style('stroke', this.stroke);
    this.attachmentPoint?.select('circle').style('fill', this.fill).attr('stroke', this.fill === 'white' ? '#0097A8' : 'white');
  }
  rotateToAngle(polymerBond, flip = false) {
    let angleRadians;
    if (flip) {
      angleRadians = vec2.Vec2.oxAngleForVector(polymerBond.endPosition, polymerBond.position);
    } else {
      angleRadians = vec2.Vec2.oxAngleForVector(polymerBond.position, polymerBond.endPosition);
    }
    return angleRadians;
  }
  getCoordinates(angleDegrees) {
    const [pointOnBorder, pointOfAttachment, labelPoint] = this.catchThePoint(angleDegrees);
    const attachmentToBorderCoordinates = attachmentPointCalculations.canvasToMonomerCoordinates(pointOnBorder, this.centerOfMonomer, this.bodyWidth, this.bodyHeight);
    const attachmentPointCoordinates = attachmentPointCalculations.canvasToMonomerCoordinates(pointOfAttachment, this.centerOfMonomer, this.bodyWidth, this.bodyHeight);
    const labelCoordinates = attachmentPointCalculations.canvasToMonomerCoordinates(labelPoint, this.centerOfMonomer, this.bodyWidth, this.bodyHeight);
    return [attachmentToBorderCoordinates, attachmentPointCoordinates, labelCoordinates];
  }
  updateCoords() {
    const polymerBond = this.monomer.attachmentPointsToBonds[this.attachmentPointName];
    if (!polymerBond || polymerBond instanceof MonomerToAtomBond.MonomerToAtomBond) {
      return;
    }
    const flip = this.monomer.id === polymerBond?.firstMonomer?.id;
    const angleRadians = this.rotateToAngle(polymerBond, flip);
    const angleDegrees = vec2.Vec2.radiansToDegrees(angleRadians);
    const [attachmentToBorderCoordinates, attachmentPointCoordinates, labelCoordinates] = this.getCoordinates(angleDegrees);
    this.attachmentPoint?.select('line').attr('x1', attachmentToBorderCoordinates.x).attr('y1', attachmentToBorderCoordinates.y).attr('x2', attachmentPointCoordinates.x).attr('y2', attachmentPointCoordinates.y);
    this.attachmentPoint?.select('circle').attr('cx', attachmentPointCoordinates.x).attr('cy', attachmentPointCoordinates.y).attr('stroke', 'white').attr('fill', AttachmentPoint.colors.fillPotentially);
    this.attachmentPoint?.select('text').attr('x', labelCoordinates.x).attr('y', labelCoordinates.y);
  }
  catchThePoint(rotationAngle) {
    assert.assert(this.monomer.renderer);
    const currentMonomerCenter = {
      x: this.monomer.renderer.center.x,
      y: this.monomer.renderer.center.y
    };
    this.initialAngle = rotationAngle;
    const findPointOnMonomerBorder = attachmentPointCalculations.getSearchFunction(this.initialAngle - 180, this.canvasOffset, this.monomer);
    const applyZoomForPositionCalculation = this.applyZoomForPositionCalculation;
    const pointOnBorder = findPointOnMonomerBorder(currentMonomerCenter, (this.bodyWidth + this.bodyHeight) / 2, applyZoomForPositionCalculation);
    const [labelPoint, pointOfAttachment] = attachmentPointCalculations.findLabelPoint(pointOnBorder, this.initialAngle - 180, AttachmentPoint.attachmentPointLength, AttachmentPoint.labelOffset, AttachmentPoint.labelSize, this.isUsed);
    return [pointOnBorder, pointOfAttachment, labelPoint];
  }
  getElement() {
    return this.element;
  }
  getAttachmentPointName() {
    return this.attachmentPointName;
  }
  getHoverableArea() {
    return this.hoverableArea;
  }
  getAngle() {
    if (this.initialAngle < 0 && this.isUsed) {
      return this.initialAngle + 360;
    }
    return this.initialAngle;
  }
}

exports.AttachmentPoint = AttachmentPoint;
//# sourceMappingURL=AttachmentPoint.js.map
