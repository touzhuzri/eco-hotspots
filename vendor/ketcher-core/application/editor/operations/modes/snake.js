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

class RecalculateCanvasMatrixOperation {
  recalculateCanvasMatrixModelChange;
  invertRecalculateCanvasMatrixModelChange;
  priority = 1;
  constructor(recalculateCanvasMatrixModelChange, invertRecalculateCanvasMatrixModelChange) {
    this.recalculateCanvasMatrixModelChange = recalculateCanvasMatrixModelChange;
    this.invertRecalculateCanvasMatrixModelChange = invertRecalculateCanvasMatrixModelChange;
  }
  execute(renderersManager) {
    this.recalculateCanvasMatrixModelChange();
    renderersManager.rerenderSideConnectionPolymerBonds();
  }
  invert(renderersManager) {
    this.invertRecalculateCanvasMatrixModelChange();
    renderersManager.rerenderSideConnectionPolymerBonds();
  }
}

exports.RecalculateCanvasMatrixOperation = RecalculateCanvasMatrixOperation;
//# sourceMappingURL=snake.js.map
