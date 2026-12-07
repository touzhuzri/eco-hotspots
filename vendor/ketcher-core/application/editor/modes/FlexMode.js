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
var Command = require('../../../domain/entities/Command.js');
require('../../../utilities/runAsyncAction.js');
require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
var coordinates = require('../shared/coordinates.js');
require('../editor.types.js');
var editorSingleton = require('../editorSingleton.js');
require('../../../domain/entities/atom.js');
require('../../../domain/constants/elements.js');
require('../../../domain/constants/element.types.js');
require('../../../domain/constants/generics.js');
require('../../../domain/constants/chains.js');
require('../../../domain/constants/monomers.js');
require('../../../domain/entities/bond.js');
require('../../../domain/entities/fragment.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
require('../../../domain/entities/sgroup.js');
require('../../../domain/entities/vec2.js');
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
require('../tools/Zoom.js');
require('d3');
require('../../render/renderers/constants.js');
require('../../render/raphael-ext.js');
require('../../render/restruct/generalEnumTypes.js');
require('../../render/restruct/reatom.js');
require('../../render/restruct/showHydrogenLabels.js');
require('svgpath');
require('../../render/render.constants.js');
require('../../render/restruct/rergroup.js');
require('../shared/constants.js');
require('paper');
require('lodash/fp');
require('../../render/restruct/remultitailArrow.js');
require('../../render/notifyRenderComplete.js');
require('../editorEvents.js');
require('../../../domain/AttachmentPoint.js');
require('../../../domain/entities/CoreBond.js');
require('../../render/renderers/BondPathRenderer/constants.js');
require('../../render/renderers/ChemRenderer.js');
require('../../render/renderers/PeptideRenderer.js');
require('../../render/renderers/PhosphateRenderer.js');
require('../../render/renderers/SugarRenderer.js');
require('../../render/renderers/RNABaseRenderer.js');
require('../../render/renderers/UnsplitNucleotideRenderer.js');
require('../../render/renderers/SGroupRenderer.js');
require('../../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.js');
require('../../render/renderers/sequence/SequenceNodeRendererFactory.js');
require('../../render/render.types.js');
var modesRegistry = require('./modesRegistry.js');

class FlexMode extends BaseMode.BaseMode {
  constructor(previousMode) {
    super('flex-layout-mode', previousMode);
  }
  initialize() {
    const command = super.initialize();
    const editor = editorSingleton.provideEditorInstance();
    const antisenseChanges = editor.drawingEntitiesManager.recalculateAntisenseChains();
    const modelChanges = editor.drawingEntitiesManager.applyFlexLayoutMode(true);
    command.merge(editor.drawingEntitiesManager.recalculateCanvasMatrix());
    modelChanges.merge(antisenseChanges);
    editor.renderersContainer.update(modelChanges);
    return command;
  }
  getNewNodePosition() {
    const editor = editorSingleton.provideEditorInstance();
    return coordinates.Coordinates.canvasToModel(editor.lastCursorPositionOfCanvas);
  }
  applyAdditionalPasteOperations(mergedDrawingEntities) {
    const command = new Command.Command();
    const editor = editorSingleton.provideEditorInstance();
    editor.drawingEntitiesManager.recalculateAntisenseChains();
    command.merge(editor.drawingEntitiesManager.selectDrawingEntities(mergedDrawingEntities.allEntitiesArray));
    if (!editor.drawingEntitiesManager.hasAntisenseChains) {
      return command;
    }
    command.merge(editor.drawingEntitiesManager.applySnakeLayout(true, true, true));
    command.setUndoOperationsByPriority();
    return command;
  }
  isPasteAllowedByMode() {
    return true;
  }
  isPasteAvailable() {
    return true;
  }
  scrollForView() {
  }
}
modesRegistry.registerMode('flex-layout-mode', FlexMode);

exports.FlexMode = FlexMode;
//# sourceMappingURL=FlexMode.js.map
