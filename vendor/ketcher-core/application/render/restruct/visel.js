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
var vec2 = require('../../../domain/entities/vec2.js');

class Visel {
  type;
  paths;
  boxes;
  boundingBox;
  oldBoundingBox;
  exts;
  constructor(type) {
    this.type = type;
    this.paths = [];
    this.boxes = [];
    this.boundingBox = null;
    this.oldBoundingBox = null;
    this.exts = [];
  }
  add(path, bb, ext) {
    this.paths.push(path);
    if (bb) {
      this.boxes.push(bb);
      this.boundingBox = this.boundingBox === null ? bb : box2Abs.Box2Abs.union(this.boundingBox, bb);
    }
    if (ext) {
      this.exts.push(ext);
    }
  }
  clear() {
    this.paths = [];
    this.boxes = [];
    this.exts = [];
    if (this.boundingBox !== null) {
      this.oldBoundingBox = this.boundingBox.clone();
    }
    this.boundingBox = null;
  }
  translate(...args) {
    if (args.length === 1) {
      const vector = args[0];
      this.translate(vector.x, vector.y);
    } else {
      const [x, y] = args;
      const delta = new vec2.Vec2(x, y);
      for (const path of this.paths) {
        path.translateAbs(x, y);
      }
      this.boxes = this.boxes.map(box => box.translate(delta));
      if (this.boundingBox !== null) {
        this.boundingBox = this.boundingBox.translate(delta);
      }
    }
  }
  rotate(degree, center) {
    for (const path of this.paths) {
      path.rotate(degree, center.x, center.y);
    }
    this.boxes = this.boxes.map(box => box.transform(point => point.rotateAroundOrigin(degree, center), undefined));
    if (this.boundingBox !== null) {
      this.boundingBox = this.boundingBox.transform(point => point.rotateAroundOrigin(degree, center), undefined);
    }
  }
}

exports["default"] = Visel;
//# sourceMappingURL=visel.js.map
