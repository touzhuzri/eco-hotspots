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

var SVGPathDAttributeUtility = require('./SVGPathDAttributeUtility.js');
require('../../../../domain/constants/elements.js');
require('../../../../domain/constants/element.types.js');
require('../../../../domain/constants/generics.js');
require('../../../../domain/constants/chains.js');
require('../../../../domain/constants/monomers.js');
var layout = require('../../../../domain/constants/layout.js');

class SideChainConnectionBondRendererUtility {
  static bondEndLength = 15;
  static cellHeight = 40;
  static smoothCornerSize = 5;
  static calculatePathPartAndTurnPoint({
    cell,
    connection,
    direction,
    horizontal,
    turnPoint,
    turnPointIsUsed
  }) {
    const sin = Math.sin(direction * Math.PI / 180);
    const cos = Math.cos(direction * Math.PI / 180);
    const xOffset = layout.SnakeLayoutCellWidth / 2 * cos;
    const yOffset = this.cellHeight / 2 * sin;
    const maxXOffset = cell.connections.reduce((max, connection) => {
      return Math.max(max, connection.xOffset);
    }, 0);
    const maxYOffset = cell.connections.reduce((max, connection) => {
      const connectionYOffset = connection.yOffset || 0;
      return Math.max(max, connectionYOffset);
    }, 0);
    let endOfPathPart;
    if (horizontal && turnPointIsUsed) {
      endOfPathPart = turnPoint;
    } else {
      const {
        monomerSize,
        scaledMonomerPosition
      } = cell.monomer.renderer;
      endOfPathPart = horizontal ? scaledMonomerPosition.x + monomerSize.width / 2 + xOffset : scaledMonomerPosition.y + monomerSize.height / 2 + yOffset;
    }
    const turnPointInternal = endOfPathPart;
    if (horizontal) {
      endOfPathPart += -(connection.yOffset || 0) * 3 + cos * -connection.xOffset * 3 + cos * (maxXOffset + 1) * 3 + (maxYOffset + 1) * 3;
    }
    let pathPart = '';
    if (horizontal) {
      const absoluteLineX = endOfPathPart - this.smoothCornerSize * cos;
      pathPart += SVGPathDAttributeUtility.SVGPathDAttributeUtility.generateHorizontalAbsoluteLine(absoluteLineX) + ' ';
    } else {
      const absoluteLineY = endOfPathPart - this.smoothCornerSize * cos;
      pathPart += SVGPathDAttributeUtility.SVGPathDAttributeUtility.generateVerticalAbsoluteLine(absoluteLineY) + ' ';
    }
    pathPart += this.generateBend(cos, sin, cos, 1) + ' ';
    return {
      pathPart,
      turnPoint: turnPointInternal
    };
  }
  static generateBend(dx1, dy1, dx, dy) {
    const size = this.smoothCornerSize;
    return SVGPathDAttributeUtility.SVGPathDAttributeUtility.generateQuadraticRelativeCurve(size * dx1, size * dy1, size * dx, size * dy);
  }
}

exports.SideChainConnectionBondRendererUtility = SideChainConnectionBondRendererUtility;
//# sourceMappingURL=SideChainConnectionBondRendererUtility.js.map
