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

var ketcherProvider = require('./ketcherProvider.js');
require('./formatters/formatProperties.js');
var structFormatter_types = require('./formatters/structFormatter.types.js');
require('../domain/entities/atom.js');
require('../domain/constants/elements.js');
require('../domain/constants/element.types.js');
require('../domain/constants/generics.js');
require('../domain/constants/chains.js');
require('../domain/constants/monomers.js');
require('../domain/entities/bond.js');
require('../domain/entities/fragment.js');
require('../utilities/runAsyncAction.js');
require('../utilities/KetcherLogger.js');
require('../utilities/keynorm.js');
require('react-device-detect');
require('../utilities/clipboardUtils.js');
require('../domain/helpers/attachmentPointCalculations.js');
require('../domain/entities/sgroup.js');
require('../domain/entities/vec2.js');
require('../domain/entities/rxnArrow.js');
require('../domain/entities/simpleObject.js');
require('lodash');
require('../domain/entities/text.js');
require('../domain/entities/Axis.js');
require('./formatters/types/ket.js');
require('../domain/helpers/monomers.js');
require('../domain/entities/multitailArrow.js');
require('./editor/tools/Zoom.js');
require('../domain/types/monomers.js');
require('../domain/types/entities.js');
require('../domain/entities/AmbiguousMonomer.js');
require('../domain/entities/monomer-chains/types.js');
require('./editor/tools/types.js');
require('../domain/entities/CoreAtom.js');
var DrawingEntitiesManager = require('../domain/entities/DrawingEntitiesManager.js');
require('../domain/serializers/ket/compiledSchema.js');
require('./render/restruct/reatom.js');
require('./render/restruct/generalEnumTypes.js');
require('./render/restruct/showHydrogenLabels.js');
require('./render/renderers/constants.js');
require('./render/raphael-ext.js');
require('svgpath');
require('./render/render.constants.js');
require('./render/restruct/rergroup.js');
require('./editor/shared/constants.js');
require('paper');
require('lodash/fp');
require('./render/restruct/remultitailArrow.js');
require('./editor/editorEvents.js');
require('../domain/AttachmentPoint.js');
require('d3');
require('./render/renderers/ChemRenderer.js');
require('./render/renderers/PeptideRenderer.js');
require('./render/renderers/PhosphateRenderer.js');
require('./render/renderers/RNABaseRenderer.js');
require('./render/renderers/SugarRenderer.js');
require('./render/renderers/UnsplitNucleotideRenderer.js');
require('../domain/serializers/mol/common.js');
require('../domain/serializers/mol/utils.js');

function getStructure(ketcherId, formatterFactory, struct, structureFormat = structFormatter_types.SupportedFormat.rxn, drawingEntitiesManager, selection) {
  const serverSettings = ketcherProvider.ketcherProvider.getKetcher(ketcherId).editor.serverSettings;
  const formatter = formatterFactory.create(structureFormat, serverSettings, undefined, struct);
  const drawingEntitiesManagerCloningResult = drawingEntitiesManager?.mergeInto(new DrawingEntitiesManager.DrawingEntitiesManager());
  return formatter.getStringFromStructureAsync(struct, drawingEntitiesManagerCloningResult?.mergedDrawingEntities, selection);
}

exports.getStructure = getStructure;
//# sourceMappingURL=getStructure.js.map
