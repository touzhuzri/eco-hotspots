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
import { AttachmentPointName } from '../types/monomers.modern.js';
import '../types/entities.modern.js';
import { MonomerToAtomBond } from '../entities/MonomerToAtomBond.modern.js';

const getMonomerClass = monomer =>
monomer?.monomerItem?.props?.MonomerClass ?? monomer?.monomerClass;
const isPolymerBondLike = bond => Boolean(bond && typeof bond === 'object' && 'getAnotherMonomer' in bond && !(bond instanceof MonomerToAtomBond));
const isRnaBaseOrAmbiguousRnaBase = monomer => getMonomerClass(monomer) === 'Base';
const isSugarMonomer = monomer => getMonomerClass(monomer) === 'Sugar';
const getSugarFromRnaBase = monomer => {
  if (!monomer || !isRnaBaseOrAmbiguousRnaBase(monomer)) {
    return undefined;
  }
  const r1PolymerBond = monomer.attachmentPointsToBonds.R1;
  const r1ConnectedMonomer = isPolymerBondLike(r1PolymerBond) ? r1PolymerBond.getAnotherMonomer(monomer) : undefined;
  if (!r1ConnectedMonomer) {
    return undefined;
  }
  const r3PolymerBond = r1ConnectedMonomer.attachmentPointsToBonds.R3;
  const r3ConnectedMonomer = isPolymerBondLike(r3PolymerBond) ? r3PolymerBond.getAnotherMonomer(r1ConnectedMonomer) : undefined;
  return isSugarMonomer(r1ConnectedMonomer) && r3ConnectedMonomer === monomer ? r1ConnectedMonomer : undefined;
};
const isMonomerConnectedToR2RnaBase = monomer => {
  if (!monomer) {
    return false;
  }
  const r1PolymerBond = monomer.attachmentPointsToBonds.R1;
  if (r1PolymerBond instanceof MonomerToAtomBond) {
    return false;
  }
  const r1ConnectedMonomer = r1PolymerBond?.getAnotherMonomer(monomer);
  if (!r1ConnectedMonomer) {
    return false;
  }
  const r2PolymerBond = r1ConnectedMonomer.attachmentPointsToBonds.R2;
  return Boolean(isRnaBaseOrAmbiguousRnaBase(r1ConnectedMonomer) && getSugarFromRnaBase(r1ConnectedMonomer) && isPolymerBondLike(r2PolymerBond) && r2PolymerBond.getAnotherMonomer(r1ConnectedMonomer) === monomer);
};
const isBondBetweenSugarAndBaseOfRna = polymerBond => polymerBond.firstMonomerAttachmentPoint === AttachmentPointName.R1 && isRnaBaseOrAmbiguousRnaBase(polymerBond.firstMonomer) && polymerBond.secondMonomerAttachmentPoint === AttachmentPointName.R3 && isSugarMonomer(polymerBond.secondMonomer) || polymerBond.firstMonomerAttachmentPoint === AttachmentPointName.R3 && isSugarMonomer(polymerBond.firstMonomer) && polymerBond.secondMonomerAttachmentPoint === AttachmentPointName.R1 && isRnaBaseOrAmbiguousRnaBase(polymerBond.secondMonomer);

export { isBondBetweenSugarAndBaseOfRna, isMonomerConnectedToR2RnaBase, isRnaBaseOrAmbiguousRnaBase };
//# sourceMappingURL=polymerBondMonomerConnections.modern.js.map
