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

var box2Abs = require('./box2Abs.js');
var pile = require('./pile.js');
var saltsAndSolventsProvider = require('../helpers/saltsAndSolventsProvider.js');
require('../constants/generics.js');
require('../helpers/attachmentPointCalculations.js');
var vec2 = require('./vec2.js');
var constants = require('../../application/editor/shared/constants.js');
require('../../utilities/runAsyncAction.js');
require('../../utilities/KetcherLogger.js');
require('../../utilities/keynorm.js');
require('react-device-detect');
require('../../utilities/clipboardUtils.js');
var assert = require('../../utilities/assert.js');
var _ = require('lodash');
var geometry = require('./geometry.js');

exports.SUPERATOM_CLASS = void 0;
(function (SUPERATOM_CLASS) {
  SUPERATOM_CLASS["SUGAR"] = "SUGAR";
  SUPERATOM_CLASS["BASE"] = "BASE";
  SUPERATOM_CLASS["PHOSPHATE"] = "PHOSPHATE";
})(exports.SUPERATOM_CLASS || (exports.SUPERATOM_CLASS = {}));
const SUPERATOM_CLASS_TEXT = {
  [exports.SUPERATOM_CLASS.BASE]: 'Base',
  [exports.SUPERATOM_CLASS.SUGAR]: 'Sugar',
  [exports.SUPERATOM_CLASS.PHOSPHATE]: 'Phosphate'
};
const isSuperatomClass = value => typeof value === 'string' && value in SUPERATOM_CLASS_TEXT;
class SGroupBracketParams {
  c;
  d;
  n;
  w;
  h;
  constructor(c, d, w, h) {
    this.c = c;
    this.d = d;
    this.n = d.rotateSC(1, 0);
    this.w = w;
    this.h = h;
  }
}
class SGroup {
  static TYPES = {
    SUP: 'SUP',
    MUL: 'MUL',
    SRU: 'SRU',
    MON: 'MON',
    MER: 'MER',
    COP: 'COP',
    CRO: 'CRO',
    MOD: 'MOD',
    GRA: 'GRA',
    COM: 'COM',
    MIX: 'MIX',
    FOR: 'FOR',
    DAT: 'DAT',
    ANY: 'ANY',
    GEN: 'GEN',
    queryComponent: 'queryComponent',
    nucleotideComponent: 'nucleotideComponent'
  };
  type;
  id;
  label;
  bracketBox;
  bracketDirection;
  areas;
  hover;
  hovering;
  selected;
  selectionPlate;
  atoms;
  atomSet;
  parentAtomSet;
  patoms;
  allAtoms;
  bonds;
  xBonds;
  neiAtoms;
  pp;
  data;
  dataArea;
  functionalGroup;
  attachmentPoints;
  constructor(type) {
    this.type = type;
    this.id = -1;
    this.label = -1;
    this.bracketBox = null;
    this.bracketDirection = new vec2.Vec2(1, 0);
    this.areas = [];
    this.hover = false;
    this.hovering = null;
    this.selected = false;
    this.selectionPlate = null;
    this.atoms = [];
    this.atomSet = new pile.Pile();
    this.parentAtomSet = new pile.Pile();
    this.patoms = [];
    this.allAtoms = false;
    this.bonds = [];
    this.xBonds = [];
    this.neiAtoms = [];
    this.attachmentPoints = [];
    this.pp = null;
    this.dataArea = null;
    this.data = {
      mul: 1,
      connectivity: 'ht',
      name: '',
      nucleotideComponent: '',
      subscript: '',
      expanded: false,
      attached: false,
      absolute: true,
      showUnits: false,
      nCharsToDisplay: -1,
      nCharnCharsToDisplay: -1,
      tagChar: '',
      daspPos: 1,
      fieldType: 'F',
      fieldName: '',
      fieldValue: '',
      units: '',
      query: '',
      queryOp: ''
    };
  }
  getAttr(attr) {
    return this.data[attr];
  }
  setFunctionalGroup(functionalGroup) {
    this.functionalGroup = functionalGroup;
  }
  getAttrs() {
    const attrs = {};
    Object.keys(this.data).forEach(attr => {
      attrs[attr] = this.data[attr];
    });
    return attrs;
  }
  setAttr(attr, value) {
    const oldValue = this.data[attr];
    this.data[attr] = value;
    return oldValue;
  }
  checkAttr(attr, value) {
    return this.data[attr] === value;
  }
  updateOffset(offset) {
    assert.assert(this.bracketBox, 'SGroup.updateOffset: bracketBox is required');
    this.pp = vec2.Vec2.sum(this.bracketBox.p1, offset);
  }
  isExpanded() {
    if (SGroup.isSuperAtom(this)) {
      return Boolean(this.data.expanded);
    } else {
      return true;
    }
  }
  isContracted() {
    return !this.isExpanded();
  }
  calculatePP(struct) {
    let topLeftPoint;
    const isAtomContext = this.data.context === constants.SgContexts.Atom;
    const isBondContent = this.data.context === constants.SgContexts.Bond;
    if (isAtomContext || isBondContent) {
      const contentBoxes = [];
      this.atoms.forEach(aid => {
        const atom = struct.atoms.get(aid);
        assert.assert(atom, `SGroup.calculatePP: atom ${aid} is not found`);
        const pos = new vec2.Vec2(atom.pp);
        const ext = new vec2.Vec2(0.05 * 3, 0.05 * 3);
        const bba = new box2Abs.Box2Abs(pos, pos).extend(ext, ext);
        contentBoxes.push(bba);
      });
      const contentBB = contentBoxes.reduce((contentBounds, bba) => {
        let bbb = null;
        [bba.p0.x, bba.p1.x].forEach(x => {
          [bba.p0.y, bba.p1.y].forEach(y => {
            const v = new vec2.Vec2(x, y);
            bbb = !bbb ? new box2Abs.Box2Abs(v, v) : bbb.include(v);
          });
        });
        assert.assert(bbb, 'SGroup.calculatePP: failed to build atom bounding box');
        return !contentBounds ? bbb : box2Abs.Box2Abs.union(contentBounds, bbb);
      }, null);
      assert.assert(contentBB, 'SGroup.calculatePP: content bounding box is required');
      topLeftPoint = isBondContent ? contentBB.centre() : contentBB.p0;
    } else {
      assert.assert(this.bracketBox, 'SGroup.calculatePP: bracketBox is required');
      topLeftPoint = this.bracketBox.p1.add(new vec2.Vec2(0.5, 0.5));
    }
    const sgroups = Array.from(struct.sgroups.values());
    for (const _ of sgroups) {
      if (!descriptorIntersects(sgroups, topLeftPoint)) break;
      topLeftPoint = topLeftPoint.add(new vec2.Vec2(0, 0.5));
    }
    if (this.data.fieldName === 'INDIGO_CIP_DESC') {
      if (this.atoms.length === 1) {
        const sAtom = this.atoms[0];
        const sAtomPP = struct.atoms.get(sAtom)?.pp;
        if (sAtomPP) {
          topLeftPoint = sAtomPP;
        }
      } else {
        topLeftPoint = SGroup.getMassCentre(struct, this.atoms);
      }
    }
    this.pp = topLeftPoint;
  }
  isGroupAttached(struct) {
    return this.getConnectionPointsCount(struct) >= 1;
  }
  addAttachmentPoint(attachmentPoint, validateUniqueness = true) {
    const isAttachmentPointAlreadyExist = this.attachmentPoints.some(({
      atomId,
      leaveAtomId,
      attachmentId,
      attachmentPointNumber
    }) => attachmentPoint.atomId === atomId && attachmentPoint.leaveAtomId === leaveAtomId && attachmentPoint.attachmentId === attachmentId && attachmentPoint.attachmentPointNumber === attachmentPointNumber);
    if (isAttachmentPointAlreadyExist && validateUniqueness) {
      throw new Error('The same attachment point cannot be added to an S-group more than once');
    }
    this.attachmentPoints.push(attachmentPoint);
  }
  addAttachmentPoints(attachmentPoints, validateUniqueness = true) {
    for (const attachmentPoint of attachmentPoints) {
      this.addAttachmentPoint(attachmentPoint, validateUniqueness);
    }
  }
  removeAttachmentPoint(attachmentPoint) {
    const index = this.attachmentPoints.indexOf(attachmentPoint);
    if (index !== -1) {
      this.attachmentPoints.splice(index, 1);
      return true;
    }
    return false;
  }
  getAttachmentPoints() {
    return this.attachmentPoints;
  }
  getConnectionPointsCount(struct) {
    const connectionAtoms = new Set();
    for (const atomId of this.atoms) {
      const neighbors = struct.atomGetNeighbors(atomId) ?? [];
      for (const {
        aid
      } of neighbors) {
        if (!this.atoms.includes(aid)) {
          connectionAtoms.add(atomId);
          break;
        }
      }
    }
    return connectionAtoms.size;
  }
  isNotContractible(struct) {
    return this.getConnectionPointsCount(struct) > 1;
  }
  getAttachmentAtomId() {
    return this.attachmentPoints[0]?.atomId;
  }
  getContractedPosition(struct) {
    let atomId = this.attachmentPoints[0]?.atomId;
    if (!struct.atoms.has(atomId)) {
      atomId = this.atoms[0];
    }
    const positions = geometry.getAtomPositions(this.atoms, struct.atoms);
    if (positions.length > 0) {
      return {
        atomId,
        position: geometry.geometricCenter(positions)
      };
    }
    const atom = struct.atoms.get(atomId);
    assert.assert(atom, `SGroup.getContractedPosition: atom ${atomId} is not found`);
    return {
      atomId,
      position: atom.pp
    };
  }
  cloneAttachmentPoints(atomIdMap) {
    return this.attachmentPoints.map(point => point.clone(atomIdMap));
  }
  get isSuperatomWithoutLabel() {
    return this.type === SGroup.TYPES.SUP && !this.data.name && !this.data.class;
  }
  get isMonomer() {
    return false;
  }
  get superatomLabel() {
    const name = this.data.name?.trim();
    if (name) {
      return name;
    }
    const superatomClass = this.data.class;
    if (isSuperatomClass(superatomClass)) {
      return SUPERATOM_CLASS_TEXT[superatomClass];
    }
    return '';
  }
  static getOffset(sgroup) {
    if (!sgroup?.pp || !sgroup.bracketBox) return null;
    return vec2.Vec2.diff(sgroup.pp, sgroup.bracketBox.p1);
  }
  static isSaltOrSolvent(moleculeName) {
    const saltsAndSolventsProvider$1 = saltsAndSolventsProvider.SaltsAndSolventsProvider.getInstance();
    const saltsAndSolvents = saltsAndSolventsProvider$1.getSaltsAndSolventsList();
    return saltsAndSolvents.some(({
      name,
      abbreviation
    }) => name === moleculeName || moleculeName === abbreviation);
  }
  static isAtomInSaltOrSolvent(atomId, sgroupsOnCanvas) {
    const onlySaltsOrSolvents = sgroupsOnCanvas.filter(sgroup => this.isSaltOrSolvent(sgroup.data.name));
    return onlySaltsOrSolvents.some(({
      atoms
    }) => atoms.some(atomIdInSaltOrSolvent => atomIdInSaltOrSolvent === atomId));
  }
  static isBondInSaltOrSolvent(bondId, sgroupsOnCanvas) {
    const onlySaltsOrSolvents = sgroupsOnCanvas.filter(sgroup => this.isSaltOrSolvent(sgroup.data.name));
    return onlySaltsOrSolvents.some(({
      bonds
    }) => (bonds ?? []).some(bondIdInSaltOrSolvent => bondIdInSaltOrSolvent === bondId));
  }
  static filterAtoms(atoms, map) {
    const newAtoms = [];
    if (!atoms) {
      return newAtoms;
    }
    for (const aid of atoms) {
      if (typeof map[aid] !== 'number') newAtoms.push(aid);else if (map[aid] >= 0) newAtoms.push(map[aid]);else newAtoms.push(-1);
    }
    return newAtoms;
  }
  static removeNegative(atoms) {
    const newAtoms = [];
    for (const atom of atoms) {
      if (atom >= 0) newAtoms.push(atom);
    }
    return newAtoms;
  }
  static filter(_mol, sg, atomMap) {
    sg.atoms = SGroup.removeNegative(SGroup.filterAtoms(sg.atoms, atomMap));
  }
  static clone(sgroup, aidMap) {
    const cp = new SGroup(sgroup.type);
    Object.keys(sgroup.data).forEach(field => {
      cp.data[field] = sgroup.data[field];
    });
    cp.atoms = sgroup.atoms.map(elem => {
      const remappedAtomId = aidMap.get(elem);
      assert.assert(remappedAtomId !== undefined, `SGroup.clone: missing remapped atom id for ${elem}`);
      return remappedAtomId;
    });
    cp.pp = sgroup.pp;
    cp.bracketBox = sgroup.bracketBox;
    cp.patoms = null;
    cp.allAtoms = sgroup.allAtoms;
    cp.data.expanded = sgroup.data.expanded;
    cp.addAttachmentPoints(sgroup.cloneAttachmentPoints(aidMap));
    return cp;
  }
  static addAtom(sgroup, aid, struct) {
    sgroup.atoms.push(aid);
    if (sgroup.isNotContractible(struct)) {
      sgroup.setAttr('expanded', true);
    }
  }
  static removeAtom(sgroup, aid) {
    if (!sgroup) {
      return;
    }
    const index = sgroup.atoms.indexOf(aid);
    if (index !== -1) {
      sgroup.atoms.splice(index, 1);
    }
  }
  static getCrossBonds(mol, parentAtomSet) {
    const crossBonds = {};
    mol.bonds.forEach((bond, bid) => {
      if (parentAtomSet.has(bond.begin) && !parentAtomSet.has(bond.end)) {
        if (!crossBonds[bond.begin]) {
          crossBonds[bond.begin] = [];
        }
        crossBonds[bond.begin].push(bid);
      } else if (parentAtomSet.has(bond.end) && !parentAtomSet.has(bond.begin)) {
        if (!crossBonds[bond.end]) {
          crossBonds[bond.end] = [];
        }
        crossBonds[bond.end].push(bid);
      }
    });
    return crossBonds;
  }
  static bracketPos(sGroup, mol, remol, render) {
    const BORDER_EXT = new vec2.Vec2(0.05 * 3, 0.05 * 3);
    const PADDING_VECTOR = !SGroup.isCOPGroup(sGroup) ? new vec2.Vec2(0.2, 0.4) : new vec2.Vec2(1.2, 1.2);
    const atoms = sGroup.atoms;
    let braketBox = null;
    const contentBoxes = [];
    const getAtom = aid => {
      if (remol && render) {
        return remol.atoms.get(aid);
      }
      return mol.atoms.get(aid);
    };
    sGroup.bracketDirection = new vec2.Vec2(1, 0);
    atoms.forEach(aid => {
      const atom = getAtom(aid);
      if (!atom) return;
      let structBoundingBox = null;
      if ('getVBoxObj' in atom && atom.getVBoxObj && render) {
        structBoundingBox = atom.getVBoxObj(render);
      } else if (atom.pp) {
        const position = new vec2.Vec2(atom.pp);
        structBoundingBox = new box2Abs.Box2Abs(position, position);
      }
      if (!structBoundingBox) return;
      contentBoxes.push(structBoundingBox.extend(BORDER_EXT, BORDER_EXT));
    });
    contentBoxes.forEach(bba => {
      braketBox = !braketBox ? bba : box2Abs.Box2Abs.union(braketBox, bba);
    });
    const currentRender = render ?? window.ketcher?.editor?.render;
    assert.assert(currentRender, 'SGroup.bracketPos: render instance is required');
    let attachmentPointsVBox = currentRender?.ctab.getRGroupAttachmentPointsVBoxByAtomIds(atoms) ?? null;
    attachmentPointsVBox = attachmentPointsVBox ? attachmentPointsVBox.extend(BORDER_EXT, BORDER_EXT) : attachmentPointsVBox;
    braketBox = attachmentPointsVBox && braketBox ? box2Abs.Box2Abs.union(braketBox, attachmentPointsVBox) : braketBox;
    if (braketBox) braketBox = braketBox.extend(PADDING_VECTOR, PADDING_VECTOR);
    sGroup.bracketBox = braketBox;
  }
  static getBracketParameters(mol, crossBondsPerAtom, atomSet, bb, d, n) {
    const brackets = [];
    const crossBondsPerAtomValues = Object.values(crossBondsPerAtom);
    const crossBonds = crossBondsPerAtomValues.flat();
    if (crossBonds.length < 2) {
      (function () {
        d = d || new vec2.Vec2(1, 0);
        n = n || d.rotateSC(1, 0);
        const bracketWidth = Math.min(0.25, bb.sz().x * 0.3);
        const cl = vec2.Vec2.lc2(d, bb.p0.x, n, 0.5 * (bb.p0.y + bb.p1.y));
        const cr = vec2.Vec2.lc2(d, bb.p1.x, n, 0.5 * (bb.p0.y + bb.p1.y));
        const bracketHeight = bb.sz().y;
        brackets.push(new SGroupBracketParams(cl, d.negated(), bracketWidth, bracketHeight), new SGroupBracketParams(cr, d, bracketWidth, bracketHeight));
      })();
    } else if (crossBonds.length === 2 && crossBondsPerAtomValues.length === 2) {
      (function () {
        const b1 = mol.bonds.get(crossBonds[0]);
        const b2 = mol.bonds.get(crossBonds[1]);
        assert.assert(b1, `SGroup.getBracketParameters: first cross-bond ${crossBonds[0]} is not found`);
        assert.assert(b2, `SGroup.getBracketParameters: second cross-bond ${crossBonds[1]} is not found`);
        const cl0 = b1.getCenter(mol);
        const cr0 = b2.getCenter(mol);
        const dr = vec2.Vec2.diff(cr0, cl0).normalized();
        const dl = dr.negated();
        const bracketWidth = 0.25;
        const bracketHeight = 1.5;
        brackets.push(new SGroupBracketParams(cl0.addScaled(dl, 0), dl, bracketWidth, bracketHeight), new SGroupBracketParams(cr0.addScaled(dr, 0), dr, bracketWidth, bracketHeight));
      })();
    } else {
      (function () {
        for (const crossBondId of crossBonds) {
          const b = mol.bonds.get(crossBondId);
          assert.assert(b, `SGroup.getBracketParameters: cross-bond ${crossBondId} is not found`);
          const c = b.getCenter(mol);
          const d = atomSet.has(b.begin) ? b.getDir(mol) : b.getDir(mol).negated();
          brackets.push(new SGroupBracketParams(c, d, 0.2, 1));
        }
      })();
    }
    return brackets;
  }
  static getObjBBox(atoms, mol, useCollapsedSgroupsPosition = false) {
    const a0 = mol.atoms.get(atoms[0])?.pp;
    assert.assert(a0, `SGroup.getObjBBox: atom ${atoms[0]} position is not found`);
    let bb = new box2Abs.Box2Abs(a0, a0);
    for (const aid of atoms.slice(1)) {
      const atom = mol.atoms.get(aid);
      assert.assert(atom, `SGroup.getObjBBox: atom ${aid} is not found`);
      const sgroupId = atom.sgs.values().next().value;
      const sgroup = _.isNumber(sgroupId) ? mol.sgroups.get(sgroupId) : undefined;
      const p = useCollapsedSgroupsPosition && sgroup && !sgroup.isExpanded() ? sgroup.getContractedPosition(mol).position : atom.pp;
      bb = bb.include(p);
    }
    return bb;
  }
  static getAtoms(mol, sg) {
    if (sg && !sg.allAtoms) {
      return sg.atoms;
    }
    const atoms = [];
    mol.atoms.forEach((_atom, aid) => {
      atoms.push(aid);
    });
    return atoms;
  }
  static getBonds(mol, sg) {
    const atoms = SGroup.getAtoms(mol, sg);
    const bonds = [];
    mol.bonds.forEach((bond, bid) => {
      if (atoms.indexOf(bond.begin) >= 0 && atoms.indexOf(bond.end) >= 0) {
        bonds.push(bid);
      }
    });
    return bonds;
  }
  static prepareMulForSaving(sgroup, mol) {
    sgroup.atoms.sort((a, b) => a - b);
    sgroup.atomSet = new pile.Pile(sgroup.atoms);
    sgroup.parentAtomSet = new pile.Pile(sgroup.atomSet);
    const inBonds = [];
    const xBonds = [];
    mol.bonds.forEach((bond, bid) => {
      if (sgroup.parentAtomSet.has(bond.begin) && sgroup.parentAtomSet.has(bond.end)) {
        inBonds.push(bid);
      } else if (sgroup.parentAtomSet.has(bond.begin) || sgroup.parentAtomSet.has(bond.end)) {
        xBonds.push(bid);
      }
    });
    if (xBonds.length !== 0 && xBonds.length !== 2) {
      throw new Error('Unsupported cross-bonds number');
    }
    let xAtom1 = -1;
    let xAtom2 = -1;
    let crossBond = null;
    if (xBonds.length === 2) {
      const bond1 = mol.bonds.get(xBonds[0]);
      assert.assert(bond1, `SGroup.prepareMulForSaving: first cross-bond ${xBonds[0]} is not found`);
      xAtom1 = sgroup.parentAtomSet.has(bond1.begin) ? bond1.begin : bond1.end;
      const bond2 = mol.bonds.get(xBonds[1]);
      assert.assert(bond2, `SGroup.prepareMulForSaving: second cross-bond ${xBonds[1]} is not found`);
      xAtom2 = sgroup.parentAtomSet.has(bond2.begin) ? bond2.begin : bond2.end;
      crossBond = bond2;
    }
    let tailAtom = xAtom2;
    const newAtoms = [];
    for (let j = 0; j < sgroup.data.mul - 1; j++) {
      const amap = {};
      sgroup.atoms.forEach(aid => {
        const atom = mol.atoms.get(aid);
        assert.assert(atom, `SGroup.prepareMulForSaving: atom ${aid} is not found`);
        const aid2 = mol.atoms.add(atom.clone());
        newAtoms.push(aid2);
        sgroup.atomSet.add(aid2);
        amap[aid] = aid2;
      });
      inBonds.forEach(bid => {
        const bond = mol.bonds.get(bid);
        assert.assert(bond, `SGroup.prepareMulForSaving: bond ${bid} is not found`);
        const newBond = bond.clone();
        newBond.begin = amap[newBond.begin];
        newBond.end = amap[newBond.end];
        mol.bonds.add(newBond);
      });
      if (crossBond !== null) {
        const newCrossBond = crossBond.clone();
        newCrossBond.begin = tailAtom;
        newCrossBond.end = amap[xAtom1];
        mol.bonds.add(newCrossBond);
        tailAtom = amap[xAtom2];
      }
    }
    if (tailAtom >= 0) {
      const xBond2 = mol.bonds.get(xBonds[1]);
      assert.assert(xBond2, `SGroup.prepareMulForSaving: cross-bond ${xBonds[1]} is not found`);
      if (xBond2.begin === xAtom2) xBond2.begin = tailAtom;else xBond2.end = tailAtom;
    }
    sgroup.bonds = xBonds;
    newAtoms.forEach(aid => {
      mol.sGroupForest.getPathToRoot(sgroup.id).reverse().forEach(sgid => {
        mol.atomAddToSGroup(sgid, aid);
      });
    });
  }
  static getMassCentre(mol, atoms) {
    let c = new vec2.Vec2();
    for (const atomId of atoms) {
      const atom = mol.atoms.get(atomId);
      assert.assert(atom, `SGroup.getMassCentre: atom ${atomId} is not found`);
      c = c.addScaled(atom.pp, 1 / atoms.length);
    }
    return c;
  }
  static isAtomInContractedSGroup = (atom, sGroups) => {
    const contractedSGroup = [];
    sGroups.forEach(sGroupOrReSGroup => {
      const sGroup = 'item' in sGroupOrReSGroup ? sGroupOrReSGroup.item : sGroupOrReSGroup;
      if (sGroup.isContracted()) {
        contractedSGroup.push(sGroup.id);
      }
    });
    return contractedSGroup.some(sg => atom.sgs.has(sg));
  };
  static isBondInContractedSGroup(bond, sGroups) {
    return [...sGroups.values()].some(sGroupOrReSGroup => {
      const sGroup = 'item' in sGroupOrReSGroup ? sGroupOrReSGroup.item : sGroupOrReSGroup;
      const atomsInSGroup = sGroup?.atoms ?? [];
      return sGroup?.isContracted() && atomsInSGroup.includes(bond?.begin) && atomsInSGroup.includes(bond?.end);
    });
  }
  static isSuperAtom(sGroup) {
    if (!sGroup) {
      return false;
    }
    return sGroup?.type === SGroup.TYPES.SUP;
  }
  static isDataSGroup(sGroup) {
    return sGroup.type === SGroup.TYPES.DAT;
  }
  static isQuerySGroup(sGroup) {
    return sGroup.type === SGroup.TYPES.queryComponent;
  }
  static isSRUSGroup(sGroup) {
    return sGroup.type === SGroup.TYPES.SRU;
  }
  static isMulSGroup(sGroup) {
    return sGroup.type === SGroup.TYPES.MUL;
  }
  static isCOPGroup(sGroup) {
    return sGroup.type === SGroup.TYPES.COP;
  }
}
function descriptorIntersects(sgroups, topLeftPoint) {
  return sgroups.some(sg => {
    if (!sg.pp) return false;
    const sgBottomRightPoint = sg.pp.add(new vec2.Vec2(0.5, 0.5));
    const bottomRightPoint = topLeftPoint.add(new vec2.Vec2(0.5, 0.5));
    return box2Abs.Box2Abs.segmentIntersection(sg.pp, sgBottomRightPoint, topLeftPoint, bottomRightPoint);
  });
}

exports.SGroup = SGroup;
exports.SGroupBracketParams = SGroupBracketParams;
exports.SUPERATOM_CLASS_TEXT = SUPERATOM_CLASS_TEXT;
//# sourceMappingURL=sgroup.js.map
