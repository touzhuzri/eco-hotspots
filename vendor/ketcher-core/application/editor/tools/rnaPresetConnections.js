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

var ket = require('../../formatters/types/ket.js');
var monomers = require('../../../domain/types/monomers.js');
require('../../../domain/types/entities.js');
var helpers = require('../../../domain/serializers/ket/helpers.js');

const getMonomerTemplateId = monomer => {
  const templateId = monomer?.props?.id ?? monomer?.id;
  if (!templateId) {
    return undefined;
  }
  const isAmbiguousMonomer = Boolean(monomer?.isAmbiguous);
  return isAmbiguousMonomer ? helpers.setAmbiguousMonomerTemplatePrefix(templateId) : helpers.setMonomerTemplatePrefix(templateId);
};
const isSugarPhosphateConnection = (connection, sugarTemplateId, phosphateTemplateId) => {
  const endpointIds = [connection.endpoint1.templateId, connection.endpoint2.templateId];
  if (sugarTemplateId && phosphateTemplateId) {
    return endpointIds.includes(sugarTemplateId) && endpointIds.includes(phosphateTemplateId);
  }
  const endpointAttachmentPoints = [connection.endpoint1.attachmentPointId, connection.endpoint2.attachmentPointId];
  return !endpointAttachmentPoints.includes(monomers.AttachmentPointName.R3) && endpointAttachmentPoints.includes(monomers.AttachmentPointName.R1) && endpointAttachmentPoints.includes(monomers.AttachmentPointName.R2);
};
const getRnaPresetPhosphatePosition = preset => {
  if (!preset?.phosphate) {
    return undefined;
  }
  const sugarTemplateId = getMonomerTemplateId(preset.sugar);
  const phosphateTemplateId = getMonomerTemplateId(preset.phosphate);
  const sugarPhosphateConnection = preset.connections?.find(connection => isSugarPhosphateConnection(connection, sugarTemplateId, phosphateTemplateId));
  if (!sugarPhosphateConnection) {
    return 'right';
  }
  const sugarEndpoint = !sugarTemplateId || sugarPhosphateConnection.endpoint1.templateId === sugarTemplateId ? sugarPhosphateConnection.endpoint1 : sugarPhosphateConnection.endpoint2;
  return sugarEndpoint.attachmentPointId === monomers.AttachmentPointName.R1 ? 'left' : 'right';
};
const buildRnaPresetConnections = (preset, phosphatePosition) => {
  const baseTemplateId = getMonomerTemplateId(preset.base);
  const sugarTemplateId = getMonomerTemplateId(preset.sugar);
  const phosphateTemplateId = getMonomerTemplateId(preset.phosphate);
  const connections = [];
  if (baseTemplateId && sugarTemplateId) {
    connections.push({
      connectionType: ket.KetConnectionType.SINGLE,
      endpoint1: {
        templateId: baseTemplateId,
        attachmentPointId: monomers.AttachmentPointName.R1
      },
      endpoint2: {
        templateId: sugarTemplateId,
        attachmentPointId: monomers.AttachmentPointName.R3
      }
    });
  }
  if (sugarTemplateId && phosphateTemplateId) {
    connections.push({
      connectionType: ket.KetConnectionType.SINGLE,
      endpoint1: {
        templateId: sugarTemplateId,
        attachmentPointId: phosphatePosition === 'left' ? monomers.AttachmentPointName.R1 : monomers.AttachmentPointName.R2
      },
      endpoint2: {
        templateId: phosphateTemplateId,
        attachmentPointId: phosphatePosition === 'left' ? monomers.AttachmentPointName.R2 : monomers.AttachmentPointName.R1
      }
    });
  }
  return connections;
};

exports.buildRnaPresetConnections = buildRnaPresetConnections;
exports.getRnaPresetPhosphatePosition = getRnaPresetPhosphatePosition;
//# sourceMappingURL=rnaPresetConnections.js.map
