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

var rxnArrow = require('../../domain/entities/rxnArrow.js');
var vec2 = require('../../domain/entities/vec2.js');
var options = require('./options.js');
var raphaelExt = require('./raphael-ext.js');
var svgPath = require('svgpath');
var util = require('./util.js');
var toFixed = require('../../utilities/toFixed.js');
require('../../utilities/runAsyncAction.js');
require('../../utilities/KetcherLogger.js');
require('../../utilities/keynorm.js');
require('react-device-detect');
require('../../utilities/clipboardUtils.js');
var pathBuilder = require('./pathBuilder.js');

function _interopDefaultLegacy (e) { return e && typeof e === 'object' && 'default' in e ? e : { 'default': e }; }

var svgPath__default = /*#__PURE__*/_interopDefaultLegacy(svgPath);

const ARROW_HEAD_LENGHT = 0.25;
const ARROW_HEAD_WIDTH = 0.125;
const ARROW_HEAD_ATTR = 0.1;
const ARROW_OFFSET = 0.1;
const ARROW_DASH_INTERVAL = 0.0875;
const ARROW_FAIL_SIGN_WIDTH = 0.2;
const ARROW_UNBALANCED_OFFSET = 0.2;
function getArrowHeadDimensions(options$1) {
  const {
    microModeScale
  } = options.getOptionsWithConvertedUnits(options$1);
  return {
    arrowHeadLength: ARROW_HEAD_LENGHT * microModeScale,
    arrowHeadWidth: ARROW_HEAD_WIDTH * microModeScale,
    arrowHeadAttr: ARROW_HEAD_ATTR * microModeScale,
    arrowOffset: ARROW_OFFSET * microModeScale
  };
}
function getUnbalancedArrowHeadOffset(options$1) {
  const {
    microModeScale
  } = options.getOptionsWithConvertedUnits(options$1);
  return ARROW_UNBALANCED_OFFSET * microModeScale;
}
function rectangle(paper, points) {
  return paper.rect(toFixed.toFixed(Math.min(points[0].x, points[1].x)), toFixed.toFixed(Math.min(points[0].y, points[1].y)), toFixed.toFixed(Math.abs(points[1].x - points[0].x)), toFixed.toFixed(Math.abs(points[1].y - points[0].y)));
}
function rectangleArrowHighlightAndSelection(_paper, {
  pos: [start],
  height
}, length, angle) {
  const endX = start.x + length;
  const [wOffset, hOffset] = [5, height || 8];
  const path = `M${toFixed.toFixed(start.x - wOffset)},${toFixed.toFixed(start.y)}` + `L${toFixed.toFixed(start.x - wOffset)},${toFixed.toFixed(start.y - hOffset)}` + `L${toFixed.toFixed(endX + wOffset)},${toFixed.toFixed(start.y - hOffset)}` + `L${toFixed.toFixed(endX + wOffset)},${toFixed.toFixed(start.y + (height ? 0 : hOffset))}` + `L${toFixed.toFixed(start.x - wOffset)},${toFixed.toFixed(start.y + (height ? 0 : hOffset))}Z`;
  return svgPath__default["default"](path).rotate(angle, start.x, start.y).toString();
}
function ellipse(paper, points) {
  const rad = vec2.Vec2.diff(points[1], points[0]);
  const rx = rad.x / 2;
  const ry = rad.y / 2;
  return paper.ellipse(points[0].x + rx, points[0].y + ry, Math.abs(rx), Math.abs(ry));
}
function polyline(paper, points) {
  const path = ['M', points[0].x, points[0].y];
  for (const point of points.slice(1)) {
    path.push('L', point.x, point.y);
  }
  return paper.path(path);
}
function line(paper, points) {
  const path = ['M', points[0].x, points[0].y];
  path.push('L', points[1].x, points[1].y);
  return paper.path(path);
}
function arrow(paper, item, length, angle, options, isResizing) {
  const shouldApplySnappingStyle = isResizing && ['0', '-0', '90', '-90', '180', '-180'].includes(angle.toFixed());
  switch (item.mode) {
    case rxnArrow.RxnArrowMode.OpenAngle:
      {
        return arrowOpenAngle(paper, item, length, angle, options, shouldApplySnappingStyle);
      }
    case rxnArrow.RxnArrowMode.FilledTriangle:
      {
        return arrowFilledTriangle(paper, item, length, angle, options, shouldApplySnappingStyle);
      }
    case rxnArrow.RxnArrowMode.FilledBow:
      {
        return arrowFilledBow(paper, item, length, angle, options, shouldApplySnappingStyle);
      }
    case rxnArrow.RxnArrowMode.DashedOpenAngle:
      {
        return arrowDashedOpenAngle(paper, item, length, angle, options, shouldApplySnappingStyle);
      }
    case rxnArrow.RxnArrowMode.Failed:
      {
        return arrowFailed(paper, item, length, angle, options, shouldApplySnappingStyle);
      }
    case rxnArrow.RxnArrowMode.Retrosynthetic:
      {
        return arrowRetrosynthetic(paper, item, length, angle, options, shouldApplySnappingStyle);
      }
    case rxnArrow.RxnArrowMode.BothEndsFilledTriangle:
      {
        return arrowBothEndsFilledTriangle(paper, item, length, angle, options, shouldApplySnappingStyle);
      }
    case rxnArrow.RxnArrowMode.EquilibriumFilledHalfBow:
      {
        return arrowEquilibriumFilledHalfBow(paper, item, length, angle, options, shouldApplySnappingStyle);
      }
    case rxnArrow.RxnArrowMode.EquilibriumFilledTriangle:
      {
        return arrowEquilibriumFilledTriangle(paper, item, length, angle, options, shouldApplySnappingStyle);
      }
    case rxnArrow.RxnArrowMode.EquilibriumOpenAngle:
      {
        return arrowEquilibriumOpenAngle(paper, item, length, angle, options, shouldApplySnappingStyle);
      }
    case rxnArrow.RxnArrowMode.UnbalancedEquilibriumFilledHalfBow:
      {
        return arrowUnbalancedEquilibriumFilledHalfBow(paper, item, length, angle, options, shouldApplySnappingStyle);
      }
    case rxnArrow.RxnArrowMode.UnbalancedEquilibriumOpenHalfAngle:
      {
        return arrowUnbalancedEquilibriumOpenHalfAngle(paper, item, length, angle, options, shouldApplySnappingStyle);
      }
    case rxnArrow.RxnArrowMode.UnbalancedEquilibriumLargeFilledHalfBow:
      {
        return arrowUnbalancedEquilibriumLargeFilledHalfBow(paper, item, length, angle, options, shouldApplySnappingStyle);
      }
    case rxnArrow.RxnArrowMode.UnbalancedEquilibriumFilledHalfTriangle:
      {
        return arrowUnbalancedEquilibriumFilledHalfTriangle(paper, item, length, angle, options, shouldApplySnappingStyle);
      }
    case rxnArrow.RxnArrowMode.EllipticalArcFilledBow:
      {
        return arrowEllipticalArcFilledBow(paper, item, length, angle, options, shouldApplySnappingStyle);
      }
    case rxnArrow.RxnArrowMode.EllipticalArcFilledTriangle:
      {
        return arrowEllipticalArcFilledTriangle(paper, item, length, angle, options, shouldApplySnappingStyle);
      }
    case rxnArrow.RxnArrowMode.EllipticalArcOpenAngle:
      {
        return arrowEllipticalArcOpenAngle(paper, item, length, angle, options, shouldApplySnappingStyle);
      }
    case rxnArrow.RxnArrowMode.EllipticalArcOpenHalfAngle:
      {
        return arrowEllipticalArcOpenHalfAngle(paper, item, length, angle, options, shouldApplySnappingStyle);
      }
  }
}
function arrowEllipticalArcFilledBow(paper, {
  pos: [start],
  height
}, arrowLength, arrowAngle, options, shouldApplySnappingStyle) {
  const direction = height >= 0 ? 1 : -1;
  const {
    arrowHeadLength,
    arrowHeadWidth,
    arrowHeadAttr
  } = getArrowHeadDimensions(options);
  const length = direction * arrowHeadLength;
  const width = direction * arrowHeadWidth;
  const attr = direction * arrowHeadAttr;
  const endX = start.x + arrowLength;
  const path = `M${toFixed.toFixed(start.x)},${toFixed.toFixed(start.y)}` + `A${arrowLength / 2},${height},${0},${0},${direction > 0 ? 1 : 0},${toFixed.toFixed(endX)},${toFixed.toFixed(start.y)}` + `L${toFixed.toFixed(endX - width)},${toFixed.toFixed(start.y - length)}` + `l${toFixed.toFixed(width)},${toFixed.toFixed(attr)}` + `l${toFixed.toFixed(width)},${toFixed.toFixed(-attr)}` + `l${toFixed.toFixed(-width)},${length}`;
  const transformedPath = svgPath__default["default"](path).rotate(arrowAngle, start.x, start.y).toString();
  return paper.path(transformedPath).attr({
    ...options.lineattr,
    ...(shouldApplySnappingStyle && {
      stroke: options.arrowSnappingStyle.stroke
    })
  });
}
function arrowEllipticalArcFilledTriangle(paper, {
  pos: [start],
  height
}, arrowLength, arrowAngle, options, shouldApplySnappingStyle) {
  const {
    arrowHeadLength,
    arrowHeadWidth
  } = getArrowHeadDimensions(options);
  const direction = height >= 0 ? 1 : -1;
  const triangleLength = direction * arrowHeadLength;
  const triangleWidth = direction * arrowHeadWidth;
  const endX = start.x + arrowLength;
  const path = `M${toFixed.toFixed(start.x)},${toFixed.toFixed(start.y)}` + `A${arrowLength / 2},${height},${0},${0},${direction > 0 ? 1 : 0},${toFixed.toFixed(endX)},${toFixed.toFixed(start.y)}` + `L${toFixed.toFixed(endX - triangleWidth)},${toFixed.toFixed(start.y - triangleLength)}` + `l${toFixed.toFixed(triangleLength)},${toFixed.toFixed(0)}` + `l${toFixed.toFixed(-triangleWidth)},${toFixed.toFixed(triangleLength)}`;
  const transformedPath = svgPath__default["default"](path).rotate(arrowAngle, start.x, start.y).toString();
  return paper.path(transformedPath).attr({
    ...options.lineattr,
    ...(shouldApplySnappingStyle && {
      stroke: options.arrowSnappingStyle.stroke
    })
  });
}
function arrowEllipticalArcOpenAngle(paper, {
  pos: [start],
  height
}, arrowLength, arrowAngle, options, shouldApplySnappingStyle) {
  const direction = height >= 0 ? 1 : -1;
  const {
    arrowHeadLength,
    arrowHeadWidth
  } = getArrowHeadDimensions(options);
  const width = direction * arrowHeadWidth;
  const length = direction * arrowHeadLength;
  const endX = start.x + arrowLength;
  const path = `M${toFixed.toFixed(start.x)},${toFixed.toFixed(start.y)}` + `A${arrowLength / 2},${height},${0},${0},${direction > 0 ? 1 : 0},${toFixed.toFixed(endX)},${toFixed.toFixed(start.y)}` + `L${toFixed.toFixed(endX - width)},${toFixed.toFixed(start.y - length)}` + `M${toFixed.toFixed(endX)},${toFixed.toFixed(start.y)}` + `L${toFixed.toFixed(endX + width)}, ${toFixed.toFixed(start.y - length)}`;
  const transformedPath = svgPath__default["default"](path).rotate(arrowAngle, start.x, start.y).toString();
  return paper.path(transformedPath).attr({
    ...options.lineattr,
    ...(shouldApplySnappingStyle && {
      stroke: options.arrowSnappingStyle.stroke
    })
  });
}
function arrowEllipticalArcOpenHalfAngle(paper, {
  pos: [start],
  height
}, arrowLength, arrowAngle, options, shouldApplySnappingStyle) {
  const direction = height >= 0 ? 1 : -1;
  const {
    arrowHeadLength,
    arrowHeadWidth
  } = getArrowHeadDimensions(options);
  const width = direction * arrowHeadWidth;
  const length = direction * arrowHeadLength;
  const endX = start.x + arrowLength;
  const path = `M${toFixed.toFixed(start.x)},${toFixed.toFixed(start.y)}` + `A${arrowLength / 2},${height},${0},${0},${direction > 0 ? 1 : 0}, ${toFixed.toFixed(endX)},${toFixed.toFixed(start.y)}` + `L${toFixed.toFixed(endX + width)}, ${toFixed.toFixed(start.y - length)}`;
  const transformedPath = svgPath__default["default"](path).rotate(arrowAngle, start.x, start.y).toString();
  return paper.path(transformedPath).attr({
    ...options.lineattr,
    ...(shouldApplySnappingStyle && {
      stroke: options.arrowSnappingStyle.stroke
    })
  });
}
function arrowOpenAngle(paper, {
  pos: [start]
}, arrowLength, arrowAngle, options, shouldApplySnappingStyle) {
  const {
    arrowHeadAttr,
    arrowHeadLength
  } = getArrowHeadDimensions(options);
  const pathBuilder$1 = new pathBuilder.PathBuilder().addOpenArrowPathParts(start, arrowLength, arrowHeadLength, arrowHeadAttr);
  const transformedPath = svgPath__default["default"](pathBuilder$1.build()).rotate(arrowAngle, start.x, start.y).toString();
  return paper.path(transformedPath).attr({
    ...options.lineattr,
    ...(shouldApplySnappingStyle && {
      stroke: options.arrowSnappingStyle.stroke
    })
  });
}
function arrowFilledTriangle(paper, {
  pos: [start]
}, arrowLength, arrowAngle, options, shouldApplySnappingStyle) {
  const {
    arrowHeadLength,
    arrowHeadWidth
  } = getArrowHeadDimensions(options);
  const endX = start.x + arrowLength;
  const path = `M${toFixed.toFixed(start.x)},${toFixed.toFixed(start.y)}` + `L${toFixed.toFixed(endX)},${toFixed.toFixed(start.y)}` + `L${toFixed.toFixed(endX - arrowHeadLength)},${toFixed.toFixed(start.y + arrowHeadWidth)}` + `L${toFixed.toFixed(endX - arrowHeadLength)},${toFixed.toFixed(start.y - arrowHeadWidth)}` + `L${toFixed.toFixed(endX)},${toFixed.toFixed(start.y)}Z`;
  const transformedPath = svgPath__default["default"](path).rotate(arrowAngle, start.x, start.y).toString();
  return paper.path(transformedPath).attr({
    ...options.lineattr,
    fill: '#000',
    ...(shouldApplySnappingStyle && options.arrowSnappingStyle)
  });
}
function arrowFilledBow(paper, {
  pos: [start]
}, arrowLength, arrowAngle, options, shouldApplySnappingStyle) {
  const {
    arrowHeadLength,
    arrowHeadWidth,
    arrowHeadAttr
  } = getArrowHeadDimensions(options);
  const endX = start.x + arrowLength;
  const path = `M${toFixed.toFixed(start.x)},${toFixed.toFixed(start.y)}` + `L${toFixed.toFixed(endX)},${toFixed.toFixed(start.y)}` + `L${toFixed.toFixed(endX - arrowHeadLength)},${toFixed.toFixed(start.y + arrowHeadWidth)}` + `L${toFixed.toFixed(endX - arrowHeadLength + arrowHeadAttr)},${toFixed.toFixed(start.y)}` + `L${toFixed.toFixed(endX - arrowHeadLength)},${toFixed.toFixed(start.y - arrowHeadWidth)}` + `L${toFixed.toFixed(endX)},${toFixed.toFixed(start.y)}Z`;
  const transformedPath = svgPath__default["default"](path).rotate(arrowAngle, start.x, start.y).toString();
  return paper.path(transformedPath).attr({
    ...options.lineattr,
    fill: '#000',
    ...(shouldApplySnappingStyle && options.arrowSnappingStyle)
  });
}
function arrowDashedOpenAngle(paper, {
  pos: [start]
}, arrowLength, arrowAngle, options$1, shouldApplySnappingStyle) {
  const {
    arrowHeadLength,
    arrowHeadWidth
  } = getArrowHeadDimensions(options$1);
  const {
    microModeScale
  } = options.getOptionsWithConvertedUnits(options$1);
  const dashInterval = ARROW_DASH_INTERVAL * microModeScale;
  const path = [];
  const endX = start.x + arrowLength;
  for (let i = 0; i < arrowLength / dashInterval; i++) {
    if (i % 2) {
      path.push(`L${toFixed.toFixed(start.x + i * dashInterval)},${toFixed.toFixed(start.y)}`);
    } else {
      path.push(`M${toFixed.toFixed(start.x + i * dashInterval)},${toFixed.toFixed(start.y)}`);
    }
  }
  path.push(`M${toFixed.toFixed(endX)},${toFixed.toFixed(start.y)}` + `L${toFixed.toFixed(endX - arrowHeadLength)},${toFixed.toFixed(start.y + arrowHeadWidth)}` + `M${toFixed.toFixed(endX)},${toFixed.toFixed(start.y)}` + `L${toFixed.toFixed(endX - arrowHeadLength)},${toFixed.toFixed(start.y - arrowHeadWidth)}`);
  const transformedPath = svgPath__default["default"](path.join('')).rotate(arrowAngle, start.x, start.y).toString();
  return paper.path(transformedPath).attr({
    ...options$1.lineattr,
    fill: '#000',
    ...(shouldApplySnappingStyle && options$1.arrowSnappingStyle)
  });
}
function arrowFailed(paper, {
  pos: [start]
}, arrowLength, arrowAngle, options$1, shouldApplySnappingStyle) {
  const {
    arrowHeadLength,
    arrowHeadWidth,
    arrowHeadAttr
  } = getArrowHeadDimensions(options$1);
  const {
    microModeScale
  } = options.getOptionsWithConvertedUnits(options$1);
  const failSignWidth = ARROW_FAIL_SIGN_WIDTH * microModeScale;
  const endX = start.x + arrowLength;
  const arrowCenter = endX - (endX - start.x) / 2;
  const path = [];
  path.push(`M${toFixed.toFixed(start.x)},${toFixed.toFixed(start.y)}` + `L${toFixed.toFixed(endX)},${toFixed.toFixed(start.y)}` + `L${toFixed.toFixed(endX - arrowHeadLength)},${toFixed.toFixed(start.y + arrowHeadWidth)}` + `L${toFixed.toFixed(endX - arrowHeadLength + arrowHeadAttr)},${toFixed.toFixed(start.y)}` + `L${toFixed.toFixed(endX - arrowHeadLength)},${toFixed.toFixed(start.y - arrowHeadWidth)}` + `L${toFixed.toFixed(endX)},${toFixed.toFixed(start.y)}Z`);
  path.push(`M${toFixed.toFixed(arrowCenter + failSignWidth)},${toFixed.toFixed(start.y + failSignWidth)}` + `L${toFixed.toFixed(arrowCenter - failSignWidth)},${toFixed.toFixed(start.y - failSignWidth)}`);
  path.push(`M${toFixed.toFixed(arrowCenter + failSignWidth)},${toFixed.toFixed(start.y - failSignWidth)}` + `L${toFixed.toFixed(arrowCenter - failSignWidth)},${toFixed.toFixed(start.y + failSignWidth)}`);
  const transformedPath = svgPath__default["default"](path.join('')).rotate(arrowAngle, start.x, start.y).toString();
  return paper.path(transformedPath).attr({
    ...options$1.lineattr,
    fill: '#000',
    ...(shouldApplySnappingStyle && options$1.arrowSnappingStyle)
  });
}
function arrowRetrosynthetic(paper, {
  pos: [start]
}, arrowLength, arrowAngle, options, shouldApplySnappingStyle) {
  const {
    arrowHeadLength,
    arrowHeadWidth,
    arrowOffset
  } = getArrowHeadDimensions(options);
  const endX = start.x + arrowLength;
  const path = [];
  path.push(`M${toFixed.toFixed(start.x)},${toFixed.toFixed(start.y - arrowOffset)}` + `L${toFixed.toFixed(endX)},${toFixed.toFixed(start.y - arrowOffset)}` + `L${toFixed.toFixed(endX - arrowHeadLength)},${toFixed.toFixed(start.y - arrowHeadWidth - arrowOffset)}` + `L${toFixed.toFixed(endX + arrowHeadLength)},${toFixed.toFixed(start.y)}`);
  path.push(`M${toFixed.toFixed(start.x)},${toFixed.toFixed(start.y + arrowOffset)}` + `L${toFixed.toFixed(endX)},${toFixed.toFixed(start.y + arrowOffset)}` + `L${toFixed.toFixed(endX - arrowHeadLength)},${toFixed.toFixed(start.y + arrowHeadWidth + arrowOffset)}` + `L${toFixed.toFixed(endX + arrowHeadLength)},${toFixed.toFixed(start.y)}`);
  const transformedPath = svgPath__default["default"](path.join('')).rotate(arrowAngle, start.x, start.y).toString();
  return paper.path(transformedPath).attr({
    ...options.lineattr,
    ...(shouldApplySnappingStyle && {
      stroke: options.arrowSnappingStyle.stroke
    })
  });
}
function arrowBothEndsFilledTriangle(paper, {
  pos: [start]
}, arrowLength, arrowAngle, options, shouldApplySnappingStyle) {
  const {
    arrowHeadLength,
    arrowHeadWidth
  } = getArrowHeadDimensions(options);
  const endX = start.x + arrowLength;
  const path = `M${toFixed.toFixed(start.x)},${toFixed.toFixed(start.y)}` + `L${toFixed.toFixed(endX)},${toFixed.toFixed(start.y)}` + `L${toFixed.toFixed(endX - arrowHeadLength)},${toFixed.toFixed(start.y + arrowHeadWidth)}` + `L${toFixed.toFixed(endX - arrowHeadLength)},${toFixed.toFixed(start.y - arrowHeadWidth)}` + `L${toFixed.toFixed(endX)},${toFixed.toFixed(start.y)}` + `M${toFixed.toFixed(start.x)},${toFixed.toFixed(start.y)}` + `L${toFixed.toFixed(start.x + arrowHeadLength)},${toFixed.toFixed(start.y - arrowHeadWidth)}` + `L${toFixed.toFixed(start.x + arrowHeadLength)},${toFixed.toFixed(start.y + arrowHeadWidth)}` + `L${toFixed.toFixed(start.x)},${toFixed.toFixed(start.y)}`;
  const transformedPath = svgPath__default["default"](path).rotate(arrowAngle, start.x, start.y).toString();
  return paper.path(transformedPath).attr({
    ...options.lineattr,
    fill: '#000',
    ...(shouldApplySnappingStyle && options.arrowSnappingStyle)
  });
}
function arrowEquilibriumFilledHalfBow(paper, {
  pos: [start]
}, arrowLength, arrowAngle, options, shouldApplySnappingStyle) {
  const {
    arrowHeadLength,
    arrowHeadAttr,
    arrowOffset,
    arrowHeadWidth
  } = getArrowHeadDimensions(options);
  const endX = start.x + arrowLength;
  const path = [];
  path.push(`M${toFixed.toFixed(start.x)},${toFixed.toFixed(start.y - arrowOffset)}` + `L${toFixed.toFixed(endX)},${toFixed.toFixed(start.y - arrowOffset)}` + `L${toFixed.toFixed(endX - arrowHeadLength)},${toFixed.toFixed(start.y - arrowHeadWidth - arrowOffset)}` + `L${toFixed.toFixed(endX - arrowHeadLength + arrowHeadAttr)},${toFixed.toFixed(start.y - arrowOffset)}Z`);
  path.push(`M${toFixed.toFixed(endX)},${toFixed.toFixed(start.y + arrowOffset)}` + `L${toFixed.toFixed(start.x)},${toFixed.toFixed(start.y + arrowOffset)}` + `L${toFixed.toFixed(start.x + arrowHeadLength)},${toFixed.toFixed(start.y + arrowHeadWidth + arrowOffset)}` + `L${toFixed.toFixed(start.x + arrowHeadLength - arrowHeadAttr)},${start.y + arrowOffset}Z`);
  const transformedPath = svgPath__default["default"](path.join('')).rotate(arrowAngle, start.x, start.y).toString();
  return paper.path(transformedPath).attr({
    ...options.lineattr,
    fill: '#000',
    ...(shouldApplySnappingStyle && options.arrowSnappingStyle)
  });
}
function arrowEquilibriumFilledTriangle(paper, {
  pos: [start]
}, arrowLength, arrowAngle, options, shouldApplySnappingStyle) {
  const {
    arrowHeadLength,
    arrowOffset,
    arrowHeadWidth
  } = getArrowHeadDimensions(options);
  const endX = start.x + arrowLength;
  const path = [];
  path.push(`M${toFixed.toFixed(start.x)},${toFixed.toFixed(start.y - arrowOffset)}` + `L${toFixed.toFixed(endX)},${toFixed.toFixed(start.y - arrowOffset)}` + `L${toFixed.toFixed(endX - arrowHeadLength)},${toFixed.toFixed(start.y + arrowHeadWidth - arrowOffset)}` + `L${toFixed.toFixed(endX - arrowHeadLength)},${toFixed.toFixed(start.y - arrowHeadWidth - arrowOffset)}` + `L${toFixed.toFixed(endX)},${toFixed.toFixed(start.y - arrowOffset)}Z`);
  path.push(`M${toFixed.toFixed(endX)},${toFixed.toFixed(start.y + arrowOffset)}` + `L${toFixed.toFixed(start.x)},${toFixed.toFixed(start.y + arrowOffset)}` + `L${toFixed.toFixed(start.x + arrowHeadLength)},${toFixed.toFixed(start.y + arrowHeadWidth + arrowOffset)}` + `L${toFixed.toFixed(start.x + arrowHeadLength)},${toFixed.toFixed(start.y - arrowHeadWidth + arrowOffset)}` + `L${toFixed.toFixed(start.x)},${toFixed.toFixed(start.y + arrowOffset)}Z`);
  const transformedPath = svgPath__default["default"](path.join('')).rotate(arrowAngle, start.x, start.y).toString();
  return paper.path(transformedPath).attr({
    ...options.lineattr,
    fill: '#000',
    ...(shouldApplySnappingStyle && options.arrowSnappingStyle)
  });
}
function arrowEquilibriumOpenAngle(paper, {
  pos: [start]
}, arrowLength, arrowAngle, options, shouldApplySnappingStyle) {
  const {
    arrowHeadLength,
    arrowHeadWidth,
    arrowOffset
  } = getArrowHeadDimensions(options);
  const endX = start.x + arrowLength;
  const path = [];
  path.push(`M${toFixed.toFixed(start.x)},${toFixed.toFixed(start.y - arrowOffset)}` + `L${toFixed.toFixed(endX)},${toFixed.toFixed(start.y - arrowOffset)}` + `L${toFixed.toFixed(endX - arrowHeadLength)},${toFixed.toFixed(start.y - arrowHeadWidth - arrowOffset)}`);
  path.push(`M${toFixed.toFixed(start.x)},${toFixed.toFixed(start.y + arrowOffset)}` + `L${toFixed.toFixed(endX)},${toFixed.toFixed(start.y + arrowOffset)}` + `M${toFixed.toFixed(start.x)},${toFixed.toFixed(start.y + arrowOffset)}` + `L${toFixed.toFixed(start.x + arrowHeadLength)},${toFixed.toFixed(start.y + arrowOffset + arrowHeadWidth)}`);
  const transformedPath = svgPath__default["default"](path.join('')).rotate(arrowAngle, start.x, start.y).toString();
  return paper.path(transformedPath).attr({
    ...options.lineattr,
    ...(shouldApplySnappingStyle && {
      stroke: options.arrowSnappingStyle.stroke
    })
  });
}
function arrowUnbalancedEquilibriumFilledHalfBow(paper, {
  pos: [start]
}, arrowLength, arrowAngle, options, shouldApplySnappingStyle) {
  const {
    arrowHeadLength,
    arrowHeadWidth,
    arrowOffset,
    arrowHeadAttr
  } = getArrowHeadDimensions(options);
  const unbalanceVal = getUnbalancedArrowHeadOffset(options);
  const endX = start.x + arrowLength;
  const path = [];
  path.push(`M${toFixed.toFixed(start.x)},${toFixed.toFixed(start.y - arrowOffset)}` + `L${toFixed.toFixed(endX)},${toFixed.toFixed(start.y - arrowOffset)}` + `L${toFixed.toFixed(endX - arrowHeadLength)},${toFixed.toFixed(start.y - arrowHeadWidth - arrowOffset)}` + `L${toFixed.toFixed(endX - arrowHeadLength + arrowHeadAttr)},${toFixed.toFixed(start.y - arrowOffset)}Z`);
  path.push(`M${toFixed.toFixed(endX - unbalanceVal)},${toFixed.toFixed(start.y + arrowOffset)}` + `L${toFixed.toFixed(start.x + unbalanceVal)},${toFixed.toFixed(start.y + arrowOffset)}` + `L${toFixed.toFixed(start.x + unbalanceVal + arrowHeadLength)},${toFixed.toFixed(start.y + arrowHeadWidth + arrowOffset)}` + `L${toFixed.toFixed(start.x + unbalanceVal + arrowHeadLength - arrowHeadAttr)},${start.y + arrowOffset}Z`);
  const transformedPath = svgPath__default["default"](path.join('')).rotate(arrowAngle, start.x, start.y).toString();
  return paper.path(transformedPath).attr({
    ...options.lineattr,
    fill: '#000',
    ...(shouldApplySnappingStyle && options.arrowSnappingStyle)
  });
}
function arrowUnbalancedEquilibriumOpenHalfAngle(paper, {
  pos: [start]
}, arrowLength, arrowAngle, options, shouldApplySnappingStyle) {
  const {
    arrowHeadLength,
    arrowHeadWidth,
    arrowOffset
  } = getArrowHeadDimensions(options);
  const unbalanceVal = getUnbalancedArrowHeadOffset(options);
  const endX = start.x + arrowLength;
  const path = [];
  path.push(`M${toFixed.toFixed(start.x)},${toFixed.toFixed(start.y - arrowOffset)}` + `L${toFixed.toFixed(endX)},${toFixed.toFixed(start.y - arrowOffset)}` + `L${toFixed.toFixed(endX - arrowHeadLength)},${toFixed.toFixed(start.y - arrowHeadWidth - arrowOffset)}`);
  path.push(`M${toFixed.toFixed(start.x + unbalanceVal)},${toFixed.toFixed(start.y + arrowOffset)}` + `L${toFixed.toFixed(endX - unbalanceVal)},${toFixed.toFixed(start.y + arrowOffset)}` + `M${toFixed.toFixed(start.x + unbalanceVal)},${toFixed.toFixed(start.y + arrowOffset)}` + `L${toFixed.toFixed(start.x + arrowHeadLength + unbalanceVal)},${toFixed.toFixed(start.y + arrowOffset + arrowHeadWidth)}`);
  const transformedPath = svgPath__default["default"](path.join('')).rotate(arrowAngle, start.x, start.y).toString();
  return paper.path(transformedPath).attr({
    ...options.lineattr,
    ...(shouldApplySnappingStyle && {
      stroke: options.arrowSnappingStyle.stroke
    })
  });
}
function arrowUnbalancedEquilibriumLargeFilledHalfBow(paper, {
  pos: [start]
}, arrowLength, arrowAngle, options, shouldApplySnappingStyle) {
  const {
    arrowHeadLength,
    arrowHeadWidth: arrowHeadWidthNormal,
    arrowOffset,
    arrowHeadAttr
  } = getArrowHeadDimensions(options);
  const unbalanceVal = getUnbalancedArrowHeadOffset(options);
  const arrowHeadWidth = arrowHeadWidthNormal * 1.5;
  const endX = start.x + arrowLength;
  const path = [];
  path.push(`M${toFixed.toFixed(start.x)},${toFixed.toFixed(start.y - arrowOffset)}` + `L${toFixed.toFixed(endX)},${toFixed.toFixed(start.y - arrowOffset)}` + `L${toFixed.toFixed(endX - arrowHeadLength)},${toFixed.toFixed(start.y - arrowHeadWidth - arrowOffset)}` + `L${toFixed.toFixed(endX - arrowHeadLength + arrowHeadAttr)},${toFixed.toFixed(start.y - arrowOffset)}Z`);
  path.push(`M${toFixed.toFixed(start.x + unbalanceVal)},${toFixed.toFixed(start.y + arrowOffset)}` + `L${toFixed.toFixed(endX - unbalanceVal)},${toFixed.toFixed(start.y + arrowOffset)}` + `M${toFixed.toFixed(start.x + unbalanceVal)},${toFixed.toFixed(start.y + arrowOffset)}` + `L${toFixed.toFixed(start.x + arrowHeadLength + unbalanceVal)},${toFixed.toFixed(start.y + arrowHeadWidth + arrowOffset)}` + `L${toFixed.toFixed(start.x + arrowHeadLength - arrowHeadAttr + unbalanceVal)},${start.y + arrowOffset}Z`);
  const transformedPath = svgPath__default["default"](path.join('')).rotate(arrowAngle, start.x, start.y).toString();
  return paper.path(transformedPath).attr({
    ...options.lineattr,
    fill: '#000',
    ...(shouldApplySnappingStyle && options.arrowSnappingStyle)
  });
}
function arrowUnbalancedEquilibriumFilledHalfTriangle(paper, {
  pos: [start]
}, arrowLength, arrowAngle, options, shouldApplySnappingStyle) {
  const {
    arrowHeadLength,
    arrowHeadWidth,
    arrowOffset
  } = getArrowHeadDimensions(options);
  const unbalanceVal = getUnbalancedArrowHeadOffset(options);
  const endX = start.x + arrowLength;
  const path = [];
  path.push(`M${toFixed.toFixed(start.x)},${toFixed.toFixed(start.y - arrowOffset)}` + `L${toFixed.toFixed(endX)},${toFixed.toFixed(start.y - arrowOffset)}` + `L${toFixed.toFixed(endX - arrowHeadLength)},${toFixed.toFixed(start.y - arrowHeadWidth - arrowOffset)}` + `L${toFixed.toFixed(endX - arrowHeadLength)},${toFixed.toFixed(start.y - arrowOffset)}Z`);
  path.push(`M${toFixed.toFixed(start.x + unbalanceVal)},${toFixed.toFixed(start.y + arrowOffset)}` + `L${toFixed.toFixed(endX - unbalanceVal)},${toFixed.toFixed(start.y + arrowOffset)}` + `M${toFixed.toFixed(start.x + unbalanceVal)},${toFixed.toFixed(start.y + arrowOffset)}` + `L${toFixed.toFixed(start.x + arrowHeadLength + unbalanceVal)},${toFixed.toFixed(start.y + arrowHeadWidth + arrowOffset)}` + `L${toFixed.toFixed(start.x + arrowHeadLength + unbalanceVal)},${start.y + arrowOffset}Z`);
  const transformedPath = svgPath__default["default"](path.join('')).rotate(arrowAngle, start.x, start.y).toString();
  return paper.path(transformedPath).attr({
    ...options.lineattr,
    fill: '#000',
    ...(shouldApplySnappingStyle && options.arrowSnappingStyle)
  });
}
function plus(paper, point, options) {
  const s = options.microModeScale / 5;
  return paper.path('M{0},{4}L{0},{5}M{2},{1}L{3},{1}', toFixed.toFixed(point.x), toFixed.toFixed(point.y), toFixed.toFixed(point.x - s), toFixed.toFixed(point.x + s), toFixed.toFixed(point.y - s), toFixed.toFixed(point.y + s)).attr(options.lineattr);
}
function bondSingle(paper, halfBond1, halfBond2, options, isSnapping, color = '#000') {
  const a = halfBond1.p;
  const b = halfBond2.p;
  return paper.path(makeStroke(a, b)).attr(options.lineattr).attr({
    fill: color,
    stroke: color
  }).attr(isSnapping ? options.bondSnappingStyle : {});
}
function bondSingleUp(paper, a, b2, b3, options, isSnapping, color = '#000') {
  return paper.path('M{0},{1}L{2},{3}L{4},{5}Z', toFixed.toFixed(a.x), toFixed.toFixed(a.y), toFixed.toFixed(b2.x), toFixed.toFixed(b2.y), toFixed.toFixed(b3.x), toFixed.toFixed(b3.y)).attr(options.lineattr).attr({
    fill: color,
    stroke: color
  }).attr(isSnapping ? options.bondSnappingStyle : {});
}
function bondSingleStereoBold(paper, a1, a2, a3, a4, options, isSnapping, color = '#000') {
  const bond = paper.path('M{0},{1}L{2},{3}L{4},{5}L{6},{7}Z', toFixed.toFixed(a1.x), toFixed.toFixed(a1.y), toFixed.toFixed(a2.x), toFixed.toFixed(a2.y), toFixed.toFixed(a3.x), toFixed.toFixed(a3.y), toFixed.toFixed(a4.x), toFixed.toFixed(a4.y)).attr(options.lineattr).attr({
    stroke: color,
    fill: color
  }).attr(isSnapping ? options.bondSnappingStyle : {});
  return bond;
}
function bondDoubleStereoBold(paper, sgBondPath, b1, b2, options, isSnapping, color = '#000') {
  return paper.set([sgBondPath, paper.path('M{0},{1}L{2},{3}', toFixed.toFixed(b1.x), toFixed.toFixed(b1.y), toFixed.toFixed(b2.x), toFixed.toFixed(b2.y)).attr(options.lineattr).attr({
    stroke: color,
    fill: color
  }).attr(isSnapping ? options.bondSnappingStyle : {})]);
}
function bondSingleDown(paper, halfBond1, d, nlines, step, options, isSnapping, color = '#000') {
  const a = halfBond1.p;
  const n = halfBond1.norm;
  const bsp = 0.7 * options.stereoBond;
  let path = '';
  let p;
  let q;
  let r;
  for (let i = 0; i < nlines; ++i) {
    r = a.addScaled(d, step * i);
    p = r.addScaled(n, bsp * (i + 0.5) / (nlines - 0.5));
    q = r.addScaled(n, -bsp * (i + 0.5) / (nlines - 0.5));
    path += makeStroke(p, q);
  }
  return paper.path(path).attr(options.lineattr).attr({
    fill: color,
    stroke: color
  }).attr(isSnapping ? options.bondSnappingStyle : {});
}
function bondSingleEither(paper, halfBond1, d, nlines, step, options, isSnapping, color = '#000') {
  const a = halfBond1.p;
  const n = halfBond1.norm;
  const bsp = 0.7 * options.stereoBond;
  let path = 'M' + toFixed.toFixed(a.x) + ',' + toFixed.toFixed(a.y);
  let r;
  for (let i = 0; i < nlines; ++i) {
    r = a.addScaled(d, step * (i + 0.5)).addScaled(n, (i & 1 ? -1 : +1) * bsp * (i + 0.5) / (nlines - 0.5));
    path += 'L' + toFixed.toFixed(r.x) + ',' + toFixed.toFixed(r.y);
  }
  return paper.path(path).attr(options.lineattr).attr({
    stroke: color
  }).attr(isSnapping ? options.bondSnappingStyle : {});
}
function bondDouble(paper, a1, a2, b1, b2, cisTrans, options, isSnapping) {
  return paper.path(cisTrans ? 'M{0},{1}L{6},{7}M{4},{5}L{2},{3}' : 'M{0},{1}L{2},{3}M{4},{5}L{6},{7}', toFixed.toFixed(a1.x), toFixed.toFixed(a1.y), toFixed.toFixed(b1.x), toFixed.toFixed(b1.y), toFixed.toFixed(a2.x), toFixed.toFixed(a2.y), toFixed.toFixed(b2.x), toFixed.toFixed(b2.y)).attr(options.lineattr).attr(isSnapping ? options.bondSnappingStyle : {});
}
function bondSingleOrDouble(paper, halfBond1, halfBond2, nSect, options, isSnapping) {
  const a = halfBond1.p;
  const b = halfBond2.p;
  const n = halfBond1.norm;
  const bsp = options.bondSpace / 2;
  let path = '';
  let pi;
  let pp = a;
  for (let i = 1; i <= nSect; ++i) {
    pi = vec2.Vec2.lc2(a, (nSect - i) / nSect, b, i / nSect);
    if (i & 1) {
      path += makeStroke(pp, pi);
    } else {
      path += makeStroke(pp.addScaled(n, bsp), pi.addScaled(n, bsp));
      path += makeStroke(pp.addScaled(n, -bsp), pi.addScaled(n, -bsp));
    }
    pp = pi;
  }
  return paper.path(path).attr(options.lineattr).attr(isSnapping ? options.bondSnappingStyle : {});
}
function bondTriple(paper, halfBond1, halfBond2, options, isSnapping, color = '#000') {
  const a = halfBond1.p;
  const b = halfBond2.p;
  const n = halfBond1.norm;
  const a2 = a.addScaled(n, options.bondSpace);
  const b2 = b.addScaled(n, options.bondSpace);
  const a3 = a.addScaled(n, -options.bondSpace);
  const b3 = b.addScaled(n, -options.bondSpace);
  return paper.path(makeStroke(a, b) + makeStroke(a2, b2) + makeStroke(a3, b3)).attr(options.lineattr).attr({
    fill: color,
    stroke: color
  }).attr(isSnapping ? options.bondSnappingStyle : {});
}
function bondAromatic(paper, paths, bondShift, options, isSnapping) {
  const l1 = paper.path(paths[0]).attr(options.lineattr).attr(isSnapping ? options.bondSnappingStyle : {});
  const l2 = paper.path(paths[1]).attr(options.lineattr).attr(isSnapping ? options.bondSnappingStyle : {});
  if (bondShift !== undefined && bondShift !== null) {
    (bondShift > 0 ? l1 : l2).attr({
      'stroke-dasharray': '- '
    });
  }
  return paper.set([l1, l2]);
}
function bondAny(paper, halfBond1, halfBond2, options, isSnapping) {
  const a = halfBond1.p;
  const b = halfBond2.p;
  return paper.path(makeStroke(a, b)).attr(options.lineattr).attr({
    'stroke-dasharray': '- '
  }).attr(isSnapping ? options.bondSnappingStyle : {});
}
function bondHydrogen(paper, halfBond1, halfBond2, options, isSnapping) {
  const a = halfBond1.p;
  const b = halfBond2.p;
  return paper.path(makeStroke(a, b)).attr(options.lineattr).attr({
    'stroke-dasharray': '.',
    'stroke-linecap': 'square'
  }).attr(isSnapping ? options.bondSnappingStyle : {});
}
function bondDative(paper, halfBond1, halfBond2, options, isSnapping) {
  const a = halfBond1.p;
  const b = halfBond2.p;
  if (Number.isNaN(a.x) || Number.isNaN(a.y) || Number.isNaN(b.x) || Number.isNaN(b.y)) {
    return paper.path('');
  }
  const directionVec = vec2.Vec2.diff(b, a);
  if (directionVec.length() < 5) {
    const angleDegrees = Math.atan2(directionVec.y, directionVec.x) * (180 / Math.PI);
    return drawArrowSymbol(paper, b, options, angleDegrees);
  }
  return paper.path(makeStroke(a, b)).attr(options.lineattr).attr({
    'arrow-end': 'block-midium-long'
  }).attr(isSnapping ? options.bondSnappingStyle : {});
}
function drawArrowSymbol(paper, point, options, angleDegrees) {
  const baseSize = options.microModeScale * 0.1;
  const arrowHalfWidth = baseSize / 1.32;
  const arrowHeight = baseSize * 2.5;
  const arrowBasePath = `M0,0 L${-arrowHeight},${-arrowHalfWidth} L${-arrowHeight},${arrowHalfWidth} Z`;
  const finalPath = svgPath__default["default"](arrowBasePath).rotate(angleDegrees, 0, 0).translate(point.x, point.y).toString();
  return paper.path(finalPath).attr({
    ...options.lineattr,
    'stroke-width': 0,
    fill: options.lineattr.stroke
  });
}
function reactingCenter(paper, points, options) {
  let pathDesc = '';
  for (const [index, point] of points.entries()) {
    if (index % 2 === 0) {
      const nextPoint = points[index + 1];
      if (nextPoint) {
        pathDesc += makeStroke(point, nextPoint);
      }
    }
  }
  return paper.path(pathDesc).attr(options.lineattr);
}
function bondMark(paper, point, mark, options) {
  const path = paper.text(point.x, point.y, mark).attr({
    font: options.font,
    'font-size': options.fontszsubInPx,
    fill: '#000'
  });
  const rbb = util["default"].relBox(path.getBBox());
  recenterText(path, rbb);
  return path;
}
function radicalCap(paper, point1, options) {
  const s = options.lineWidth * 0.9;
  const dw = s;
  const dh = 2 * s;
  return paper.path('M{0},{1}L{2},{3}L{4},{5}', toFixed.toFixed(point1.x - dw), toFixed.toFixed(point1.y + dh), toFixed.toFixed(point1.x), toFixed.toFixed(point1.y), toFixed.toFixed(point1.x + dw), toFixed.toFixed(point1.y + dh)).attr({
    stroke: '#000',
    'stroke-width': options.lineWidth * 0.7,
    'stroke-linecap': 'square',
    'stroke-linejoin': 'miter'
  });
}
function radicalBullet(paper, point1, options) {
  return paper.circle(toFixed.toFixed(point1.x), toFixed.toFixed(point1.y), options.lineWidth).attr({
    stroke: null,
    fill: '#000'
  });
}
function bracket(paper, bracketAngleDirection, bracketDirection, bondCenter, bracketWidth, bracketHeight, options) {
  bracketWidth = bracketWidth || 0.25;
  bracketHeight = bracketHeight || 1;
  const halfBracketHeight = 0.5;
  const bracketPoint0 = bondCenter.addScaled(bracketDirection, -halfBracketHeight * bracketHeight);
  const bracketPoint1 = bondCenter.addScaled(bracketDirection, halfBracketHeight * bracketHeight);
  const bracketArc0 = bracketPoint0.addScaled(bracketAngleDirection, -bracketWidth);
  const bracketArc1 = bracketPoint1.addScaled(bracketAngleDirection, -bracketWidth);
  return paper.path('M{0},{1}L{2},{3}L{4},{5}L{6},{7}', toFixed.toFixed(bracketArc0.x), toFixed.toFixed(bracketArc0.y), toFixed.toFixed(bracketPoint0.x), toFixed.toFixed(bracketPoint0.y), toFixed.toFixed(bracketPoint1.x), toFixed.toFixed(bracketPoint1.y), toFixed.toFixed(bracketArc1.x), toFixed.toFixed(bracketArc1.y)).attr(options.sgroupBracketStyle);
}
function selectionRectangle(paper, point1, point2, options) {
  return paper.rect(toFixed.toFixed(Math.min(point1.x, point2.x)), toFixed.toFixed(Math.min(point1.y, point2.y)), toFixed.toFixed(Math.abs(point2.x - point1.x)), toFixed.toFixed(Math.abs(point2.y - point1.y))).attr(options.lassoStyle);
}
function selectionPolygon(paper, r, options) {
  const v = r[r.length - 1];
  let pstr = 'M' + toFixed.toFixed(v.x) + ',' + toFixed.toFixed(v.y);
  for (const point of r) {
    pstr += 'L' + toFixed.toFixed(point.x) + ',' + toFixed.toFixed(point.y);
  }
  return paper.path(pstr).attr(options.lassoStyle);
}
function selectionLine(paper, point1, point2, options) {
  return paper.path(makeStroke(point1, point2)).attr(options.lassoStyle);
}
function makeStroke(point1, point2) {
  return 'M' + toFixed.toFixed(point1.x) + ',' + toFixed.toFixed(point1.y) + 'L' + toFixed.toFixed(point2.x) + ',' + toFixed.toFixed(point2.y) + '	';
}
function dashedPath(point1, point2, dash) {
  let t0 = 0;
  const t1 = vec2.Vec2.dist(point1, point2);
  const d = vec2.Vec2.diff(point2, point1).normalized();
  let black = true;
  let path = '';
  let i = 0;
  while (t0 < t1) {
    const len = dash[i % dash.length];
    const t2 = t0 + Math.min(len, t1 - t0);
    if (black) {
      path += 'M ' + point1.addScaled(d, t0).coordStr() + ' L ' + point1.addScaled(d, t2).coordStr();
    }
    t0 += len;
    black = !black;
    i++;
  }
  return path;
}
function aromaticBondPaths(a2, a3, b2, b3, mask, dash) {
  const l1 = dash && mask & 1 ? dashedPath(a2, b2, dash) : makeStroke(a2, b2);
  const l2 = dash && mask & 2 ? dashedPath(a3, b3, dash) : makeStroke(a3, b3);
  return [l1, l2];
}
function recenterText(path, relativeBox) {
  if (raphaelExt["default"].vml) {
    const gap = relativeBox.height * 0.16;
    path.translateAbs(0, gap);
    relativeBox.y += gap;
  }
}
function rgroupAttachmentPoint(paper, shiftedAtomPositionVector, attachmentPointEnd, directionVector, options) {
  const linePath = paper.path('M{0},{1}L{2},{3}', toFixed.toFixed(shiftedAtomPositionVector.x), toFixed.toFixed(shiftedAtomPositionVector.y), toFixed.toFixed(attachmentPointEnd.x), toFixed.toFixed(attachmentPointEnd.y));
  const curvePath = paper.path(getSvgCurveShapeAttachmentPoint(attachmentPointEnd, directionVector, options.microModeScale));
  const resultShape = paper.set([curvePath, linePath]).attr(options.lineattr).attr({
    'stroke-width': options.bondThicknessInPx
  });
  return resultShape;
}
const AP_PATH_SCALE = 39.8;
const AP_WAVE_HALF_PERP = 13.1;
const AP_WAVE_FAR_ALONG = 5.2;
function getSvgCurveShapeAttachmentPoint(centerPosition, directionVector, basicSize) {
  const attachmentPointSvgPathString = `M13 1.5l-1.5 3.7c-0.3 0.8-1.5 0.8-1.9 0l-1.7-4.4c-0.3-0.8-1.5-0.8-1.9 0l-1.7 4.4c-0.3 0.8-1.5 0.8-1.8 0l-1.8-4.4c-0.3-0.8-1.5-0.8-1.9 0l-1.7 4.4c-0.3 0.8-1.5 0.8-1.9 0l-1.7-4.4c-0.3-0.8-1.5-0.8-1.9 0l-1.6 4.2c-0.3 0.9-1.6 0.8-1.9 0l-1.2-3.5`;
  const shapeScale = basicSize / AP_PATH_SCALE;
  const angleDegrees = Math.atan2(directionVector.y, directionVector.x) * 180 / Math.PI - 90;
  return svgPath__default["default"](attachmentPointSvgPathString).rotate(angleDegrees).scale(shapeScale).translate(centerPosition.x, centerPosition.y).toString();
}
function rgroupAttachmentPointLabel(paper, labelPosition, labelText, options, fill) {
  const labelPath = paper.text(labelPosition.x, labelPosition.y, labelText).attr({
    font: options.font,
    'font-size': options.fontszInPx * 0.9,
    fill
  });
  return labelPath;
}
var draw = {
  recenterText,
  arrow,
  plus,
  aromaticBondPaths,
  bondSingle,
  bondSingleUp,
  bondSingleStereoBold,
  bondDoubleStereoBold,
  bondSingleDown,
  bondSingleEither,
  bondDouble,
  bondSingleOrDouble,
  bondTriple,
  bondAromatic,
  bondAny,
  bondHydrogen,
  bondDative,
  reactingCenter,
  bondMark,
  radicalCap,
  radicalBullet,
  bracket,
  selectionRectangle,
  selectionPolygon,
  selectionLine,
  ellipse,
  rectangle,
  rectangleArrowHighlightAndSelection,
  polyline,
  line,
  rgroupAttachmentPoint,
  rgroupAttachmentPointLabel
};

exports.AP_PATH_SCALE = AP_PATH_SCALE;
exports.AP_WAVE_FAR_ALONG = AP_WAVE_FAR_ALONG;
exports.AP_WAVE_HALF_PERP = AP_WAVE_HALF_PERP;
exports.ARROW_DASH_INTERVAL = ARROW_DASH_INTERVAL;
exports.ARROW_FAIL_SIGN_WIDTH = ARROW_FAIL_SIGN_WIDTH;
exports.ARROW_HEAD_ATTR = ARROW_HEAD_ATTR;
exports.ARROW_HEAD_LENGHT = ARROW_HEAD_LENGHT;
exports.ARROW_HEAD_WIDTH = ARROW_HEAD_WIDTH;
exports.ARROW_OFFSET = ARROW_OFFSET;
exports.ARROW_UNBALANCED_OFFSET = ARROW_UNBALANCED_OFFSET;
exports["default"] = draw;
exports.getArrowHeadDimensions = getArrowHeadDimensions;
//# sourceMappingURL=draw.js.map
