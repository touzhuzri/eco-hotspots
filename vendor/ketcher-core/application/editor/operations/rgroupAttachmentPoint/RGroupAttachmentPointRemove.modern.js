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
import '../../../../utilities/runAsyncAction.modern.js';
import '../../../../utilities/KetcherLogger.modern.js';
import '../../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../../utilities/clipboardUtils.modern.js';
import { assert } from '../../../../utilities/assert.modern.js';
import { OperationType, OperationPriority } from '../OperationType.modern.js';
import { BaseOperation } from '../BaseOperation.modern.js';

const INITIAL_DATA = {
  atomId: 0,
  attachmentPointType: 1,
  attachmentPointId: 0
};
class RGroupAttachmentPointRemove extends BaseOperation {
  data;
  constructor(attachmentPointId = INITIAL_DATA.attachmentPointId) {
    super(OperationType.R_GROUP_ATTACHMENT_POINT_REMOVE, OperationPriority.R_GROUP_ATTACHMENT_POINT_REMOVE);
    this.data = {
      ...INITIAL_DATA,
      attachmentPointId
    };
  }
  execute(restruct) {
    const {
      attachmentPointId
    } = this.data;
    const struct = restruct.molecule;
    const item = struct.rgroupAttachmentPoints.get(attachmentPointId);
    const reItem = restruct.rgroupAttachmentPoints.get(attachmentPointId);
    assert(item != null && reItem != null);
    this.data.atomId = item.atomId;
    this.data.attachmentPointType = item.type;
    restruct.markItemRemoved();
    restruct.clearVisel(reItem.visel);
    restruct.rgroupAttachmentPoints.delete(attachmentPointId);
    struct.rgroupAttachmentPoints.delete(attachmentPointId);
  }
}

export { RGroupAttachmentPointRemove };
//# sourceMappingURL=RGroupAttachmentPointRemove.modern.js.map
