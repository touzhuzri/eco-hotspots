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

var box2Abs = require('../../../domain/entities/box2Abs.js');
var rxnArrow = require('../../../domain/entities/rxnArrow.js');
var vec2 = require('../../../domain/entities/vec2.js');
var generalEnumTypes = require('./generalEnumTypes.js');
var raphaelExt = require('../raphael-ext.js');
var reobject = require('./reobject.js');
var scale = require('../../../domain/helpers/scale.js');
require('../../../domain/constants/generics.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
var draw = require('../draw.js');
var util = require('../util.js');
var toFixed = require('../../../utilities/toFixed.js');
require('../../../utilities/runAsyncAction.js');
require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');

class ReRxnArrow extends reobject["default"] {
  item;
  isResizing = false;
  constructor(arrow) {
    super('rxnArrow');
    this.item = arrow;
  }
  static isSelectable() {
    return true;
  }
  calcDistance(p, s) {
    const point = new vec2.Vec2(p.x, p.y);
    const distRef = this.getReferencePointDistance(p);
    const item = this.item;
    const pos = item.pos;
    let dist = point.calculateDistanceToLine([pos[0], pos[1]]);
    if (rxnArrow.RxnArrow.isElliptical(item)) {
      const [startPoint, endPoint, middlePoint] = this.getReferencePoints();
      dist = Math.min(dist, point.calculateDistanceToLine([startPoint, middlePoint]), point.calculateDistanceToLine([middlePoint, endPoint]));
    }
    const refPoint = distRef.minDist <= 8 / s ? distRef.refPoint : null;
    dist = Math.min(distRef.minDist, dist);
    return {
      minDist: dist,
      refPoint
    };
  }
  getReferencePointDistance(p) {
    const dist = [];
    const refPoints = this.getReferencePoints();
    refPoints.forEach(rp => {
      dist.push({
        minDist: Math.abs(vec2.Vec2.dist(p, rp)),
        refPoint: rp
      });
    });
    const minDist = dist.reduce((acc, current) => acc.minDist < current.minDist ? acc : current, {
      minDist: Infinity,
      refPoint: null
    });
    return minDist;
  }
  hoverPath(render) {
    const path = this.generatePath(render, render.options, 'selection');
    return render.paper.path(path);
  }
  drawHover(render) {
    const ret = this.hoverPath(render).attr(render.options.hoverStyle);
    render.ctab.addReObjectPath(generalEnumTypes.LayerMap.hovering, this.visel, ret);
    return ret;
  }
  getReferencePoints() {
    const refPoints = [];
    const item = this.item;
    const [a, b] = item.pos;
    const height = item.height;
    refPoints.push(new vec2.Vec2(a.x, a.y));
    refPoints.push(new vec2.Vec2(b.x, b.y));
    if (rxnArrow.RxnArrow.isElliptical(item) && height !== undefined) {
      const middlePoint = findMiddlePoint(height, a, b);
      refPoints.push(middlePoint);
    }
    return refPoints;
  }
  makeAdditionalInfo(restruct) {
    const scaleFactor = restruct.render.options.microModeScale;
    const refPoints = this.getReferencePoints();
    const selectionSet = restruct.render.paper.set();
    refPoints.forEach(rp => {
      const scaledRP = scale.Scale.modelToCanvas(rp, restruct.render.options);
      selectionSet.push(restruct.render.paper.circle(scaledRP.x, scaledRP.y, scaleFactor / 8).attr({
        fill: 'black'
      }));
    });
    return selectionSet;
  }
  makeSelectionPlate(restruct, _paper, styles) {
    const render = restruct.render;
    const options = restruct.render.options;
    const selectionSet = restruct.render.paper.set();
    selectionSet.push(render.paper.path(this.generatePath(render, options, 'selection')).attr(styles.selectionStyle));
    return selectionSet;
  }
  generatePath(render, options, type) {
    let path;
    const item = this.item;
    const height = rxnArrow.RxnArrow.isElliptical(item) && item.height ? item.height * options.microModeScale : 0;
    const pos = item.pos.map(p => {
      return scale.Scale.modelToCanvas(p, options) || new vec2.Vec2();
    });
    const {
      length,
      angle
    } = this.getArrowParams(pos[0].x, pos[0].y, pos[1].x, pos[1].y);
    switch (type) {
      case 'selection':
        path = draw["default"].rectangleArrowHighlightAndSelection(render.paper, {
          pos,
          height
        }, length, angle);
        break;
      case 'arrow':
        path = draw["default"].arrow(render.paper, {
          ...item,
          pos,
          height
        }, length, angle, options, this.isResizing);
        break;
    }
    return path;
  }
  getArrowParams(x1, y1, x2, y2) {
    const length = Math.hypot(x2 - x1, y2 - y1);
    const angle = raphaelExt["default"].angle(x1, y1, x2, y2) - 180;
    return {
      length,
      angle
    };
  }
  show(restruct, _id, options) {
    const path = this.generatePath(restruct.render, options, 'arrow');
    path.node?.setAttribute('data-testid', 'rxn-arrow');
    path.node?.setAttribute('data-arrowtype', this.item.mode + '-arrow');
    if (typeof this.item.arrowId === 'number') {
      path.node?.setAttribute('data-arrow-id', String(this.item.arrowId));
    }
    const offset = options.offset;
    if (offset != null) path.translateAbs(offset.x, offset.y);
    this.visel.add(path, box2Abs.Box2Abs.fromRelBox(util["default"].relBox(path.getBBox())));
  }
}
function findMiddlePoint(height, a, b) {
  if (+toFixed.toFixed(height) === 0) {
    const minX = Math.min(a.x, b.x);
    const minY = Math.min(a.y, b.y);
    const x = minX + Math.abs(a.x - b.x) / 2;
    const y = minY + Math.abs(a.y - b.y) / 2;
    return new vec2.Vec2(x, y);
  }
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const lengthHyp = Math.hypot(length / 2, height);
  const coordinates1 = util["default"].calcCoordinates(a, b, lengthHyp).pos1;
  const coordinates2 = util["default"].calcCoordinates(a, b, lengthHyp).pos2;
  if (height > 0) {
    if (b.x < a.x) {
      return new vec2.Vec2(coordinates1?.x, coordinates1?.y);
    }
    if (b.x > a.x) {
      return new vec2.Vec2(coordinates2?.x, coordinates2?.y);
    }
    if (b.x === a.x) {
      if (b.y > a.y) {
        return new vec2.Vec2(coordinates2?.x, coordinates2?.y);
      }
      if (b.y < a.y) {
        return new vec2.Vec2(coordinates1?.x, coordinates1?.y);
      }
      if (b.y === a.y) {
        return new vec2.Vec2(a.x, a.y);
      }
    }
  } else {
    if (b.x > a.x) {
      return new vec2.Vec2(coordinates1?.x, coordinates1?.y);
    }
    if (b.x < a.x) {
      return new vec2.Vec2(coordinates2?.x, coordinates2?.y);
    }
    if (b.x === a.x) {
      if (b.y > a.y) {
        return new vec2.Vec2(coordinates1?.x, coordinates1?.y);
      }
      if (b.y < a.y) {
        return new vec2.Vec2(coordinates2?.x, coordinates2?.y);
      }
      if (b.y === a.y) {
        return new vec2.Vec2(a.x, a.y);
      }
    }
  }
  return new vec2.Vec2(a.x, a.y);
}

exports["default"] = ReRxnArrow;
//# sourceMappingURL=rerxnarrow.js.map
