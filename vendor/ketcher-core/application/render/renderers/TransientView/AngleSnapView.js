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

var HydrogenBond = require('../../../../domain/entities/HydrogenBond.js');
var coordinates = require('../../../editor/shared/coordinates.js');
var d3 = require('d3');
var TransientView = require('./TransientView.js');

const minimalAngleDifference = (a, b) => {
  let diff = b - a;
  while (diff <= -Math.PI) {
    diff += 2 * Math.PI;
  }
  while (diff > Math.PI) {
    diff -= 2 * Math.PI;
  }
  return diff;
};
class AngleSnapView extends TransientView.TransientView {
  static viewName = 'AngleSnapView';
  static show(transientLayer, params) {
    const {
      connectedMonomer,
      polymerBond,
      isBondLengthSnapped
    } = params;
    const connectedPosition = connectedMonomer.position;
    const movingMonomer = polymerBond.firstMonomer === connectedMonomer ? polymerBond.secondMonomer : polymerBond.firstMonomer;
    if (!movingMonomer) {
      return;
    }
    const movingPosition = movingMonomer.position;
    const connectedPositionInPixels = coordinates.Coordinates.modelToCanvas(connectedPosition);
    const movingPositionInPixels = coordinates.Coordinates.modelToCanvas(movingPosition);
    transientLayer.append('line').attr('x1', connectedPositionInPixels.x).attr('y1', connectedPositionInPixels.y).attr('x2', connectedPositionInPixels.x).attr('y2', connectedPositionInPixels.y - 40).attr('stroke', '#365CFF').attr('stroke-width', 0.5).attr('stroke-dasharray', '4').style('opacity', 0.75);
    if (!isBondLengthSnapped) {
      transientLayer.append('line').attr('x1', connectedPositionInPixels.x).attr('y1', connectedPositionInPixels.y).attr('x2', movingPositionInPixels.x).attr('y2', movingPositionInPixels.y).attr('stroke', '#365CFF').attr('stroke-width', 1).attr('stroke-dasharray', polymerBond instanceof HydrogenBond.HydrogenBond ? '2' : '0');
    }
    const bondAngle = Math.atan2(movingPositionInPixels.y - connectedPositionInPixels.y, movingPositionInPixels.x - connectedPositionInPixels.x);
    const alignerAngle = -Math.PI / 2;
    if (Math.abs(bondAngle - alignerAngle) < 1e-8) {
      return;
    }
    const startAngle = bondAngle + Math.PI / 2;
    const endAngle = alignerAngle + Math.PI / 2;
    const diff = minimalAngleDifference(startAngle, endAngle);
    const arcPath = d3.arc()({
      innerRadius: 30,
      outerRadius: 30,
      startAngle: startAngle + diff,
      endAngle: startAngle
    })?.slice(0, -1) ?? null;
    transientLayer.append('path').attr('d', arcPath).attr('transform', `translate(${connectedPositionInPixels.x}, ${connectedPositionInPixels.y})`).attr('fill', 'none').attr('opacity', 0.75).attr('stroke', '#365CFF').attr('stroke-width', 0.5).attr('marker-end', 'url(#arrow-marker-arc)');
  }
}

exports.AngleSnapView = AngleSnapView;
//# sourceMappingURL=AngleSnapView.js.map
