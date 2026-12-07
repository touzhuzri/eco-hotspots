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

var EditorHistory = require('../EditorHistory.js');
require('./Zoom.js');
require('../editor.types.js');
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
require('./types.js');
require('../../../domain/entities/CoreAtom.js');
var BaseRenderer = require('../../render/renderers/BaseRenderer.js');
require('../../render/renderers/constants.js');
var BaseSequenceRenderer = require('../../render/renderers/sequence/BaseSequenceRenderer.js');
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
require('d3');
require('../../render/render.types.js');

class EraserTool {
  editor;
  name = 'eraser-tool';
  history;
  constructor(editor) {
    this.editor = editor;
    this.editor = editor;
    this.history = EditorHistory.EditorHistory.getInstance(editor);
    if (this.editor.drawingEntitiesManager.selectedEntities.length && this.editor.mode.modeName !== 'sequence-layout-mode') {
      const modelChanges = this.editor.drawingEntitiesManager.deleteSelectedEntities();
      modelChanges.merge(this.editor.drawingEntitiesManager.recalculateAntisenseChains());
      this.history.update(modelChanges);
      this.editor.renderersContainer.update(modelChanges);
      this.editor.events.selectEntities.dispatch(this.editor.drawingEntitiesManager.selectedEntities.map(entity => entity[1]));
    }
  }
  mousedown(event) {
    const selectedItemRenderer = event.target.__data__;
    if (selectedItemRenderer instanceof BaseSequenceRenderer.BaseSequenceRenderer) {
      return;
    }
    if (selectedItemRenderer instanceof BaseRenderer.BaseRenderer) {
      const modelChanges = this.editor.drawingEntitiesManager.deleteDrawingEntity(selectedItemRenderer.drawingEntity, true, true);
      modelChanges.merge(this.editor.drawingEntitiesManager.recalculateAntisenseChains());
      this.history.update(modelChanges);
      this.editor.renderersContainer.update(modelChanges);
      this.editor.events.selectEntities.dispatch(this.editor.drawingEntitiesManager.selectedEntities.map(entity => entity[1]));
    }
  }
  mouseOverDrawingEntity(event) {
    const renderer = event.target.__data__;
    const modelChanges = this.editor.drawingEntitiesManager.intendToSelectDrawingEntity(renderer.drawingEntity);
    this.editor.renderersContainer.update(modelChanges);
  }
  mouseLeaveDrawingEntity(event) {
    const renderer = event.target.__data__;
    const modelChanges = this.editor.drawingEntitiesManager.cancelIntentionToSelectDrawingEntity(renderer.drawingEntity);
    this.editor.renderersContainer.update(modelChanges);
  }
  destroy() {
  }
}

exports.EraserTool = EraserTool;
//# sourceMappingURL=Erase.js.map
