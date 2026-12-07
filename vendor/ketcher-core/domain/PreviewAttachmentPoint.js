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

var AttachmentPoint = require('./AttachmentPoint.js');
var util = require('../application/render/util.js');
var vec2 = require('./entities/vec2.js');

class PreviewAttachmentPoint extends AttachmentPoint.AttachmentPoint {
  connected;
  selected;
  usage;
  constructor(constructorParams) {
    super(constructorParams, true);
    this.connected = constructorParams.connected;
    this.selected = constructorParams.selected;
    this.usage = constructorParams.usage;
    this.appendAttachmentPoint();
  }
  renderAttachmentPointByCoordinates(attachmentOnBorder, attachmentPointCoordinates) {
    this.attachmentPoint = this.rootElement.insert('g', ':first-child').data([this]).style('pointer-events', 'none').style('cursor', 'pointer').attr('class', 'dynamic-element');
    const attachmentPointElement = this.attachmentPoint.append('g');
    attachmentPointElement.append('line').attr('x1', attachmentOnBorder.x).attr('y1', attachmentOnBorder.y).attr('x2', attachmentPointCoordinates.x).attr('y2', attachmentPointCoordinates.y).attr('stroke', this.stroke).attr('stroke-linecap', 'round').attr('stroke-width', '1px');
    const {
      color,
      stroke,
      fill
    } = util["default"].useLabelStyles(this.selected, this.connected, this.usage);
    const labelGroup = this.attachmentPoint?.append('g');
    const angleInRadians = vec2.Vec2.degrees_to_radians(this.initialAngle);
    const cos = Math.cos(angleInRadians);
    const sin = Math.sin(angleInRadians);
    const centerX = attachmentPointCoordinates.x - 10;
    const centerY = attachmentPointCoordinates.y - 8;
    const rectX = centerX - 10 * cos;
    const rectY = centerY - 10 * sin;
    const labelX = attachmentPointCoordinates.x - 10 * cos;
    const labelY = attachmentPointCoordinates.y - 10 * sin;
    labelGroup.append('rect').attr('x', rectX).attr('y', rectY).attr('rx', 4).attr('ry', 4).attr('width', 20).attr('height', 16).attr('fill', fill).attr('stroke', stroke).attr('stroke-width', '1px');
    labelGroup.append('text').attr('x', labelX).attr('y', labelY).attr('fill', color).attr('font-size', '10px').attr('text-anchor', 'middle').attr('alignment-baseline', 'middle').text(this.attachmentPointName);
    return this.attachmentPoint;
  }
  appendAttachmentPoint() {
    const [attachmentToBorderCoordinates, attachmentPointCoordinates] = this.getCoordinates(this.initialAngle);
    const attachmentPoint = this.renderAttachmentPointByCoordinates(attachmentToBorderCoordinates, attachmentPointCoordinates);
    this.element = attachmentPoint;
    return attachmentPoint;
  }
}

exports.PreviewAttachmentPoint = PreviewAttachmentPoint;
//# sourceMappingURL=PreviewAttachmentPoint.js.map
