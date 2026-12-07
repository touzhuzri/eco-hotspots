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

var BaseSequenceRenderer = require('./BaseSequenceRenderer.js');

class BackBoneBondSequenceRenderer extends BaseSequenceRenderer.BaseSequenceRenderer {
  constructor(polymerBond) {
    super(polymerBond);
  }
  get isSnake() {
    return false;
  }
  isMonomersOnSameHorizontalLine() {
    return false;
  }
  moveStart() {
  }
  moveEnd() {
  }
}

exports.BackBoneBondSequenceRenderer = BackBoneBondSequenceRenderer;
//# sourceMappingURL=BackBoneBondSequenceRenderer.js.map
