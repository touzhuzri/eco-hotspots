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
require('../../../../domain/entities/vec2.js');
require('lodash');
require('../../../../utilities/runAsyncAction.js');
require('../../../../utilities/KetcherLogger.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');
require('../../../../domain/entities/atom.js');
require('../../../../domain/entities/bond.js');
require('../../../../domain/constants/elements.js');
require('../../../../domain/constants/element.types.js');
require('../../../../domain/constants/generics.js');
require('../../../../domain/constants/chains.js');
require('../../../../domain/constants/monomers.js');
require('../../../../domain/entities/fragment.js');
require('../../../../domain/helpers/attachmentPointCalculations.js');
require('../../../../domain/entities/sgroup.js');
require('../../raphael-ext.js');
require('../../restruct/generalEnumTypes.js');
require('../../restruct/reatom.js');
require('../../../../domain/entities/rxnArrow.js');
require('../../restruct/showHydrogenLabels.js');
require('../constants.js');
require('svgpath');
require('../../render.constants.js');
require('../../../editor/tools/Zoom.js');
require('../../restruct/rergroup.js');
require('../../../editor/shared/constants.js');
require('paper');
require('../../../../domain/entities/simpleObject.js');
require('lodash/fp');
require('../../restruct/remultitailArrow.js');
require('../../notifyRenderComplete.js');
require('d3');
var BaseMonomerRenderer = require('../BaseMonomerRenderer.js');
require('../../../../domain/entities/CoreAtom.js');
require('../../../editor/editorEvents.js');
require('../../../../domain/entities/CoreBond.js');
require('../BondPathRenderer/constants.js');
require('../../../../domain/entities/text.js');
require('../../../../domain/entities/Axis.js');
require('../../../formatters/types/ket.js');
require('../../../../domain/helpers/monomers.js');
require('../../../../domain/entities/multitailArrow.js');
require('../../../../domain/types/monomers.js');
require('../../../../domain/types/entities.js');
require('../../../../domain/entities/AmbiguousMonomer.js');
require('../../../../domain/entities/monomer-chains/types.js');
require('../../../editor/tools/types.js');
require('../ChemRenderer.js');
require('../PeptideRenderer.js');
require('../PhosphateRenderer.js');
require('../SugarRenderer.js');
require('../RNABaseRenderer.js');
require('../UnsplitNucleotideRenderer.js');
require('../../../../domain/AttachmentPoint.js');
require('../SGroupRenderer.js');
require('../PolymerBondRenderer/PolymerBondRendererFactory.js');
var BaseSequenceItemRenderer = require('../sequence/BaseSequenceItemRenderer.js');
require('../sequence/SequenceNodeRendererFactory.js');
require('../../render.types.js');

class ModifyAminoAcidsView {
  static viewName = 'ModifyAminoAcidsView';
  static show(transientLayer, params) {
    const editor = editorSingleton.provideEditorInstance();
    const {
      monomersToModify
    } = params;
    if (editor.mode.modeName === 'sequence-layout-mode') {
      monomersToModify.forEach(monomer => {
        const {
          renderer
        } = monomer;
        if (!(renderer instanceof BaseSequenceItemRenderer.BaseSequenceItemRenderer)) {
          return;
        }
        const monomerRendererPositionInPixels = renderer.scaledMonomerPositionForSequence;
        if (!monomerRendererPositionInPixels) {
          return;
        }
        const group = transientLayer.append('g').attr('transform', `translate(${monomerRendererPositionInPixels.x - 2}, ${monomerRendererPositionInPixels.y - 18})`);
        group.append('rect').attr('width', 16).attr('height', 24).attr('fill', '#4EE581').attr('rx', 2).attr('style', `
            filter: drop-shadow(0px 1px 1px #676884D9);
          `);
        group.append('text').text(renderer.symbolToDisplay).attr('y', 18).attr('x', 2).attr('font-family', 'Courier New').attr('font-size', '20px').attr('font-weight', '700').attr('style', 'user-select: none');
        if (renderer.node.modified) {
          group?.append('path').attr('d', 'M 2,21 L 14,21').attr('stroke', '#333333').attr('stroke-linecap', 'round').attr('stroke-width', '1.7px');
        }
      });
    } else {
      monomersToModify.forEach(monomer => {
        const monomerCenterInPixels = monomer.renderer?.center;
        if (!monomerCenterInPixels) {
          return;
        }
        transientLayer.append('circle').attr('cx', monomerCenterInPixels.x).attr('cy', monomerCenterInPixels.y).attr('r', BaseMonomerRenderer.BaseMonomerRenderer.selectionCircleRadius).attr('fill', 'none').attr('stroke', '#0097A8').attr('stroke-width', 1);
      });
    }
  }
}

exports.ModifyAminoAcidsView = ModifyAminoAcidsView;
//# sourceMappingURL=ModifyAminoAcidsView.js.map
