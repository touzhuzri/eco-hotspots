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
import { provideEditorInstance } from '../../editorSingleton.modern.js';
import { SelectBase } from './SelectBase.modern.js';
import '../../../../domain/entities/atom.modern.js';
import '../../../../domain/constants/elements.modern.js';
import '../../../../domain/constants/element.types.modern.js';
import '../../../../domain/constants/generics.modern.js';
import '../../../../domain/constants/chains.modern.js';
import '../../../../domain/constants/monomers.modern.js';
import '../../../../domain/entities/bond.modern.js';
import '../../../../domain/entities/fragment.modern.js';
import '../../../../utilities/runAsyncAction.modern.js';
import '../../../../utilities/KetcherLogger.modern.js';
import '../../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../../utilities/clipboardUtils.modern.js';
import '../../../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../../../domain/entities/sgroup.modern.js';
import { Vec2 } from '../../../../domain/entities/vec2.modern.js';
import '../../../../domain/entities/rxnArrow.modern.js';
import '../../../../domain/entities/simpleObject.modern.js';
import 'lodash';
import '../../../../domain/entities/text.modern.js';
import '../../../../domain/entities/Axis.modern.js';
import '../../../formatters/types/ket.modern.js';
import '../../../../domain/helpers/monomers.modern.js';
import '../../../../domain/entities/multitailArrow.modern.js';
import '../Zoom.modern.js';
import '../../../../domain/types/monomers.modern.js';
import '../../../../domain/types/entities.modern.js';
import '../../../../domain/entities/AmbiguousMonomer.modern.js';
import '../../../../domain/entities/monomer-chains/types.modern.js';
import '../types.modern.js';
import '../../../../domain/entities/CoreAtom.modern.js';

class SelectLasso extends SelectBase {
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
    const editor = provideEditorInstance();
    if (editor.isSequenceEditMode || editor.isSequenceEditInRNABuilderMode) return;
    requestAnimationFrame(() => {
      const path = this.selectionViewParams.path.map(p => new Vec2(p[0], p[1]));
      const modelChanges = this.editor.drawingEntitiesManager.selectIfLocatedInPolygon(path, this.previousSelectedEntities, isShiftPressed);
      this.editor.renderersContainer.update(modelChanges);
      this.editor.transientDrawingView.update();
    });
    requestAnimationFrame(() => {
      this.editor.transientDrawingView.update();
    });
  }
}

export { SelectLasso };
//# sourceMappingURL=SelectLasso.modern.js.map
