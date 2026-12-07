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
import { Sugar } from '../../../domain/entities/Sugar.modern.js';
import '../../../domain/entities/atom.modern.js';
import '../../../domain/constants/elements.modern.js';
import '../../../domain/constants/element.types.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/constants/chains.modern.js';
import '../../../domain/constants/monomers.modern.js';
import { SnakeLayoutCellWidth } from '../../../domain/constants/layout.modern.js';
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
import { Coordinates } from '../shared/coordinates.modern.js';
import '../../../domain/types/monomers.modern.js';
import '../../../domain/types/entities.modern.js';
import { Phosphate } from '../../../domain/entities/Phosphate.modern.js';
import '../../../domain/entities/AmbiguousMonomer.modern.js';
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
import '../../render/renderers/SGroupRenderer.modern.js';
import { monomerFactory } from '../../render/renderers/monomerFactory.modern.js';
import '../../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.modern.js';
import '../../render/renderers/sequence/SequenceNodeRendererFactory.modern.js';
import '../../render/render.types.modern.js';
import { getRnaPresetPhosphatePosition } from './rnaPresetConnections.modern.js';

class RnaPresetTool {
  editor;
  rnaBase;
  sugar;
  phosphate;
  connections;
  rnaBasePreview;
  phosphatePreview;
  sugarPreview;
  rnaBasePreviewRenderer;
  phosphatePreviewRenderer;
  sugarPreviewRenderer;
  MONOMER_PREVIEW_SCALE_FACTOR = 0.5;
  MONOMER_PREVIEW_OFFSET_X = 30;
  MONOMER_PREVIEW_OFFSET_Y = 30;
  RNA_BASE_PREVIEW_OFFSET_X = 1;
  RNA_BASE_PREVIEW_OFFSET_Y = 20;
  PHOSPHATE_PREVIEW_OFFSET_X = 18;
  history;
  constructor(editor, ...args) {
    this.editor = editor;
    const [preset] = args;
    this.editor = editor;
    if (preset?.base) {
      this.rnaBase = preset?.base;
    }
    if (preset?.phosphate) {
      this.phosphate = preset?.phosphate;
    }
    this.connections = preset?.connections || [];
    if (preset?.sugar) {
      this.sugar = preset?.sugar;
    }
    if (preset?.connections) {
      this.connections = preset?.connections;
    }
    this.history = EditorHistory.getInstance(this.editor);
  }
  mousedown() {
    if (!this.sugar || !this.sugarPreviewRenderer) {
      this.editor.events.error.dispatch('No sugar in RNA preset found');
      return;
    }
    let phosphatePosition;
    if (this.phosphatePreviewRenderer) {
      const phosphateOffset = getRnaPresetPhosphatePosition(this) === 'left' ? -SnakeLayoutCellWidth : SnakeLayoutCellWidth;
      phosphatePosition = Coordinates.canvasToModel(new Vec2(this.editor.lastCursorPositionOfCanvas.x + phosphateOffset, this.editor.lastCursorPositionOfCanvas.y));
    }
    const {
      command: modelChanges,
      monomers
    } = this.editor.drawingEntitiesManager.addRnaPreset({
      sugar: this.sugar,
      sugarPosition: Coordinates.canvasToModel(new Vec2(this.editor.lastCursorPositionOfCanvas.x, this.editor.lastCursorPositionOfCanvas.y)),
      phosphate: this.phosphate,
      phosphatePosition,
      rnaBase: this.rnaBase,
      rnaBasePosition: this.rnaBasePreviewRenderer ? Coordinates.canvasToModel(new Vec2(this.editor.lastCursorPositionOfCanvas.x, this.editor.lastCursorPositionOfCanvas.y + SnakeLayoutCellWidth)) : undefined,
      connections: this.connections
    });
    this.history.update(modelChanges);
    this.editor.renderersContainer.update(modelChanges);
    this.editor.calculateAndStoreNextAutochainPosition(monomers.find(monomer => monomer instanceof Phosphate) || monomers.find(monomer => monomer instanceof Sugar));
  }
  mousemove() {
    this.sugarPreview?.moveAbsolute(Coordinates.canvasToModel(new Vec2(this.editor.lastCursorPosition.x + this.MONOMER_PREVIEW_OFFSET_X, this.editor.lastCursorPosition.y + this.MONOMER_PREVIEW_OFFSET_Y)));
    this.rnaBasePreview?.moveAbsolute(Coordinates.canvasToModel(new Vec2(this.editor.lastCursorPosition.x + this.MONOMER_PREVIEW_OFFSET_X + this.RNA_BASE_PREVIEW_OFFSET_X, this.editor.lastCursorPosition.y + this.MONOMER_PREVIEW_OFFSET_Y + this.RNA_BASE_PREVIEW_OFFSET_Y)));
    this.phosphatePreview?.moveAbsolute(Coordinates.canvasToModel(new Vec2(this.editor.lastCursorPosition.x + this.MONOMER_PREVIEW_OFFSET_X + (getRnaPresetPhosphatePosition(this) === 'left' ? -this.PHOSPHATE_PREVIEW_OFFSET_X : this.PHOSPHATE_PREVIEW_OFFSET_X), this.editor.lastCursorPosition.y + this.MONOMER_PREVIEW_OFFSET_Y)));
    this.rnaBasePreviewRenderer?.move();
    this.phosphatePreviewRenderer?.move();
    this.sugarPreviewRenderer?.move();
  }
  mouseLeaveClientArea() {
    this.sugarPreviewRenderer?.remove();
    this.sugarPreviewRenderer = undefined;
    this.sugarPreview = undefined;
    this.phosphatePreviewRenderer?.remove();
    this.phosphatePreviewRenderer = undefined;
    this.phosphatePreview = undefined;
    this.rnaBasePreviewRenderer?.remove();
    this.rnaBasePreviewRenderer = undefined;
    this.rnaBasePreview = undefined;
  }
  mouseover() {
    if (!this.sugar) {
      this.editor.events.error.dispatch('No sugar in RNA preset found');
      return;
    }
    if (this.sugarPreview) {
      return;
    }
    const [Sugar, SugarRenderer] = monomerFactory(this.sugar);
    this.sugarPreview = new Sugar(this.sugar);
    this.sugarPreviewRenderer = new SugarRenderer(this.sugarPreview, this.MONOMER_PREVIEW_SCALE_FACTOR);
    this.sugarPreviewRenderer?.show(this.editor.theme);
    if (this.rnaBase) {
      const [RNABase, RNABaseRenderer] = monomerFactory(this.rnaBase);
      this.rnaBasePreview = new RNABase(this.rnaBase);
      this.rnaBasePreviewRenderer = new RNABaseRenderer(this.rnaBasePreview, this.MONOMER_PREVIEW_SCALE_FACTOR);
      this.rnaBasePreviewRenderer?.show(this.editor.theme);
    }
    if (this.phosphate) {
      const [Phosphate, PhosphateRenderer] = monomerFactory(this.phosphate);
      this.phosphatePreview = new Phosphate(this.phosphate);
      this.phosphatePreviewRenderer = new PhosphateRenderer(this.phosphatePreview, this.MONOMER_PREVIEW_SCALE_FACTOR);
      this.phosphatePreviewRenderer?.show(this.editor.theme);
    }
  }
  hidePreview() {
    this.rnaBasePreviewRenderer?.remove();
    this.phosphatePreviewRenderer?.remove();
    this.sugarPreviewRenderer?.remove();
  }
  destroy() {
    this.hidePreview();
  }
}

export { RnaPresetTool };
//# sourceMappingURL=RnaPreset.modern.js.map
