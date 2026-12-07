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
import { toFixed } from '../../utilities/toFixed.modern.js';
import '../../utilities/runAsyncAction.modern.js';
import '../../utilities/KetcherLogger.modern.js';
import '../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../utilities/clipboardUtils.modern.js';
import { Vec2 } from '../../domain/entities/vec2.modern.js';

class PathBuilder {
  static generatePoint(point) {
    return `${toFixed(point.x)},${toFixed(point.y)}`;
  }
  pathParts;
  constructor(initialPath) {
    this.pathParts = [];
    if (initialPath) {
      this.pathParts.push(initialPath);
    }
  }
  addMovement(to) {
    this.pathParts.push(`M${PathBuilder.generatePoint(to)}`);
    return this;
  }
  addLine(to, from) {
    if (from) {
      this.addMovement(from);
    }
    this.pathParts.push(`L${PathBuilder.generatePoint(to)}`);
    return this;
  }
  addClosedLine(to, from) {
    this.addLine(to, from);
    const index = this.pathParts.length - 1;
    this.pathParts[index] = this.pathParts[index].concat('Z');
    return this;
  }
  addQuadraticBezierCurve(control, to) {
    this.pathParts.push(`Q${PathBuilder.generatePoint(control)} ${PathBuilder.generatePoint(to)}`);
    return this;
  }
  addPathParts(pathParts) {
    this.pathParts = this.pathParts.concat(pathParts);
    return this;
  }
  addOpenArrowPathParts(start, arrowLength, tipXOffset = 7, tipYOffset = 5) {
    const endX = start.x + arrowLength;
    const end = new Vec2(endX, start.y);
    const tipX = endX - tipXOffset;
    return this.addLine(end, start).addLine({
      x: tipX,
      y: end.y - tipYOffset
    }).addLine({
      x: tipX,
      y: end.y + tipYOffset
    }, end);
  }
  addFilledTriangleArrowPathParts(start, arrowLength, triangleLength = 8, triangleWidth = 4) {
    const endX = start.x + arrowLength;
    const end = new Vec2(endX, start.y);
    const triangleBottom = new Vec2(endX - triangleLength, end.y);
    const tipX = endX - triangleLength;
    return this.addLine(start, triangleBottom).addLine({
      x: tipX,
      y: end.y - triangleWidth
    }, end).addClosedLine({
      x: tipX,
      y: end.y + triangleWidth
    });
  }
  addMultitailArrowBase(topY, bottomY, spineX, tailLength, cubicBezierOffset = 6) {
    const tailX = spineX - tailLength;
    const tailStart = spineX - cubicBezierOffset;
    return this.addMovement({
      x: tailX,
      y: topY
    }).addLine({
      x: tailStart,
      y: topY
    }).addQuadraticBezierCurve({
      x: spineX,
      y: topY
    }, {
      x: spineX,
      y: topY + cubicBezierOffset
    }).addLine({
      x: spineX,
      y: bottomY - cubicBezierOffset
    }).addQuadraticBezierCurve({
      x: spineX,
      y: bottomY
    }, {
      x: tailStart,
      y: bottomY
    }).addLine({
      x: tailX,
      y: bottomY
    });
  }
  build() {
    return this.pathParts.join(' ');
  }
}

export { PathBuilder };
//# sourceMappingURL=pathBuilder.modern.js.map
