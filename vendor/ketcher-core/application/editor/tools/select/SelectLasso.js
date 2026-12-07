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

var editorSingleton = require('../../editorSingleton.js');
var SelectBase = require('./SelectBase.js');
require('../../../../domain/entities/atom.js');
require('../../../../domain/constants/elements.js');
require('../../../../domain/constants/element.types.js');
require('../../../../domain/constants/generics.js');
require('../../../../domain/constants/chains.js');
require('../../../../domain/constants/monomers.js');
require('../../../../domain/entities/bond.js');
require('../../../../domain/entities/fragment.js');
require('../../../../utilities/runAsyncAction.js');
require('../../../../utilities/KetcherLogger.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');
require('../../../../domain/helpers/attachmentPointCalculations.js');
require('../../../../domain/entities/sgroup.js');
var vec2 = require('../../../../domain/entities/vec2.js');
require('../../../../domain/entities/rxnArrow.js');
require('../../../../domain/entities/simpleObject.js');
require('lodash');
require('../../../../domain/entities/text.js');
require('../../../../domain/entities/Axis.js');
require('../../../formatters/types/ket.js');
require('../../../../domain/helpers/monomers.js');
require('../../../../domain/entities/multitailArrow.js');
require('../Zoom.js');
require('../../../../domain/types/monomers.js');
require('../../../../domain/types/entities.js');
require('../../../../domain/entities/AmbiguousMonomer.js');
require('../../../../domain/entities/monomer-chains/types.js');
require('../types.js');
require('../../../../domain/entities/CoreAtom.js');

class SelectLasso extends SelectBase.SelectBase {
  editor;
  selectionViewParams = {
    type: 'lasso',
    path: []
  };
  constructor(editor) {
    super(editor);
    this.editor = editor;
  }
  createSelectionView() {
    this.selectionViewParams.path = [];
    this.editor.transientDrawingView.showSelection(this.selectionViewParams);
  }
  updateSelectionViewParams() {
    this.selectionViewParams.path.push([this.editor.lastCursorPositionOfCanvas.x, this.editor.lastCursorPositionOfCanvas.y]);
  }
  onSelectionMove(isShiftPressed) {
    const editor = editorSingleton.provideEditorInstance();
    if (editor.isSequenceEditMode || editor.isSequenceEditInRNABuilderMode) return;
    requestAnimationFrame(() => {
      const path = this.selectionViewParams.path.map(p => new vec2.Vec2(p[0], p[1]));
      const modelChanges = this.editor.drawingEntitiesManager.selectIfLocatedInPolygon(path, this.previousSelectedEntities, isShiftPressed);
      this.editor.renderersContainer.update(modelChanges);
      this.editor.transientDrawingView.update();
    });
    requestAnimationFrame(() => {
      this.editor.transientDrawingView.update();
    });
  }
}

exports.SelectLasso = SelectLasso;
//# sourceMappingURL=SelectLasso.js.map
