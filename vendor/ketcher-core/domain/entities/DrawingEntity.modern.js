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
import { Vec2 } from './vec2.modern.js';
import '../../utilities/runAsyncAction.modern.js';
import '../../utilities/KetcherLogger.modern.js';
import '../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../utilities/clipboardUtils.modern.js';
import { assert } from '../../utilities/assert.modern.js';
import { Coordinates } from '../../application/editor/shared/coordinates.modern.js';

let id = 0;
class DrawingEntity {
  _position;
  config;
  selected = false;
  hovered = false;
  id = 0;
  baseRenderer;
  constructor(_position = new Vec2(0, 0), config = {
    generateId: true
  }) {
    this._position = _position;
    this.config = config;
    this._position = _position || new Vec2(0, 0);
    if (this.config?.generateId === true) {
      this.id = id;
      id++;
    }
  }
  moveRelative(position) {
    this._position.x += position.x;
    this._position.y += position.y;
  }
  moveAbsolute(position) {
    this._position = position;
  }
  get position() {
    return this._position;
  }
  turnOnHover() {
    this.hovered = true;
  }
  turnOffHover() {
    this.hovered = false;
  }
  turnOnSelection() {
    this.selected = true;
  }
  turnOffSelection() {
    this.selected = false;
  }
  selectIfLocatedInRectangle(rectangleTopLeftPoint, rectangleBottomRightPoint, isPreviousSelected = false, shiftKey = false) {
    assert(this.baseRenderer);
    const prevSelectedValue = this.selected;
    const selectionPoints = this.baseRenderer.selectionPoints || [Coordinates.modelToCanvas(this.center)];
    let isSelected = false;
    selectionPoints.forEach(point => {
      const locatedInRectangle = rectangleBottomRightPoint.x > point.x && rectangleBottomRightPoint.y > point.y && rectangleTopLeftPoint.x < point.x && rectangleTopLeftPoint.y < point.y;
      if (shiftKey) {
        isSelected = isPreviousSelected || locatedInRectangle;
      } else {
        isSelected = locatedInRectangle;
      }
    });
    if (isSelected) {
      this.turnOnSelection();
    } else {
      this.turnOffSelection();
    }
    return prevSelectedValue !== this.selected;
  }
  selectIfLocatedInPolygon(polygonPoints, isPreviousSelected = false, shiftKey = false) {
    assert(this.baseRenderer);
    const prevSelectedValue = this.selected;
    const selectionPoints = this.baseRenderer.selectionPoints || [Coordinates.modelToCanvas(this.center)];
    let isSelected = false;
    selectionPoints.forEach(point => {
      const locatedInPolygon = this.isPointInPolygon(polygonPoints, point);
      if (shiftKey) {
        isSelected = isPreviousSelected || locatedInPolygon;
      } else {
        isSelected = locatedInPolygon;
      }
    });
    if (isSelected) {
      this.turnOnSelection();
    } else {
      this.turnOffSelection();
    }
    return prevSelectedValue !== this.selected;
  }
  isPointInPolygon(r, p) {
    const d = new Vec2(0, 1);
    const n = d.rotate(Math.PI / 2);
    let v0 = Vec2.diff(r[r.length - 1], p);
    let n0 = Vec2.dot(n, v0);
    let d0 = Vec2.dot(d, v0);
    let w0 = new Vec2(0, 0);
    let counter = 0;
    const eps = 1e-5;
    let flag1;
    let flag0 = false;
    for (const point of r) {
      const v1 = Vec2.diff(point, p);
      const w1 = Vec2.diff(v1, v0);
      const n1 = Vec2.dot(n, v1);
      const d1 = Vec2.dot(d, v1);
      flag1 = false;
      if (n1 * n0 < 0) {
        if (d1 * d0 > -eps) {
          if (d0 > -eps) flag1 = true;
        } else if ((Math.abs(n0) * Math.abs(d1) - Math.abs(n1) * Math.abs(d0)) * d1 > 0) {
          flag1 = true;
        }
      }
      if (flag1 && flag0 && Vec2.dot(w1, n) * Vec2.dot(w0, n) >= 0) {
        flag1 = false;
      }
      if (flag1) {
        counter++;
      }
      v0 = v1;
      n0 = n1;
      d0 = d1;
      w0 = w1;
      flag0 = flag1;
    }
    return counter % 2 !== 0;
  }
  setBaseRenderer(renderer) {
    this.baseRenderer = renderer;
  }
}

export { DrawingEntity };
//# sourceMappingURL=DrawingEntity.modern.js.map
