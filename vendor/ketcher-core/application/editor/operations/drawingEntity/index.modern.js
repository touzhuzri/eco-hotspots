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
import { BaseBond } from '../../../../domain/entities/BaseBond.modern.js';
import { RxnArrow } from '../../../../domain/entities/CoreRxnArrow.modern.js';
import { MultitailArrow } from '../../../../domain/entities/CoreMultitailArrow.modern.js';
import { RxnPlus } from '../../../../domain/entities/CoreRxnPlus.modern.js';
import { CoreStereoFlag } from '../../../../domain/entities/CoreStereoFlag.modern.js';
import { Atom } from '../../../../domain/entities/CoreAtom.modern.js';
import { Bond } from '../../../../domain/entities/CoreBond.modern.js';

class DrawingEntityHoverOperation {
  drawingEntity;
  constructor(drawingEntity) {
    this.drawingEntity = drawingEntity;
  }
  execute(renderersManager) {
    renderersManager.hoverDrawingEntity(this.drawingEntity);
  }
  invert() {
  }
}
class DrawingEntitySelectOperation {
  drawingEntity;
  selectDrawingEntitiesModelChange;
  constructor(drawingEntity, selectDrawingEntitiesModelChange) {
    this.drawingEntity = drawingEntity;
    this.selectDrawingEntitiesModelChange = selectDrawingEntitiesModelChange;
  }
  execute() {
    if (this.selectDrawingEntitiesModelChange) {
      this.selectDrawingEntitiesModelChange();
    }
  }
  executeAfterAllOperations(renderersManager) {
    renderersManager.selectDrawingEntity(this.drawingEntity);
  }
  invert() {
  }
}
class DrawingEntityMoveOperation {
  moveDrawingEntityChangeModel;
  invertMoveDrawingEntityChangeModel;
  redoDrawingEntityChangeModel;
  drawingEntity;
  wasInverted = false;
  constructor(moveDrawingEntityChangeModel, invertMoveDrawingEntityChangeModel, redoDrawingEntityChangeModel, drawingEntity) {
    this.moveDrawingEntityChangeModel = moveDrawingEntityChangeModel;
    this.invertMoveDrawingEntityChangeModel = invertMoveDrawingEntityChangeModel;
    this.redoDrawingEntityChangeModel = redoDrawingEntityChangeModel;
    this.drawingEntity = drawingEntity;
  }
  execute() {
    if (this.wasInverted) {
      this.redoDrawingEntityChangeModel();
    } else {
      this.moveDrawingEntityChangeModel();
    }
  }
  invert() {
    this.invertMoveDrawingEntityChangeModel();
    this.wasInverted = true;
  }
  executeAfterAllOperations(renderersManager) {
    if (this.drawingEntity instanceof BaseBond || this.drawingEntity instanceof RxnArrow || this.drawingEntity instanceof MultitailArrow || this.drawingEntity instanceof RxnPlus || this.drawingEntity instanceof CoreStereoFlag) {
      renderersManager.redrawDrawingEntity(this.drawingEntity);
    } else {
      renderersManager.moveDrawingEntity(this.drawingEntity);
    }
    if (this.drawingEntity instanceof Atom || this.drawingEntity instanceof Bond) {
      renderersManager.rerenderSGroups();
    }
  }
  invertAfterAllOperations(renderersManager) {
    this.executeAfterAllOperations(renderersManager);
  }
}
class DrawingEntityRedrawOperation {
  drawingEntityRedrawModelChange;
  invertDrawingEntityRedrawModelChange;
  constructor(drawingEntityRedrawModelChange, invertDrawingEntityRedrawModelChange) {
    this.drawingEntityRedrawModelChange = drawingEntityRedrawModelChange;
    this.invertDrawingEntityRedrawModelChange = invertDrawingEntityRedrawModelChange;
  }
  execute(renderersManager) {
    const drawingEntity = this.drawingEntityRedrawModelChange();
    renderersManager.redrawDrawingEntity(drawingEntity, true);
  }
  invert(renderersManager) {
    const drawingEntity = this.invertDrawingEntityRedrawModelChange();
    renderersManager.redrawDrawingEntity(drawingEntity, true);
  }
}

export { DrawingEntityHoverOperation, DrawingEntityMoveOperation, DrawingEntityRedrawOperation, DrawingEntitySelectOperation };
//# sourceMappingURL=index.modern.js.map
