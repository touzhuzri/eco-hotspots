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
import '../../domain/entities/vec2.modern.js';
import 'lodash';
import '../../utilities/runAsyncAction.modern.js';
import '../../utilities/KetcherLogger.modern.js';
import '../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../utilities/clipboardUtils.modern.js';
import '../../domain/entities/atom.modern.js';
import '../../domain/entities/bond.modern.js';
import '../../domain/constants/elements.modern.js';
import '../../domain/constants/element.types.modern.js';
import '../../domain/constants/generics.modern.js';
import '../../domain/constants/chains.modern.js';
import '../../domain/constants/monomers.modern.js';
import '../../domain/entities/fragment.modern.js';
import '../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../domain/entities/sgroup.modern.js';
import '../../application/render/raphael-ext.modern.js';
import '../../application/render/restruct/generalEnumTypes.modern.js';
import '../../application/render/restruct/reatom.modern.js';
import '../../domain/entities/rxnArrow.modern.js';
import { ShowHydrogenLabels } from '../../application/render/restruct/showHydrogenLabels.modern.js';
import '../../application/render/renderers/constants.modern.js';
import 'svgpath';
import '../../application/render/render.constants.modern.js';
import '../../application/editor/tools/Zoom.modern.js';
import '../../application/render/restruct/rergroup.modern.js';
import '../../application/editor/shared/constants.modern.js';
import 'paper';
import '../../domain/entities/simpleObject.modern.js';
import 'lodash/fp';
import '../../application/render/restruct/remultitailArrow.modern.js';
import '../../application/render/notifyRenderComplete.modern.js';
import 'd3';
import '../../application/editor/editorEvents.modern.js';
import '../../domain/AttachmentPoint.modern.js';
import '../../domain/entities/text.modern.js';
import '../../domain/entities/Axis.modern.js';
import '../../application/formatters/types/ket.modern.js';
import '../../domain/helpers/monomers.modern.js';
import '../../domain/entities/multitailArrow.modern.js';
import '../../domain/types/monomers.modern.js';
import '../../domain/types/entities.modern.js';
import '../../domain/entities/AmbiguousMonomer.modern.js';
import '../../domain/entities/monomer-chains/types.modern.js';
import '../../application/editor/tools/types.modern.js';
import '../../domain/entities/CoreAtom.modern.js';
import { ketcherProvider } from '../../application/ketcherProvider.modern.js';
import '../../domain/entities/CoreBond.modern.js';
import '../../application/render/renderers/BondPathRenderer/constants.modern.js';
import '../../application/render/renderers/ChemRenderer.modern.js';
import '../../application/render/renderers/PeptideRenderer.modern.js';
import '../../application/render/renderers/PhosphateRenderer.modern.js';
import '../../application/render/renderers/SugarRenderer.modern.js';
import '../../application/render/renderers/RNABaseRenderer.modern.js';
import '../../application/render/renderers/UnsplitNucleotideRenderer.modern.js';
import '../../application/render/renderers/SGroupRenderer.modern.js';
import '../../application/render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.modern.js';
import '../../application/render/renderers/sequence/SequenceNodeRendererFactory.modern.js';
import '../../application/render/render.types.modern.js';

var IndigoShowHydrogenLabelsMode;
(function (IndigoShowHydrogenLabelsMode) {
  IndigoShowHydrogenLabelsMode["OFF"] = "none";
  IndigoShowHydrogenLabelsMode["HETERO"] = "hetero";
  IndigoShowHydrogenLabelsMode["TERMINAL_HETERO"] = "terminal-hetero";
  IndigoShowHydrogenLabelsMode["ALL"] = "all";
})(IndigoShowHydrogenLabelsMode || (IndigoShowHydrogenLabelsMode = {}));
function getLabelRenderModeForIndigo(ketcherId) {
  const editorOptions = ketcherProvider.getKetcher(ketcherId).editor.options();
  if (editorOptions.carbonExplicitly) {
    return IndigoShowHydrogenLabelsMode.ALL;
  }
  const renderModeMapping = {
    [ShowHydrogenLabels.Off]: IndigoShowHydrogenLabelsMode.HETERO,
    [ShowHydrogenLabels.Hetero]: IndigoShowHydrogenLabelsMode.HETERO,
    [ShowHydrogenLabels.Terminal]: IndigoShowHydrogenLabelsMode.TERMINAL_HETERO,
    [ShowHydrogenLabels.TerminalAndHetero]: IndigoShowHydrogenLabelsMode.TERMINAL_HETERO,
    [ShowHydrogenLabels.On]: IndigoShowHydrogenLabelsMode.ALL
  };
  return renderModeMapping[editorOptions.showHydrogenLabels] || IndigoShowHydrogenLabelsMode.OFF;
}

export { getLabelRenderModeForIndigo };
//# sourceMappingURL=helpers.modern.js.map
