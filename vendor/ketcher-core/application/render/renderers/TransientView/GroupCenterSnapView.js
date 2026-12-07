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

var coordinates = require('../../../editor/shared/coordinates.js');
require('../../../../domain/constants/elements.js');
require('../../../../domain/constants/element.types.js');
require('../../../../domain/constants/generics.js');
require('../../../../domain/constants/chains.js');
var monomers = require('../../../../domain/constants/monomers.js');

class GroupCentersnapView {
  static viewName = 'GroupCentersnapView';
  static show(transientLayer, params) {
    const {
      absoluteSnapPosition,
      isVertical,
      monomerPair
    } = params;
    const snapPositionInPixels = coordinates.Coordinates.modelToCanvas(absoluteSnapPosition);
    const LINE_LENGTH = 80;
    transientLayer.append('circle').attr('cx', snapPositionInPixels.x).attr('cy', snapPositionInPixels.y).attr('r', 6).attr('fill', 'darkgreen').attr('stroke-width', 0);
    if (isVertical && Math.abs(monomerPair[0].position.y - monomerPair[1].position.y) > monomers.MonomerSize * 2 || Math.abs(monomerPair[0].position.x - monomerPair[1].position.x) < monomers.MonomerSize * 2) {
      const rightMonomerPosition = monomerPair[0].position.x > monomerPair[1].position.x ? monomerPair[0].position : monomerPair[1].position;
      const rightMonomerPositionInPixels = coordinates.Coordinates.modelToCanvas(rightMonomerPosition);
      const mostRightPointX = Math.abs(rightMonomerPositionInPixels.x) + LINE_LENGTH;
      transientLayer.append('line').attr('x1', snapPositionInPixels.x).attr('y1', snapPositionInPixels.y).attr('x2', mostRightPointX).attr('y2', snapPositionInPixels.y).attr('stroke', 'darkgreen').attr('stroke-width', 0.5).attr('stroke-dasharray', 4);
      monomerPair.forEach(monomer => {
        const monomerPositionInPixels = coordinates.Coordinates.modelToCanvas(monomer.position);
        transientLayer.append('line').attr('x1', monomerPositionInPixels.x).attr('y1', monomerPositionInPixels.y).attr('x2', mostRightPointX).attr('y2', monomerPositionInPixels.y).attr('stroke', '#365CFF').attr('stroke-width', 0.5).attr('stroke-dasharray', 4);
        transientLayer.append('line').attr('x1', mostRightPointX).attr('y1', monomerPositionInPixels.y).attr('x2', mostRightPointX).attr('y2', snapPositionInPixels.y).attr('stroke', '#365CFF').attr('stroke-width', 0.5).attr('marker-end', 'url(#arrow-marker-arc)').style('opacity', 0.75);
      });
    } else {
      const bottomMonomerPosition = monomerPair[0].position.y > monomerPair[1].position.y ? monomerPair[0].position : monomerPair[1].position;
      const bottomMonomerPositionInPixels = coordinates.Coordinates.modelToCanvas(bottomMonomerPosition);
      transientLayer.append('line').attr('x1', snapPositionInPixels.x).attr('y1', snapPositionInPixels.y).attr('x2', snapPositionInPixels.x).attr('y2', bottomMonomerPositionInPixels.y + LINE_LENGTH).attr('stroke', 'darkgreen').attr('stroke-width', 0.5).attr('stroke-dasharray', 4);
      monomerPair.forEach(monomer => {
        const monomerPositionInPixels = coordinates.Coordinates.modelToCanvas(monomer.position);
        transientLayer.append('line').attr('x1', monomerPositionInPixels.x).attr('y1', monomerPositionInPixels.y).attr('x2', monomerPositionInPixels.x).attr('y2', bottomMonomerPositionInPixels.y + LINE_LENGTH).attr('stroke', '#365CFF').attr('stroke-width', 0.5).attr('stroke-dasharray', 4);
        transientLayer.append('line').attr('x1', monomerPositionInPixels.x).attr('y1', bottomMonomerPositionInPixels.y + LINE_LENGTH).attr('x2', snapPositionInPixels.x).attr('y2', bottomMonomerPositionInPixels.y + LINE_LENGTH).attr('stroke', '#365CFF').attr('stroke-width', 0.5).attr('marker-end', 'url(#arrow-marker-arc)').style('opacity', 0.75);
      });
    }
  }
}

exports.GroupCentersnapView = GroupCentersnapView;
//# sourceMappingURL=GroupCenterSnapView.js.map
