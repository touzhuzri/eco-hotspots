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
import { FunctionalGroupsProvider } from '../helpers/functionalGroupsProvider.modern.js';
import { SaltsAndSolventsProvider } from '../helpers/saltsAndSolventsProvider.modern.js';
import '../constants/generics.modern.js';
import '../helpers/attachmentPointCalculations.modern.js';
import { SGroup } from './sgroup.modern.js';

const isSaltOrSolvent = moleculeName => {
  const saltsAndSolventsProvider = SaltsAndSolventsProvider.getInstance();
  const saltsAndSolvents = saltsAndSolventsProvider.getSaltsAndSolventsList();
  return saltsAndSolvents.some(({
    name,
    abbreviation
  }) => name === moleculeName || moleculeName === abbreviation);
};
const getSGroupBonds = (molecule, sgroup) => {
  const atoms = sgroup.allAtoms ? Array.from(molecule.atoms.keys()) : sgroup.atoms;
  const bonds = [];
  molecule.bonds.forEach((bond, bid) => {
    if (atoms.includes(bond.begin) && atoms.includes(bond.end)) {
      bonds.push(bid);
    }
  });
  return bonds;
};
class FunctionalGroup {
  #sgroup;
  constructor(sgroup) {
    assert(sgroup != null);
    this.#sgroup = sgroup;
    sgroup.setFunctionalGroup(this);
  }
  get name() {
    return this.#sgroup.data.name;
  }
  get relatedSGroupId() {
    return this.#sgroup.id;
  }
  get isExpanded() {
    return Boolean(this.#sgroup.data.expanded);
  }
  get relatedSGroup() {
    return this.#sgroup;
  }
  static isFunctionalGroup(sgroup) {
    const provider = FunctionalGroupsProvider.getInstance();
    const functionalGroups = provider.getFunctionalGroupsList();
    const {
      data: {
        name
      },
      type
    } = sgroup;
    return type === 'SUP' && (functionalGroups.some(type => type.name === name) || isSaltOrSolvent(name));
  }
  static atomsInFunctionalGroup(functionalGroups, atom, isNeedCheckForGroups = false) {
    if (functionalGroups.size === 0) {
      return null;
    }
    for (const fg of functionalGroups.values()) {
      const isFunctionalGroup = isNeedCheckForGroups ? this.isFunctionalGroup(fg.relatedSGroup) : true;
      if (isFunctionalGroup && fg.relatedSGroup.atoms.includes(atom)) return atom;
    }
    return null;
  }
  static bondsInFunctionalGroup(molecule, functionalGroups, bond) {
    if (functionalGroups.size === 0) {
      return null;
    }
    for (const fg of functionalGroups.values()) {
      const bonds = getSGroupBonds(molecule, fg.relatedSGroup);
      if (bonds.includes(bond)) return bond;
    }
    return null;
  }
  static isRGroupAttachmentPointInsideFunctionalGroup(molecule, id) {
    const rgroupAttachmentPoint = molecule.rgroupAttachmentPoints.get(id);
    assert(rgroupAttachmentPoint != null);
    const attachedAtom = rgroupAttachmentPoint.atomId;
    return FunctionalGroup.atomsInFunctionalGroup(molecule.functionalGroups, attachedAtom);
  }
  static findFunctionalGroupByAtom(functionalGroups, atomId, isFunctionalGroupReturned) {
    for (const fg of functionalGroups.values()) {
      if (!fg.relatedSGroup.isSuperatomWithoutLabel && fg.relatedSGroup.atoms.includes(atomId)) return isFunctionalGroupReturned ? fg : fg.relatedSGroupId;
    }
    return null;
  }
  static findFunctionalGroupByBond(molecule, functionalGroups, bondId, isFunctionalGroupReturned) {
    for (const fg of functionalGroups.values()) {
      const bonds = getSGroupBonds(molecule, fg.relatedSGroup);
      if (bondId !== null && !fg.relatedSGroup.isSuperatomWithoutLabel && bonds.includes(bondId)) {
        return isFunctionalGroupReturned ? fg : fg.relatedSGroupId;
      }
    }
    return null;
  }
  static findFunctionalGroupBySGroup(functionalGroups, sGroup) {
    const key = functionalGroups.find((_, functionalGroup) => functionalGroup.relatedSGroupId === sGroup?.id);
    return key !== null ? functionalGroups.get(key) : undefined;
  }
  static clone(functionalGroup) {
    return new FunctionalGroup(functionalGroup.#sgroup);
  }
  static isAtomInContractedFunctionalGroup(atom, sgroups, functionalGroups) {
    return [...atom.sgs.values()].some(sgid => {
      const sgroup = sgroups.get(sgid);
      if (!sgroup) {
        return false;
      }
      return FunctionalGroup.isContractedFunctionalGroup('item' in sgroup ? sgroup.item : sgroup, functionalGroups);
    });
  }
  static isBondInContractedFunctionalGroup(bond, sGroups, functionalGroups) {
    return [...sGroups.values()].some(_sGroup => {
      const sGroup = 'item' in _sGroup ? _sGroup?.item : _sGroup;
      const atomsInSGroup = sGroup?.atoms ?? [];
      const isContracted = FunctionalGroup.isContractedFunctionalGroup(sGroup, functionalGroups);
      return isContracted && atomsInSGroup.includes(bond.begin) && atomsInSGroup.includes(bond.end);
    });
  }
  static isHalfBondInContractedFunctionalGroup(halfBond, struct) {
    const bond = struct.bonds.get(halfBond.bid);
    assert(bond != null);
    return this.isBondInContractedFunctionalGroup(bond, struct.sgroups, struct.functionalGroups);
  }
  static isContractedFunctionalGroup(sgroup, functionalGroups) {
    let isFunctionalGroup = false;
    let expanded = false;
    if (sgroup instanceof SGroup) {
      if (sgroup.functionalGroup) {
        isFunctionalGroup = true;
        expanded = sgroup.functionalGroup.isExpanded;
      }
    } else {
      functionalGroups.forEach(fg => {
        if (fg.relatedSGroupId === sgroup) {
          isFunctionalGroup = true;
          expanded = fg.isExpanded;
        }
      });
    }
    return !expanded && isFunctionalGroup;
  }
}

export { FunctionalGroup };
//# sourceMappingURL=functionalGroup.modern.js.map
