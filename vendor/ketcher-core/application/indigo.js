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

var structService_types = require('../domain/services/struct/structService.types.js');
var ketSerializer = require('../domain/serializers/ket/ketSerializer.js');
require('../domain/entities/vec2.js');
require('lodash');
require('./editor/operations/atom/index.js');
require('./editor/operations/bond/index.js');
require('./render/restruct/generalEnumTypes.js');
require('../utilities/runAsyncAction.js');
require('../utilities/KetcherLogger.js');
require('../utilities/keynorm.js');
require('react-device-detect');
require('../utilities/clipboardUtils.js');
require('./editor/operations/OperationType.js');
require('./editor/operations/descriptors.js');
require('../domain/entities/fragment.js');
require('../domain/entities/atom.js');
require('../domain/constants/elements.js');
require('../domain/constants/element.types.js');
require('../domain/constants/generics.js');
require('../domain/constants/chains.js');
require('../domain/constants/monomers.js');
require('../domain/entities/bond.js');
require('../domain/helpers/attachmentPointCalculations.js');
require('../domain/entities/sgroup.js');
require('../domain/entities/rxnArrow.js');
require('../domain/entities/simpleObject.js');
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
require('./editor/operations/ifThen.js');
require('./editor/operations/fragment.js');
require('./editor/operations/fragmentStereoAtom.js');
require('./render/restruct/showHydrogenLabels.js');
require('./render/renderers/constants.js');
require('./render/raphael-ext.js');
require('svgpath');
require('./render/render.constants.js');
require('./render/restruct/reatom.js');
require('./render/restruct/rergroup.js');
var constants = require('./editor/shared/constants.js');
require('paper');
require('lodash/fp');
require('./render/restruct/remultitailArrow.js');
require('./render/notifyRenderComplete.js');
require('d3');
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
require('./editor/operations/rgroupAttachmentPoint/index.js');
require('./editor/operations/sgroup/index.js');
require('./editor/actions/utils.js');
require('./editor/actions/bond.js');
require('./editor/editor.types.js');
require('./editor/Editor.js');
require('./editor/modes/FlexMode.js');
require('./editor/modes/SequenceMode.js');
require('./editor/modes/SnakeMode.js');
require('./editor/tools/index.js');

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
    this.#ketSerializer = new ketSerializer.KetSerializer();
  }
  info() {
    return this.#structService.info();
  }
  convert(struct, options) {
    const outputFormat = options?.outputFormat ?? structService_types.ChemicalMimeType.KET;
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
      output_format: structService_types.ChemicalMimeType.KET
    }, options).then(data => this.#ketSerializer.deserialize(data.struct));
  }
  clean(struct) {
    return this.#structService.clean({
      struct: convertStructToString(struct, this.#ketSerializer),
      output_format: structService_types.ChemicalMimeType.KET
    }).then(data => this.#ketSerializer.deserialize(data.struct));
  }
  aromatize(struct) {
    return this.#structService.aromatize({
      struct: convertStructToString(struct, this.#ketSerializer),
      output_format: structService_types.ChemicalMimeType.KET
    }).then(data => this.#ketSerializer.deserialize(data.struct));
  }
  dearomatize(struct) {
    return this.#structService.dearomatize({
      struct: convertStructToString(struct, this.#ketSerializer),
      output_format: structService_types.ChemicalMimeType.KET
    }).then(data => this.#ketSerializer.deserialize(data.struct));
  }
  calculateCip(struct) {
    return this.#structService.calculateCip({
      struct: convertStructToString(struct, this.#ketSerializer),
      output_format: structService_types.ChemicalMimeType.KET
    }).then(data => this.#ketSerializer.deserialize(data.struct));
  }
  automap(struct, options) {
    const mode = options?.mode ?? 'discard';
    return this.#structService.automap({
      struct: convertStructToString(struct, this.#ketSerializer),
      output_format: structService_types.ChemicalMimeType.KET,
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
    const bondThickness = options?.bondThickness ?? constants.defaultBondThickness;
    return this.#structService.generateImageAsBase64(convertStructToString(struct, this.#ketSerializer), {
      outputFormat,
      backgroundColor,
      bondThickness
    });
  }
  toggleExplicitHydrogens(struct) {
    return this.#structService.toggleExplicitHydrogens({
      struct: convertStructToString(struct, this.#ketSerializer),
      output_format: structService_types.ChemicalMimeType.KET
    }).then(data => this.#ketSerializer.deserialize(data.struct));
  }
  calculateMacromoleculeProperties(struct) {
    return this.#structService.calculateMacromoleculeProperties({
      struct
    });
  }
}

exports.Indigo = Indigo;
//# sourceMappingURL=indigo.js.map
