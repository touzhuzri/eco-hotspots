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
import '../../../domain/entities/atom.modern.js';
import '../../../domain/constants/elements.modern.js';
import '../../../domain/constants/element.types.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/constants/chains.modern.js';
import '../../../domain/constants/monomers.modern.js';
import { SnakeLayoutCellWidth } from '../../../domain/constants/layout.modern.js';
import '../../../domain/entities/bond.modern.js';
import '../../../domain/entities/fragment.modern.js';
import '../../../utilities/runAsyncAction.modern.js';
import '../../../utilities/KetcherLogger.modern.js';
import '../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../utilities/clipboardUtils.modern.js';
import { attachmentPointNumberToAngle } from '../../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../../domain/entities/sgroup.modern.js';
import { Vec2 } from '../../../domain/entities/vec2.modern.js';
import '../../../domain/entities/rxnArrow.modern.js';
import '../../../domain/entities/simpleObject.modern.js';
import 'lodash';
import '../../../domain/entities/text.modern.js';
import '../../../domain/entities/Axis.modern.js';
import '../../formatters/types/ket.modern.js';
import { getPreviousMonomerInChain, getNextMonomerInChain } from '../../../domain/helpers/monomers.modern.js';
import '../../../domain/entities/multitailArrow.modern.js';
import { provideEditorSettings } from '../editorSettings.modern.js';
import '../tools/Zoom.modern.js';
import '../../../domain/types/monomers.modern.js';
import '../../../domain/types/entities.modern.js';
import { Command } from '../../../domain/entities/Command.modern.js';
import '../../../domain/entities/AmbiguousMonomer.modern.js';
import '../../../domain/entities/monomer-chains/types.modern.js';
import '../tools/types.modern.js';
import '../../../domain/entities/CoreAtom.modern.js';
import { PolymerBondSnapToMonomersOperation } from '../operations/polymerBond/index.modern.js';

function computeAndApplyFlexDropRepositioning(drawingEntitiesManager, droppedMonomer, addedMonomers, targetMonomer, targetAttachmentPoint) {
  const command = new Command();
  const editorSettings = provideEditorSettings();
  const bondLengthInAngstroms = SnakeLayoutCellWidth / editorSettings.macroModeScale;
  const attachmentPointAngleDegrees = attachmentPointNumberToAngle[targetAttachmentPoint];
  if (attachmentPointAngleDegrees === undefined) return command;
  const outwardAngleDeg = attachmentPointAngleDegrees - 180;
  const outwardAngleRad = outwardAngleDeg * Math.PI / 180;
  const unitVector = new Vec2(Math.cos(outwardAngleRad), Math.sin(outwardAngleRad));
  const targetCenter = targetMonomer.position;
  const desiredDroppedCenter = new Vec2(targetCenter.x + unitVector.x * bondLengthInAngstroms, targetCenter.y + unitVector.y * bondLengthInAngstroms);
  const currentDroppedCenter = droppedMonomer.position;
  const delta = new Vec2(desiredDroppedCenter.x - currentDroppedCenter.x, desiredDroppedCenter.y - currentDroppedCenter.y);
  for (const monomer of addedMonomers) {
    const newPosition = new Vec2(monomer.position.x + delta.x, monomer.position.y + delta.y);
    command.merge(drawingEntitiesManager.moveMonomer(monomer, newPosition));
    monomer.polymerBonds.forEach(polymerBond => {
      drawingEntitiesManager.movePolymerBond(polymerBond);
    });
  }
  return command;
}
function applyPresetMirroringIfNeeded(drawingEntitiesManager, droppedMonomer, addedMonomers, targetMonomer) {
  const command = new Command();
  const droppedIsFirst = getPreviousMonomerInChain(droppedMonomer) === undefined;
  const droppedIsLast = getNextMonomerInChain(droppedMonomer) === undefined;
  const targetIsFirst = getPreviousMonomerInChain(targetMonomer) === undefined;
  const targetIsLast = getNextMonomerInChain(targetMonomer) === undefined;
  const shouldMirror = droppedIsFirst && targetIsFirst || droppedIsLast && targetIsLast;
  if (!shouldMirror) return command;
  const pivotX = droppedMonomer.position.x;
  for (const monomer of addedMonomers) {
    const offsetX = monomer.position.x - pivotX;
    const newPos = new Vec2(pivotX - offsetX, monomer.position.y);
    command.merge(drawingEntitiesManager.moveMonomer(monomer, newPos));
  }
  return command;
}
function shiftDownstreamChainMonomers(drawingEntitiesManager, anchorMonomer, cellDelta) {
  const command = new Command();
  if (cellDelta === 0) return command;
  const editorSettings = provideEditorSettings();
  const deltaX = cellDelta * SnakeLayoutCellWidth / editorSettings.macroModeScale;
  let current = getNextMonomerInChain(anchorMonomer);
  while (current) {
    const newPosition = new Vec2(current.position.x + deltaX, current.position.y);
    command.merge(drawingEntitiesManager.moveMonomer(current, newPosition));
    current.polymerBonds.forEach(bond => {
      command.addOperation(new PolymerBondSnapToMonomersOperation(bond));
    });
    current = getNextMonomerInChain(current);
  }
  return command;
}

export { applyPresetMirroringIfNeeded, computeAndApplyFlexDropRepositioning, shiftDownstreamChainMonomers };
//# sourceMappingURL=repositioning.modern.js.map
