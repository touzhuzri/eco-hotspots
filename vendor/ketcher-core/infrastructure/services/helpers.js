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

require('../../domain/entities/vec2.js');
require('lodash');
require('../../utilities/runAsyncAction.js');
require('../../utilities/KetcherLogger.js');
require('../../utilities/keynorm.js');
require('react-device-detect');
require('../../utilities/clipboardUtils.js');
require('../../domain/entities/atom.js');
require('../../domain/entities/bond.js');
require('../../domain/constants/elements.js');
require('../../domain/constants/element.types.js');
require('../../domain/constants/generics.js');
require('../../domain/constants/chains.js');
require('../../domain/constants/monomers.js');
require('../../domain/entities/fragment.js');
require('../../domain/helpers/attachmentPointCalculations.js');
require('../../domain/entities/sgroup.js');
require('../../application/render/raphael-ext.js');
require('../../application/render/restruct/generalEnumTypes.js');
require('../../application/render/restruct/reatom.js');
require('../../domain/entities/rxnArrow.js');
var showHydrogenLabels = require('../../application/render/restruct/showHydrogenLabels.js');
require('../../application/render/renderers/constants.js');
require('svgpath');
require('../../application/render/render.constants.js');
require('../../application/editor/tools/Zoom.js');
require('../../application/render/restruct/rergroup.js');
require('../../application/editor/shared/constants.js');
require('paper');
require('../../domain/entities/simpleObject.js');
require('lodash/fp');
require('../../application/render/restruct/remultitailArrow.js');
require('../../application/render/notifyRenderComplete.js');
require('d3');
require('../../application/editor/editorEvents.js');
require('../../domain/AttachmentPoint.js');
require('../../domain/entities/text.js');
require('../../domain/entities/Axis.js');
require('../../application/formatters/types/ket.js');
require('../../domain/helpers/monomers.js');
require('../../domain/entities/multitailArrow.js');
require('../../domain/types/monomers.js');
require('../../domain/types/entities.js');
require('../../domain/entities/AmbiguousMonomer.js');
require('../../domain/entities/monomer-chains/types.js');
require('../../application/editor/tools/types.js');
require('../../domain/entities/CoreAtom.js');
var ketcherProvider = require('../../application/ketcherProvider.js');
require('../../domain/entities/CoreBond.js');
require('../../application/render/renderers/BondPathRenderer/constants.js');
require('../../application/render/renderers/ChemRenderer.js');
require('../../application/render/renderers/PeptideRenderer.js');
require('../../application/render/renderers/PhosphateRenderer.js');
require('../../application/render/renderers/SugarRenderer.js');
require('../../application/render/renderers/RNABaseRenderer.js');
require('../../application/render/renderers/UnsplitNucleotideRenderer.js');
require('../../application/render/renderers/SGroupRenderer.js');
require('../../application/render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.js');
require('../../application/render/renderers/sequence/SequenceNodeRendererFactory.js');
require('../../application/render/render.types.js');

var IndigoShowHydrogenLabelsMode;
(function (IndigoShowHydrogenLabelsMode) {
  IndigoShowHydrogenLabelsMode["OFF"] = "none";
  IndigoShowHydrogenLabelsMode["HETERO"] = "hetero";
  IndigoShowHydrogenLabelsMode["TERMINAL_HETERO"] = "terminal-hetero";
  IndigoShowHydrogenLabelsMode["ALL"] = "all";
})(IndigoShowHydrogenLabelsMode || (IndigoShowHydrogenLabelsMode = {}));
function getLabelRenderModeForIndigo(ketcherId) {
  const editorOptions = ketcherProvider.ketcherProvider.getKetcher(ketcherId).editor.options();
  if (editorOptions.carbonExplicitly) {
    return IndigoShowHydrogenLabelsMode.ALL;
  }
  const renderModeMapping = {
    [showHydrogenLabels.ShowHydrogenLabels.Off]: IndigoShowHydrogenLabelsMode.HETERO,
    [showHydrogenLabels.ShowHydrogenLabels.Hetero]: IndigoShowHydrogenLabelsMode.HETERO,
    [showHydrogenLabels.ShowHydrogenLabels.Terminal]: IndigoShowHydrogenLabelsMode.TERMINAL_HETERO,
    [showHydrogenLabels.ShowHydrogenLabels.TerminalAndHetero]: IndigoShowHydrogenLabelsMode.TERMINAL_HETERO,
    [showHydrogenLabels.ShowHydrogenLabels.On]: IndigoShowHydrogenLabelsMode.ALL
  };
  return renderModeMapping[editorOptions.showHydrogenLabels] || IndigoShowHydrogenLabelsMode.OFF;
}

exports.getLabelRenderModeForIndigo = getLabelRenderModeForIndigo;
//# sourceMappingURL=helpers.js.map
