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

var BaseOperation = require('../BaseOperation.js');
var OperationType = require('../OperationType.js');
require('../../../../utilities/runAsyncAction.js');
require('../../../../utilities/KetcherLogger.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');
var assert = require('../../../../utilities/assert.js');

class SGroupAttachmentPointAdd extends BaseOperation.BaseOperation {
  data;
  constructor(sGroupId, attachmentPoint) {
    super(OperationType.OperationType.S_GROUP_ATTACHMENT_POINT_ADD, OperationType.OperationPriority.S_GROUP_ATTACHMENT_POINT_ADD);
    this.data = {
      sGroupId,
      attachmentPoint
    };
  }
  execute(restruct) {
    const struct = restruct.molecule;
    const sgroup = struct.sgroups.get(this.data.sGroupId);
    assert.assert(sgroup != null);
    const attachmentPoint = this.data.attachmentPoint;
    if (attachmentPoint.atomId === undefined) {
      return;
    }
    const apAtom = struct.atoms.get(attachmentPoint.atomId);
    if (!apAtom) {
      throw new Error(`attachmentPoint for Atom with id "${attachmentPoint.atomId}" is not found`);
    }
    sgroup.addAttachmentPoint(attachmentPoint);
  }
  invert() {
    return new SGroupAttachmentPointRemove(this.data.sGroupId, this.data.attachmentPoint);
  }
}
class SGroupAttachmentPointRemove extends BaseOperation.BaseOperation {
  data;
  constructor(sGroupId, attachmentPoint) {
    super(OperationType.OperationType.S_GROUP_ATTACHMENT_POINT_REMOVE, 4);
    this.data = {
      sGroupId,
      attachmentPoint
    };
  }
  execute(restruct) {
    const {
      sGroupId,
      attachmentPoint
    } = this.data;
    const struct = restruct.molecule;
    const sgroup = struct.sgroups.get(sGroupId);
    sgroup?.removeAttachmentPoint(attachmentPoint);
  }
  invert() {
    return new SGroupAttachmentPointAdd(this.data.sGroupId, this.data.attachmentPoint);
  }
}

exports.SGroupAttachmentPointAdd = SGroupAttachmentPointAdd;
exports.SGroupAttachmentPointRemove = SGroupAttachmentPointRemove;
//# sourceMappingURL=sgroupAttachmentPoints.js.map
