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
import { provideEditorInstance } from './editor/editorSingleton.modern.js';
import './formatters/formatProperties.modern.js';
import { SupportedFormat } from './formatters/structFormatter.types.modern.js';
import { FormatterFactory } from './formatters/formatterFactory.modern.js';
import { identifyStructFormat } from './formatters/identifyStructFormat.modern.js';
import './formatters/types/ket.modern.js';
import { ChemicalMimeType } from '../domain/services/struct/structService.types.modern.js';
import { EditorHistory } from './editor/EditorHistory.modern.js';
import './editor/tools/Zoom.modern.js';
import './editor/editor.types.modern.js';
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
import { assert } from '../utilities/assert.modern.js';
import '../domain/helpers/attachmentPointCalculations.modern.js';
import '../domain/entities/sgroup.modern.js';
import '../domain/entities/vec2.modern.js';
import '../domain/entities/rxnArrow.modern.js';
import '../domain/entities/simpleObject.modern.js';
import 'lodash';
import '../domain/entities/text.modern.js';
import '../domain/entities/Axis.modern.js';
import '../domain/helpers/monomers.modern.js';
import '../domain/entities/multitailArrow.modern.js';
import '../domain/types/monomers.modern.js';
import '../domain/types/entities.modern.js';
import '../domain/entities/AmbiguousMonomer.modern.js';
import '../domain/entities/monomer-chains/types.modern.js';
import './editor/tools/types.modern.js';
import '../domain/entities/CoreAtom.modern.js';
import 'd3';
import './render/renderers/constants.modern.js';
import './render/raphael-ext.modern.js';
import './render/restruct/generalEnumTypes.modern.js';
import './render/restruct/reatom.modern.js';
import './render/restruct/showHydrogenLabels.modern.js';
import 'svgpath';
import './render/render.constants.modern.js';
import './render/restruct/rergroup.modern.js';
import './editor/shared/constants.modern.js';
import 'paper';
import 'lodash/fp';
import './render/restruct/remultitailArrow.modern.js';
import './render/notifyRenderComplete.modern.js';
import './editor/editorEvents.modern.js';
import '../domain/AttachmentPoint.modern.js';
import '../domain/entities/CoreBond.modern.js';
import './render/renderers/BondPathRenderer/constants.modern.js';
import './render/renderers/ChemRenderer.modern.js';
import './render/renderers/PeptideRenderer.modern.js';
import './render/renderers/PhosphateRenderer.modern.js';
import './render/renderers/SugarRenderer.modern.js';
import './render/renderers/RNABaseRenderer.modern.js';
import './render/renderers/UnsplitNucleotideRenderer.modern.js';
import './render/renderers/SGroupRenderer.modern.js';
import './render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.modern.js';
import './render/renderers/sequence/SequenceNodeRendererFactory.modern.js';
import './render/render.types.modern.js';
import { KetSerializer } from '../domain/serializers/ket/ketSerializer.modern.js';
import '../domain/serializers/mol/common.modern.js';
import '../domain/serializers/mol/utils.modern.js';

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
  const format = identifyStructFormat(structStr);
  const factory = new FormatterFactory(structService);
  const options = ketcherInstance.editor.options();
  const service = factory.create(format, {
    'dearomatize-on-load': options['dearomatize-on-load'],
    ignoreChiralFlag: options.ignoreChiralFlag
  });
  return service.getStructureFromStringAsync(structStr);
}
function deleteAllEntitiesOnCanvas() {
  const editor = provideEditorInstance();
  const modelChanges = editor.drawingEntitiesManager.deleteAllEntities();
  EditorHistory.getInstance(editor).update(modelChanges);
  editor.renderersContainer.update(modelChanges);
}
async function parseAndAddMacromoleculesOnCanvas(struct, structService, mergeWithLatestHistoryCommand = false) {
  const editor = provideEditorInstance();
  const ketSerializer = new KetSerializer();
  const format = identifyStructFormat(struct, true);
  let ketStruct = struct;
  if (format !== SupportedFormat.ket) {
    ketStruct = (await structService.convert({
      struct,
      output_format: ChemicalMimeType.KET
    })).struct;
  }
  const deserialisedKet = ketSerializer.deserializeToDrawingEntities(ketStruct);
  assert(deserialisedKet);
  const {
    command: modelChanges
  } = deserialisedKet.drawingEntitiesManager.mergeInto(editor.drawingEntitiesManager);
  EditorHistory.getInstance(editor).update(modelChanges, mergeWithLatestHistoryCommand);
  editor.renderersContainer.update(modelChanges);
}

export { deleteAllEntitiesOnCanvas, parseAndAddMacromoleculesOnCanvas, parseStruct, prepareStructToRender };
//# sourceMappingURL=utils.modern.js.map
