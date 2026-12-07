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

var vec2 = require('./vec2.js');
var BaseMicromoleculeEntity = require('./BaseMicromoleculeEntity.js');

exports.SimpleObjectMode = void 0;
(function (SimpleObjectMode) {
  SimpleObjectMode["ellipse"] = "ellipse";
  SimpleObjectMode["rectangle"] = "rectangle";
  SimpleObjectMode["line"] = "line";
})(exports.SimpleObjectMode || (exports.SimpleObjectMode = {}));
class SimpleObject extends BaseMicromoleculeEntity.BaseMicromoleculeEntity {
  pos;
  mode;
  constructor(attributes) {
    super(attributes?.initiallySelected);
    this.pos = [];
    if (attributes?.pos) {
      for (let i = 0; i < attributes.pos.length; i++) {
        const currentP = attributes.pos[i];
        this.pos[i] = currentP ? new vec2.Vec2(attributes.pos[i]) : new vec2.Vec2();
      }
    }
    this.mode = attributes?.mode ?? exports.SimpleObjectMode.line;
  }
  clone() {
    return new SimpleObject(this);
  }
  center() {
    if (this.mode === exports.SimpleObjectMode.rectangle) {
      return vec2.Vec2.centre(this.pos[0], this.pos[1]);
    }
    return this.pos[0];
  }
}

exports.SimpleObject = SimpleObject;
//# sourceMappingURL=simpleObject.js.map
