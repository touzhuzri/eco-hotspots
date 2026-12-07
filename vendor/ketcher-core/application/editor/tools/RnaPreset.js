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

var Sugar = require('../../../domain/entities/Sugar.js');
require('../../../domain/entities/atom.js');
require('../../../domain/constants/elements.js');
require('../../../domain/constants/element.types.js');
require('../../../domain/constants/generics.js');
require('../../../domain/constants/chains.js');
require('../../../domain/constants/monomers.js');
var layout = require('../../../domain/constants/layout.js');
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
var coordinates = require('../shared/coordinates.js');
require('../../../domain/types/monomers.js');
require('../../../domain/types/entities.js');
var Phosphate = require('../../../domain/entities/Phosphate.js');
require('../../../domain/entities/AmbiguousMonomer.js');
require('../../../domain/entities/monomer-chains/types.js');
require('./types.js');
require('../../../domain/entities/CoreAtom.js');
var EditorHistory = require('../EditorHistory.js');
require('../editor.types.js');
require('./Zoom.js');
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
var monomerFactory = require('../../render/renderers/monomerFactory.js');
require('../../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.js');
require('../../render/renderers/sequence/SequenceNodeRendererFactory.js');
require('../../render/render.types.js');
var rnaPresetConnections = require('./rnaPresetConnections.js');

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
    this.history = EditorHistory.EditorHistory.getInstance(this.editor);
  }
  mousedown() {
    if (!this.sugar || !this.sugarPreviewRenderer) {
      this.editor.events.error.dispatch('No sugar in RNA preset found');
      return;
    }
    let phosphatePosition;
    if (this.phosphatePreviewRenderer) {
      const phosphateOffset = rnaPresetConnections.getRnaPresetPhosphatePosition(this) === 'left' ? -layout.SnakeLayoutCellWidth : layout.SnakeLayoutCellWidth;
      phosphatePosition = coordinates.Coordinates.canvasToModel(new vec2.Vec2(this.editor.lastCursorPositionOfCanvas.x + phosphateOffset, this.editor.lastCursorPositionOfCanvas.y));
    }
    const {
      command: modelChanges,
      monomers
    } = this.editor.drawingEntitiesManager.addRnaPreset({
      sugar: this.sugar,
      sugarPosition: coordinates.Coordinates.canvasToModel(new vec2.Vec2(this.editor.lastCursorPositionOfCanvas.x, this.editor.lastCursorPositionOfCanvas.y)),
      phosphate: this.phosphate,
      phosphatePosition,
      rnaBase: this.rnaBase,
      rnaBasePosition: this.rnaBasePreviewRenderer ? coordinates.Coordinates.canvasToModel(new vec2.Vec2(this.editor.lastCursorPositionOfCanvas.x, this.editor.lastCursorPositionOfCanvas.y + layout.SnakeLayoutCellWidth)) : undefined,
      connections: this.connections
    });
    this.history.update(modelChanges);
    this.editor.renderersContainer.update(modelChanges);
    this.editor.calculateAndStoreNextAutochainPosition(monomers.find(monomer => monomer instanceof Phosphate.Phosphate) || monomers.find(monomer => monomer instanceof Sugar.Sugar));
  }
  mousemove() {
    this.sugarPreview?.moveAbsolute(coordinates.Coordinates.canvasToModel(new vec2.Vec2(this.editor.lastCursorPosition.x + this.MONOMER_PREVIEW_OFFSET_X, this.editor.lastCursorPosition.y + this.MONOMER_PREVIEW_OFFSET_Y)));
    this.rnaBasePreview?.moveAbsolute(coordinates.Coordinates.canvasToModel(new vec2.Vec2(this.editor.lastCursorPosition.x + this.MONOMER_PREVIEW_OFFSET_X + this.RNA_BASE_PREVIEW_OFFSET_X, this.editor.lastCursorPosition.y + this.MONOMER_PREVIEW_OFFSET_Y + this.RNA_BASE_PREVIEW_OFFSET_Y)));
    this.phosphatePreview?.moveAbsolute(coordinates.Coordinates.canvasToModel(new vec2.Vec2(this.editor.lastCursorPosition.x + this.MONOMER_PREVIEW_OFFSET_X + (rnaPresetConnections.getRnaPresetPhosphatePosition(this) === 'left' ? -this.PHOSPHATE_PREVIEW_OFFSET_X : this.PHOSPHATE_PREVIEW_OFFSET_X), this.editor.lastCursorPosition.y + this.MONOMER_PREVIEW_OFFSET_Y)));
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
    const [Sugar, SugarRenderer] = monomerFactory.monomerFactory(this.sugar);
    this.sugarPreview = new Sugar(this.sugar);
    this.sugarPreviewRenderer = new SugarRenderer(this.sugarPreview, this.MONOMER_PREVIEW_SCALE_FACTOR);
    this.sugarPreviewRenderer?.show(this.editor.theme);
    if (this.rnaBase) {
      const [RNABase, RNABaseRenderer] = monomerFactory.monomerFactory(this.rnaBase);
      this.rnaBasePreview = new RNABase(this.rnaBase);
      this.rnaBasePreviewRenderer = new RNABaseRenderer(this.rnaBasePreview, this.MONOMER_PREVIEW_SCALE_FACTOR);
      this.rnaBasePreviewRenderer?.show(this.editor.theme);
    }
    if (this.phosphate) {
      const [Phosphate, PhosphateRenderer] = monomerFactory.monomerFactory(this.phosphate);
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

exports.RnaPresetTool = RnaPresetTool;
//# sourceMappingURL=RnaPreset.js.map
