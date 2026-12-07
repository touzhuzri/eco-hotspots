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

var AtomAdd = require('./AtomAdd.js');
var AtomDelete = require('./AtomDelete.js');
require('../../../render/restruct/generalEnumTypes.js');
require('../../../../utilities/runAsyncAction.js');
require('../../../../utilities/KetcherLogger.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');
require('../OperationType.js');
require('../../../../domain/constants/generics.js');
require('../../../../domain/helpers/attachmentPointCalculations.js');

AtomAdd.AtomAdd.InverseConstructor = AtomDelete.AtomDelete;
AtomDelete.AtomDelete.InverseConstructor = AtomAdd.AtomAdd;

exports.AtomAdd = AtomAdd.AtomAdd;
exports.AtomDelete = AtomDelete.AtomDelete;
//# sourceMappingURL=index.js.map
