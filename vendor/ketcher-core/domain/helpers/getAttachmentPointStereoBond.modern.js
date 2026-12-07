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
import { Bond } from '../entities/bond.modern.js';
import { getAttachmentPointLabel } from './attachmentPointCalculations.modern.js';

function getAttachmentPointStereoBond(sGroup, sGroupAttachmentPoint) {
  if (!sGroup.isMonomer) {
    return null;
  }
  const monomer = sGroup.monomer;
  if (!monomer?.monomerItem) {
    return null;
  }
  const monomerStruct = monomer.monomerItem.struct;
  const monomerAttachmentPoints = monomer.monomerItem.attachmentPoints;
  if (!monomerStruct || !monomerAttachmentPoints) {
    return null;
  }
  const attachmentPointNumber = sGroupAttachmentPoint.attachmentPointNumber;
  if (!attachmentPointNumber) {
    return null;
  }
  const attachmentPointLabel = getAttachmentPointLabel(attachmentPointNumber);
  const orderedAttachmentPoints = monomer.listOfAttachmentPoints;
  const attachmentPointIndex = orderedAttachmentPoints.indexOf(attachmentPointLabel);
  if (attachmentPointIndex === -1 || attachmentPointIndex >= monomerAttachmentPoints.length) {
    return null;
  }
  const monomerAttachmentPoint = monomerAttachmentPoints[attachmentPointIndex];
  if (!monomerAttachmentPoint) {
    return null;
  }
  const monomerAttachmentAtomId = monomerAttachmentPoint.attachmentAtom;
  const monomerLeavingGroupAtoms = monomerAttachmentPoint.leavingGroup?.atoms;
  if (monomerAttachmentAtomId === undefined || !monomerLeavingGroupAtoms || monomerLeavingGroupAtoms.length === 0) {
    return null;
  }
  for (const internalLeavingAtomId of monomerLeavingGroupAtoms) {
    const bondId = monomerStruct.findBondId(internalLeavingAtomId, monomerAttachmentAtomId);
    if (bondId === null) {
      continue;
    }
    const bond = monomerStruct.bonds.get(bondId);
    if (!bond) {
      continue;
    }
    const isSuitableStereoBond = bond.stereo === Bond.PATTERN.STEREO.UP || bond.stereo === Bond.PATTERN.STEREO.DOWN;
    if (!isSuitableStereoBond) {
      continue;
    }
    if (bond.begin === monomerAttachmentAtomId) {
      return bond.stereo;
    }
  }
  return null;
}

export { getAttachmentPointStereoBond };
//# sourceMappingURL=getAttachmentPointStereoBond.modern.js.map
