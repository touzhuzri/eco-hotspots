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

var atom = require('./atom.js');
var pile = require('./pile.js');
var vec2 = require('./vec2.js');
var BaseMicromoleculeEntity = require('./BaseMicromoleculeEntity.js');

class Bond extends BaseMicromoleculeEntity.BaseMicromoleculeEntity {
  static PATTERN = {
    TYPE: {
      SINGLE: 1,
      DOUBLE: 2,
      TRIPLE: 3,
      AROMATIC: 4,
      SINGLE_OR_DOUBLE: 5,
      SINGLE_OR_AROMATIC: 6,
      DOUBLE_OR_AROMATIC: 7,
      ANY: 8,
      DATIVE: 9,
      HYDROGEN: 10
    },
    STEREO: {
      NONE: 0,
      UP: 1,
      EITHER: 4,
      DOWN: 6,
      CIS_TRANS: 3
    },
    TOPOLOGY: {
      EITHER: 0,
      RING: 1,
      CHAIN: 2
    },
    REACTING_CENTER: {
      NOT_CENTER: -1,
      UNMARKED: 0,
      CENTER: 1,
      UNCHANGED: 2,
      MADE_OR_BROKEN: 4,
      ORDER_CHANGED: 8,
      MADE_OR_BROKEN_AND_CHANGED: 12
    }
  };
  static attrlist = {
    type: Bond.PATTERN.TYPE.SINGLE,
    stereo: Bond.PATTERN.STEREO.NONE,
    topology: Bond.PATTERN.TOPOLOGY.EITHER,
    reactingCenterStatus: Bond.PATTERN.REACTING_CENTER.UNMARKED,
    cip: null,
    customQuery: null
  };
  begin;
  end;
  type;
  xxx;
  stereo;
  topology;
  reactingCenterStatus;
  customQuery;
  len;
  sb;
  sa;
  cip;
  hb1;
  hb2;
  angle;
  center;
  isPreview;
  beginSuperatomAttachmentPointNumber;
  endSuperatomAttachmentPointNumber;
  beginSgroup;
  endSgroup;
  constructor(attributes) {
    super(attributes.initiallySelected);
    this.begin = attributes.begin;
    this.end = attributes.end;
    this.type = attributes.type;
    this.xxx = attributes.xxx ?? '';
    this.stereo = Bond.PATTERN.STEREO.NONE;
    this.topology = Bond.PATTERN.TOPOLOGY.EITHER;
    this.customQuery = null;
    this.reactingCenterStatus = 0;
    this.cip = attributes.cip ?? null;
    this.len = 0;
    this.sb = 0;
    this.sa = 0;
    this.angle = 0;
    this.isPreview = false;
    this.beginSuperatomAttachmentPointNumber = attributes.beginSuperatomAttachmentPointNumber;
    this.endSuperatomAttachmentPointNumber = attributes.endSuperatomAttachmentPointNumber;
    if (attributes.stereo) this.stereo = attributes.stereo;
    if (attributes.topology) this.topology = attributes.topology;
    if (attributes.customQuery) {
      this.customQuery = attributes.customQuery;
      this.type = Bond.PATTERN.TYPE.ANY;
      this.reactingCenterStatus = null;
      this.topology = null;
    }
    if (attributes.reactingCenterStatus) {
      this.reactingCenterStatus = attributes.reactingCenterStatus;
    }
    this.center = new vec2.Vec2();
  }
  static getAttrHash(bond) {
    const attrs = {};
    for (const attr in Bond.attrlist) {
      const key = attr;
      if (bond[key] || key === 'stereo') {
        attrs[key] = bond[key];
      }
    }
    return attrs;
  }
  static getBondNeighbourIds(struct, bondId) {
    const bond = struct.bonds.get(bondId);
    if (!bond) return {
      beginBondIds: [],
      endBondIds: []
    };
    const {
      begin,
      end
    } = bond;
    const beginBondIds = atom.Atom.getConnectedBondIds(struct, begin).filter(id => id !== bondId);
    const endBondIds = atom.Atom.getConnectedBondIds(struct, end).filter(id => id !== bondId);
    return {
      beginBondIds,
      endBondIds
    };
  }
  static getFusingConditions(bond, bondBegin, bondEnd) {
    const {
      DOUBLE,
      SINGLE
    } = this.PATTERN.TYPE;
    const isFusingToDoubleBond = bondBegin.type === SINGLE && bond.type === DOUBLE && bondEnd.type === SINGLE;
    const isFusingToSingleBond = bondBegin.type === DOUBLE && bond.type === SINGLE && bondEnd.type === DOUBLE;
    const isFusingDoubleSingleSingle = bondBegin.type === DOUBLE && bond.type === SINGLE && bondEnd.type === SINGLE;
    const isFusingSingleSingleDouble = bondBegin.type === SINGLE && bond.type === SINGLE && bondEnd.type === DOUBLE;
    const isAllSingle = bondBegin.type === SINGLE && bond.type === SINGLE && bondEnd.type === SINGLE;
    return {
      isFusingToSingleBond,
      isFusingToDoubleBond,
      isFusingDoubleSingleSingle,
      isFusingSingleSingleDouble,
      isAllSingle
    };
  }
  static getBenzeneConnectingBondType(bond, bondBegin, bondEnd) {
    const {
      DOUBLE,
      SINGLE
    } = this.PATTERN.TYPE;
    const {
      isFusingToSingleBond,
      isFusingToDoubleBond
    } = Bond.getFusingConditions(bond, bondBegin, bondEnd);
    if (isFusingToDoubleBond) {
      return DOUBLE;
    } else if (isFusingToSingleBond) {
      return SINGLE;
    }
    return null;
  }
  static getCyclopentadieneFusingBondType(bond, bondBegin, bondEnd) {
    const {
      DOUBLE,
      SINGLE
    } = this.PATTERN.TYPE;
    const {
      isFusingToSingleBond,
      isFusingToDoubleBond,
      isFusingDoubleSingleSingle,
      isAllSingle
    } = Bond.getFusingConditions(bond, bondBegin, bondEnd);
    if (isFusingToDoubleBond) {
      return DOUBLE;
    } else if (isFusingToSingleBond || isAllSingle || isFusingDoubleSingleSingle) {
      return SINGLE;
    }
    return null;
  }
  static getCyclopentadieneDoubleBondIndexes(bond, bondBegin, bondEnd) {
    const {
      isFusingToSingleBond,
      isFusingToDoubleBond,
      isFusingDoubleSingleSingle
    } = Bond.getFusingConditions(bond, bondBegin, bondEnd);
    if (isFusingToSingleBond || isFusingToDoubleBond) {
      return [3];
    }
    if (isFusingDoubleSingleSingle) {
      return [2, 4];
    }
    return [1, 3];
  }
  static attrGetDefault(attr) {
    if (attr in Bond.attrlist) {
      return Bond.attrlist[attr];
    }
  }
  isQuery() {
    const TYPES = Bond.PATTERN.TYPE;
    const QUERY_BOND_TYPES = [TYPES.ANY, TYPES.SINGLE_OR_DOUBLE, TYPES.SINGLE_OR_AROMATIC, TYPES.DOUBLE_OR_AROMATIC, TYPES.AROMATIC];
    return this.customQuery !== null || QUERY_BOND_TYPES.includes(this.type) || TYPES.SINGLE === this.type && this.stereo === Bond.PATTERN.STEREO.EITHER;
  }
  hasRxnProps() {
    return !!this.reactingCenterStatus;
  }
  getCenter(struct) {
    const p1 = struct.atoms.get(this.begin).pp;
    const p2 = struct.atoms.get(this.end).pp;
    return vec2.Vec2.lc2(p1, 0.5, p2, 0.5);
  }
  getDir(struct) {
    const p1 = struct.atoms.get(this.begin)?.pp;
    const p2 = struct.atoms.get(this.end)?.pp;
    if (!p1 || !p2) return new vec2.Vec2();
    return p2.sub(p1).normalized();
  }
  clone(aidMap) {
    const cp = new Bond(this);
    if (aidMap) {
      const newBegin = aidMap.get(cp.begin);
      const newEnd = aidMap.get(cp.end);
      if (newBegin !== undefined) cp.begin = newBegin;
      if (newEnd !== undefined) cp.end = newEnd;
    }
    return cp;
  }
  getAttachedSGroups(struct) {
    const sGroupsWithBeginAtom = struct.atoms.get(this.begin)?.sgs ?? new pile.Pile();
    const sGroupsWithEndAtom = struct.atoms.get(this.end)?.sgs ?? new pile.Pile();
    return sGroupsWithBeginAtom?.intersection(sGroupsWithEndAtom);
  }
  isExternalBondBetweenMonomers(struct) {
    if (!struct.isBondFromMacromolecule(this)) {
      return false;
    }
    const sGroup1 = struct.getGroupFromAtomId(this.begin);
    const sGroup2 = struct.getGroupFromAtomId(this.end);
    if (!sGroup1 || !sGroup2) {
      return false;
    }
    return sGroup1 !== sGroup2;
  }
  static isBondToHiddenLeavingGroup(struct, bond, includeAtomsInCollapsedSgroups = false) {
    const beginSuperatomAttachmentPoint = atom.Atom.getSuperAtomAttachmentPointByLeavingGroup(struct, bond.begin);
    const endSuperatomAttachmentPoint = atom.Atom.getSuperAtomAttachmentPointByLeavingGroup(struct, bond.end);
    return beginSuperatomAttachmentPoint && atom.Atom.isHiddenLeavingGroupAtom(struct, bond.begin, false, includeAtomsInCollapsedSgroups) && bond.end === beginSuperatomAttachmentPoint.atomId || endSuperatomAttachmentPoint && atom.Atom.isHiddenLeavingGroupAtom(struct, bond.end, false, includeAtomsInCollapsedSgroups) && bond.begin === endSuperatomAttachmentPoint.atomId;
  }
  static isBondToExpandedMonomer(struct, bond) {
    return [...struct.sgroups.values()].some(sgroup => {
      return (sgroup.atoms.includes(bond.begin) && !sgroup.atoms.includes(bond.end) || sgroup.atoms.includes(bond.end) && !sgroup.atoms.includes(bond.begin)) && sgroup.isExpanded() && sgroup.isMonomer;
    });
  }
}

exports.Bond = Bond;
//# sourceMappingURL=bond.js.map
