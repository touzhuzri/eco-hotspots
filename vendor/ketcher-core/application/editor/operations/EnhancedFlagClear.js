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

require('../../../domain/entities/atom.js');
require('../../../domain/constants/elements.js');
require('../../../domain/constants/element.types.js');
require('../../../domain/constants/generics.js');
require('../../../domain/constants/chains.js');
require('../../../domain/constants/monomers.js');
require('../../../domain/entities/bond.js');
require('../../../domain/entities/fragment.js');
require('../../../utilities/runAsyncAction.js');
require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
require('../../../domain/entities/sgroup.js');
var vec2 = require('../../../domain/entities/vec2.js');
require('../../../domain/entities/rxnArrow.js');
require('../../../domain/entities/simpleObject.js');
require('lodash');
require('../../../domain/entities/text.js');
require('../../../domain/entities/Axis.js');
require('../../formatters/types/ket.js');
require('../../../domain/helpers/monomers.js');
require('../../../domain/entities/multitailArrow.js');
require('../tools/Zoom.js');
require('../../../domain/types/monomers.js');
require('../../../domain/types/entities.js');
require('../../../domain/entities/AmbiguousMonomer.js');
require('../../../domain/entities/monomer-chains/types.js');
require('../tools/types.js');
require('../../../domain/entities/CoreAtom.js');
var BaseOperation = require('./BaseOperation.js');
var OperationType = require('./OperationType.js');

class EnhancedFlagClear extends BaseOperation.BaseOperation {
  data;
  restorePosition;
  constructor(fragmentId) {
    super(OperationType.OperationType.ENHANCED_FLAG_MOVE);
    this.data = {
      frid: fragmentId
    };
  }
  execute(restruct) {
    const {
      frid
    } = this.data;
    const fragment = restruct.molecule.frags.get(frid);
    if (!fragment) return;
    this.data.previousPosition = fragment.stereoFlagPosition ? new vec2.Vec2(fragment.stereoFlagPosition.x, fragment.stereoFlagPosition.y) : undefined;
    fragment.stereoFlagPosition = undefined;
    BaseOperation.BaseOperation.invalidateItem(restruct, 'enhancedFlags', frid, 1);
  }
  invert() {
    const inverted = new EnhancedFlagClear(this.data.frid);
    if (this.data.previousPosition) {
      inverted.restorePosition = this.data.previousPosition;
    }
    return inverted;
  }
}

exports.EnhancedFlagClear = EnhancedFlagClear;
//# sourceMappingURL=EnhancedFlagClear.js.map
