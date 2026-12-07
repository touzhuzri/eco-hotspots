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

var ketSerializer = require('../../domain/serializers/ket/ketSerializer.js');
require('../../domain/entities/Axis.js');
require('../../domain/entities/vec2.js');
require('lodash');
require('../formatters/types/ket.js');
require('../../domain/constants/elements.js');
require('../../domain/constants/element.types.js');
require('../../domain/constants/generics.js');
require('../../domain/constants/chains.js');
require('../../domain/constants/monomers.js');
require('../../domain/helpers/monomers.js');
require('../../domain/entities/fragment.js');
require('../../domain/entities/sgroup.js');
require('../../utilities/runAsyncAction.js');
require('../../utilities/KetcherLogger.js');
require('../../utilities/keynorm.js');
require('react-device-detect');
require('../../utilities/clipboardUtils.js');
var monomers = require('../../utilities/monomers.js');
require('../../domain/serializers/mol/common.js');
require('../../domain/serializers/mol/utils.js');

const parseMonomersLibrary = monomersDataRaw => {
  const monomersLibraryParsedJson = typeof monomersDataRaw === 'string' ? JSON.parse(monomersDataRaw) : monomersDataRaw;
  const serializer = new ketSerializer.KetSerializer();
  const monomersLibrary = serializer.convertMonomersLibrary(monomersLibraryParsedJson);
  return {
    monomersLibraryParsedJson,
    monomersLibrary
  };
};
exports.MonomerNameValidationErrorType = void 0;
(function (MonomerNameValidationErrorType) {
  MonomerNameValidationErrorType["Empty"] = "empty";
  MonomerNameValidationErrorType["TooLong"] = "tooLong";
  MonomerNameValidationErrorType["InvalidCharacters"] = "invalidCharacters";
})(exports.MonomerNameValidationErrorType || (exports.MonomerNameValidationErrorType = {}));
const MONOMER_NAME_ALLOWED_CHARACTERS_REGEXP = /^[A-Za-z0-9_*-]+$/;
const validateMonomerName = monomerName => {
  if (!monomerName?.trim()) {
    return {
      isValid: false,
      error: exports.MonomerNameValidationErrorType.Empty
    };
  }
  if (monomerName.length > monomers.MONOMER_GROUP_TEMPLATE_NAME_MAX_LENGTH) {
    return {
      isValid: false,
      error: exports.MonomerNameValidationErrorType.TooLong
    };
  }
  if (!MONOMER_NAME_ALLOWED_CHARACTERS_REGEXP.test(monomerName)) {
    return {
      isValid: false,
      error: exports.MonomerNameValidationErrorType.InvalidCharacters
    };
  }
  return {
    isValid: true
  };
};
const getEmptyMonomersLibraryJson = () => {
  const emptyMonomersLibraryJson = {
    root: {
      templates: [],
      nodes: [],
      connections: []
    }
  };
  return emptyMonomersLibraryJson;
};

exports.getEmptyMonomersLibraryJson = getEmptyMonomersLibraryJson;
exports.parseMonomersLibrary = parseMonomersLibrary;
exports.validateMonomerName = validateMonomerName;
//# sourceMappingURL=helpers.js.map
