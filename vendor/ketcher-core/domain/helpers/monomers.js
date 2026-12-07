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

var HydrogenBond = require('../entities/HydrogenBond.js');
var monomers$1 = require('../types/monomers.js');
require('../types/entities.js');
var PolymerBond = require('../entities/PolymerBond.js');
require('../../application/formatters/types/ket.js');
var MonomerToAtomBond = require('../entities/MonomerToAtomBond.js');
var monomers = require('../constants/monomers.js');

const isAmbiguousMonomerEntity = monomer => {
  const ambiguousMonomer = monomer;
  return Boolean(ambiguousMonomer?.monomerItem?.isAmbiguous && ambiguousMonomer?.monomerClass);
};
const getMonomerClass = monomer => {
  const monomerLike = monomer;
  return monomerLike?.monomerItem?.props?.MonomerClass ?? monomerLike?.monomerClass;
};
const isMonomerOfClass = (monomer, monomerClass) => {
  if (getMonomerClass(monomer) === monomerClass) return true;
  if (monomerClass === monomers.KetMonomerClass.Sugar) return Boolean(monomer?.isSugar);
  if (monomerClass === monomers.KetMonomerClass.Phosphate) return Boolean(monomer?.isPhosphate);
  return false;
};
const CHAIN_MONOMER_TYPE_TO_CLASS = {
  Peptide: monomers.KetMonomerClass.AminoAcid,
  Phosphate: monomers.KetMonomerClass.Phosphate,
  Sugar: monomers.KetMonomerClass.Sugar,
  UnsplitNucleotide: monomers.KetMonomerClass.RNA
};
const isMonomerClassCompatible = (monomer, monomerType) => {
  switch (monomerType) {
    case 'Peptide':
      return monomer.monomerClass === monomers.KetMonomerClass.AminoAcid;
    case 'Phosphate':
      return monomer.monomerClass === monomers.KetMonomerClass.Phosphate;
    case 'Sugar':
      return monomer.monomerClass === monomers.KetMonomerClass.Sugar;
    case 'UnsplitNucleotide':
      return monomer.monomerClass === monomers.KetMonomerClass.RNA;
    default:
      return false;
  }
};
function getMonomerUniqueKey(monomer) {
  return `${monomer.props.MonomerName}___${monomer.props.Name}`;
}
function checkIsR2R1Connection(monomer, nextMonomer) {
  const r1PolymerBond = nextMonomer.attachmentPointsToBonds.R1;
  return r1PolymerBond instanceof PolymerBond.PolymerBond && r1PolymerBond?.getAnotherMonomer(nextMonomer) === monomer;
}
function isR2R1ConnectionFromRnaBase(polymerBond) {
  const firstMonomerAttachmentPoint = polymerBond.firstMonomer.getAttachmentPointByBond(polymerBond);
  const secondMonomerAttachmentPoint = polymerBond.secondMonomer?.getAttachmentPointByBond(polymerBond);
  return isRnaBaseOrAmbiguousRnaBase(polymerBond.firstMonomer) && firstMonomerAttachmentPoint === monomers$1.AttachmentPointName.R2 && secondMonomerAttachmentPoint === monomers$1.AttachmentPointName.R1 || isRnaBaseOrAmbiguousRnaBase(polymerBond.secondMonomer) && secondMonomerAttachmentPoint === monomers$1.AttachmentPointName.R2 && firstMonomerAttachmentPoint === monomers$1.AttachmentPointName.R1;
}
function isMonomerConnectedToR2RnaBase(monomer) {
  if (!monomer) {
    return false;
  }
  const R1PolymerBond = monomer.attachmentPointsToBonds.R1;
  if (R1PolymerBond instanceof MonomerToAtomBond.MonomerToAtomBond) {
    return false;
  }
  const R1ConnectedMonomer = R1PolymerBond?.getAnotherMonomer(monomer);
  const r2PolymerBond = R1ConnectedMonomer?.attachmentPointsToBonds.R2;
  return isRnaBaseOrAmbiguousRnaBase(R1ConnectedMonomer) && getSugarFromRnaBase(R1ConnectedMonomer) && r2PolymerBond instanceof PolymerBond.PolymerBond && r2PolymerBond?.getAnotherMonomer(R1ConnectedMonomer) === monomer;
}
function isChemMonomer(monomer) {
  return isMonomerOfClass(monomer, monomers.KetMonomerClass.CHEM);
}
function isLinearChem(monomer) {
  if (!monomer) {
    return false;
  }
  return isChemMonomer(monomer) && monomer.usedAttachmentPointsNamesList.length <= 2;
}
function getOrientedChemNeighbors(chem) {
  let previous;
  let next;
  let nextViaChemBackbone = false;
  let previousViaChemBackbone = false;
  chem.usedAttachmentPointsNamesList.forEach(attachmentPointName => {
    const bond = chem.attachmentPointsToBonds[attachmentPointName];
    if (!(bond instanceof PolymerBond.PolymerBond)) {
      return;
    }
    const neighbor = bond.getAnotherMonomer(chem);
    if (!neighbor) {
      return;
    }
    const neighborAttachmentPoint = neighbor.getAttachmentPointByBond(bond);
    const isChemBackboneR1 = attachmentPointName === monomers$1.AttachmentPointName.R1;
    const isChemBackboneR2 = attachmentPointName === monomers$1.AttachmentPointName.R2;
    if (neighborAttachmentPoint === monomers$1.AttachmentPointName.R1) {
      if (!next || isChemBackboneR2 && !nextViaChemBackbone) {
        next = neighbor;
        nextViaChemBackbone = isChemBackboneR2;
      }
    } else if (neighborAttachmentPoint === monomers$1.AttachmentPointName.R2) {
      if (!previous || isChemBackboneR1 && !previousViaChemBackbone) {
        previous = neighbor;
        previousViaChemBackbone = isChemBackboneR1;
      }
    }
  });
  return {
    previous,
    next
  };
}
function getPreviousMonomerInChain(monomer) {
  if (isLinearChem(monomer)) {
    return getOrientedChemNeighbors(monomer).previous;
  }
  const r1PolymerBond = monomer.attachmentPointsToBonds.R1;
  const previousMonomer = r1PolymerBond instanceof PolymerBond.PolymerBond ? r1PolymerBond?.getAnotherMonomer(monomer) : undefined;
  if (!previousMonomer || !(r1PolymerBond instanceof PolymerBond.PolymerBond)) {
    return;
  }
  if (isLinearChem(previousMonomer) && getOrientedChemNeighbors(previousMonomer).next === monomer) {
    return previousMonomer;
  }
  return previousMonomer?.getAttachmentPointByBond(r1PolymerBond) === monomers$1.AttachmentPointName.R2 ? previousMonomer : undefined;
}
function getNextMonomerInChain(monomer, firstMonomer) {
  if (!monomer) return;
  if (isLinearChem(monomer)) {
    const nextMonomer = getOrientedChemNeighbors(monomer).next;
    if (!nextMonomer || nextMonomer === firstMonomer || isMonomerConnectedToR2RnaBase(nextMonomer)) {
      return;
    }
    return nextMonomer;
  }
  const r2PolymerBond = monomer.attachmentPointsToBonds.R2;
  const nextMonomer = r2PolymerBond instanceof PolymerBond.PolymerBond ? r2PolymerBond?.getAnotherMonomer?.(monomer) : undefined;
  if (!nextMonomer || nextMonomer === firstMonomer && r2PolymerBond || isMonomerConnectedToR2RnaBase(nextMonomer)) return;
  if (isLinearChem(nextMonomer) && getOrientedChemNeighbors(nextMonomer).previous === monomer) {
    return nextMonomer;
  }
  return r2PolymerBond && nextMonomer?.getAttachmentPointByBond(r2PolymerBond) === monomers$1.AttachmentPointName.R1 ? nextMonomer : undefined;
}
function isValidRnaEnumerationStartMonomer(monomer) {
  return !!monomer && !getPreviousMonomerInChain(monomer);
}
function getRnaBaseFromSugar(monomer) {
  if (!monomer || !isMonomerOfClass(monomer, monomers.KetMonomerClass.Sugar)) return;
  const r3PolymerBond = monomer.attachmentPointsToBonds.R3;
  const r3ConnectedMonomer = r3PolymerBond instanceof PolymerBond.PolymerBond ? r3PolymerBond?.getAnotherMonomer(monomer) : undefined;
  if (!r3ConnectedMonomer) {
    return;
  }
  const r1PolymerBondOfConnectedMonomer = r3ConnectedMonomer?.attachmentPointsToBonds.R1;
  const r1ConnectedMonomer = r1PolymerBondOfConnectedMonomer instanceof PolymerBond.PolymerBond ? r1PolymerBondOfConnectedMonomer?.getAnotherMonomer(r3ConnectedMonomer) : undefined;
  return isRnaBaseOrAmbiguousRnaBase(r3ConnectedMonomer) && r1ConnectedMonomer === monomer ? r3ConnectedMonomer : undefined;
}
function getSugarFromRnaBase(monomer) {
  if (!monomer || !isRnaBaseOrAmbiguousRnaBase(monomer)) return;
  const r1PolymerBond = monomer.attachmentPointsToBonds.R1;
  const r1ConnectedMonomer = r1PolymerBond instanceof PolymerBond.PolymerBond ? r1PolymerBond?.getAnotherMonomer(monomer) : undefined;
  if (!r1ConnectedMonomer) {
    return;
  }
  const r3PolymerBondOfConnectedMonomer = r1ConnectedMonomer?.attachmentPointsToBonds.R3;
  const r3ConnectedMonomer = r3PolymerBondOfConnectedMonomer instanceof PolymerBond.PolymerBond ? r3PolymerBondOfConnectedMonomer?.getAnotherMonomer(r1ConnectedMonomer) : undefined;
  return isMonomerOfClass(r1ConnectedMonomer, monomers.KetMonomerClass.Sugar) && r3ConnectedMonomer === monomer ? r1ConnectedMonomer : undefined;
}
function isBondBetweenSugarAndBaseOfRna(polymerBond) {
  return polymerBond.firstMonomerAttachmentPoint === monomers$1.AttachmentPointName.R1 && isRnaBaseOrAmbiguousRnaBase(polymerBond.firstMonomer) && polymerBond.secondMonomerAttachmentPoint === monomers$1.AttachmentPointName.R3 && isMonomerOfClass(polymerBond.secondMonomer, monomers.KetMonomerClass.Sugar) || polymerBond.firstMonomerAttachmentPoint === monomers$1.AttachmentPointName.R3 && isMonomerOfClass(polymerBond.firstMonomer, monomers.KetMonomerClass.Sugar) && polymerBond.secondMonomerAttachmentPoint === monomers$1.AttachmentPointName.R1 && isRnaBaseOrAmbiguousRnaBase(polymerBond.secondMonomer);
}
function getPhosphateFromSugar(monomer) {
  if (!monomer) return;
  const nextMonomerInChain = getNextMonomerInChain(monomer);
  return isMonomerOfClass(nextMonomerInChain, monomers.KetMonomerClass.Phosphate) ? nextMonomerInChain : undefined;
}
function isMonomerBeginningOfChain(monomer, MonomerTypes) {
  const r1PolymerBond = monomer.attachmentPointsToBonds.R1;
  if (r1PolymerBond instanceof MonomerToAtomBond.MonomerToAtomBond) {
    return true;
  }
  const previousMonomer = r1PolymerBond?.getAnotherMonomer(monomer);
  const isPreviousMonomerPartOfChain = previousMonomer && !MonomerTypes.some(MonomerType => isMonomerOfClass(previousMonomer, CHAIN_MONOMER_TYPE_TO_CLASS[MonomerType]) || isAmbiguousMonomerEntity(previousMonomer) && isMonomerClassCompatible(previousMonomer, MonomerType));
  const previousConnectionNotR2 = r1PolymerBond && previousMonomer?.getAttachmentPointByBond(r1PolymerBond) !== 'R2';
  return (monomer.isAttachmentPointExistAndFree(monomers$1.AttachmentPointName.R1) || !monomer.hasAttachmentPoint(monomers$1.AttachmentPointName.R1)) && (monomer.hasBonds || isMonomerOfClass(monomer, monomers.KetMonomerClass.RNA)) || previousConnectionNotR2 || isPreviousMonomerPartOfChain;
}
function isValidNucleotide(sugar, firstMonomerInCyclicChain) {
  if (!getRnaBaseFromSugar(sugar)) {
    return false;
  }
  const phosphate = getPhosphateFromSugar(sugar);
  if (!phosphate || phosphate === firstMonomerInCyclicChain) {
    return false;
  }
  const nextMonomerAfterPhosphate = getNextMonomerInChain(phosphate);
  return !!nextMonomerAfterPhosphate;
}
function isValidNucleoside(sugar, firstMonomerInCyclicChain) {
  if (!getRnaBaseFromSugar(sugar)) {
    return false;
  }
  const phosphate = getPhosphateFromSugar(sugar);
  if (!phosphate || phosphate === firstMonomerInCyclicChain) {
    return true;
  }
  const nextMonomerAfterPhosphate = getNextMonomerInChain(phosphate);
  return !nextMonomerAfterPhosphate;
}
const isRnaBaseVariantMonomer = monomer => monomer.monomerClass === monomers.KetMonomerClass.Base;
function isAmbiguousMonomerLibraryItem(monomer) {
  return Boolean(monomer?.isAmbiguous);
}
const isLibraryItemRnaPreset = item => {
  return 'sugar' in item;
};
const libraryItemHasR1AttachmentPoint = (libraryItem, attachmentPointName = monomers$1.AttachmentPointName.R1) => {
  if (isLibraryItemRnaPreset(libraryItem)) {
    return Boolean(libraryItem.sugar?.props?.MonomerCaps?.[attachmentPointName]);
  } else if (isAmbiguousMonomerLibraryItem(libraryItem)) {
    return libraryItem.monomers.every(monomer => monomer.isAttachmentPointExistAndFree(monomers$1.AttachmentPointName[attachmentPointName]));
  } else {
    return libraryItem.props.MonomerCaps?.[attachmentPointName];
  }
};
function isPeptideOrAmbiguousPeptide(monomer) {
  return isMonomerOfClass(monomer, monomers.KetMonomerClass.AminoAcid) || isAmbiguousMonomerEntity(monomer) && monomer.monomerClass === monomers.KetMonomerClass.AminoAcid;
}
function isRnaBaseOrAmbiguousRnaBase(monomer) {
  return isMonomerOfClass(monomer, monomers.KetMonomerClass.Base) || isAmbiguousMonomerEntity(monomer) && monomer.monomerClass === monomers.KetMonomerClass.Base;
}
function isPhosphateOrAmbiguousPhosphate(monomer) {
  return isMonomerOfClass(monomer, monomers.KetMonomerClass.Phosphate) || isAmbiguousMonomerEntity(monomer) && monomer.monomerClass === monomers.KetMonomerClass.Phosphate;
}
function isSugarOrAmbiguousSugar(monomer) {
  return isMonomerOfClass(monomer, monomers.KetMonomerClass.Sugar) || isAmbiguousMonomerEntity(monomer) && monomer.monomerClass === monomers.KetMonomerClass.Sugar;
}
function isRnaBaseApplicableForAntisense(monomer) {
  return isMonomerOfClass(monomer, monomers.KetMonomerClass.RNA) || isMonomerOfClass(monomer, monomers.KetMonomerClass.DNA) || isRnaBaseOrAmbiguousRnaBase(monomer) && Boolean(getSugarFromRnaBase(monomer));
}
function getAllConnectedMonomersRecursively(monomer, traversableMonomers) {
  const monomerStack = [monomer];
  const visitedMonomers = new Set();
  const connectedMonomers = [];
  const visitedAtoms = new Set();
  const isMonomerTraversable = candidateMonomer => {
    return !traversableMonomers || traversableMonomers.has(candidateMonomer);
  };
  while (monomerStack.length > 0) {
    const currentMonomer = monomerStack.pop();
    if (!currentMonomer || visitedMonomers.has(currentMonomer)) {
      continue;
    }
    visitedMonomers.add(currentMonomer);
    connectedMonomers.push(currentMonomer);
    currentMonomer.forEachBond(bond => {
      if (bond instanceof PolymerBond.PolymerBond || bond instanceof HydrogenBond.HydrogenBond) {
        const anotherMonomer = bond.getAnotherMonomer(currentMonomer);
        if (anotherMonomer && !visitedMonomers.has(anotherMonomer)) {
          monomerStack.push(anotherMonomer);
        }
      } else if (bond instanceof MonomerToAtomBond.MonomerToAtomBond) {
        const atomOwnerMonomer = bond.atom.monomer;
        if (atomOwnerMonomer.monomerItem.props.isMicromoleculeFragment && isMonomerTraversable(atomOwnerMonomer)) {
          const atomQueue = [bond.atom];
          while (atomQueue.length > 0) {
            const currentAtom = atomQueue.shift();
            if (!currentAtom || visitedAtoms.has(currentAtom)) {
              continue;
            }
            visitedAtoms.add(currentAtom);
            currentAtom.bonds.forEach(atomBond => {
              if (atomBond instanceof MonomerToAtomBond.MonomerToAtomBond) {
                const connectedMonomer = atomBond.monomer;
                if (connectedMonomer !== atomOwnerMonomer && !visitedMonomers.has(connectedMonomer) && isMonomerTraversable(connectedMonomer)) {
                  monomerStack.push(connectedMonomer);
                }
              } else {
                const otherAtom = atomBond.firstAtom === currentAtom ? atomBond.secondAtom : atomBond.firstAtom;
                if (otherAtom && !visitedAtoms.has(otherAtom) && otherAtom.monomer.monomerItem.props.isMicromoleculeFragment && isMonomerTraversable(otherAtom.monomer)) {
                  atomQueue.push(otherAtom);
                }
              }
            });
          }
        }
      }
    });
  }
  return connectedMonomers;
}
const canModifyAminoAcid = (monomer, modificationMonomerLibraryItem) => {
  return (monomer.isAttachmentPointExistAndFree(monomers$1.AttachmentPointName.R1) || modificationMonomerLibraryItem.props.MonomerCaps?.R1) && (monomer.isAttachmentPointExistAndFree(monomers$1.AttachmentPointName.R2) || modificationMonomerLibraryItem.props.MonomerCaps?.R2);
};
const getAminoAcidsToModify = (monomers, modificationType, monomersLibrary) => {
  const naturalAnalogueToModifiedMonomerItem = new Map();
  const aminoAcidsToModify = new Map();
  monomersLibrary.forEach(libraryItem => {
    if (!libraryItem.props?.modificationTypes?.includes(modificationType)) {
      return;
    }
    const monomerNaturalAnalogCode = libraryItem.props.MonomerNaturalAnalogCode;
    if (monomerNaturalAnalogCode) {
      naturalAnalogueToModifiedMonomerItem.set(monomerNaturalAnalogCode, libraryItem);
    }
  });
  monomers.forEach(monomer => {
    const monomerNaturalAnalogCode = monomer.monomerItem.props.MonomerNaturalAnalogCode;
    const modifiedMonomerItem = naturalAnalogueToModifiedMonomerItem.get(monomerNaturalAnalogCode);
    if (modifiedMonomerItem && monomer.label !== modifiedMonomerItem.label && canModifyAminoAcid(monomer, modifiedMonomerItem)) {
      aminoAcidsToModify.set(monomer, modifiedMonomerItem);
    }
  });
  return aminoAcidsToModify;
};
const isHelmCompatible = (monomers, monomersLibrary) => {
  return monomers.map(monomer => monomersLibrary.find(libraryMonomer => isAmbiguousMonomerLibraryItem(libraryMonomer) ? libraryMonomer.id === monomer.monomerItem.props.id : libraryMonomer.props?.id === monomer.monomerItem.props.id)).every(monomer => Boolean(monomer?.props.aliasHELM));
};
const normalizeMonomerAtomsPositions = atoms => {
  const bbox = {
    x: 99999,
    y: -99999,
    x2: -9999,
    y2: 9999
  };
  atoms.forEach(atom => {
    if (atom.location[0] < bbox.x) {
      bbox.x = atom.location[0];
    }
    if (atom.location[0] > bbox.x2) {
      bbox.x2 = atom.location[0];
    }
    if (atom.location[1] > bbox.y) {
      bbox.y = atom.location[1];
    }
    if (atom.location[1] < bbox.y2) {
      bbox.y2 = atom.location[1];
    }
  });
  const center = {
    x: (bbox.x2 - bbox.x) / 2,
    y: (bbox.y2 - bbox.y) / 2
  };
  return atoms.map(atom => ({
    ...atom,
    location: [Number((atom.location[0] - bbox.x - center.x).toFixed(3)), Number((atom.location[1] - bbox.y - center.y).toFixed(3)), atom.location[2]]
  }));
};

