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
import { BaseOperation } from '../BaseOperation.modern.js';
import { OperationType, OperationPriority } from '../OperationType.modern.js';
import '../../../../utilities/runAsyncAction.modern.js';
import { KetcherLogger } from '../../../../utilities/KetcherLogger.modern.js';
import '../../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../../utilities/clipboardUtils.modern.js';

class SGroupAddToHierarchy extends BaseOperation {
  data;
  constructor(sgroupId, parent, children) {
    super(OperationType.S_GROUP_ADD_TO_HIERACHY, OperationPriority.S_GROUP_ADD_TO_HIERACHY);
    this.data = {
      sgid: sgroupId,
      parent,
      children
    };
  }
  execute(restruct) {
    const {
      sgid,
      parent,
      children
    } = this.data;
    const struct = restruct.molecule;
    const sgroup = struct.sgroups.get(sgid);
    if (!sgroup) {
      KetcherLogger.error(`SGroupAddToHierarchy: S-Group ${sgid} not found`);
      return;
    }
    const relations = struct.sGroupForest.insert(sgroup, parent, children);
    this.data.parent = relations.parent;
    this.data.children = relations.children;
  }
}
class SGroupRemoveFromHierarchy extends BaseOperation {
  data;
  constructor(sgroupId) {
    super(OperationType.S_GROUP_REMOVE_FROM_HIERACHY, 110);
    this.data = {
      sgid: sgroupId
    };
  }
  execute(restruct) {
    const {
      sgid
    } = this.data;
    const struct = restruct.molecule;
    this.data.parent = struct.sGroupForest.parent.get(sgid);
    this.data.children = struct.sGroupForest.children.get(sgid);
    struct.sGroupForest.remove(sgid);
  }
}
SGroupAddToHierarchy.InverseConstructor = SGroupRemoveFromHierarchy;
SGroupRemoveFromHierarchy.InverseConstructor = SGroupAddToHierarchy;

export { SGroupAddToHierarchy, SGroupRemoveFromHierarchy };
//# sourceMappingURL=sgroupHierarchy.modern.js.map
