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

var fragment = require('../../../domain/entities/fragment.js');
var vec2 = require('../../../domain/entities/vec2.js');
var BaseOperation = require('./BaseOperation.js');
var OperationType = require('./OperationType.js');

class EnhancedFlagMove extends BaseOperation.BaseOperation {
  data;
  constructor(fragmentId, p) {
    super(OperationType.OperationType.ENHANCED_FLAG_MOVE);
    this.data = {
      frid: fragmentId,
      p
    };
  }
  execute(restruct) {
    const {
      frid
    } = this.data;
    const {
      p
    } = this.data;
    if (frid === undefined || p === undefined) return;
    const fragment$1 = restruct.molecule.frags.get(frid);
    if (!fragment$1) return;
    const currentPosition = fragment$1.stereoFlagPosition ? new vec2.Vec2(fragment$1.stereoFlagPosition.x, fragment$1.stereoFlagPosition.y) : fragment.Fragment.getDefaultStereoFlagPosition(restruct.molecule, frid);
    if (!currentPosition) return;
    const newPosition = vec2.Vec2.sum(currentPosition, p);
    fragment$1.stereoFlagPosition = newPosition;
    this.data.p = p.negated();
    BaseOperation.BaseOperation.invalidateItem(restruct, 'enhancedFlags', frid, 1);
  }
  invert() {
    const inverted = new EnhancedFlagMove();
    inverted.data = this.data;
    return inverted;
  }
  isDummy() {
    const {
      p
    } = this.data;
    return p?.x === 0 && p?.y === 0;
  }
}

exports.EnhancedFlagMove = EnhancedFlagMove;
//# sourceMappingURL=EnhancedFlagMove.js.map
