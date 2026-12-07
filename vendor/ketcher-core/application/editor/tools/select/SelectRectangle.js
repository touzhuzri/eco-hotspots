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
var coordinates = require('../../shared/coordinates.js');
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
require('../../../../domain/types/monomers.js');
require('../../../../domain/types/entities.js');
require('../../../../domain/entities/AmbiguousMonomer.js');
require('../../../../domain/entities/monomer-chains/types.js');
require('../types.js');
require('../../../../domain/entities/CoreAtom.js');

class SelectRectangle extends SelectBase.SelectBase {
  editor;
  selectionViewParams = {
    type: 'rectangle',
    start: [0, 0],
    width: 0,
    height: 0
  };
  constructor(editor) {
    super(editor);
    this.editor = editor;
  }
  updateSelectionViewParams() {
    const newWidth = this.editor.lastCursorPositionOfCanvas.x - this.mousePositionBeforeMove.x;
    const newHeight = this.editor.lastCursorPositionOfCanvas.y - this.mousePositionBeforeMove.y;
    this.selectionViewParams.start[0] = newWidth < 0 ? this.editor.lastCursorPositionOfCanvas.x : this.mousePositionBeforeMove.x;
    this.selectionViewParams.start[1] = newHeight < 0 ? this.editor.lastCursorPositionOfCanvas.y : this.mousePositionBeforeMove.y;
    this.selectionViewParams.width = Math.abs(newWidth);
    this.selectionViewParams.height = Math.abs(newHeight);
  }
  createSelectionView() {
    this.editor.transientDrawingView.showSelection(this.selectionViewParams);
  }
  onSelectionMove(isShiftPressed) {
    const editor = editorSingleton.provideEditorInstance();
    if (editor.isSequenceEditMode || editor.isSequenceEditInRNABuilderMode) return;
    requestAnimationFrame(() => {
      const lastCursorCanvasPosition = coordinates.Coordinates.viewToCanvas(this.editor.lastCursorPosition);
      const topLeftX = Math.min(this.selectionStartCanvasPosition.x, lastCursorCanvasPosition.x);
      const topLeftY = Math.min(this.selectionStartCanvasPosition.y, lastCursorCanvasPosition.y);
      const bottomRightX = Math.max(this.selectionStartCanvasPosition.x, lastCursorCanvasPosition.x);
      const bottomRightY = Math.max(this.selectionStartCanvasPosition.y, lastCursorCanvasPosition.y);
      const topLeftPoint = new vec2.Vec2(topLeftX, topLeftY);
      const bottomRightPoint = new vec2.Vec2(bottomRightX, bottomRightY);
      const modelChanges = this.editor.drawingEntitiesManager.selectIfLocatedInRectangle(topLeftPoint, bottomRightPoint, this.previousSelectedEntities, isShiftPressed);
      this.editor.renderersContainer.update(modelChanges);
      this.editor.transientDrawingView.update();
    });
  }
}

exports.SelectRectangle = SelectRectangle;
//# sourceMappingURL=SelectRectangle.js.map
