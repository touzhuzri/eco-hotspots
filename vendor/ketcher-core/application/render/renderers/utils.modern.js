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
import '../../../utilities/runAsyncAction.modern.js';
import '../../../utilities/KetcherLogger.modern.js';
import '../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../utilities/clipboardUtils.modern.js';
import { isMonomerSgroupWithAttachmentPoints } from '../../../utilities/monomers.modern.js';
import { assert } from '../../../utilities/assert.modern.js';
import { provideEditorInstance } from '../../editor/editorSingleton.modern.js';
import { BaseMonomerRenderer } from './BaseMonomerRenderer.modern.js';
import { BaseSequenceItemRenderer } from './sequence/BaseSequenceItemRenderer.modern.js';
import { AtomRenderer } from './AtomRenderer.modern.js';
import { Chem } from '../../../domain/entities/Chem.modern.js';

function getRenderedStructuresBbox(drawingEntities) {
  let left;
  let right;
  let top;
  let bottom;
  const editor = provideEditorInstance();
  (drawingEntities || [...editor.drawingEntitiesManager.monomers.values(), ...editor.drawingEntitiesManager.atoms.values()].filter(drawindEntity => !(drawindEntity instanceof Chem && drawindEntity.monomerItem.props.isMicromoleculeFragment && !isMonomerSgroupWithAttachmentPoints(drawindEntity)))).forEach(monomer => {
    if (!(monomer.baseRenderer instanceof BaseSequenceItemRenderer) && !(monomer.baseRenderer instanceof BaseMonomerRenderer) && !(monomer.baseRenderer instanceof AtomRenderer)) {
      return;
    }
    const monomerPosition = monomer.baseRenderer?.scaledPosition;
    assert(monomerPosition);
    left = left === undefined ? monomerPosition.x : Math.min(left, monomerPosition.x);
    right = right === undefined ? monomerPosition.x : Math.max(right, monomerPosition.x);
    top = top === undefined ? monomerPosition.y : Math.min(top, monomerPosition.y);
    bottom = bottom === undefined ? monomerPosition.y : Math.max(bottom, monomerPosition.y);
  });
  assert(left !== undefined && right !== undefined && top !== undefined && bottom !== undefined);
  return {
    left,
    right,
    top,
    bottom,
    width: right - left,
    height: bottom - top
  };
}

export { getRenderedStructuresBbox };
//# sourceMappingURL=utils.modern.js.map
