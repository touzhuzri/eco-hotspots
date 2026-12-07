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
import { ifDef } from '../../../../utilities/ifDef.modern.js';
import '../../../../utilities/runAsyncAction.modern.js';
import '../../../../utilities/KetcherLogger.modern.js';
import '../../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../../utilities/clipboardUtils.modern.js';
import { moleculeToKet } from './moleculeToKet.modern.js';

function rgroupToKet(struct, data) {
  const body = {
    rlogic: rgroupLogicToKet(data.rgnumber, data.rgroup),
    ...moleculeToKet(struct)
  };
  return {
    ...body,
    type: 'rgroup'
  };
}
function rgroupLogicToKet(rgnumber, rglogic) {
  const result = {};
  ifDef(result, 'number', rgnumber);
  ifDef(result, 'range', rglogic.range, '');
  ifDef(result, 'resth', rglogic.resth, false);
  ifDef(result, 'ifthen', rglogic.ifthen, 0);
  return result;
}

export { rgroupToKet };
//# sourceMappingURL=rgroupToKet.modern.js.map
