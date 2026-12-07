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

require('../../../utilities/runAsyncAction.js');
require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
var monomers = require('../../../utilities/monomers.js');
var assert = require('../../../utilities/assert.js');
var editorSingleton = require('../../editor/editorSingleton.js');
var BaseMonomerRenderer = require('./BaseMonomerRenderer.js');
var BaseSequenceItemRenderer = require('./sequence/BaseSequenceItemRenderer.js');
var AtomRenderer = require('./AtomRenderer.js');
var Chem = require('../../../domain/entities/Chem.js');

function getRenderedStructuresBbox(drawingEntities) {
  let left;
  let right;
  let top;
  let bottom;
  const editor = editorSingleton.provideEditorInstance();
  (drawingEntities || [...editor.drawingEntitiesManager.monomers.values(), ...editor.drawingEntitiesManager.atoms.values()].filter(drawindEntity => !(drawindEntity instanceof Chem.Chem && drawindEntity.monomerItem.props.isMicromoleculeFragment && !monomers.isMonomerSgroupWithAttachmentPoints(drawindEntity)))).forEach(monomer => {
    if (!(monomer.baseRenderer instanceof BaseSequenceItemRenderer.BaseSequenceItemRenderer) && !(monomer.baseRenderer instanceof BaseMonomerRenderer.BaseMonomerRenderer) && !(monomer.baseRenderer instanceof AtomRenderer.AtomRenderer)) {
      return;
    }
    const monomerPosition = monomer.baseRenderer?.scaledPosition;
    assert.assert(monomerPosition);
    left = left === undefined ? monomerPosition.x : Math.min(left, monomerPosition.x);
    right = right === undefined ? monomerPosition.x : Math.max(right, monomerPosition.x);
    top = top === undefined ? monomerPosition.y : Math.min(top, monomerPosition.y);
    bottom = bottom === undefined ? monomerPosition.y : Math.max(bottom, monomerPosition.y);
  });
  assert.assert(left !== undefined && right !== undefined && top !== undefined && bottom !== undefined);
  return {
    left,
    right,
    top,
    bottom,
    width: right - left,
    height: bottom - top
  };
}

exports.getRenderedStructuresBbox = getRenderedStructuresBbox;
//# sourceMappingURL=utils.js.map
