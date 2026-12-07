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

var editorSingleton = require('../../../editor/editorSingleton.js');
var coordinates = require('../../../editor/shared/coordinates.js');
var rnaPresetConnections = require('../../../editor/tools/rnaPresetConnections.js');
var monomerFactory = require('../monomerFactory.js');
require('../../../../domain/entities/atom.js');
require('../../../../domain/constants/elements.js');
require('../../../../domain/constants/element.types.js');
require('../../../../domain/constants/generics.js');
require('../../../../domain/constants/chains.js');
require('../../../../domain/constants/monomers.js');
var layout = require('../../../../domain/constants/layout.js');
require('../../../../domain/entities/bond.js');
require('../../../../domain/entities/fragment.js');
require('../../../../utilities/runAsyncAction.js');
var KetcherLogger = require('../../../../utilities/KetcherLogger.js');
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
var monomers = require('../../../../domain/helpers/monomers.js');
require('../../../../domain/entities/multitailArrow.js');
require('../../../../domain/types/monomers.js');
require('../../../../domain/types/entities.js');
require('../../../../domain/entities/AmbiguousMonomer.js');
require('../../../../domain/entities/monomer-chains/types.js');
require('../../../editor/tools/types.js');
require('../../../../domain/entities/CoreAtom.js');

class AutochainPreviewView {
  static viewName = 'AutochainPreviewView';
  static showSingleMonomerPreview(transientLayer, monomerOrRnaItem, scaledPosition) {
    const editor = editorSingleton.provideEditorInstance();
    const [Monomer, MonomerRenderer] = monomerFactory.monomerFactory(monomerOrRnaItem);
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
    const scaledPosition = coordinates.Coordinates.modelToCanvas(position);
    let sizeOfAutochainPreviewToConnect;
    if (monomers.isLibraryItemRnaPreset(monomerOrRnaItem)) {
      if (!monomerOrRnaItem.sugar) {
        KetcherLogger.KetcherLogger.error('Cannot show autochain preview for RNA preset without sugar');
        return;
      }
      const phosphateOnLeft = (monomerOrRnaItem.phosphatePosition ?? rnaPresetConnections.getRnaPresetPhosphatePosition(monomerOrRnaItem)) === 'left';
      const sugarPosition = phosphateOnLeft && monomerOrRnaItem.phosphate ? position.add(new vec2.Vec2(1.5, 0)) : position;
      const scaledSugarPosition = coordinates.Coordinates.modelToCanvas(sugarPosition);
      sizeOfAutochainPreviewToConnect = AutochainPreviewView.showSingleMonomerPreview(transientLayer, monomerOrRnaItem.sugar, scaledSugarPosition);
      let leftConnectionPointX = scaledSugarPosition.x - sizeOfAutochainPreviewToConnect.width / 2;
      if (monomerOrRnaItem.base) {
        const basePosition = sugarPosition.add(new vec2.Vec2(0, 1.5));
        const scaledBasePosition = coordinates.Coordinates.modelToCanvas(basePosition);
        const sizeOfBaseAutochainPreview = AutochainPreviewView.showSingleMonomerPreview(transientLayer, monomerOrRnaItem.base, scaledBasePosition);
        AutochainPreviewView.showBondPreview(transientLayer, scaledSugarPosition.x, scaledSugarPosition.y + sizeOfAutochainPreviewToConnect.height / 2, scaledSugarPosition.x, scaledBasePosition.y - sizeOfBaseAutochainPreview.height / 2);
      }
      if (monomerOrRnaItem.phosphate) {
        const phosphatePosition = phosphateOnLeft ? position : sugarPosition.add(new vec2.Vec2(1.5, 0));
        const scaledPhosphatePosition = coordinates.Coordinates.modelToCanvas(phosphatePosition);
        const sizeOfPhosphateAutochainPreview = AutochainPreviewView.showSingleMonomerPreview(transientLayer, monomerOrRnaItem.phosphate, scaledPhosphatePosition);
        AutochainPreviewView.showBondPreview(transientLayer, phosphateOnLeft ? scaledPhosphatePosition.x + sizeOfPhosphateAutochainPreview.width / 2 : scaledSugarPosition.x + sizeOfAutochainPreviewToConnect.width / 2, scaledSugarPosition.y, phosphateOnLeft ? scaledSugarPosition.x - sizeOfAutochainPreviewToConnect.width / 2 : scaledPhosphatePosition.x - sizeOfPhosphateAutochainPreview.width / 2, scaledSugarPosition.y);
        if (phosphateOnLeft) {
          leftConnectionPointX = scaledPhosphatePosition.x - sizeOfPhosphateAutochainPreview.width / 2;
        }
      }
      if (selectedMonomerToConnect) {
        AutochainPreviewView.showBondPreview(transientLayer, scaledPosition.x - layout.SnakeLayoutCellWidth, scaledPosition.y, leftConnectionPointX, scaledPosition.y);
      }
    } else {
      sizeOfAutochainPreviewToConnect = AutochainPreviewView.showSingleMonomerPreview(transientLayer, monomerOrRnaItem, scaledPosition);
    }
    if (selectedMonomerToConnect && !monomers.isLibraryItemRnaPreset(monomerOrRnaItem)) {
      AutochainPreviewView.showBondPreview(transientLayer, scaledPosition.x - layout.SnakeLayoutCellWidth, scaledPosition.y, scaledPosition.x - sizeOfAutochainPreviewToConnect.width / 2, scaledPosition.y);
    }
  }
}

exports.AutochainPreviewView = AutochainPreviewView;
//# sourceMappingURL=AutochainPreviewView.js.map
