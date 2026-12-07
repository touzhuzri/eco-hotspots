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
var simpleObject = require('../../../domain/entities/simpleObject.js');
var vec2 = require('../../../domain/entities/vec2.js');
var generalEnumTypes = require('./generalEnumTypes.js');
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

class ReSimpleObject extends reobject["default"] {
  item;
  selectionSet;
  selectionPointsSet;
  constructor(simpleObject) {
    super('simpleObject');
    this.item = simpleObject;
  }
  static isSelectable() {
    return true;
  }
  calcDistance(p, s) {
    const point = new vec2.Vec2(p.x, p.y);
    const distRef = this.getReferencePointDistance(p);
    const item = this.item;
    const mode = item.mode;
    const pos = item.pos;
    let dist;
    switch (mode) {
      case simpleObject.SimpleObjectMode.ellipse:
        {
          const rad = vec2.Vec2.diff(pos[1], pos[0]);
          const rx = rad.x / 2;
          const ry = rad.y / 2;
          const center = vec2.Vec2.sum(pos[0], new vec2.Vec2(rx, ry));
          const pointToCenter = vec2.Vec2.diff(point, center);
          if (rx !== 0 && ry !== 0) {
            dist = Math.abs(1 - pointToCenter.x * pointToCenter.x / (rx * rx) - pointToCenter.y * pointToCenter.y / (ry * ry));
          } else {
            dist = point.calculateDistanceToLine([pos[0], pos[1]]);
          }
          break;
        }
      case simpleObject.SimpleObjectMode.rectangle:
        {
          const topX = Math.min(pos[0].x, pos[1].x);
          const topY = Math.min(pos[0].y, pos[1].y);
          const bottomX = Math.max(pos[0].x, pos[1].x);
          const bottomY = Math.max(pos[0].y, pos[1].y);
          const distances = [];
          if (point.x >= topX && point.x <= bottomX) {
            if (point.y < topY) {
              distances.push(topY - point.y);
            } else if (point.y > bottomY) {
              distances.push(point.y - bottomY);
            } else {
              distances.push(point.y - topY, bottomY - point.y);
            }
          }
          if (point.x < topX && point.y < topY) {
            distances.push(vec2.Vec2.dist(new vec2.Vec2(topX, topY), point));
          }
          if (point.x > bottomX && point.y > bottomY) {
            distances.push(vec2.Vec2.dist(new vec2.Vec2(bottomX, bottomY), point));
          }
          if (point.x < topX && point.y > bottomY) {
            distances.push(vec2.Vec2.dist(new vec2.Vec2(topX, bottomY), point));
          }
          if (point.x > bottomX && point.y < topY) {
            distances.push(vec2.Vec2.dist(new vec2.Vec2(bottomX, topY), point));
          }
          if (point.y >= topY && point.y <= bottomY) {
            if (point.x < topX) {
              distances.push(topX - point.x);
            } else if (point.x > bottomX) {
              distances.push(point.x - bottomX);
            } else {
              distances.push(point.x - topX, bottomX - point.x);
            }
          }
          dist = Math.min(...distances);
          break;
        }
      case simpleObject.SimpleObjectMode.line:
        {
          dist = point.calculateDistanceToLine([pos[0], pos[1]]);
          break;
        }
      default:
        {
          throw new Error('Unsupported shape type');
        }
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
  getReferencePoints() {
    const refPoints = [];
    switch (this.item.mode) {
      case simpleObject.SimpleObjectMode.ellipse:
      case simpleObject.SimpleObjectMode.rectangle:
        {
          const p0 = new vec2.Vec2(Math.min(this.item.pos[0].x, this.item.pos[1].x), Math.min(this.item.pos[0].y, this.item.pos[1].y));
          const w = Math.abs(vec2.Vec2.diff(this.item.pos[0], this.item.pos[1]).x);
          const h = Math.abs(vec2.Vec2.diff(this.item.pos[0], this.item.pos[1]).y);
          refPoints.push(new vec2.Vec2(p0.x + 0.5 * w, p0.y), new vec2.Vec2(p0.x + w, p0.y + 0.5 * h), new vec2.Vec2(p0.x + 0.5 * w, p0.y + h), new vec2.Vec2(p0.x, p0.y + 0.5 * h));
          refPoints.push(p0, new vec2.Vec2(p0.x, p0.y + h), new vec2.Vec2(p0.x + w, p0.y + h), new vec2.Vec2(p0.x + w, p0.y));
          break;
        }
      case simpleObject.SimpleObjectMode.line:
        {
          this.item.pos.forEach(i => refPoints.push(new vec2.Vec2(i.x, i.y, 0)));
          break;
        }
      default:
        {
          throw new Error('Unsupported shape type');
        }
    }
    return refPoints;
  }
  getReferencePointsOnObject() {
    const refPoints = [];
    switch (this.item.mode) {
      case simpleObject.SimpleObjectMode.ellipse:
      case simpleObject.SimpleObjectMode.rectangle:
        {
          const p0 = new vec2.Vec2(Math.min(this.item.pos[0].x, this.item.pos[1].x), Math.min(this.item.pos[0].y, this.item.pos[1].y));
          const w = Math.abs(vec2.Vec2.diff(this.item.pos[0], this.item.pos[1]).x);
          const h = Math.abs(vec2.Vec2.diff(this.item.pos[0], this.item.pos[1]).y);
          refPoints.push(new vec2.Vec2(p0.x + 0.5 * w, p0.y), new vec2.Vec2(p0.x + w, p0.y + 0.5 * h), new vec2.Vec2(p0.x + 0.5 * w, p0.y + h), new vec2.Vec2(p0.x, p0.y + 0.5 * h));
          if (this.item.mode === simpleObject.SimpleObjectMode.rectangle) {
            refPoints.push(p0, new vec2.Vec2(p0.x, p0.y + h), new vec2.Vec2(p0.x + w, p0.y + h), new vec2.Vec2(p0.x + w, p0.y));
          }
          break;
        }
      case simpleObject.SimpleObjectMode.line:
        {
          this.item.pos.forEach(i => refPoints.push(new vec2.Vec2(i.x, i.y, 0)));
          break;
        }
      default:
        {
          throw new Error('Unsupported shape type');
        }
    }
    return refPoints;
  }
  getBorderHoverPath(path, render) {
    return path.attr({
      ...render.options.hoverStyle,
      fill: 'none'
    });
  }
  getFillHoverPath(path, render) {
    return path.attr(render.options.innerHoverStyle);
  }
  hoverPath(render) {
    const point = [];
    this.item.pos.forEach((p, index) => {
      point[index] = scale.Scale.modelToCanvas(p, render.options);
    });
    const scaleFactor = render.options.microModeScale;
    const paths = [];
    const lineOffset = scaleFactor / 8;
    switch (this.item.mode) {
      case simpleObject.SimpleObjectMode.ellipse:
        {
          const rad = vec2.Vec2.diff(point[1], point[0]);
          const rx = rad.x / 2;
          const ry = rad.y / 2;
          const centerX = toFixed.toFixed(point[0].x + rx);
          const centerY = toFixed.toFixed(point[0].y + ry);
          const outerBorderEllipse = render.paper.ellipse(centerX, centerY, toFixed.toFixed(Math.abs(rx) + lineOffset), toFixed.toFixed(Math.abs(ry) + lineOffset));
          paths.push({
            path: this.getBorderHoverPath(outerBorderEllipse, render),
            stylesApplied: true
          });
          const fillEllipse = render.paper.ellipse(centerX, centerY, toFixed.toFixed(Math.abs(rx)), toFixed.toFixed(Math.abs(ry)));
          paths.push({
            path: this.getFillHoverPath(fillEllipse, render),
            stylesApplied: true
          });
          if (Math.abs(rx) - scaleFactor / 8 > 0 && Math.abs(ry) - scaleFactor / 8 > 0) {
            const innerBorderEllipse = render.paper.ellipse(centerX, centerY, toFixed.toFixed(Math.abs(rx) - lineOffset), toFixed.toFixed(Math.abs(ry) - lineOffset));
            paths.push({
              path: this.getBorderHoverPath(innerBorderEllipse, render),
              stylesApplied: true
            });
          }
          break;
        }
      case simpleObject.SimpleObjectMode.rectangle:
        {
          const leftX = Math.min(point[0].x, point[1].x);
          const topY = Math.min(point[0].y, point[1].y);
          const rightX = Math.max(point[0].x, point[1].x) - leftX;
          const bottomY = Math.max(point[0].y, point[1].y) - topY;
          const outerBorderRect = render.paper.rect(toFixed.toFixed(leftX - lineOffset), toFixed.toFixed(topY - lineOffset), toFixed.toFixed(rightX + 2 * lineOffset), toFixed.toFixed(bottomY + 2 * lineOffset));
          paths.push({
            path: this.getBorderHoverPath(outerBorderRect, render),
            stylesApplied: true
          });
          const fillRect = render.paper.rect(toFixed.toFixed(leftX), toFixed.toFixed(topY), toFixed.toFixed(rightX), toFixed.toFixed(bottomY));
          paths.push({
            path: this.getFillHoverPath(fillRect, render),
            stylesApplied: true
          });
          if (rightX - 2 * lineOffset > 0 && bottomY - 2 * lineOffset > 0) {
            const innerRect = render.paper.rect(toFixed.toFixed(leftX + lineOffset), toFixed.toFixed(topY + lineOffset), toFixed.toFixed(rightX - 2 * lineOffset), toFixed.toFixed(bottomY - 2 * lineOffset));
            paths.push({
              path: this.getBorderHoverPath(innerRect, render),
              stylesApplied: true
            });
          }
          break;
        }
      case simpleObject.SimpleObjectMode.line:
        {
          const poly = [];
          const angle = Math.atan((point[1].y - point[0].y) / (point[1].x - point[0].x));
          const p0 = {
            x: 0,
            y: 0
          };
          const p1 = {
            x: 0,
            y: 0
          };
          const k = point[0].x > point[1].x ? -1 : 1;
          p0.x = point[0].x - k * (scaleFactor / 8 * Math.cos(angle));
          p0.y = point[0].y - k * (scaleFactor / 8 * Math.sin(angle));
          p1.x = point[1].x + k * (scaleFactor / 8 * Math.cos(angle));
          p1.y = point[1].y + k * (scaleFactor / 8 * Math.sin(angle));
          poly.push('M', p0.x + k * scaleFactor / 8 * Math.sin(angle), p0.y - k * scaleFactor / 8 * Math.cos(angle));
          poly.push('L', p1.x + k * scaleFactor / 8 * Math.sin(angle), p1.y - k * scaleFactor / 8 * Math.cos(angle));
          poly.push('L', p1.x - k * scaleFactor / 8 * Math.sin(angle), p1.y + k * scaleFactor / 8 * Math.cos(angle));
          poly.push('L', p0.x - k * scaleFactor / 8 * Math.sin(angle), p0.y + k * scaleFactor / 8 * Math.cos(angle));
          poly.push('L', p0.x + k * scaleFactor / 8 * Math.sin(angle), p0.y - k * scaleFactor / 8 * Math.cos(angle));
          paths.push({
            path: render.paper.path(poly).attr(render.options.hoverStyle),
            stylesApplied: true
          });
          break;
        }
      default:
        {
          throw new Error('Unsupported shape type');
        }
    }
    return paths;
  }
  drawHover(render) {
    const paths = this.hoverPath(render).map(enhPath => {
      if (!enhPath.stylesApplied) {
        return enhPath.path.attr(render.options.hoverStyle);
      }
      return enhPath.path;
    });
    render.ctab.addReObjectPath(generalEnumTypes.LayerMap.hovering, this.visel, paths);
    return paths;
  }
  makeSelectionPlate(restruct, paper, styles) {
    const pos = this.item.pos.map(p => {
      return scale.Scale.modelToCanvas(p, restruct.render.options) || new vec2.Vec2();
    });
    const refPoints = this.getReferencePoints();
    const scaleFactor = restruct.render.options.microModeScale;
    this.selectionSet = restruct.render.paper.set();
    this.selectionPointsSet = restruct.render.paper.set();
    this.selectionSet.push(generatePath(this.item.mode, paper, [pos[0], pos[1]]).attr(styles.selectionStyleSimpleObject));
    refPoints.forEach(rp => {
      const scaledRP = scale.Scale.modelToCanvas(rp, restruct.render.options);
      this.selectionPointsSet.push(restruct.render.paper.circle(scaledRP.x, scaledRP.y, scaleFactor / 8).attr({
        fill: 'black'
      }));
    });
    restruct.addReObjectPath(generalEnumTypes.LayerMap.selectionPoints, this.visel, this.selectionPointsSet);
    return this.selectionSet;
  }
  showPoints() {
    this.selectionPointsSet?.show();
  }
  hidePoints() {
    this.selectionPointsSet?.hide();
  }
  show(restruct, options) {
    const render = restruct.render;
    const pos = this.item.pos.map(p => {
      return scale.Scale.modelToCanvas(p, options) || new vec2.Vec2();
    });
    const path = generatePath(this.item.mode, render.paper, [pos[0], pos[1]]);
    const offset = options.offset;
    if (offset != null) path.translateAbs(offset.x, offset.y);
    this.visel.add(path, box2Abs.Box2Abs.fromRelBox(util["default"].relBox(path.getBBox())));
  }
}
function generatePath(mode, paper, pos) {
  let path;
  switch (mode) {
    case simpleObject.SimpleObjectMode.ellipse:
      {
        path = draw["default"].ellipse(paper, pos);
        break;
      }
    case simpleObject.SimpleObjectMode.rectangle:
      {
        path = draw["default"].rectangle(paper, pos);
        break;
      }
    case simpleObject.SimpleObjectMode.line:
      {
        path = draw["default"].line(paper, pos);
        break;
      }
    default:
      {
        throw new Error('Unsupported shape type');
      }
  }
  return path;
}

exports["default"] = ReSimpleObject;
//# sourceMappingURL=resimpleObject.js.map
