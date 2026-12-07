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
import { EditorHistory } from '../EditorHistory.modern.js';
import './Zoom.modern.js';
import '../editor.types.modern.js';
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
import '../../../domain/entities/vec2.modern.js';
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
import './types.modern.js';
import '../../../domain/entities/CoreAtom.modern.js';
import { BaseRenderer } from '../../render/renderers/BaseRenderer.modern.js';
import '../../render/renderers/constants.modern.js';
import { BaseSequenceRenderer } from '../../render/renderers/sequence/BaseSequenceRenderer.modern.js';
import '../../render/raphael-ext.modern.js';
import '../../render/restruct/generalEnumTypes.modern.js';
import '../../render/restruct/reatom.modern.js';
import '../../render/restruct/showHydrogenLabels.modern.js';
import 'svgpath';
import '../../render/render.constants.modern.js';
import '../../render/restruct/rergroup.modern.js';
import '../shared/constants.modern.js';
import 'paper';
import 'lodash/fp';
import '../../render/restruct/remultitailArrow.modern.js';
import '../../render/notifyRenderComplete.modern.js';
import '../editorEvents.modern.js';
import '../../../domain/AttachmentPoint.modern.js';
import '../../../domain/entities/CoreBond.modern.js';
import '../../render/renderers/BondPathRenderer/constants.modern.js';
import '../../render/renderers/ChemRenderer.modern.js';
import '../../render/renderers/PeptideRenderer.modern.js';
import '../../render/renderers/PhosphateRenderer.modern.js';
import '../../render/renderers/SugarRenderer.modern.js';
import '../../render/renderers/RNABaseRenderer.modern.js';
import '../../render/renderers/UnsplitNucleotideRenderer.modern.js';
import '../../render/renderers/SGroupRenderer.modern.js';
import '../../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.modern.js';
import '../../render/renderers/sequence/SequenceNodeRendererFactory.modern.js';
import 'd3';
import '../../render/render.types.modern.js';

class EraserTool {
  editor;
  name = 'eraser-tool';
  history;
  constructor(editor) {
    this.editor = editor;
    this.editor = editor;
    this.history = EditorHistory.getInstance(editor);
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
    if (selectedItemRenderer instanceof BaseSequenceRenderer) {
      return;
    }
    if (selectedItemRenderer instanceof BaseRenderer) {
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

export { EraserTool };
//# sourceMappingURL=Erase.modern.js.map
