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
import '../../../../domain/entities/vec2.modern.js';
import 'lodash';
import '../../../../utilities/runAsyncAction.modern.js';
import '../../../../utilities/KetcherLogger.modern.js';
import '../../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../../utilities/clipboardUtils.modern.js';
import '../../../../domain/entities/atom.modern.js';
import '../../../../domain/entities/bond.modern.js';
import '../../../../domain/constants/elements.modern.js';
import '../../../../domain/constants/element.types.modern.js';
import '../../../../domain/constants/generics.modern.js';
import '../../../../domain/constants/chains.modern.js';
import '../../../../domain/constants/monomers.modern.js';
import '../../../../domain/entities/fragment.modern.js';
import '../../../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../../../domain/entities/sgroup.modern.js';
import '../../raphael-ext.modern.js';
import '../../restruct/generalEnumTypes.modern.js';
import '../../restruct/reatom.modern.js';
import '../../../../domain/entities/rxnArrow.modern.js';
import '../../restruct/showHydrogenLabels.modern.js';
import '../constants.modern.js';
import 'svgpath';
import '../../render.constants.modern.js';
import '../../../editor/tools/Zoom.modern.js';
import '../../restruct/rergroup.modern.js';
import '../../../editor/shared/constants.modern.js';
import 'paper';
import '../../../../domain/entities/simpleObject.modern.js';
import 'lodash/fp';
import '../../restruct/remultitailArrow.modern.js';
import '../../notifyRenderComplete.modern.js';
import 'd3';
import { BaseMonomerRenderer } from '../BaseMonomerRenderer.modern.js';
import '../../../../domain/entities/CoreAtom.modern.js';
import '../../../editor/editorEvents.modern.js';
import '../../../../domain/entities/CoreBond.modern.js';
import '../BondPathRenderer/constants.modern.js';
import '../../../../domain/entities/text.modern.js';
import '../../../../domain/entities/Axis.modern.js';
import '../../../formatters/types/ket.modern.js';
import '../../../../domain/helpers/monomers.modern.js';
import '../../../../domain/entities/multitailArrow.modern.js';
import '../../../../domain/types/monomers.modern.js';
import '../../../../domain/types/entities.modern.js';
import '../../../../domain/entities/AmbiguousMonomer.modern.js';
import '../../../../domain/entities/monomer-chains/types.modern.js';
import '../../../editor/tools/types.modern.js';
import '../ChemRenderer.modern.js';
import '../PeptideRenderer.modern.js';
import '../PhosphateRenderer.modern.js';
import '../SugarRenderer.modern.js';
import '../RNABaseRenderer.modern.js';
import '../UnsplitNucleotideRenderer.modern.js';
import '../../../../domain/AttachmentPoint.modern.js';
import '../SGroupRenderer.modern.js';
import '../PolymerBondRenderer/PolymerBondRendererFactory.modern.js';
import { BaseSequenceItemRenderer } from '../sequence/BaseSequenceItemRenderer.modern.js';
import '../sequence/SequenceNodeRendererFactory.modern.js';
import '../../render.types.modern.js';

class ModifyAminoAcidsView {
  static viewName = 'ModifyAminoAcidsView';
  static show(transientLayer, params) {
    const editor = provideEditorInstance();
    const {
      monomersToModify
    } = params;
    if (editor.mode.modeName === 'sequence-layout-mode') {
      monomersToModify.forEach(monomer => {
        const {
          renderer
        } = monomer;
        if (!(renderer instanceof BaseSequenceItemRenderer)) {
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
        transientLayer.append('circle').attr('cx', monomerCenterInPixels.x).attr('cy', monomerCenterInPixels.y).attr('r', BaseMonomerRenderer.selectionCircleRadius).attr('fill', 'none').attr('stroke', '#0097A8').attr('stroke-width', 1);
      });
    }
  }
}

export { ModifyAminoAcidsView };
//# sourceMappingURL=ModifyAminoAcidsView.modern.js.map
