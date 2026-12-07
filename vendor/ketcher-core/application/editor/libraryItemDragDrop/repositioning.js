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

require('../../../domain/entities/atom.js');
require('../../../domain/constants/elements.js');
require('../../../domain/constants/element.types.js');
require('../../../domain/constants/generics.js');
require('../../../domain/constants/chains.js');
require('../../../domain/constants/monomers.js');
var layout = require('../../../domain/constants/layout.js');
require('../../../domain/entities/bond.js');
require('../../../domain/entities/fragment.js');
require('../../../utilities/runAsyncAction.js');
require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
var attachmentPointCalculations = require('../../../domain/helpers/attachmentPointCalculations.js');
require('../../../domain/entities/sgroup.js');
var vec2 = require('../../../domain/entities/vec2.js');
require('../../../domain/entities/rxnArrow.js');
require('../../../domain/entities/simpleObject.js');
require('lodash');
require('../../../domain/entities/text.js');
require('../../../domain/entities/Axis.js');
require('../../formatters/types/ket.js');
var monomers = require('../../../domain/helpers/monomers.js');
require('../../../domain/entities/multitailArrow.js');
var editorSettings = require('../editorSettings.js');
require('../tools/Zoom.js');
require('../../../domain/types/monomers.js');
require('../../../domain/types/entities.js');
var Command = require('../../../domain/entities/Command.js');
require('../../../domain/entities/AmbiguousMonomer.js');
require('../../../domain/entities/monomer-chains/types.js');
require('../tools/types.js');
require('../../../domain/entities/CoreAtom.js');
var index = require('../operations/polymerBond/index.js');

function computeAndApplyFlexDropRepositioning(drawingEntitiesManager, droppedMonomer, addedMonomers, targetMonomer, targetAttachmentPoint) {
  const command = new Command.Command();
  const editorSettings$1 = editorSettings.provideEditorSettings();
  const bondLengthInAngstroms = layout.SnakeLayoutCellWidth / editorSettings$1.macroModeScale;
  const attachmentPointAngleDegrees = attachmentPointCalculations.attachmentPointNumberToAngle[targetAttachmentPoint];
  if (attachmentPointAngleDegrees === undefined) return command;
  const outwardAngleDeg = attachmentPointAngleDegrees - 180;
  const outwardAngleRad = outwardAngleDeg * Math.PI / 180;
  const unitVector = new vec2.Vec2(Math.cos(outwardAngleRad), Math.sin(outwardAngleRad));
  const targetCenter = targetMonomer.position;
  const desiredDroppedCenter = new vec2.Vec2(targetCenter.x + unitVector.x * bondLengthInAngstroms, targetCenter.y + unitVector.y * bondLengthInAngstroms);
  const currentDroppedCenter = droppedMonomer.position;
  const delta = new vec2.Vec2(desiredDroppedCenter.x - currentDroppedCenter.x, desiredDroppedCenter.y - currentDroppedCenter.y);
  for (const monomer of addedMonomers) {
    const newPosition = new vec2.Vec2(monomer.position.x + delta.x, monomer.position.y + delta.y);
    command.merge(drawingEntitiesManager.moveMonomer(monomer, newPosition));
    monomer.polymerBonds.forEach(polymerBond => {
      drawingEntitiesManager.movePolymerBond(polymerBond);
    });
  }
  return command;
}
function applyPresetMirroringIfNeeded(drawingEntitiesManager, droppedMonomer, addedMonomers, targetMonomer) {
  const command = new Command.Command();
  const droppedIsFirst = monomers.getPreviousMonomerInChain(droppedMonomer) === undefined;
  const droppedIsLast = monomers.getNextMonomerInChain(droppedMonomer) === undefined;
  const targetIsFirst = monomers.getPreviousMonomerInChain(targetMonomer) === undefined;
  const targetIsLast = monomers.getNextMonomerInChain(targetMonomer) === undefined;
  const shouldMirror = droppedIsFirst && targetIsFirst || droppedIsLast && targetIsLast;
  if (!shouldMirror) return command;
  const pivotX = droppedMonomer.position.x;
  for (const monomer of addedMonomers) {
    const offsetX = monomer.position.x - pivotX;
    const newPos = new vec2.Vec2(pivotX - offsetX, monomer.position.y);
    command.merge(drawingEntitiesManager.moveMonomer(monomer, newPos));
  }
  return command;
}
function shiftDownstreamChainMonomers(drawingEntitiesManager, anchorMonomer, cellDelta) {
  const command = new Command.Command();
  if (cellDelta === 0) return command;
  const editorSettings$1 = editorSettings.provideEditorSettings();
  const deltaX = cellDelta * layout.SnakeLayoutCellWidth / editorSettings$1.macroModeScale;
  let current = monomers.getNextMonomerInChain(anchorMonomer);
  while (current) {
    const newPosition = new vec2.Vec2(current.position.x + deltaX, current.position.y);
    command.merge(drawingEntitiesManager.moveMonomer(current, newPosition));
    current.polymerBonds.forEach(bond => {
      command.addOperation(new index.PolymerBondSnapToMonomersOperation(bond));
    });
    current = monomers.getNextMonomerInChain(current);
  }
  return command;
}

exports.applyPresetMirroringIfNeeded = applyPresetMirroringIfNeeded;
exports.computeAndApplyFlexDropRepositioning = computeAndApplyFlexDropRepositioning;
exports.shiftDownstreamChainMonomers = shiftDownstreamChainMonomers;
//# sourceMappingURL=repositioning.js.map
