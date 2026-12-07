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

const HIGHLIGHT_CORNER_RADIUS = 13;
const DIAMOND_HIGHLIGHT_CORNER_RADIUS = 6;
const HEXAGON_HIGHLIGHT_CORNER_RADIUS = 6;
const PENTAGON_HIGHLIGHT_CORNER_RADIUS = 6;
const HEXAGON_INNER_X_RATIO = 0.5 - 18.6583 / 70;
const PENTAGON_TIP_DY_RATIO = -14.701 / 42;
const PENTAGON_SIDE_DX_RATIO = 16.606 / 42;
const PENTAGON_SIDE_DY_RATIO = -4.815 / 42;
const PENTAGON_FLAT_DX_RATIO = 11.706 / 42;
const PENTAGON_FLAT_DY_RATIO = 15 / 42;
const formatCoordinate = value => {
  const roundedValue = Number(value.toFixed(2));
  return Object.is(roundedValue, -0) ? '0' : String(roundedValue);
};
const pointToPath = point => `${formatCoordinate(point.x)} ${formatCoordinate(point.y)}`;
const getDistance = (from, to) => Math.hypot(to.x - from.x, to.y - from.y);
const getPointTowards = (from, to, distance) => {
  const fullDistance = getDistance(from, to);
  if (fullDistance === 0) {
    return from;
  }
  const ratio = distance / fullDistance;
  return {
    x: from.x + (to.x - from.x) * ratio,
    y: from.y + (to.y - from.y) * ratio
  };
};
const createPolygonHighlightPath = points => `${points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${pointToPath(point)}`).join(' ')} Z`;
const createRoundedPolygonHighlightPath = (points, cornerRadius) => {
  if (points.length < 3 || cornerRadius <= 0) {
    return createPolygonHighlightPath(points);
  }
  const roundedCorners = points.map((point, index) => {
    const previous = points[(index - 1 + points.length) % points.length];
    const next = points[(index + 1) % points.length];
    const maxDistance = Math.min(cornerRadius, getDistance(point, previous) / 2, getDistance(point, next) / 2);
    return {
      point,
      incoming: getPointTowards(point, previous, maxDistance),
      outgoing: getPointTowards(point, next, maxDistance)
    };
  });
  const [firstCorner, ...restCorners] = roundedCorners;
  return `M ${pointToPath(firstCorner.outgoing)} ${restCorners.map(({
    point,
    incoming,
    outgoing
  }) => `L ${pointToPath(incoming)} Q ${pointToPath(point)} ${pointToPath(outgoing)}`).join(' ')} L ${pointToPath(firstCorner.incoming)} Q ${pointToPath(firstCorner.point)} ${pointToPath(firstCorner.outgoing)} Z`;
};
const createRectHighlightPath = (center, width, height, offset = 0) => {
  const halfWidth = width / 2 + offset;
  const halfHeight = height / 2 + offset;
  const left = center.x - halfWidth;
  const right = center.x + halfWidth;
  const top = center.y - halfHeight;
  const bottom = center.y + halfHeight;
  return createRoundedPolygonHighlightPath([{
    x: left,
    y: top
  }, {
    x: right,
    y: top
  }, {
    x: right,
    y: bottom
  }, {
    x: left,
    y: bottom
  }], HIGHLIGHT_CORNER_RADIUS);
};
const createCircleHighlightPath = (center, radius, offset = 0) => {
  const inflatedRadius = radius + offset;
  const left = center.x - inflatedRadius;
  const right = center.x + inflatedRadius;
  const radiusPath = formatCoordinate(inflatedRadius);
  return `M ${formatCoordinate(right)} ${formatCoordinate(center.y)} A ${radiusPath} ${radiusPath} 0 1 0 ${formatCoordinate(left)} ${formatCoordinate(center.y)} A ${radiusPath} ${radiusPath} 0 1 0 ${formatCoordinate(right)} ${formatCoordinate(center.y)} Z`;
};
const expandPolygon = (points, offset) => {
  const n = points.length;
  const shiftedEdges = points.map((point, index) => {
    const next = points[(index + 1) % n];
    const dx = next.x - point.x;
    const dy = next.y - point.y;
    const len = Math.hypot(dx, dy);
    const nx = dy / len;
    const ny = -dx / len;
    return {
      x1: point.x + offset * nx,
      y1: point.y + offset * ny,
      x2: next.x + offset * nx,
      y2: next.y + offset * ny
    };
  });
  return shiftedEdges.map((edge, index) => {
    const prev = shiftedEdges[(index - 1 + n) % n];
    const denom = (prev.x1 - prev.x2) * (edge.y1 - edge.y2) - (prev.y1 - prev.y2) * (edge.x1 - edge.x2);
    if (Math.abs(denom) < 1e-10) {
      return {
        x: (prev.x2 + edge.x1) / 2,
        y: (prev.y2 + edge.y1) / 2
      };
    }
    const t = ((prev.x1 - edge.x1) * (edge.y1 - edge.y2) - (prev.y1 - edge.y1) * (edge.x1 - edge.x2)) / denom;
    return {
      x: prev.x1 + t * (prev.x2 - prev.x1),
      y: prev.y1 + t * (prev.y2 - prev.y1)
    };
  });
};
const createHexagonHighlightPath = (center, width, height, offset = 0) => {
  const halfW = width / 2;
  const halfH = height / 2;
  const innerX = HEXAGON_INNER_X_RATIO * width;
  const baseVerts = [{
    x: center.x - innerX,
    y: center.y - halfH
  },
  {
    x: center.x + innerX,
    y: center.y - halfH
  },
  {
    x: center.x + halfW,
    y: center.y
  },
  {
    x: center.x + innerX,
    y: center.y + halfH
  },
  {
    x: center.x - innerX,
    y: center.y + halfH
  },
  {
    x: center.x - halfW,
    y: center.y
  }
  ];
  const verts = offset === 0 ? baseVerts : expandPolygon(baseVerts, offset);
  return createRoundedPolygonHighlightPath(verts, HEXAGON_HIGHLIGHT_CORNER_RADIUS);
};
const createNucleotideHighlightPath = (center, width, height, offset = 0) => {
  const baseVerts = [{
    x: center.x,
    y: center.y + PENTAGON_TIP_DY_RATIO * height
  },
  {
    x: center.x + PENTAGON_SIDE_DX_RATIO * width,
    y: center.y + PENTAGON_SIDE_DY_RATIO * height
  },
  {
    x: center.x + PENTAGON_FLAT_DX_RATIO * width,
    y: center.y + PENTAGON_FLAT_DY_RATIO * height
  },
  {
    x: center.x - PENTAGON_FLAT_DX_RATIO * width,
    y: center.y + PENTAGON_FLAT_DY_RATIO * height
  },
  {
    x: center.x - PENTAGON_SIDE_DX_RATIO * width,
    y: center.y + PENTAGON_SIDE_DY_RATIO * height
  }
  ];
  const verts = offset === 0 ? baseVerts : expandPolygon(baseVerts, offset);
  return createRoundedPolygonHighlightPath(verts, PENTAGON_HIGHLIGHT_CORNER_RADIUS);
};
const createDiamondHighlightPath = (center, width, height, offset = 0) => {
  const halfWidth = width / 2 + offset;
  const halfHeight = height / 2 + offset;
  const top = {
    x: center.x,
    y: center.y - halfHeight
  };
  const right = {
    x: center.x + halfWidth,
    y: center.y
  };
  const bottom = {
    x: center.x,
    y: center.y + halfHeight
  };
  const left = {
    x: center.x - halfWidth,
    y: center.y
  };
  return createRoundedPolygonHighlightPath([top, right, bottom, left], DIAMOND_HIGHLIGHT_CORNER_RADIUS);
};
const createSegmentHighlightPath = (start, end, halfWidth) => {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);
  if (length === 0) {
    return createCircleHighlightPath(start, halfWidth);
  }
  const normalX = -dy / length * halfWidth;
  const normalY = dx / length * halfWidth;
  const startTop = {
    x: start.x + normalX,
    y: start.y + normalY
  };
  const endTop = {
    x: end.x + normalX,
    y: end.y + normalY
  };
  const endBottom = {
    x: end.x - normalX,
    y: end.y - normalY
  };
  const startBottom = {
    x: start.x - normalX,
    y: start.y - normalY
  };
  const radiusPath = formatCoordinate(halfWidth);
  return `M ${pointToPath(startTop)} L ${pointToPath(endTop)} A ${radiusPath} ${radiusPath} 0 0 1 ${pointToPath(endBottom)} L ${pointToPath(startBottom)} A ${radiusPath} ${radiusPath} 0 0 1 ${pointToPath(startTop)} Z`;
};

exports.createCircleHighlightPath = createCircleHighlightPath;
exports.createDiamondHighlightPath = createDiamondHighlightPath;
exports.createHexagonHighlightPath = createHexagonHighlightPath;
exports.createNucleotideHighlightPath = createNucleotideHighlightPath;
exports.createRectHighlightPath = createRectHighlightPath;
exports.createSegmentHighlightPath = createSegmentHighlightPath;
//# sourceMappingURL=monomerHighlightShapes.js.map
