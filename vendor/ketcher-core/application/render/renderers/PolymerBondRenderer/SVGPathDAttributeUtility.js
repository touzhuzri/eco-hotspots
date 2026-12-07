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

class SVGPathDAttributeUtility {
  static generateAbsoluteLine(x, y) {
    return `L ${x},${y}`;
  }
  static generateHorizontalAbsoluteLine(x) {
    return `H ${x}`;
  }
  static generateMoveTo(x, y) {
    return `M ${x},${y}`;
  }
  static generateQuadraticRelativeCurve(dx1, dy1, dx, dy) {
    const controlPoint = `${dx1},${dy1}`;
    const endPoint = `${dx},${dy}`;
    return `q ${controlPoint} ${endPoint}`;
  }
  static generateVerticalAbsoluteLine(y) {
    return `V ${y}`;
  }
}

exports.SVGPathDAttributeUtility = SVGPathDAttributeUtility;
//# sourceMappingURL=SVGPathDAttributeUtility.js.map
