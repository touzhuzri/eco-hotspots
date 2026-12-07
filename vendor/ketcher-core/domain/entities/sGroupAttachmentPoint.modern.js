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
import '../../utilities/runAsyncAction.modern.js';
import '../../utilities/KetcherLogger.modern.js';
import '../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../utilities/clipboardUtils.modern.js';
import { assert } from '../../utilities/assert.modern.js';
import { RGroupAttachmentPoint } from './rgroupAttachmentPoint.modern.js';

class SGroupAttachmentPoint {
  atomId;
  leaveAtomId;
  attachmentId;
  attachmentPointNumber;
  constructor(atomId, leaveAtomId, attachmentId, attachmentPointNumber) {
    this.atomId = atomId;
    this.leaveAtomId = leaveAtomId;
    this.attachmentId = attachmentId;
    this.attachmentPointNumber = attachmentPointNumber;
  }
  clone(atomIdMap) {
    const newAtomId = atomIdMap.get(this.atomId);
    assert(newAtomId != null);
    const newLeaveAtomId = atomIdMap.get(this.leaveAtomId);
    return new SGroupAttachmentPoint(newAtomId, newLeaveAtomId, this.attachmentId, this.attachmentPointNumber);
  }
  convertToRGroupAttachmentPointForDisplayPurpose(attachedAtomId) {
    return new RGroupAttachmentPoint(attachedAtomId, 'primary');
  }
}

export { SGroupAttachmentPoint };
//# sourceMappingURL=sGroupAttachmentPoint.modern.js.map
