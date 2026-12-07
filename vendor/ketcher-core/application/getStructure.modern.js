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
import { ketcherProvider } from './ketcherProvider.modern.js';
import './formatters/formatProperties.modern.js';
import { SupportedFormat } from './formatters/structFormatter.types.modern.js';
import '../domain/entities/atom.modern.js';
import '../domain/constants/elements.modern.js';
import '../domain/constants/element.types.modern.js';
import '../domain/constants/generics.modern.js';
import '../domain/constants/chains.modern.js';
import '../domain/constants/monomers.modern.js';
import '../domain/entities/bond.modern.js';
import '../domain/entities/fragment.modern.js';
import '../utilities/runAsyncAction.modern.js';
import '../utilities/KetcherLogger.modern.js';
import '../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../utilities/clipboardUtils.modern.js';
import '../domain/helpers/attachmentPointCalculations.modern.js';
import '../domain/entities/sgroup.modern.js';
import '../domain/entities/vec2.modern.js';
import '../domain/entities/rxnArrow.modern.js';
import '../domain/entities/simpleObject.modern.js';
import 'lodash';
import '../domain/entities/text.modern.js';
import '../domain/entities/Axis.modern.js';
import './formatters/types/ket.modern.js';
import '../domain/helpers/monomers.modern.js';
import '../domain/entities/multitailArrow.modern.js';
import './editor/tools/Zoom.modern.js';
import '../domain/types/monomers.modern.js';
import '../domain/types/entities.modern.js';
import '../domain/entities/AmbiguousMonomer.modern.js';
import '../domain/entities/monomer-chains/types.modern.js';
import './editor/tools/types.modern.js';
import '../domain/entities/CoreAtom.modern.js';
import { DrawingEntitiesManager } from '../domain/entities/DrawingEntitiesManager.modern.js';
import '../domain/serializers/ket/compiledSchema.modern.js';
import './render/restruct/reatom.modern.js';
import './render/restruct/generalEnumTypes.modern.js';
import './render/restruct/showHydrogenLabels.modern.js';
import './render/renderers/constants.modern.js';
import './render/raphael-ext.modern.js';
import 'svgpath';
import './render/render.constants.modern.js';
import './render/restruct/rergroup.modern.js';
import './editor/shared/constants.modern.js';
import 'paper';
import 'lodash/fp';
import './render/restruct/remultitailArrow.modern.js';
import './editor/editorEvents.modern.js';
import '../domain/AttachmentPoint.modern.js';
import 'd3';
import './render/renderers/ChemRenderer.modern.js';
import './render/renderers/PeptideRenderer.modern.js';
import './render/renderers/PhosphateRenderer.modern.js';
import './render/renderers/RNABaseRenderer.modern.js';
import './render/renderers/SugarRenderer.modern.js';
import './render/renderers/UnsplitNucleotideRenderer.modern.js';
import '../domain/serializers/mol/common.modern.js';
import '../domain/serializers/mol/utils.modern.js';

function getStructure(ketcherId, formatterFactory, struct, structureFormat = SupportedFormat.rxn, drawingEntitiesManager, selection) {
  const serverSettings = ketcherProvider.getKetcher(ketcherId).editor.serverSettings;
  const formatter = formatterFactory.create(structureFormat, serverSettings, undefined, struct);
  const drawingEntitiesManagerCloningResult = drawingEntitiesManager?.mergeInto(new DrawingEntitiesManager());
  return formatter.getStringFromStructureAsync(struct, drawingEntitiesManagerCloningResult?.mergedDrawingEntities, selection);
}

export { getStructure };
//# sourceMappingURL=getStructure.modern.js.map
