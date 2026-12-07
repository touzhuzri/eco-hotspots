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
import { assert } from '../../../utilities/assert.modern.js';
import '../../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../../domain/entities/sgroup.modern.js';
import { Vec2 } from '../../../domain/entities/vec2.modern.js';
import '../../../domain/entities/rxnArrow.modern.js';
import '../../../domain/entities/simpleObject.modern.js';
import 'lodash';
import '../../../domain/entities/text.modern.js';
import '../../../domain/entities/Axis.modern.js';
import '../../formatters/types/ket.modern.js';
import { isAmbiguousMonomerLibraryItem } from '../../../domain/helpers/monomers.modern.js';
import '../../../domain/entities/multitailArrow.modern.js';
import { Coordinates } from '../shared/coordinates.modern.js';
import '../../../domain/types/monomers.modern.js';
import '../../../domain/types/entities.modern.js';
import { AmbiguousMonomer } from '../../../domain/entities/AmbiguousMonomer.modern.js';
import '../../../domain/entities/monomer-chains/types.modern.js';
import './types.modern.js';
import '../../../domain/entities/CoreAtom.modern.js';
import { EditorHistory } from '../EditorHistory.modern.js';
import '../editor.types.modern.js';
import './Zoom.modern.js';
import 'd3';
import '../../render/renderers/constants.modern.js';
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
import { AmbiguousMonomerRenderer } from '../../render/renderers/AmbiguousMonomerRenderer.modern.js';
import '../../render/renderers/SGroupRenderer.modern.js';
import { monomerFactory } from '../../render/renderers/monomerFactory.modern.js';
import '../../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.modern.js';
import '../../render/renderers/sequence/SequenceNodeRendererFactory.modern.js';
import '../../render/render.types.modern.js';

class MonomerTool {
  editor;
  monomerPreview;
  monomerPreviewRenderer;
  MONOMER_PREVIEW_SCALE_FACTOR = 0.8;
  MONOMER_PREVIEW_OFFSET_X = 30;
  MONOMER_PREVIEW_OFFSET_Y = 30;
  history;
  monomer;
  constructor(editor, ...args) {
    this.editor = editor;
    const [monomer] = args;
    this.monomer = monomer;
    this.history = EditorHistory.getInstance(this.editor);
  }
  mousedown() {
    assert(this.monomerPreviewRenderer);
    let modelChanges;
    const position = Coordinates.canvasToModel(new Vec2(this.editor.lastCursorPositionOfCanvas.x, this.editor.lastCursorPositionOfCanvas.y));
    if (isAmbiguousMonomerLibraryItem(this.monomer)) {
      modelChanges = this.editor.drawingEntitiesManager.addAmbiguousMonomer(this.monomer, position);
    } else {
      modelChanges = this.editor.drawingEntitiesManager.addMonomer(this.monomer,
      position);
    }
    this.history.update(modelChanges);
    this.editor.renderersContainer.update(modelChanges);
    this.editor.calculateAndStoreNextAutochainPosition(modelChanges.operations[0].monomer);
  }
  mousemove() {
    const position = Coordinates.canvasToModel(new Vec2(this.editor.lastCursorPosition.x + this.MONOMER_PREVIEW_OFFSET_X, this.editor.lastCursorPosition.y + this.MONOMER_PREVIEW_OFFSET_Y));
    this.monomerPreview?.moveAbsolute(position);
    this.monomerPreviewRenderer?.move();
  }
  mouseLeaveClientArea() {
    this.hidePreview();
  }
  mouseover() {
    if (!this.monomerPreview) {
      if (isAmbiguousMonomerLibraryItem(this.monomer)) {
        const variantMonomer = new AmbiguousMonomer(this.monomer);
        this.monomerPreview = variantMonomer;
        this.monomerPreviewRenderer = new AmbiguousMonomerRenderer(variantMonomer, this.MONOMER_PREVIEW_SCALE_FACTOR);
      } else {
        const [Monomer, MonomerRenderer] = monomerFactory(this.monomer);
        this.monomerPreview = new Monomer(this.monomer);
        this.monomerPreviewRenderer = new MonomerRenderer(this.monomerPreview, this.MONOMER_PREVIEW_SCALE_FACTOR, false);
      }
      this.monomerPreviewRenderer?.show(this.editor.theme);
    }
  }
  hidePreview() {
    this.monomerPreviewRenderer?.remove();
    this.monomerPreviewRenderer = undefined;
    this.monomerPreview = undefined;
  }
  destroy() {
    this.hidePreview();
  }
}

export { MonomerTool };
//# sourceMappingURL=Monomer.modern.js.map
