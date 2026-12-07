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

var editorSingleton = require('../../../../application/editor/editorSingleton.js');
var Command = require('../../../entities/Command.js');
var attachmentPointCalculations = require('../../../helpers/attachmentPointCalculations.js');

function polymerBondToDrawingEntity(connection, drawingEntitiesManager, atomIdMap, superatomMonomerToUsedAttachmentPoint, firstMonomer, secondMonomer) {
  const command = new Command.Command();
  const firstAttachmentPoint = connection.endpoint1.attachmentPointId ?? attachmentPointCalculations.getAttachmentPointLabel(firstMonomer.monomerItem.struct.sgroups.get(0)?.getAttachmentPoints().find(attachmentPoint => attachmentPoint.atomId === atomIdMap.get(Number(connection.endpoint1.atomId)) && !superatomMonomerToUsedAttachmentPoint.get(firstMonomer)?.has(attachmentPointCalculations.getAttachmentPointLabel(attachmentPoint.attachmentPointNumber)))?.attachmentPointNumber);
  const secondAttachmentPoint = connection.endpoint2.attachmentPointId ?? attachmentPointCalculations.getAttachmentPointLabel(secondMonomer.monomerItem.struct.sgroups.get(0)?.getAttachmentPoints().find(attachmentPoint => attachmentPoint.atomId === atomIdMap.get(Number(connection.endpoint2.atomId)) && !superatomMonomerToUsedAttachmentPoint.get(secondMonomer)?.has(attachmentPointCalculations.getAttachmentPointLabel(attachmentPoint.attachmentPointNumber)))?.attachmentPointNumber);
  if (!firstMonomer.isAttachmentPointExistAndFree(firstAttachmentPoint) || !secondMonomer.isAttachmentPointExistAndFree(secondAttachmentPoint)) {
    const editor = editorSingleton.provideEditorInstance();
    editor.events.error.dispatch('There is no free attachment point for bond creation.');
    return new Command.Command();
  }
  if (!superatomMonomerToUsedAttachmentPoint.get(firstMonomer)) {
    superatomMonomerToUsedAttachmentPoint.set(firstMonomer, new Set());
  }
  if (!superatomMonomerToUsedAttachmentPoint.get(secondMonomer)) {
    superatomMonomerToUsedAttachmentPoint.set(secondMonomer, new Set());
  }
  superatomMonomerToUsedAttachmentPoint.get(firstMonomer)?.add(firstAttachmentPoint);
  superatomMonomerToUsedAttachmentPoint.get(secondMonomer)?.add(secondAttachmentPoint);
  command.merge(drawingEntitiesManager.createPolymerBond(firstMonomer, secondMonomer, firstAttachmentPoint, secondAttachmentPoint));
  return command;
}

exports.polymerBondToDrawingEntity = polymerBondToDrawingEntity;
//# sourceMappingURL=polymerBondToDrawingEntity.js.map
