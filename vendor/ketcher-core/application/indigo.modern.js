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
import { ChemicalMimeType } from '../domain/services/struct/structService.types.modern.js';
import { KetSerializer } from '../domain/serializers/ket/ketSerializer.modern.js';
import '../domain/entities/vec2.modern.js';
import 'lodash';
import './editor/operations/atom/index.modern.js';
import './editor/operations/bond/index.modern.js';
import './render/restruct/generalEnumTypes.modern.js';
import '../utilities/runAsyncAction.modern.js';
import '../utilities/KetcherLogger.modern.js';
import '../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../utilities/clipboardUtils.modern.js';
import './editor/operations/OperationType.modern.js';
import './editor/operations/descriptors.modern.js';
import '../domain/entities/fragment.modern.js';
import '../domain/entities/atom.modern.js';
import '../domain/constants/elements.modern.js';
import '../domain/constants/element.types.modern.js';
import '../domain/constants/generics.modern.js';
import '../domain/constants/chains.modern.js';
import '../domain/constants/monomers.modern.js';
import '../domain/entities/bond.modern.js';
import '../domain/helpers/attachmentPointCalculations.modern.js';
import '../domain/entities/sgroup.modern.js';
import '../domain/entities/rxnArrow.modern.js';
import '../domain/entities/simpleObject.modern.js';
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
import './editor/operations/ifThen.modern.js';
import './editor/operations/fragment.modern.js';
import './editor/operations/fragmentStereoAtom.modern.js';
import './render/restruct/showHydrogenLabels.modern.js';
import './render/renderers/constants.modern.js';
import './render/raphael-ext.modern.js';
import 'svgpath';
import './render/render.constants.modern.js';
import './render/restruct/reatom.modern.js';
import './render/restruct/rergroup.modern.js';
import { defaultBondThickness } from './editor/shared/constants.modern.js';
import 'paper';
import 'lodash/fp';
import './render/restruct/remultitailArrow.modern.js';
import './render/notifyRenderComplete.modern.js';
import 'd3';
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
import './editor/operations/rgroupAttachmentPoint/index.modern.js';
import './editor/operations/sgroup/index.modern.js';
import './editor/actions/utils.modern.js';
import './editor/actions/bond.modern.js';
import './editor/editor.types.modern.js';
import './editor/Editor.modern.js';
import './editor/modes/FlexMode.modern.js';
import './editor/modes/SequenceMode.modern.js';
import './editor/modes/SnakeMode.modern.js';
import './editor/tools/index.modern.js';

const defaultTypes = ['radicals', 'pseudoatoms', 'stereo', 'query', 'overlapping_atoms', 'overlapping_bonds', 'rgroups', 'chiral', '3d'];
const defaultCalcProps = ['molecular-weight', 'most-abundant-mass', 'monoisotopic-mass', 'gross', 'mass-composition'];
function convertStructToString(struct, serializer) {
  if (typeof struct !== 'string') {
    const aidMap = new Map();
    const result = struct.clone(null, null, false, aidMap);
    return serializer.serialize(result);
  }
  return struct;
}
class Indigo {
  #structService;
  #ketSerializer;
  constructor(structService) {
    this.#structService = structService;
    this.#ketSerializer = new KetSerializer();
  }
  info() {
    return this.#structService.info();
  }
  convert(struct, options) {
    const outputFormat = options?.outputFormat ?? ChemicalMimeType.KET;
    const inputFormat = options?.inputFormat;
    const outputContentType = options?.outputContentType;
    return this.#structService.convert({
      struct: convertStructToString(struct, this.#ketSerializer),
      output_format: outputFormat,
      input_format: inputFormat
    }, {
      'sequence-type': options?.sequenceType,
      'output-content-type': outputContentType,
      'monomer-library-saving-mode': options?.monomerLibrarySavingMode,
      'molfile-saving-skip-date': options?.molfileSavingSkipDate
    });
  }
  layout(struct, options) {
    return this.#structService.layout({
      struct: convertStructToString(struct, this.#ketSerializer),
      output_format: ChemicalMimeType.KET
    }, options).then(data => this.#ketSerializer.deserialize(data.struct));
  }
  clean(struct) {
    return this.#structService.clean({
      struct: convertStructToString(struct, this.#ketSerializer),
      output_format: ChemicalMimeType.KET
    }).then(data => this.#ketSerializer.deserialize(data.struct));
  }
  aromatize(struct) {
    return this.#structService.aromatize({
      struct: convertStructToString(struct, this.#ketSerializer),
      output_format: ChemicalMimeType.KET
    }).then(data => this.#ketSerializer.deserialize(data.struct));
  }
  dearomatize(struct) {
    return this.#structService.dearomatize({
      struct: convertStructToString(struct, this.#ketSerializer),
      output_format: ChemicalMimeType.KET
    }).then(data => this.#ketSerializer.deserialize(data.struct));
  }
  calculateCip(struct) {
    return this.#structService.calculateCip({
      struct: convertStructToString(struct, this.#ketSerializer),
      output_format: ChemicalMimeType.KET
    }).then(data => this.#ketSerializer.deserialize(data.struct));
  }
  automap(struct, options) {
    const mode = options?.mode ?? 'discard';
    return this.#structService.automap({
      struct: convertStructToString(struct, this.#ketSerializer),
      output_format: ChemicalMimeType.KET,
      mode
    }).then(data => this.#ketSerializer.deserialize(data.struct));
  }
  check(struct, options) {
    const types = options?.types ?? defaultTypes;
    return this.#structService.check({
      struct: convertStructToString(struct, this.#ketSerializer),
      types
    });
  }
  calculate(struct, options) {
    const properties = options?.properties ?? defaultCalcProps;
    return this.#structService.calculate({
      struct: convertStructToString(struct, this.#ketSerializer),
      properties
    });
  }
  recognize(image, options) {
    const version = options?.version ?? '';
    return this.#structService.recognize(image, version).then(data => this.#ketSerializer.deserialize(data.struct));
  }
  generateImageAsBase64(struct, options) {
    const outputFormat = options?.outputFormat ?? 'png';
    const backgroundColor = options?.backgroundColor ?? '';
    const bondThickness = options?.bondThickness ?? defaultBondThickness;
    return this.#structService.generateImageAsBase64(convertStructToString(struct, this.#ketSerializer), {
      outputFormat,
      backgroundColor,
      bondThickness
    });
  }
  toggleExplicitHydrogens(struct) {
    return this.#structService.toggleExplicitHydrogens({
      struct: convertStructToString(struct, this.#ketSerializer),
      output_format: ChemicalMimeType.KET
    }).then(data => this.#ketSerializer.deserialize(data.struct));
  }
  calculateMacromoleculeProperties(struct) {
    return this.#structService.calculateMacromoleculeProperties({
      struct
    });
  }
}

export { Indigo };
//# sourceMappingURL=indigo.modern.js.map
