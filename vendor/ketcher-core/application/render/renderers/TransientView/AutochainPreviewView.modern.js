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
import { provideEditorInstance } from '../../../editor/editorSingleton.modern.js';
import { Coordinates } from '../../../editor/shared/coordinates.modern.js';
import { getRnaPresetPhosphatePosition } from '../../../editor/tools/rnaPresetConnections.modern.js';
import { monomerFactory } from '../monomerFactory.modern.js';
import '../../../../domain/entities/atom.modern.js';
import '../../../../domain/constants/elements.modern.js';
import '../../../../domain/constants/element.types.modern.js';
import '../../../../domain/constants/generics.modern.js';
import '../../../../domain/constants/chains.modern.js';
import '../../../../domain/constants/monomers.modern.js';
import { SnakeLayoutCellWidth } from '../../../../domain/constants/layout.modern.js';
import '../../../../domain/entities/bond.modern.js';
import '../../../../domain/entities/fragment.modern.js';
import '../../../../utilities/runAsyncAction.modern.js';
import { KetcherLogger } from '../../../../utilities/KetcherLogger.modern.js';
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
import { isLibraryItemRnaPreset } from '../../../../domain/helpers/monomers.modern.js';
import '../../../../domain/entities/multitailArrow.modern.js';
import '../../../../domain/types/monomers.modern.js';
import '../../../../domain/types/entities.modern.js';
import '../../../../domain/entities/AmbiguousMonomer.modern.js';
import '../../../../domain/entities/monomer-chains/types.modern.js';
import '../../../editor/tools/types.modern.js';
import '../../../../domain/entities/CoreAtom.modern.js';

class AutochainPreviewView {
  static viewName = 'AutochainPreviewView';
  static showSingleMonomerPreview(transientLayer, monomerOrRnaItem, scaledPosition) {
    const editor = provideEditorInstance();
    const [Monomer, MonomerRenderer] = monomerFactory(monomerOrRnaItem);
    const monomerInstance = new Monomer(monomerOrRnaItem);
    const monomerRenderer = new MonomerRenderer(monomerInstance);
    const monomerAutochainSymbolElementId = monomerRenderer.monomerAutochainPreviewElementId;
    const monomerAutochainSymbolElement = editor.canvas.querySelector(monomerAutochainSymbolElementId);
    const monomerAutochainPreviewSize = {
      width: Number(monomerAutochainSymbolElement?.getAttribute('data-actual-width') ?? 0),
      height: Number(monomerAutochainSymbolElement?.getAttribute('data-actual-height') ?? 0)
    };
    transientLayer.append('g').attr('transform-origin', 'center').attr('transform', `translate(${scaledPosition.x - monomerAutochainPreviewSize.width / 2}, ${scaledPosition.y - monomerAutochainPreviewSize.height / 2})`).append('use').attr('href', monomerAutochainSymbolElementId).attr('fill', 'none').attr('stroke', '#167782');
    return monomerAutochainPreviewSize;
  }
  static showBondPreview(transientLayer, x1, y1, x2, y2) {
    transientLayer.append('line').attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2).attr('stroke', '#167782').attr('stroke-width', 1).attr('stroke-dasharray', '4 4');
  }
  static show(transientLayer, params) {
    const {
      monomerOrRnaItem,
      position,
      selectedMonomerToConnect
    } = params;
    const scaledPosition = Coordinates.modelToCanvas(position);
    let sizeOfAutochainPreviewToConnect;
    if (isLibraryItemRnaPreset(monomerOrRnaItem)) {
      if (!monomerOrRnaItem.sugar) {
        KetcherLogger.error('Cannot show autochain preview for RNA preset without sugar');
        return;
      }
      const phosphateOnLeft = (monomerOrRnaItem.phosphatePosition ?? getRnaPresetPhosphatePosition(monomerOrRnaItem)) === 'left';
      const sugarPosition = phosphateOnLeft && monomerOrRnaItem.phosphate ? position.add(new Vec2(1.5, 0)) : position;
      const scaledSugarPosition = Coordinates.modelToCanvas(sugarPosition);
      sizeOfAutochainPreviewToConnect = AutochainPreviewView.showSingleMonomerPreview(transientLayer, monomerOrRnaItem.sugar, scaledSugarPosition);
      let leftConnectionPointX = scaledSugarPosition.x - sizeOfAutochainPreviewToConnect.width / 2;
      if (monomerOrRnaItem.base) {
        const basePosition = sugarPosition.add(new Vec2(0, 1.5));
        const scaledBasePosition = Coordinates.modelToCanvas(basePosition);
        const sizeOfBaseAutochainPreview = AutochainPreviewView.showSingleMonomerPreview(transientLayer, monomerOrRnaItem.base, scaledBasePosition);
        AutochainPreviewView.showBondPreview(transientLayer, scaledSugarPosition.x, scaledSugarPosition.y + sizeOfAutochainPreviewToConnect.height / 2, scaledSugarPosition.x, scaledBasePosition.y - sizeOfBaseAutochainPreview.height / 2);
      }
      if (monomerOrRnaItem.phosphate) {
        const phosphatePosition = phosphateOnLeft ? position : sugarPosition.add(new Vec2(1.5, 0));
        const scaledPhosphatePosition = Coordinates.modelToCanvas(phosphatePosition);
        const sizeOfPhosphateAutochainPreview = AutochainPreviewView.showSingleMonomerPreview(transientLayer, monomerOrRnaItem.phosphate, scaledPhosphatePosition);
        AutochainPreviewView.showBondPreview(transientLayer, phosphateOnLeft ? scaledPhosphatePosition.x + sizeOfPhosphateAutochainPreview.width / 2 : scaledSugarPosition.x + sizeOfAutochainPreviewToConnect.width / 2, scaledSugarPosition.y, phosphateOnLeft ? scaledSugarPosition.x - sizeOfAutochainPreviewToConnect.width / 2 : scaledPhosphatePosition.x - sizeOfPhosphateAutochainPreview.width / 2, scaledSugarPosition.y);
        if (phosphateOnLeft) {
          leftConnectionPointX = scaledPhosphatePosition.x - sizeOfPhosphateAutochainPreview.width / 2;
        }
      }
      if (selectedMonomerToConnect) {
        AutochainPreviewView.showBondPreview(transientLayer, scaledPosition.x - SnakeLayoutCellWidth, scaledPosition.y, leftConnectionPointX, scaledPosition.y);
      }
    } else {
      sizeOfAutochainPreviewToConnect = AutochainPreviewView.showSingleMonomerPreview(transientLayer, monomerOrRnaItem, scaledPosition);
    }
    if (selectedMonomerToConnect && !isLibraryItemRnaPreset(monomerOrRnaItem)) {
      AutochainPreviewView.showBondPreview(transientLayer, scaledPosition.x - SnakeLayoutCellWidth, scaledPosition.y, scaledPosition.x - sizeOfAutochainPreviewToConnect.width / 2, scaledPosition.y);
    }
  }
}

export { AutochainPreviewView };
//# sourceMappingURL=AutochainPreviewView.modern.js.map
