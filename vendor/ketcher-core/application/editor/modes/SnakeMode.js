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

var BaseMode = require('./BaseMode.js');
var Zoom = require('../tools/Zoom.js');
var coordinates = require('../shared/coordinates.js');
var editorSingleton = require('../editorSingleton.js');
var Command = require('../../../domain/entities/Command.js');
var index = require('../operations/modes/index.js');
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
require('../../../domain/types/monomers.js');
require('../../../domain/types/entities.js');
require('../../../domain/entities/AmbiguousMonomer.js');
require('../../../domain/entities/monomer-chains/types.js');
require('../tools/types.js');
require('../../../domain/entities/CoreAtom.js');
var modesRegistry = require('./modesRegistry.js');
var utils = require('../../render/renderers/utils.js');

class SnakeMode extends BaseMode.BaseMode {
  constructor(previousMode) {
    super('snake-layout-mode', previousMode);
  }
  initialize(_needRemoveSelection, _isUndo = false) {
    const command = super.initialize();
    const editor = editorSingleton.provideEditorInstance();
    const modelChanges = _isUndo ? new Command.Command() : editor.drawingEntitiesManager.applySnakeLayout(true);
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
    const editor = editorSingleton.provideEditorInstance();
    return coordinates.Coordinates.modelToCanvas(editor.drawingEntitiesManager.bottomRightMonomerPosition);
  }
  async scrollForView() {
    const zoom = Zoom.ZoomTool.instance;
    const drawnEntitiesBoundingBox = utils.getRenderedStructuresBbox();
    if (zoom.isFitToCanvasHeight(drawnEntitiesBoundingBox.height)) {
      zoom.scrollTo(new vec2.Vec2(drawnEntitiesBoundingBox.left, drawnEntitiesBoundingBox.top), false, 2);
    } else {
      zoom.scrollTo(new vec2.Vec2(drawnEntitiesBoundingBox.left, drawnEntitiesBoundingBox.bottom), true, 2);
    }
  }
  applyAdditionalPasteOperations(mergedDrawingEntities) {
    const command = new Command.Command();
    const editor = editorSingleton.provideEditorInstance();
    command.addOperation(new index.ReinitializeModeOperation());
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
modesRegistry.registerMode('snake-layout-mode', SnakeMode);

exports.SnakeMode = SnakeMode;
//# sourceMappingURL=SnakeMode.js.map