exports.canModifyAminoAcid = canModifyAminoAcid;
exports.checkIsR2R1Connection = checkIsR2R1Connection;
exports.getAllConnectedMonomersRecursively = getAllConnectedMonomersRecursively;
exports.getAminoAcidsToModify = getAminoAcidsToModify;
exports.getMonomerUniqueKey = getMonomerUniqueKey;
exports.getNextMonomerInChain = getNextMonomerInChain;
exports.getPhosphateFromSugar = getPhosphateFromSugar;
exports.getPreviousMonomerInChain = getPreviousMonomerInChain;
exports.getRnaBaseFromSugar = getRnaBaseFromSugar;
exports.getSugarFromRnaBase = getSugarFromRnaBase;
exports.isAmbiguousMonomerLibraryItem = isAmbiguousMonomerLibraryItem;
exports.isBondBetweenSugarAndBaseOfRna = isBondBetweenSugarAndBaseOfRna;
exports.isChemMonomer = isChemMonomer;
exports.isHelmCompatible = isHelmCompatible;
exports.isLibraryItemRnaPreset = isLibraryItemRnaPreset;
exports.isLinearChem = isLinearChem;
exports.isMonomerBeginningOfChain = isMonomerBeginningOfChain;
exports.isMonomerConnectedToR2RnaBase = isMonomerConnectedToR2RnaBase;
exports.isPeptideOrAmbiguousPeptide = isPeptideOrAmbiguousPeptide;
exports.isPhosphateOrAmbiguousPhosphate = isPhosphateOrAmbiguousPhosphate;
exports.isR2R1ConnectionFromRnaBase = isR2R1ConnectionFromRnaBase;
exports.isRnaBaseApplicableForAntisense = isRnaBaseApplicableForAntisense;
exports.isRnaBaseOrAmbiguousRnaBase = isRnaBaseOrAmbiguousRnaBase;
exports.isRnaBaseVariantMonomer = isRnaBaseVariantMonomer;
exports.isSugarOrAmbiguousSugar = isSugarOrAmbiguousSugar;
exports.isValidNucleoside = isValidNucleoside;
exports.isValidNucleotide = isValidNucleotide;
exports.isValidRnaEnumerationStartMonomer = isValidRnaEnumerationStartMonomer;
exports.libraryItemHasR1AttachmentPoint = libraryItemHasR1AttachmentPoint;
exports.normalizeMonomerAtomsPositions = normalizeMonomerAtomsPositions;
//# sourceMappingURL=monomers.js.map
