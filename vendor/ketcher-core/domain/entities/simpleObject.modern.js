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
import { BaseMicromoleculeEntity } from './BaseMicromoleculeEntity.modern.js';

var SimpleObjectMode;
(function (SimpleObjectMode) {
  SimpleObjectMode["ellipse"] = "ellipse";
  SimpleObjectMode["rectangle"] = "rectangle";
  SimpleObjectMode["line"] = "line";
})(SimpleObjectMode || (SimpleObjectMode = {}));
class SimpleObject extends BaseMicromoleculeEntity {
  pos;
  mode;
  constructor(attributes) {
    super(attributes?.initiallySelected);
    this.pos = [];
    if (attributes?.pos) {
      for (let i = 0; i < attributes.pos.length; i++) {
        const currentP = attributes.pos[i];
        this.pos[i] = currentP ? new Vec2(attributes.pos[i]) : new Vec2();
      }
    }
    this.mode = attributes?.mode ?? SimpleObjectMode.line;
  }
  clone() {
    return new SimpleObject(this);
  }
  center() {
    if (this.mode === SimpleObjectMode.rectangle) {
      return Vec2.centre(this.pos[0], this.pos[1]);
    }
    return this.pos[0];
  }
}

export { SimpleObject, SimpleObjectMode };
//# sourceMappingURL=simpleObject.modern.js.map
