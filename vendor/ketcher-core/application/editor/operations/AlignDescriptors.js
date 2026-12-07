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

var BaseOperation = require('./BaseOperation.js');
var OperationType = require('./OperationType.js');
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

class AlignDescriptors extends BaseOperation.BaseOperation {
  history;
  static InverseConstructor;
  constructor() {
    super(OperationType.OperationType.ALIGN_DESCRIPTORS);
    this.history = {};
  }
  execute(restruct) {
    const struct = restruct.molecule;
    const sgroups = Array.from(struct.sgroups.values()).reverse();
    const structBox = struct.getCoordBoundingBoxObj();
    if (!structBox) return;
    let alignPoint = new vec2.Vec2(structBox.max.x, structBox.min.y).add(new vec2.Vec2(2, -1));
    sgroups.forEach(sgroup => {
      this.history[sgroup.id] = sgroup.pp ? new vec2.Vec2(sgroup.pp) : null;
      alignPoint = alignPoint.add(new vec2.Vec2(0, 0.5));
      sgroup.pp = alignPoint;
      struct.sgroups.set(sgroup.id, sgroup);
      BaseOperation.BaseOperation.invalidateItem(restruct, 'sgroupData', sgroup.id, 1);
    });
  }
  invert() {
    return new AlignDescriptors.InverseConstructor(this.history);
  }
}

exports.AlignDescriptors = AlignDescriptors;
//# sourceMappingURL=AlignDescriptors.js.map
