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
var assert = require('../../../utilities/assert.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
require('../../../domain/entities/sgroup.js');
var vec2 = require('../../../domain/entities/vec2.js');
require('../../../domain/entities/rxnArrow.js');
require('../../../domain/entities/simpleObject.js');
require('lodash');
require('../../../domain/entities/text.js');
require('../../../domain/entities/Axis.js');
require('../../formatters/types/ket.js');
var monomers = require('../../../domain/helpers/monomers.js');
require('../../../domain/entities/multitailArrow.js');
var coordinates = require('../shared/coordinates.js');
require('../../../domain/types/monomers.js');
require('../../../domain/types/entities.js');
var AmbiguousMonomer = require('../../../domain/entities/AmbiguousMonomer.js');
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
var AmbiguousMonomerRenderer = require('../../render/renderers/AmbiguousMonomerRenderer.js');
require('../../render/renderers/SGroupRenderer.js');
var monomerFactory = require('../../render/renderers/monomerFactory.js');
require('../../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.js');
require('../../render/renderers/sequence/SequenceNodeRendererFactory.js');
require('../../render/render.types.js');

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
    this.history = EditorHistory.EditorHistory.getInstance(this.editor);
  }
  mousedown() {
    assert.assert(this.monomerPreviewRenderer);
    let modelChanges;
    const position = coordinates.Coordinates.canvasToModel(new vec2.Vec2(this.editor.lastCursorPositionOfCanvas.x, this.editor.lastCursorPositionOfCanvas.y));
    if (monomers.isAmbiguousMonomerLibraryItem(this.monomer)) {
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
    const position = coordinates.Coordinates.canvasToModel(new vec2.Vec2(this.editor.lastCursorPosition.x + this.MONOMER_PREVIEW_OFFSET_X, this.editor.lastCursorPosition.y + this.MONOMER_PREVIEW_OFFSET_Y));
    this.monomerPreview?.moveAbsolute(position);
    this.monomerPreviewRenderer?.move();
  }
  mouseLeaveClientArea() {
    this.hidePreview();
  }
  mouseover() {
    if (!this.monomerPreview) {
      if (monomers.isAmbiguousMonomerLibraryItem(this.monomer)) {
        const variantMonomer = new AmbiguousMonomer.AmbiguousMonomer(this.monomer);
        this.monomerPreview = variantMonomer;
        this.monomerPreviewRenderer = new AmbiguousMonomerRenderer.AmbiguousMonomerRenderer(variantMonomer, this.MONOMER_PREVIEW_SCALE_FACTOR);
      } else {
        const [Monomer, MonomerRenderer] = monomerFactory.monomerFactory(this.monomer);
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

exports.MonomerTool = MonomerTool;
//# sourceMappingURL=Monomer.js.map
