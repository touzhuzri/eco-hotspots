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
import { FragmentAdd } from './FragmentAdd.modern.js';
export { FragmentAdd } from './FragmentAdd.modern.js';
import { FragmentDelete } from './FragmentDelete.modern.js';
export { FragmentDelete } from './FragmentDelete.modern.js';
import '../../render/restruct/generalEnumTypes.modern.js';
import '../../../utilities/runAsyncAction.modern.js';
import '../../../utilities/KetcherLogger.modern.js';
import '../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../utilities/clipboardUtils.modern.js';
import './OperationType.modern.js';

FragmentAdd.InverseConstructor = FragmentDelete;
FragmentDelete.InverseConstructor = FragmentAdd;
//# sourceMappingURL=fragment.modern.js.map
