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

var SelectBase = require('./SelectBase.js');

class SelectFragment extends SelectBase.SelectBase {
  editor;
  constructor(editor) {
    super(editor);
    this.editor = editor;
  }
  createSelectionView() {
  }
  onSelectionMove() {
  }
  updateSelectionViewParams() {
  }
  mousedownEntity(renderer, shiftKey = false, modKey = false, altKey = false) {
    super.mousedownEntity(renderer, shiftKey, modKey, altKey);
    const command = this.editor.drawingEntitiesManager.selectAllConnectedEntities(renderer.drawingEntity);
    this.editor.renderersContainer.update(command);
  }
  mouseOverDrawingEntity(event) {
    const renderer = event.target.__data__;
    const modelChanges = this.editor.drawingEntitiesManager.intendToSelectAllConnectedDrawingEntities(renderer.drawingEntity);
    this.editor.renderersContainer.update(modelChanges);
  }
  mouseLeaveDrawingEntity(event) {
    const renderer = event.target.__data__;
    const modelChanges = this.editor.drawingEntitiesManager.cancelIntentionToSelectAllConnectedDrawingEntities(renderer.drawingEntity);
    this.editor.renderersContainer.update(modelChanges);
  }
}

exports.SelectFragment = SelectFragment;
//# sourceMappingURL=SelectFragment.js.map
