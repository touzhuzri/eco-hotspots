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

var editorSingleton = require('./editor/editorSingleton.js');
require('./formatters/formatProperties.js');
var structFormatter_types = require('./formatters/structFormatter.types.js');
var formatterFactory = require('./formatters/formatterFactory.js');
var identifyStructFormat = require('./formatters/identifyStructFormat.js');
require('./formatters/types/ket.js');
var structService_types = require('../domain/services/struct/structService.types.js');
var EditorHistory = require('./editor/EditorHistory.js');
require('./editor/tools/Zoom.js');
require('./editor/editor.types.js');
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
var assert = require('../utilities/assert.js');
require('../domain/helpers/attachmentPointCalculations.js');
require('../domain/entities/sgroup.js');
require('../domain/entities/vec2.js');
require('../domain/entities/rxnArrow.js');
require('../domain/entities/simpleObject.js');
require('lodash');
require('../domain/entities/text.js');
require('../domain/entities/Axis.js');
require('../domain/helpers/monomers.js');
require('../domain/entities/multitailArrow.js');
require('../domain/types/monomers.js');
require('../domain/types/entities.js');
require('../domain/entities/AmbiguousMonomer.js');
require('../domain/entities/monomer-chains/types.js');
require('./editor/tools/types.js');
require('../domain/entities/CoreAtom.js');
require('d3');
require('./render/renderers/constants.js');
require('./render/raphael-ext.js');
require('./render/restruct/generalEnumTypes.js');
require('./render/restruct/reatom.js');
require('./render/restruct/showHydrogenLabels.js');
require('svgpath');
require('./render/render.constants.js');
require('./render/restruct/rergroup.js');
require('./editor/shared/constants.js');
require('paper');
require('lodash/fp');
require('./render/restruct/remultitailArrow.js');
require('./render/notifyRenderComplete.js');
require('./editor/editorEvents.js');
require('../domain/AttachmentPoint.js');
require('../domain/entities/CoreBond.js');
require('./render/renderers/BondPathRenderer/constants.js');
require('./render/renderers/ChemRenderer.js');
require('./render/renderers/PeptideRenderer.js');
require('./render/renderers/PhosphateRenderer.js');
require('./render/renderers/SugarRenderer.js');
require('./render/renderers/RNABaseRenderer.js');
require('./render/renderers/UnsplitNucleotideRenderer.js');
require('./render/renderers/SGroupRenderer.js');
require('./render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.js');
require('./render/renderers/sequence/SequenceNodeRendererFactory.js');
require('./render/render.types.js');
var ketSerializer = require('../domain/serializers/ket/ketSerializer.js');
require('../domain/serializers/mol/common.js');
require('../domain/serializers/mol/utils.js');

async function prepareStructToRender(structStr, structService, ketcherInstance) {
  const struct = await parseStruct(structStr, structService, ketcherInstance);
  struct.initHalfBonds();
  struct.initNeighbors();
  struct.setImplicitHydrogen();
  struct.setStereoLabelsToAtoms();
  struct.markFragments();
  return struct;
}
function parseStruct(structStr, structService, ketcherInstance) {
  const format = identifyStructFormat.identifyStructFormat(structStr);
  const factory = new formatterFactory.FormatterFactory(structService);
  const options = ketcherInstance.editor.options();
  const service = factory.create(format, {
    'dearomatize-on-load': options['dearomatize-on-load'],
    ignoreChiralFlag: options.ignoreChiralFlag
  });
  return service.getStructureFromStringAsync(structStr);
}
function deleteAllEntitiesOnCanvas() {
  const editor = editorSingleton.provideEditorInstance();
  const modelChanges = editor.drawingEntitiesManager.deleteAllEntities();
  EditorHistory.EditorHistory.getInstance(editor).update(modelChanges);
  editor.renderersContainer.update(modelChanges);
}
async function parseAndAddMacromoleculesOnCanvas(struct, structService, mergeWithLatestHistoryCommand = false) {
  const editor = editorSingleton.provideEditorInstance();
  const ketSerializer$1 = new ketSerializer.KetSerializer();
  const format = identifyStructFormat.identifyStructFormat(struct, true);
  let ketStruct = struct;
  if (format !== structFormatter_types.SupportedFormat.ket) {
    ketStruct = (await structService.convert({
      struct,
      output_format: structService_types.ChemicalMimeType.KET
    })).struct;
  }
  const deserialisedKet = ketSerializer$1.deserializeToDrawingEntities(ketStruct);
  assert.assert(deserialisedKet);
  const {
    command: modelChanges
  } = deserialisedKet.drawingEntitiesManager.mergeInto(editor.drawingEntitiesManager);
  EditorHistory.EditorHistory.getInstance(editor).update(modelChanges, mergeWithLatestHistoryCommand);
  editor.renderersContainer.update(modelChanges);
}

exports.deleteAllEntitiesOnCanvas = deleteAllEntitiesOnCanvas;
exports.parseAndAddMacromoleculesOnCanvas = parseAndAddMacromoleculesOnCanvas;
exports.parseStruct = parseStruct;
exports.prepareStructToRender = prepareStructToRender;
//# sourceMappingURL=utils.js.map
