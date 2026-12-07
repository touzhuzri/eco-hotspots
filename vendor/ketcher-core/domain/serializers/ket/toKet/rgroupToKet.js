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

var ifDef = require('../../../../utilities/ifDef.js');
require('../../../../utilities/runAsyncAction.js');
require('../../../../utilities/KetcherLogger.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');
var moleculeToKet = require('./moleculeToKet.js');

function rgroupToKet(struct, data) {
  const body = {
    rlogic: rgroupLogicToKet(data.rgnumber, data.rgroup),
    ...moleculeToKet.moleculeToKet(struct)
  };
  return {
    ...body,
    type: 'rgroup'
  };
}
function rgroupLogicToKet(rgnumber, rglogic) {
  const result = {};
  ifDef.ifDef(result, 'number', rgnumber);
  ifDef.ifDef(result, 'range', rglogic.range, '');
  ifDef.ifDef(result, 'resth', rglogic.resth, false);
  ifDef.ifDef(result, 'ifthen', rglogic.ifthen, 0);
  return result;
}

exports.rgroupToKet = rgroupToKet;
//# sourceMappingURL=rgroupToKet.js.map
