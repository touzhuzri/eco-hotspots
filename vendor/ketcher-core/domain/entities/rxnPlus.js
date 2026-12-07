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

class RxnPlus extends BaseMicromoleculeEntity.BaseMicromoleculeEntity {
  pp;
  constructor(attributes) {
    super(attributes?.initiallySelected);
    this.pp = attributes?.pp ? new vec2.Vec2(attributes.pp) : new vec2.Vec2();
  }
  clone() {
    return new RxnPlus(this);
  }
}

exports.RxnPlus = RxnPlus;
//# sourceMappingURL=rxnPlus.js.map
