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

var DrawingEntity = require('./DrawingEntity.js');
var vec2 = require('./vec2.js');
var monomers = require('../types/monomers.js');
require('../types/entities.js');
var PolymerBond = require('./PolymerBond.js');
var attachmentPointCalculations = require('../helpers/attachmentPointCalculations.js');
var _ = require('lodash');
var MonomerToAtomBond = require('./MonomerToAtomBond.js');
var HydrogenBond = require('./HydrogenBond.js');
var monomerItem = require('../helpers/monomerItem.js');

const HYDROGEN_BOND_ATTACHMENT_POINT = 'hydrogen';
class BaseMonomer extends DrawingEntity.DrawingEntity {
  renderer = undefined;
  attachmentPointsToBonds = {};
  chosenFirstAttachmentPointForBond;
  potentialSecondAttachmentPointForBond;
  chosenSecondAttachmentPointForBond;
  potentialAttachmentPointsToBonds = {};
  attachmentPointsVisible = false;
  monomerItem;
  hydrogenBonds = [];
  constructor(monomerItem, _position, config) {
    super(_position, config);
    this.monomerItem = {
      ...monomerItem
    };
    this.monomerItem.expanded = monomerItem.expanded;
    this.recalculateAttachmentPoints();
    this.monomerItem.attachmentPoints = this.monomerItem.attachmentPoints ?? this.getMonomerDefinitionAttachmentPoints();
    this.chosenFirstAttachmentPointForBond = null;
    this.potentialSecondAttachmentPointForBond = null;
    this.chosenSecondAttachmentPointForBond = null;
  }
  get label() {
    return this.monomerItem.label;
  }
  get center() {
    return this.position;
  }
  get listOfAttachmentPoints() {
    const maxAttachmentPointNumber = this.getMaxAttachmentPointNumber();
    const attachmentPointList = [];
    for (let i = 1; i <= maxAttachmentPointNumber; i++) {
      const attachmentPointLabel = attachmentPointCalculations.getAttachmentPointLabel(i);
      if (attachmentPointLabel in this.attachmentPointsToBonds) {
        attachmentPointList.push(attachmentPointLabel);
      }
    }
    return attachmentPointList;
  }
  turnOnAttachmentPointsVisibility() {
    this.attachmentPointsVisible = true;
  }
  turnOffAttachmentPointsVisibility() {
    this.attachmentPointsVisible = false;
  }
  setChosenFirstAttachmentPoint(attachmentPoint) {
    this.chosenFirstAttachmentPointForBond = attachmentPoint;
  }
  setChosenSecondAttachmentPoint(attachmentPoint) {
    this.chosenSecondAttachmentPointForBond = attachmentPoint;
  }
  setPotentialSecondAttachmentPoint(attachmentPoint) {
    this.potentialSecondAttachmentPointForBond = attachmentPoint;
  }
  setPotentialBond(attachmentPoint, potentialBond) {
    if (potentialBond instanceof HydrogenBond.HydrogenBond) {
      this.hydrogenBonds.push(potentialBond);
      return;
    }
    if (attachmentPoint !== undefined) {
      this.potentialAttachmentPointsToBonds[attachmentPoint] = potentialBond;
    }
  }
  getAttachmentPointByBond(bond) {
    if (bond instanceof HydrogenBond.HydrogenBond) {
      return this.hydrogenBonds.some(hydrogenBond => hydrogenBond === bond) ? monomers.AttachmentPointName.HYDROGEN : undefined;
    }
    for (const attachmentPointName in this.attachmentPointsToBonds) {
      if (this.attachmentPointsToBonds[attachmentPointName] === bond) {
        return attachmentPointName;
      }
    }
    return undefined;
  }
  getPotentialAttachmentPointByBond(bond) {
    for (const attachmentPointName in this.potentialAttachmentPointsToBonds) {
      if (this.potentialAttachmentPointsToBonds[attachmentPointName] === bond) {
        return attachmentPointName;
      }
    }
    return undefined;
  }
  get firstFreeAttachmentPoint() {
    const maxAttachmentPointNumber = this.getMaxAttachmentPointNumber();
    for (let i = 1; i <= maxAttachmentPointNumber; i++) {
      const attachmentPoint = `R${i}`;
      if (this.hasAttachmentPoint(attachmentPoint) && this.attachmentPointsToBonds[attachmentPoint] === null) {
        return attachmentPoint;
      }
    }
    return undefined;
  }
  getMaxAttachmentPointNumber() {
    let maxAttachmentPointNumber = 1;
    for (const attachmentPoint in this.attachmentPointsToBonds) {
      const match = /R(\d+)/.exec(attachmentPoint);
      if (match) {
        const pointNumber = Number.parseInt(match[1]);
        if (!Number.isNaN(pointNumber) && pointNumber > maxAttachmentPointNumber) {
          maxAttachmentPointNumber = pointNumber;
        }
      }
    }
    return maxAttachmentPointNumber;
  }
  get R1AttachmentPoint() {
    if (this.attachmentPointsToBonds.R1 === null) {
      return monomers.AttachmentPointName.R1;
    }
    return undefined;
  }
  get R2AttachmentPoint() {
    if (this.attachmentPointsToBonds.R2 === null) {
      return monomers.AttachmentPointName.R2;
    }
    return undefined;
  }
  get hasFreeAttachmentPoint() {
    return Boolean(this.firstFreeAttachmentPoint);
  }
  isAttachmentPointExistAndFree(attachmentPoint) {
    return this.hasAttachmentPoint(attachmentPoint) && !this.isAttachmentPointUsed(attachmentPoint);
  }
  setRenderer(renderer) {
    super.setBaseRenderer(renderer);
    this.renderer = renderer;
  }
  forEachBond(callback) {
    for (const attachmentPointName in this.attachmentPointsToBonds) {
      if (this.attachmentPointsToBonds[attachmentPointName]) {
        callback(this.attachmentPointsToBonds[attachmentPointName], attachmentPointName);
      }
    }
    this.hydrogenBonds.forEach(hydrogenBond => {
      callback(hydrogenBond, monomers.AttachmentPointName.HYDROGEN);
    });
  }
  setBond(attachmentPointName, bond) {
    if (!(bond instanceof HydrogenBond.HydrogenBond)) {
      this.attachmentPointsToBonds[attachmentPointName] = bond;
      return;
    }
    if (!this.hydrogenBonds.includes(bond)) {
      this.hydrogenBonds.push(bond);
    }
  }
  unsetBond(attachmentPointName, bondToDelete) {
    if (bondToDelete instanceof HydrogenBond.HydrogenBond) {
      this.hydrogenBonds = this.hydrogenBonds.filter(bond => bond !== bondToDelete);
      return;
    }
    if (attachmentPointName) {
      this.attachmentPointsToBonds[attachmentPointName] = null;
    }
  }
  get covalentBonds() {
    return _.compact(_.values(this.attachmentPointsToBonds));
  }
  get polymerBonds() {
    return this.covalentBonds.filter(bond => bond instanceof PolymerBond.PolymerBond);
  }
  get monomerToAtomBonds() {
    return this.bonds.filter(bond => bond instanceof MonomerToAtomBond.MonomerToAtomBond);
  }
  get bonds() {
    return [...this.covalentBonds, ...this.hydrogenBonds];
  }
  get bondsSortedByLength() {
    const bonds = [...this.bonds];
    return bonds.sort((firstBond, secondBond) => {
      if (!firstBond.secondEndEntity || !secondBond.secondEndEntity) {
        return 0;
      }
      const firstLength = vec2.Vec2.diff(firstBond.firstEndEntity.position, firstBond.secondEndEntity?.position).length();
      const secondLength = vec2.Vec2.diff(secondBond.firstEndEntity.position, secondBond.secondEndEntity?.position).length();
      return firstLength - secondLength;
    });
  }
  get polymerBondsSortedByLength() {
    return this.bondsSortedByLength.filter(bond => !(bond instanceof MonomerToAtomBond.MonomerToAtomBond));
  }
  get hasBonds() {
    let hasBonds = false;
    for (const bondName in this.attachmentPointsToBonds) {
      if (this.attachmentPointsToBonds[bondName]) {
        hasBonds = true;
      }
    }
    return hasBonds || this.hydrogenBonds.length > 0;
  }
  hasHydrogenBondWithMonomer(monomer) {
    return this.hydrogenBonds.find(bond => bond.firstMonomer === monomer || bond.secondMonomer === monomer);
  }
  hasPotentialBonds() {
    return Object.values(this.potentialAttachmentPointsToBonds).some(bond => !!bond);
  }
  getPotentialBond(attachmentPointName) {
    return this.potentialAttachmentPointsToBonds[attachmentPointName];
  }
  removeBond(polymerBond) {
    const attachmentPointName = this.getAttachmentPointByBond(polymerBond);
    if (!attachmentPointName) return;
    this.unsetBond(attachmentPointName);
  }
  removePotentialBonds(clearSelectedPoints = false) {
    if (clearSelectedPoints) {
      this.chosenFirstAttachmentPointForBond = null;
      this.chosenSecondAttachmentPointForBond = null;
      this.potentialSecondAttachmentPointForBond = null;
    }
    for (const attachmentPointName in this.potentialAttachmentPointsToBonds) {
      this.potentialAttachmentPointsToBonds[attachmentPointName] = null;
    }
  }
  get availableAttachmentPointForBondEnd() {
    if (this.chosenSecondAttachmentPointForBond) {
      return this.chosenSecondAttachmentPointForBond;
    }
    return this.firstFreeAttachmentPoint;
  }
  hasAttachmentPoint(attachmentPointName) {
    return this.attachmentPointsToBonds[attachmentPointName] !== undefined;
  }
  get isPhosphate() {
    return monomerItem.isMonomerItemPhosphate(this.monomerItem);
  }
  get isSugar() {
    return monomerItem.isMonomerItemSugar(this.monomerItem);
  }
  get usedAttachmentPointsNamesList() {
    const list = [];
    this.listOfAttachmentPoints.forEach(attachmentPointName => {
      if (this.isAttachmentPointUsed(attachmentPointName)) {
        list.push(attachmentPointName);
      }
    });
    return list;
  }
  get unUsedAttachmentPointsNamesList() {
    const list = [];
    this.listOfAttachmentPoints.forEach(attachmentPointName => {
      if (!this.isAttachmentPointUsed(attachmentPointName)) {
        list.push(attachmentPointName);
      }
    });
    return list;
  }
  getBondByAttachmentPoint(attachmentPointName) {
    return this.attachmentPointsToBonds[attachmentPointName];
  }
  getPotentialBondByAttachmentPoint(attachmentPointName) {
    return this.potentialAttachmentPointsToBonds[attachmentPointName];
  }
  isAttachmentPointUsed(attachmentPointName) {
    return Boolean(this.getBondByAttachmentPoint(attachmentPointName));
  }
  isAttachmentPointPotentiallyUsed(attachmentPointName) {
    return Boolean(this.getPotentialBondByAttachmentPoint(attachmentPointName));
  }
  getAttachmentPointDict() {
    if (this.monomerItem.attachmentPoints) {
      const {
        attachmentPointDictionary
      } = BaseMonomer.getAttachmentPointDictFromMonomerDefinition(this.monomerItem.attachmentPoints);
      return attachmentPointDictionary;
    } else {
      return this.getAttachmentPointDictFromAtoms();
    }
  }
  static getAttachmentPointDictFromMonomerDefinition(attachmentPoints) {
    const attachmentPointDictionary = {};
    const attachmentPointsList = [];
    attachmentPoints.forEach((attachmentPoint, attachmentPointIndex) => {
      const attachmentPointNumber = attachmentPointIndex + 1;
      let calculatedAttachmentPointNumber;
      if (attachmentPoint.type) {
        if (attachmentPoint.type === 'left') {
          calculatedAttachmentPointNumber = 1;
        } else if (attachmentPoint.type === 'right') {
          calculatedAttachmentPointNumber = 2;
        } else if (attachmentPoint.type === 'side') {
          calculatedAttachmentPointNumber = attachmentPointNumber + ('R1' in attachmentPointDictionary ? 0 : 1) + ('R2' in attachmentPointDictionary ? 0 : 1);
        } else {
          calculatedAttachmentPointNumber = attachmentPointNumber;
        }
      } else {
        calculatedAttachmentPointNumber = attachmentPointNumber;
      }
      const calculatedLabel = attachmentPoint.label ?? `R${calculatedAttachmentPointNumber}`;
      attachmentPointDictionary[calculatedLabel] = null;
      attachmentPointsList.push(calculatedLabel);
    });
    return {
      attachmentPointDictionary,
      attachmentPointsList
    };
  }
  get attachmentPointNumberToType() {
    return {
      1: 'left',
      2: 'right',
      moreThanTwo: 'side'
    };
  }
  getMonomerDefinitionAttachmentPoints() {
    const monomerDefinitionAttachmentPoints = [];
    this.superatomAttachmentPoints.forEach(superatomAttachmentPoint => {
      if (!_.isNumber(superatomAttachmentPoint.attachmentPointNumber)) {
        return;
      }
      const bondsToLeavingGroupAtom = this.monomerItem.struct.bonds.filter((_, bond) => {
        return bond.begin === superatomAttachmentPoint.leaveAtomId || bond.end === superatomAttachmentPoint.leaveAtomId;
      });
      if (bondsToLeavingGroupAtom.size > 1) {
        return;
      }
      monomerDefinitionAttachmentPoints.push({
        attachmentAtom: superatomAttachmentPoint.atomId,
        leavingGroup: {
          atoms: superatomAttachmentPoint.leaveAtomId === 0 || superatomAttachmentPoint.leaveAtomId ? [superatomAttachmentPoint.leaveAtomId] : []
        },
        type: this.attachmentPointNumberToType[superatomAttachmentPoint.attachmentPointNumber] ?? this.attachmentPointNumberToType.moreThanTwo
      });
    });
    return monomerDefinitionAttachmentPoints;
  }
  get superatomAttachmentPoints() {
    const struct = this.monomerItem.struct;
    const superatomWithoutLabel = struct.sgroups.filter((_, sgroup) => sgroup.isSuperatomWithoutLabel)?.get(0);
    if (!superatomWithoutLabel) {
      return [];
    }
    return superatomWithoutLabel.getAttachmentPoints();
  }
  getAttachmentPointDictFromAtoms() {
    const attachmentPointNameToBond = {};
    this.superatomAttachmentPoints.forEach(superatomAttachmentPoint => {
      if (!_.isNumber(superatomAttachmentPoint.attachmentPointNumber)) {
        return;
      }
      const label = attachmentPointCalculations.getAttachmentPointLabel(superatomAttachmentPoint.attachmentPointNumber);
      const leavingGroupAtomId = superatomAttachmentPoint.leaveAtomId;
      const bondsToLeavingGroupAtom = this.monomerItem.struct.bonds.filter((_, bond) => {
        return bond.begin === leavingGroupAtomId || bond.end === leavingGroupAtomId;
      });
      if (bondsToLeavingGroupAtom.size > 1) {
        return;
      }
      attachmentPointNameToBond[label] = null;
    });
    return attachmentPointNameToBond;
  }
  get startBondAttachmentPoint() {
    if (this.chosenFirstAttachmentPointForBond) {
      return this.chosenFirstAttachmentPointForBond;
    }
    if (this.attachmentPointsToBonds.R2 === null) {
      return monomers.AttachmentPointName.R2;
    }
    if (this.attachmentPointsToBonds.R1 === null) {
      return monomers.AttachmentPointName.R1;
    }
    return this.firstFreeAttachmentPoint;
  }
  isMonomerTypeDifferentForChaining(monomerToChain) {
    return this.SubChainConstructor !== monomerToChain.SubChainConstructor;
  }
  get isModification() {
    const naturalAnalogThreeLettersCode = this.monomerItem.props.MonomerNaturalAnalogThreeLettersCode;
    const naturalAnalogCode = this.monomerItem.props.MonomerNaturalAnalogCode;
    const namesToCompareNaturalAnalog = [this.label, this.monomerItem.props.MonomerName];
    const naturalAnaloguesToCompare = [...(naturalAnalogThreeLettersCode ? [naturalAnalogThreeLettersCode] : []), naturalAnalogCode];
    return namesToCompareNaturalAnalog.every(nameToCompare => {
      if (naturalAnaloguesToCompare.includes(nameToCompare)) {
        return false;
      }
      const nameWithoutAsterisk = nameToCompare.replace(/\*$/, '');
      return !naturalAnaloguesToCompare.includes(nameWithoutAsterisk);
    });
  }
  get sideConnections() {
    const sideConnections = [];
    this.forEachBond(bond => {
      if (!(bond instanceof MonomerToAtomBond.MonomerToAtomBond) && bond.isSideChainConnection) {
        sideConnections.push(bond);
      }
    });
    return sideConnections;
  }
  get monomerCaps() {
    return this.monomerItem.props.MonomerCaps;
  }
  recalculateAttachmentPoints() {
    const oldAttachmentPointsToBonds = this.attachmentPointsToBonds;
    this.attachmentPointsToBonds = this.getAttachmentPointDict();
    for (const attachmentPointName in this.attachmentPointsToBonds) {
      if (oldAttachmentPointsToBonds[attachmentPointName]) {
        this.attachmentPointsToBonds[attachmentPointName] = oldAttachmentPointsToBonds[attachmentPointName];
      }
    }
    this.potentialAttachmentPointsToBonds = this.getAttachmentPointDict();
  }
}

exports.BaseMonomer = BaseMonomer;
exports.HYDROGEN_BOND_ATTACHMENT_POINT = HYDROGEN_BOND_ATTACHMENT_POINT;
//# sourceMappingURL=BaseMonomer.js.map
