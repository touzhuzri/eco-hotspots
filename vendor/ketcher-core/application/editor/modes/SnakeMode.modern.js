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
import { BaseMode } from './BaseMode.modern.js';
import { ZoomTool } from '../tools/Zoom.modern.js';
import { Coordinates } from '../shared/coordinates.modern.js';
import { provideEditorInstance } from '../editorSingleton.modern.js';
import { Command } from '../../../domain/entities/Command.modern.js';
import { ReinitializeModeOperation } from '../operations/modes/index.modern.js';
import '../../../domain/entities/atom.modern.js';
import '../../../domain/constants/elements.modern.js';
import '../../../domain/constants/element.types.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/constants/chains.modern.js';
import '../../../domain/constants/monomers.modern.js';
import '../../../domain/entities/bond.modern.js';
import '../../../domain/entities/fragment.modern.js';
import '../../../utilities/runAsyncAction.modern.js';
import '../../../utilities/KetcherLogger.modern.js';
import '../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../utilities/clipboardUtils.modern.js';
import '../../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../../domain/entities/sgroup.modern.js';
import { Vec2 } from '../../../domain/entities/vec2.modern.js';
import '../../../domain/entities/rxnArrow.modern.js';
import '../../../domain/entities/simpleObject.modern.js';
import 'lodash';
import '../../../domain/entities/text.modern.js';
import '../../../domain/entities/Axis.modern.js';
import '../../formatters/types/ket.modern.js';
import '../../../domain/helpers/monomers.modern.js';
import '../../../domain/entities/multitailArrow.modern.js';
import '../../../domain/types/monomers.modern.js';
import '../../../domain/types/entities.modern.js';
import '../../../domain/entities/AmbiguousMonomer.modern.js';
import '../../../domain/entities/monomer-chains/types.modern.js';
import '../tools/types.modern.js';
import '../../../domain/entities/CoreAtom.modern.js';
import { registerMode } from './modesRegistry.modern.js';
import { getRenderedStructuresBbox } from '../../render/renderers/utils.modern.js';

class SnakeMode extends BaseMode {
  constructor(previousMode) {
    super('snake-layout-mode', previousMode);
  }
  initialize(_needRemoveSelection, _isUndo = false) {
    const command = super.initialize();
    const editor = provideEditorInstance();
    const modelChanges = _isUndo ? new Command() : editor.drawingEntitiesManager.applySnakeLayout(true);
    editor.drawingEntitiesManager.applyFlexLayoutMode();
    command.merge(modelChanges);
    editor.renderersContainer.update(modelChanges);
    command.setUndoOperationReverse();
    if (editor.drawingEntitiesManager.hasMonomers) {
      editor.scrollToTopLeftCorner();
    }
    return command;
  }
  getNewNodePosition() {
    const editor = provideEditorInstance();
    return Coordinates.modelToCanvas(editor.drawingEntitiesManager.bottomRightMonomerPosition);
  }
  async scrollForView() {
    const zoom = ZoomTool.instance;
    const drawnEntitiesBoundingBox = getRenderedStructuresBbox();
    if (zoom.isFitToCanvasHeight(drawnEntitiesBoundingBox.height)) {
      zoom.scrollTo(new Vec2(drawnEntitiesBoundingBox.left, drawnEntitiesBoundingBox.top), false, 2);
    } else {
      zoom.scrollTo(new Vec2(drawnEntitiesBoundingBox.left, drawnEntitiesBoundingBox.bottom), true, 2);
    }
  }
  applyAdditionalPasteOperations(mergedDrawingEntities) {
    const command = new Command();
    const editor = provideEditorInstance();
    command.addOperation(new ReinitializeModeOperation());
    command.merge(editor.drawingEntitiesManager.selectDrawingEntities(mergedDrawingEntities.allEntitiesArray));
    return command;
  }
  isPasteAllowedByMode() {
    return true;
  }
  isPasteAvailable() {
    return true;
  }
}
registerMode('snake-layout-mode', SnakeMode);

export { SnakeMode };
//# sourceMappingURL=SnakeMode.modern.js.map
