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

require('../../utilities/runAsyncAction.js');
require('../../utilities/KetcherLogger.js');
require('../../utilities/keynorm.js');
require('react-device-detect');
require('../../utilities/clipboardUtils.js');
var assert = require('../../utilities/assert.js');
var atom = require('./atom.js');
var bond = require('./bond.js');
var box2Abs = require('./box2Abs.js');
var elements = require('../constants/elements.js');
require('../constants/element.types.js');
require('../constants/generics.js');
require('../constants/chains.js');
require('../constants/monomers.js');
var fragment = require('./fragment.js');
var functionalGroup = require('./functionalGroup.js');
var halfBond = require('./halfBond.js');
var loop = require('./loop.js');
var pile = require('./pile.js');
var pool = require('./pool.js');
var sgroup = require('./sgroup.js');
var sgroupForest = require('./sgroupForest.js');
var vec2 = require('./vec2.js');
var monomerMicromolecule = require('./monomerMicromolecule.js');
var _ = require('lodash');
var helpers = require('../../application/editor/actions/helpers.js');
var utils = require('../../application/editor/shared/utils.js');
var getAttachmentPointStereoBond = require('../helpers/getAttachmentPointStereoBond.js');

function arrayAddIfMissing(array, item) {
  for (const arrayItem of array) {
    if (arrayItem === item) return false;
  }
  array.push(item);
  return true;
}
class Struct {
  atoms;
  bonds;
  sgroups;
  halfBonds;
  loops;
  isReaction;
  rxnArrows;
  rxnPluses;
  frags;
  rgroups;
  rgroupAttachmentPoints;
  name;
  abbreviation;
  sGroupForest;
  simpleObjects;
  texts;
  functionalGroups;
  highlights;
  images = new pool.Pool();
  multitailArrows = new pool.Pool();
  static MIN_RESCALE = 0.01;
  static MAX_RESCALE = 100;
  nextArrowId = 0;
  constructor() {
    this.atoms = new pool.Pool();
    this.bonds = new pool.Pool();
    this.sgroups = new pool.Pool();
    this.halfBonds = new pool.Pool();
    this.loops = new pool.Pool();
    this.isReaction = false;
    this.rxnArrows = new pool.Pool();
    this.rxnPluses = new pool.Pool();
    this.frags = new pool.Pool();
    this.rgroups = new pool.Pool();
    this.rgroupAttachmentPoints = new pool.Pool();
    this.name = '';
    this.abbreviation = '';
    this.sGroupForest = new sgroupForest.SGroupForest();
    this.simpleObjects = new pool.Pool();
    this.texts = new pool.Pool();
    this.functionalGroups = new pool.Pool();
    this.highlights = new pool.Pool();
  }
  syncNextArrowId(arrowId) {
    this.nextArrowId = Math.max(this.nextArrowId, arrowId + 1);
  }
  ensureArrowId(arrow) {
    const arrowId = arrow.arrowId ?? this.nextArrowId;
    arrow.arrowId = arrowId;
    this.syncNextArrowId(arrowId);
    return arrow;
  }
  addRxnArrow(item) {
    this.ensureArrowId(item);
    return this.rxnArrows.add(item);
  }
  setRxnArrow(id, item) {
    this.ensureArrowId(item);
    this.rxnArrows.set(id, item);
  }
  addMultitailArrow(item) {
    this.ensureArrowId(item);
    return this.multitailArrows.add(item);
  }
  setMultitailArrow(id, item) {
    this.ensureArrowId(item);
    this.multitailArrows.set(id, item);
  }
  hasRxnProps() {
    return !!(this.atoms.find((_aid, atom) => atom.hasRxnProps()) ?? this.bonds.find((_bid, bond) => bond.hasRxnProps()));
  }
  hasRxnArrow() {
    return this.rxnArrows.size >= 1;
  }
  hasMultitailArrow() {
    return this.multitailArrows.size >= 1;
  }
  hasRxnPluses() {
    return this.rxnPluses.size > 0;
  }
  isRxn() {
    return this.hasRxnArrow() || this.hasRxnPluses();
  }
  isBlank() {
    return this.atoms.size === 0 && this.rxnArrows.size === 0 && this.rxnPluses.size === 0 && this.simpleObjects.size === 0 && this.texts.size === 0 && this.images.size === 0 && this.multitailArrows.size === 0;
  }
  isSingleGroup() {
    if (!this.sgroups.size || this.sgroups.size > 1) return false;
    const sgroup = this.sgroups.values().next().value;
    return sgroup !== undefined && this.atoms.size === sgroup.atoms.length;
  }
  clone(atomSet, bondSet, dropRxnSymbols, aidMap, simpleObjectsSet, textsSet, rgroupAttachmentPointSet, imagesSet, multitailArrowsSet, bidMap, needCloneAttachmentPoints = false) {
    const cloneStruct = this.mergeInto(new Struct(), atomSet, bondSet, dropRxnSymbols, false, aidMap, simpleObjectsSet, textsSet, rgroupAttachmentPointSet, imagesSet, multitailArrowsSet, bidMap, needCloneAttachmentPoints);
    cloneStruct.findConnectedComponents();
    cloneStruct.setImplicitHydrogen(undefined, true);
    cloneStruct.setStereoLabelsToAtoms();
    cloneStruct.markFragments();
    return cloneStruct;
  }
  getScaffold() {
    const atomSet = new pile.Pile();
    this.atoms.forEach((_atom, aid) => {
      atomSet.add(aid);
    });
    this.rgroups.forEach(rg => {
      rg.frags.forEach((_fnum, fid) => {
        this.atoms.forEach((atom, aid) => {
          if (atom.fragment === fid) atomSet.delete(aid);
        });
      });
    });
    return this.clone(atomSet);
  }
  getFragmentIds(_fid) {
    const atomSet = new pile.Pile();
    const fid = Array.isArray(_fid) ? _fid : [_fid];
    this.atoms.forEach((atom, aid) => {
      if (fid.includes(atom.fragment)) atomSet.add(aid);
    });
    return atomSet;
  }
  getFragment(fid, aidMap) {
    return this.clone(this.getFragmentIds(fid), null, true, aidMap);
  }
  getFragmentOnly(fid, aidMap) {
    const atomSet = this.getFragmentIds(fid);
    const rgroupAttachmentPointSet = new pile.Pile();
    this.rgroupAttachmentPoints.forEach((point, id) => {
      if (atomSet.has(point.atomId)) {
        rgroupAttachmentPointSet.add(id);
      }
    });
    return this.clone(atomSet, null, true, aidMap, new pile.Pile(), new pile.Pile(), rgroupAttachmentPointSet, new pile.Pile(), new pile.Pile());
  }
  mergeInto(cp, atomSet, bondSet, dropRxnSymbols, keepAllRGroups, aidMap, simpleObjectsSet, textsSet, rgroupAttachmentPointSet, imagesSet, multitailArrowsSet, bidMapEntity, needCloneAttachmentPoints = false) {
    const atoms = atomSet ?? new pile.Pile(this.atoms.keys());
    let bonds = bondSet ?? new pile.Pile(this.bonds.keys());
    const simpleObjects = simpleObjectsSet ?? new pile.Pile(this.simpleObjects.keys());
    const texts = textsSet ?? new pile.Pile(this.texts.keys());
    const images = imagesSet ?? new pile.Pile(this.images.keys());
    const multitailArrows = multitailArrowsSet ?? new pile.Pile(this.multitailArrows.keys());
    const rgroupAttachmentPoints = rgroupAttachmentPointSet ?? new pile.Pile(this.rgroupAttachmentPoints.keys());
    const aids = aidMap ?? new Map();
    const bidMap = bidMapEntity ?? new Map();
    bonds = bonds.filter(bid => {
      const bond = this.bonds.get(bid);
      assert.assert(bond, `Bond ${bid} not found`);
      return atoms.has(bond.begin) && atoms.has(bond.end);
    });
    const fidMask = new pile.Pile();
    this.atoms.forEach((atom, aid) => {
      if (atoms.has(aid)) fidMask.add(atom.fragment);
    });
    const fidMap = new Map();
    this.frags.forEach((_frag, fid) => {
      if (fidMask.has(fid)) fidMap.set(fid, cp.frags.add(null));
    });
    const rgroupsIds = [];
    this.rgroups.forEach((rgroup, rgid) => {
      let keepGroup = keepAllRGroups;
      if (!keepGroup) {
        rgroup.frags.forEach((_fnum, fid) => {
          rgroupsIds.push(fid);
          if (fidMask.has(fid)) keepGroup = true;
        });
        if (!keepGroup) return;
      }
      const rg = cp.rgroups.get(rgid);
      if (rg) {
        rgroup.frags.forEach((_fnum, fid) => {
          rgroupsIds.push(fid);
          if (fidMask.has(fid)) rg.frags.add(fidMap.get(fid));
        });
      } else {
        cp.rgroups.set(rgid, rgroup.clone(fidMap));
      }
    });
    this.atoms.forEach((atom, aid) => {
      if (atoms.has(aid) && rgroupsIds.indexOf(atom.fragment) === -1) {
        aids.set(aid, cp.atoms.add(atom.clone(fidMap)));
      }
    });
    this.atoms.forEach((atom, aid) => {
      if (atoms.has(aid) && rgroupsIds.indexOf(atom.fragment) !== -1) {
        aids.set(aid, cp.atoms.add(atom.clone(fidMap)));
      }
    });
    fidMap.forEach((newfid, oldfid) => {
      const fragment$1 = this.frags.get(oldfid);
      if (fragment$1 && fragment$1 instanceof fragment.Fragment) {
        cp.frags.set(newfid, fragment$1.clone(aids));
      }
    });
    this.bonds.forEach((bond, bid) => {
      if (bonds.has(bid)) bidMap.set(bid, cp.bonds.add(bond.clone(aids)));
    });
    const sgroupIdMap = {};
    this.sgroups.forEach((sg, sgroupId) => {
      if (sg.atoms.some(aid => !atoms.has(aid))) return;
      const oldSgroup = sg;
      sg = oldSgroup instanceof monomerMicromolecule.MonomerMicromolecule ? monomerMicromolecule.MonomerMicromolecule.clone(oldSgroup, aids, needCloneAttachmentPoints) : sgroup.SGroup.clone(sg, aids);
      const id = cp.sgroups.add(sg);
      sg.id = id;
      sgroupIdMap[sgroupId] = id;
      sg.atoms.forEach(aid => {
        const atom = cp.atoms.get(aid);
        if (atom) {
          atom.sgs.add(id);
        }
      });
      if (sg.type === 'DAT') cp.sGroupForest.insert(sg, -1, []);else cp.sGroupForest.insert(sg);
    });
    this.functionalGroups.forEach(fg => {
      if (fg.relatedSGroup.atoms.some(aid => !atoms.has(aid))) return;
      const sgroup = cp.sgroups.get(sgroupIdMap[fg.relatedSGroupId]);
      fg = sgroup ? new functionalGroup.FunctionalGroup(sgroup) : functionalGroup.FunctionalGroup.clone(fg);
      cp.functionalGroups.add(fg);
    });
    simpleObjects.forEach(soid => {
      const simpleObject = this.simpleObjects.get(soid);
      assert.assert(simpleObject, `SimpleObject ${soid} not found`);
      cp.simpleObjects.add(simpleObject.clone());
    });
    texts.forEach(id => {
      const text = this.texts.get(id);
      assert.assert(text, `Text ${id} not found`);
      cp.texts.add(text.clone());
    });
    images.forEach(id => {
      const image = this.images.get(id);
      assert.assert(image, `Image ${id} not found`);
      cp.images.add(image.clone());
    });
    multitailArrows.forEach(id => {
      const multitailArrow = this.multitailArrows.get(id);
      assert.assert(multitailArrow, `MultitailArrow ${id} not found`);
      cp.addMultitailArrow(multitailArrow.clone());
    });
    rgroupAttachmentPoints.forEach(id => {
      const rgroupAttachmentPoint = this.rgroupAttachmentPoints.get(id);
      assert.assert(rgroupAttachmentPoint, `RgroupAttachmentPoint ${id} not found`);
      cp.rgroupAttachmentPoints.add(rgroupAttachmentPoint.clone(aids));
    });
    if (!dropRxnSymbols) {
      cp.isReaction = this.isReaction;
      this.rxnArrows.forEach(item => {
        cp.addRxnArrow(item.clone());
      });
      this.rxnPluses.forEach(item => {
        cp.rxnPluses.add(item.clone());
      });
    }
    cp.name = this.name;
    return cp;
  }
  prepareLoopStructure() {
    this.initHalfBonds();
    this.initNeighbors();
    this.updateHalfBonds(Array.from(this.atoms.keys()));
    this.sortNeighbors(Array.from(this.atoms.keys()));
    this.findLoops();
  }
  atomAddToSGroup(sgid, aid) {
    const sgroup$1 = this.sgroups.get(sgid);
    assert.assert(sgroup$1, `SGroup ${sgid} not found`);
    sgroup.SGroup.addAtom(sgroup$1, aid, this);
    const atom = this.atoms.get(aid);
    assert.assert(atom, `Atom ${aid} not found`);
    atom.sgs.add(sgid);
  }
  calcConn(atom, includeAtomsInCollapsedSgroups = false) {
    let conn = 0;
    for (const neighborId of atom.neighbors) {
      const hb = this.halfBonds.get(neighborId);
      assert.assert(hb, `HalfBond ${neighborId} not found`);
      const bond$1 = this.bonds.get(hb.bid);
      assert.assert(bond$1, `Bond ${hb.bid} not found`);
      if (bond.Bond.isBondToHiddenLeavingGroup(this, bond$1, includeAtomsInCollapsedSgroups)) {
        continue;
      }
      switch (bond$1.type) {
        case bond.Bond.PATTERN.TYPE.SINGLE:
          conn += 1;
          break;
        case bond.Bond.PATTERN.TYPE.DOUBLE:
          conn += 2;
          break;
        case bond.Bond.PATTERN.TYPE.TRIPLE:
          conn += 3;
          break;
        case bond.Bond.PATTERN.TYPE.DATIVE:
        case bond.Bond.PATTERN.TYPE.HYDROGEN:
          break;
        case bond.Bond.PATTERN.TYPE.AROMATIC:
          if (atom.neighbors.length === 1) return [-1, true];
          return [atom.neighbors.length, true];
        default:
          return [-1, false];
      }
    }
    return [conn, false];
  }
  findBondId(begin, end) {
    return this.bonds.find((_bid, bond) => bond.begin === begin && bond.end === end || bond.begin === end && bond.end === begin);
  }
  initNeighbors() {
    this.atoms.forEach(atom => {
      atom.neighbors = [];
    });
    this.bonds.forEach(bond => {
      const a1 = this.atoms.get(bond.begin);
      const a2 = this.atoms.get(bond.end);
      assert.assert(a1, `Atom ${bond.begin} not found`);
      assert.assert(a2, `Atom ${bond.end} not found`);
      assert.assert(bond.hb1 !== null && bond.hb1 !== undefined, 'bond.hb1 not initialized');
      assert.assert(bond.hb2 !== null && bond.hb2 !== undefined, 'bond.hb2 not initialized');
      a1.neighbors.push(bond.hb1);
      a2.neighbors.push(bond.hb2);
    });
  }
  bondInitHalfBonds(bid, bond) {
    bond = bond ?? this.bonds.get(bid);
    assert.assert(bond, `Bond ${bid} not found`);
    bond.hb1 = 2 * bid;
    bond.hb2 = 2 * bid + 1;
    this.halfBonds.set(bond.hb1, new halfBond.HalfBond(bond.begin, bond.end, bid));
    this.halfBonds.set(bond.hb2, new halfBond.HalfBond(bond.end, bond.begin, bid));
    const hb1 = this.halfBonds.get(bond.hb1);
    const hb2 = this.halfBonds.get(bond.hb2);
    assert.assert(hb1, `HalfBond ${bond.hb1} not found after initialization`);
    assert.assert(hb2, `HalfBond ${bond.hb2} not found after initialization`);
    hb1.contra = bond.hb2;
    hb2.contra = bond.hb1;
  }
  halfBondUpdate(halfBondId) {
    const halfBond = this.halfBonds.get(halfBondId);
    assert.assert(halfBond, `HalfBond ${halfBondId} not found`);
    const sgroup1 = this.getGroupFromAtomId(halfBond.begin);
    const sgroup2 = this.getGroupFromAtomId(halfBond.end);
    const atomBegin = this.atoms.get(halfBond.begin);
    const atomEnd = this.atoms.get(halfBond.end);
    assert.assert(atomBegin, `Atom ${halfBond.begin} not found`);
    assert.assert(atomEnd, `Atom ${halfBond.end} not found`);
    let startCoords;
    let endCoords;
    if (sgroup1 instanceof monomerMicromolecule.MonomerMicromolecule && sgroup1 !== sgroup2) {
      startCoords = sgroup1.isContracted() ? sgroup1.pp : atomBegin.pp;
    } else if (sgroup1 && sgroup1 !== sgroup2 && sgroup1.isContracted()) {
      startCoords = sgroup1.getContractedPosition(this).position ?? atomBegin.pp;
    } else {
      startCoords = atomBegin.pp;
    }
    if (sgroup2 instanceof monomerMicromolecule.MonomerMicromolecule && sgroup1 !== sgroup2) {
      endCoords = sgroup2.isContracted() ? sgroup2.pp : atomEnd.pp;
    } else if (sgroup2 && sgroup2 !== sgroup1 && sgroup2.isContracted()) {
      endCoords = sgroup2.getContractedPosition(this).position ?? atomEnd.pp;
    } else {
      endCoords = atomEnd.pp;
    }
    const coordsDifference = vec2.Vec2.diff(endCoords, startCoords).normalized();
    halfBond.dir = vec2.Vec2.dist(endCoords, startCoords) > 1e-4 ? coordsDifference : new vec2.Vec2(1, 0);
    halfBond.norm = halfBond.dir.turnLeft();
    halfBond.ang = halfBond.dir.oxAngle();
    if (halfBond.loop < 0) halfBond.loop = -1;
  }
  initHalfBonds() {
    this.halfBonds.clear();
    this.bonds.forEach((bond, bid) => {
      this.bondInitHalfBonds(bid, bond);
    });
  }
  setHbNext(hbid, next) {
    const hb = this.halfBonds.get(hbid);
    assert.assert(hb, `HalfBond ${hbid} not found`);
    const contra = this.halfBonds.get(hb.contra);
    assert.assert(contra, `Contra half-bond ${hb.contra} not found`);
    contra.next = next;
  }
  halfBondSetAngle(hbid, left) {
    const hb = this.halfBonds.get(hbid);
    const hbl = this.halfBonds.get(left);
    assert.assert(hb, `HalfBond ${hbid} not found`);
    assert.assert(hbl, `HalfBond ${left} not found`);
    hbl.rightCos = vec2.Vec2.dot(hbl.dir, hb.dir);
    hb.leftCos = vec2.Vec2.dot(hbl.dir, hb.dir);
    hbl.rightSin = vec2.Vec2.cross(hbl.dir, hb.dir);
    hb.leftSin = vec2.Vec2.cross(hbl.dir, hb.dir);
    hb.leftNeighbor = left;
    hbl.rightNeighbor = hbid;
  }
  atomAddNeighbor(hbid) {
    const hb = this.halfBonds.get(hbid);
    assert.assert(hb, `HalfBond ${hbid} not found`);
    const atom = this.atoms.get(hb.begin);
    assert.assert(atom, `Atom ${hb.begin} not found`);
    let i;
    for (i = 0; i < atom.neighbors.length; ++i) {
      const neighborHb = this.halfBonds.get(atom.neighbors[i]);
      assert.assert(neighborHb, `Neighbor half-bond ${atom.neighbors[i]} not found`);
      if (neighborHb.ang > hb.ang) break;
    }
    atom.neighbors.splice(i, 0, hbid);
    const ir = atom.neighbors[(i + 1) % atom.neighbors.length];
    const il = atom.neighbors[(i + atom.neighbors.length - 1) % atom.neighbors.length];
    this.setHbNext(il, hbid);
    this.setHbNext(hbid, ir);
    this.halfBondSetAngle(hbid, il);
    this.halfBondSetAngle(ir, hbid);
  }
  atomSortNeighbors(aid) {
    const atom = this.atoms.get(aid);
    assert.assert(atom, `Atom ${aid} not found`);
    const halfBonds = this.halfBonds;
    atom.neighbors.sort((nei, nei2) => {
      const hb1 = halfBonds.get(nei);
      const hb2 = halfBonds.get(nei2);
      assert.assert(hb1, `HalfBond ${nei} not found`);
      assert.assert(hb2, `HalfBond ${nei2} not found`);
      return hb1.ang - hb2.ang;
    });
    atom.neighbors.forEach((nei, i) => {
      const nextNei = atom.neighbors[(i + 1) % atom.neighbors.length];
      const hb = this.halfBonds.get(nei);
      assert.assert(hb, `HalfBond ${nei} not found`);
      const contraHb = this.halfBonds.get(hb.contra);
      assert.assert(contraHb, `Contra half-bond ${hb.contra} not found`);
      contraHb.next = nextNei;
      this.halfBondSetAngle(nextNei, nei);
    });
  }
  sortNeighbors(list) {
    if (!list) {
      this.atoms.forEach((_atom, aid) => {
        this.atomSortNeighbors(aid);
      });
    } else {
      list.forEach(aid => {
        this.atomSortNeighbors(aid);
      });
    }
  }
  atomUpdateHalfBonds(atomId) {
    const atom = this.atoms.get(atomId);
    assert.assert(atom, `Atom ${atomId} not found`);
    atom.neighbors.forEach(hbid => {
      this.halfBondUpdate(hbid);
      const hb = this.halfBonds.get(hbid);
      assert.assert(hb, `HalfBond ${hbid} not found`);
      this.halfBondUpdate(hb.contra);
    });
  }
  updateHalfBonds(list) {
    if (!list) {
      this.atoms.forEach((_atom, atomId) => {
        this.atomUpdateHalfBonds(atomId);
      });
    } else {
      list.forEach(atomId => {
        this.atomUpdateHalfBonds(atomId);
      });
    }
  }
  sGroupsRecalcCrossBonds() {
    this.sgroups.forEach(sg => {
      sg.xBonds = [];
      sg.neiAtoms = [];
    });
    this.bonds.forEach((bond, bid) => {
      const a1 = this.atoms.get(bond.begin);
      const a2 = this.atoms.get(bond.end);
      assert.assert(a1, `Atom ${bond.begin} not found`);
      assert.assert(a2, `Atom ${bond.end} not found`);
      a1.sgs.forEach(sgid => {
        if (!a2.sgs.has(sgid)) {
          const sg = this.sgroups.get(sgid);
          assert.assert(sg, `SGroup ${sgid} not found`);
          sg.xBonds.push(bid);
          arrayAddIfMissing(sg.neiAtoms, bond.end);
        }
      });
      a2.sgs.forEach(sgid => {
        if (!a1.sgs.has(sgid)) {
          const sg = this.sgroups.get(sgid);
          assert.assert(sg, `SGroup ${sgid} not found`);
          sg.xBonds.push(bid);
          arrayAddIfMissing(sg.neiAtoms, bond.begin);
        }
      });
    });
  }
  sGroupDelete(sgid) {
    const sgroup = this.sgroups.get(sgid);
    assert.assert(sgroup, `SGroup ${sgid} not found`);
    sgroup.atoms.forEach(atomId => {
      const atom = this.atoms.get(atomId);
      assert.assert(atom, `Atom ${atomId} not found`);
      atom.sgs.delete(sgid);
    });
    this.sGroupForest.remove(sgid);
    this.sgroups.delete(sgid);
  }
  atomSetPos(id, pp) {
    const item = this.atoms.get(id);
    assert.assert(item, `Atom ${id} not found`);
    item.pp = pp;
  }
  rxnPlusSetPos(id, pp) {
    const item = this.rxnPluses.get(id);
    assert.assert(item, `RxnPlus ${id} not found`);
    item.pp = pp;
  }
  rxnArrowSetPos(id, pos) {
    const item = this.rxnArrows.get(id);
    if (item) {
      item.pos = pos;
    }
  }
  simpleObjectSetPos(id, pos) {
    const item = this.simpleObjects.get(id);
    assert.assert(item, `SimpleObject ${id} not found`);
    item.pos = pos;
  }
  textSetPosition(id, position) {
    const item = this.texts.get(id);
    if (item) {
      item.position = position;
    }
  }
  getCoordBoundingBox(atomSet) {
    let bb = null;
    function extend(pp) {
      const points = Array.isArray(pp) ? pp : [pp];
      if (points.length === 0) {
        return;
      }
      bb ??= {
        min: new vec2.Vec2(points[0]),
        max: new vec2.Vec2(points[0])
      };
      const boundingBox = bb;
      points.forEach(vec => {
        boundingBox.min = vec2.Vec2.min(boundingBox.min, vec);
        boundingBox.max = vec2.Vec2.max(boundingBox.max, vec);
      });
    }
    const global = !atomSet || atomSet.size === 0;
    this.atoms.forEach((atom, aid) => {
      if (global || atomSet.has(aid)) extend(atom.pp);
    });
    if (global) {
      this.rxnPluses.forEach(item => {
        extend(item.pp);
      });
      this.rxnArrows.forEach(item => {
        extend(item.pos);
      });
      this.simpleObjects.forEach(item => {
        extend(item.pos);
      });
      this.texts.forEach(item => {
        extend(item.position);
      });
    }
    return bb ?? {
      min: new vec2.Vec2(0, 0),
      max: new vec2.Vec2(1, 1)
    };
  }
  getCoordBoundingBoxObj() {
    let bb = null;
    function extend(pp) {
      if (!bb) {
        bb = {
          min: new vec2.Vec2(pp),
          max: new vec2.Vec2(pp)
        };
      } else {
        bb.min = vec2.Vec2.min(bb.min, pp);
        bb.max = vec2.Vec2.max(bb.max, pp);
      }
    }
    this.atoms.forEach(atom => {
      extend(atom.pp);
    });
    return bb ?? {
      min: new vec2.Vec2(0, 0),
      max: new vec2.Vec2(1, 1)
    };
  }
  getBondLengthData() {
    let totalLength = 0;
    let cnt = 0;
    this.bonds.forEach(bond => {
      const a1 = this.atoms.get(bond.begin);
      const a2 = this.atoms.get(bond.end);
      assert.assert(a1, `Atom ${bond.begin} not found`);
      assert.assert(a2, `Atom ${bond.end} not found`);
      totalLength += vec2.Vec2.dist(a1.pp, a2.pp);
      cnt++;
    });
    return {
      cnt,
      totalLength
    };
  }
  getAvgBondLength() {
    const bld = this.getBondLengthData();
    return bld.cnt > 0 ? bld.totalLength / bld.cnt : -1;
  }
  getBondLengths() {
    const lengths = [];
    this.bonds.forEach(bond => {
      const a1 = this.atoms.get(bond.begin);
      const a2 = this.atoms.get(bond.end);
      assert.assert(a1, `Atom ${bond.begin} not found`);
      assert.assert(a2, `Atom ${bond.end} not found`);
      lengths.push(vec2.Vec2.dist(a1.pp, a2.pp));
    });
    return lengths;
  }
  static median(values) {
    if (values.length === 0) {
      return -1;
    }
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  }
  getMedianBondLength() {
    return Struct.median(this.getBondLengths());
  }
  static isRescaleFactorSane(scale) {
    return Number.isFinite(scale) && scale >= Struct.MIN_RESCALE && scale <= Struct.MAX_RESCALE;
  }
  getAvgClosestAtomDistance() {
    let totalDist = 0;
    let minDist;
    let dist;
    const keys = Array.from(this.atoms.keys());
    let k;
    let j;
    for (k = 0; k < keys.length; ++k) {
      minDist = -1;
      for (j = 0; j < keys.length; ++j) {
        if (j === k) continue;
        const atomJ = this.atoms.get(keys[j]);
        const atomK = this.atoms.get(keys[k]);
        assert.assert(atomJ, `Atom ${keys[j]} not found`);
        assert.assert(atomK, `Atom ${keys[k]} not found`);
        dist = vec2.Vec2.dist(atomJ.pp, atomK.pp);
        if (minDist < 0 || minDist > dist) minDist = dist;
      }
      totalDist += minDist;
    }
    return keys.length > 0 ? totalDist / keys.length : -1;
  }
  checkBondExists(begin, end) {
    const key = this.bonds.find((_bid, bond) => bond.begin === begin && bond.end === end || bond.end === begin && bond.begin === end);
    return key !== undefined;
  }
  findConnectedComponent(firstaid) {
    const list = [firstaid];
    const ids = new pile.Pile();
    while (list.length > 0) {
      const aid = list.pop();
      assert.assert(aid !== undefined, 'Expected atom ID from list but got undefined');
      const atom = this.atoms.get(aid);
      assert.assert(atom, `Atom ${aid} not found`);
      if (this.isAtomFromMacromolecule(aid)) {
        continue;
      }
      ids.add(aid);
      atom.neighbors.forEach(nei => {
        const hb = this.halfBonds.get(nei);
        assert.assert(hb, `HalfBond ${nei} not found`);
        const neiId = hb.end;
        if (!ids.has(neiId)) list.push(neiId);
      });
    }
    return ids;
  }
  findConnectedComponents(discardExistingFragments) {
    if (!this.halfBonds.size) {
      this.initHalfBonds();
      this.initNeighbors();
      this.updateHalfBonds(Array.from(this.atoms.keys()));
      this.sortNeighbors(Array.from(this.atoms.keys()));
    }
    let addedAtoms = new pile.Pile();
    const components = [];
    this.atoms.forEach((atom, aid) => {
      if ((discardExistingFragments || atom.fragment < 0) && !addedAtoms.has(aid) && !this.isAtomFromMacromolecule(aid)) {
        const component = this.findConnectedComponent(aid);
        components.push(component);
        addedAtoms = addedAtoms.union(component);
      }
    });
    return components;
  }
  markFragment(idSet, properties) {
    const frag = new fragment.Fragment([], undefined, properties);
    const fid = this.frags.add(frag);
    idSet.forEach(aid => {
      const atom = this.atoms.get(aid);
      assert.assert(atom, `Atom ${aid} not found`);
      if (atom.stereoLabel) frag.updateStereoAtom(this, aid, fid, true);
      atom.fragment = fid;
    });
  }
  clearFragments() {
    this.atoms.forEach(atom => {
      atom.fragment = -1;
    });
    this.frags.clear();
  }
  markFragments(properties) {
    const components = this.findConnectedComponents();
    components.forEach(comp => {
      const [firstAtom] = comp;
      const sgroup = this.getGroupFromAtomId(firstAtom);
      if (sgroup instanceof monomerMicromolecule.MonomerMicromolecule) {
        return;
      }
      this.markFragment(comp, properties);
    });
  }
  scale(scale) {
    if (scale === 1) return;
    this.atoms.forEach(atom => {
      atom.pp = atom.pp.scaled(scale);
    });
    this.rxnPluses.forEach(item => {
      item.pp = item.pp.scaled(scale);
    });
    this.rxnArrows.forEach(item => {
      item.pos = item.pos.map(p => p.scaled(scale));
    });
    this.sgroups.forEach(item => {
      if (item instanceof monomerMicromolecule.MonomerMicromolecule) {
        return;
      }
      item.pp = item.pp?.scaled(scale) ?? null;
    });
    this.texts.forEach(item => {
      item.pos = item.pos.map(p => p.scaled(scale));
      item.position = item.position.scaled(scale);
    });
    this.simpleObjects.forEach(simpleObjects => {
      simpleObjects.pos = simpleObjects.pos.map(p => p.scaled(scale));
    });
    this.images.forEach(image => image.rescaleSize(scale));
    this.multitailArrows.forEach(multitailArrow => multitailArrow.rescaleSize(scale));
    this.frags.forEach(fragment => {
      if (fragment?.enhancedStereoFlag && fragment?.stereoFlagPosition) {
        fragment.stereoFlagPosition = fragment.stereoFlagPosition?.scaled(scale);
      }
    });
  }
  scaleMonomerMicromoleculeSgroups(scale) {
    if (scale === 1) return;
    this.sgroups.forEach(item => {
      if (!(item instanceof monomerMicromolecule.MonomerMicromolecule)) {
        return;
      }
      item.pp = item.pp?.scaled(scale) ?? null;
    });
  }
  rescale() {
    const median = this.getMedianBondLength();
    if (median <= 0) {
      return;
    }
    const scale = 1 / median;
    if (!Struct.isRescaleFactorSane(scale)) {
      return;
    }
    this.scale(scale);
  }
  loopHasSelfIntersections(hbs) {
    for (const [i, halfBondId] of hbs.entries()) {
      const hbi = this.halfBonds.get(halfBondId);
      assert.assert(hbi, `HalfBond ${halfBondId} not found`);
      const atomI1 = this.atoms.get(hbi.begin);
      const atomI2 = this.atoms.get(hbi.end);
      assert.assert(atomI1, `Atom ${hbi.begin} not found`);
      assert.assert(atomI2, `Atom ${hbi.end} not found`);
      const ai = atomI1.pp;
      const bi = atomI2.pp;
      const set = new pile.Pile([hbi.begin, hbi.end]);
      for (const hbjId of hbs.slice(i + 2)) {
        const hbj = this.halfBonds.get(hbjId);
        assert.assert(hbj, `HalfBond ${hbjId} not found`);
        if (set.has(hbj.begin) || set.has(hbj.end)) continue;
        const atomJ1 = this.atoms.get(hbj.begin);
        const atomJ2 = this.atoms.get(hbj.end);
        assert.assert(atomJ1, `Atom ${hbj.begin} not found`);
        assert.assert(atomJ2, `Atom ${hbj.end} not found`);
        const aj = atomJ1.pp;
        const bj = atomJ2.pp;
        if (box2Abs.Box2Abs.segmentIntersection(ai, bi, aj, bj)) return true;
      }
    }
    return false;
  }
  partitionLoop(loop) {
    const subloops = [];
    let continueFlag = true;
    while (continueFlag) {
      const atomToHalfBond = {};
      continueFlag = false;
      for (const [index, hbid] of loop.entries()) {
        const hb = this.halfBonds.get(hbid);
        assert.assert(hb, `HalfBond ${hbid} not found`);
        const aid1 = hb.begin;
        const aid2 = hb.end;
        if (aid2 in atomToHalfBond) {
          const s = atomToHalfBond[aid2];
          const subloop = loop.slice(s, index + 1);
          subloops.push(subloop);
          if (index < loop.length) {
            loop.splice(s, index - s + 1);
          }
          continueFlag = true;
          break;
        }
        atomToHalfBond[aid1] = index;
      }
      if (!continueFlag) subloops.push(loop);
    }
    return subloops;
  }
  halfBondAngle(hbid1, hbid2) {
    const hba = this.halfBonds.get(hbid1);
    const hbb = this.halfBonds.get(hbid2);
    assert.assert(hba, `HalfBond ${hbid1} not found`);
    assert.assert(hbb, `HalfBond ${hbid2} not found`);
    return Math.atan2(vec2.Vec2.cross(hba.dir, hbb.dir), vec2.Vec2.dot(hba.dir, hbb.dir));
  }
  loopIsConvex(loop) {
    return loop.every((item, k, loopArr) => {
      const angle = this.halfBondAngle(item, loopArr[(k + 1) % loopArr.length]);
      return angle <= 0;
    });
  }
  loopIsInner(loop) {
    let totalAngle = 2 * Math.PI;
    loop.forEach((hbida, k, loopArr) => {
      const hbidb = loopArr[(k + 1) % loopArr.length];
      const hbb = this.halfBonds.get(hbidb);
      assert.assert(hbb, `HalfBond ${hbidb} not found`);
      const angle = this.halfBondAngle(hbida, hbidb);
      totalAngle += hbb.contra === hbida ? Math.PI : angle;
    });
    return Math.abs(totalAngle) < Math.PI;
  }
  findLoops() {
    const newLoops = [];
    const bondsToMark = new pile.Pile();
    let hbIdNext;
    let c;
    let loop$1;
    this.halfBonds.forEach((hb, hbId) => {
      if (hb.loop !== -1) return;
      for (hbIdNext = hbId, c = 0, loop$1 = []; c <= this.halfBonds.size; ++c) {
        if (c > 0 && hbIdNext === hbId) {
          const subloops = this.partitionLoop(loop$1);
          subloops.forEach(subloop => {
            let loopId;
            if (this.loopIsInner(subloop) && !this.loopHasSelfIntersections(subloop)) {
              loopId = Math.min(...subloop);
              this.loops.set(loopId, new loop.Loop(subloop, this, this.loopIsConvex(subloop)));
            } else {
              loopId = -2;
            }
            subloop.forEach(hbid => {
              const hb = this.halfBonds.get(hbid);
              assert.assert(hb, `HalfBond ${hbid} not found`);
              hb.loop = loopId;
              bondsToMark.add(hb.bid);
            });
            if (loopId >= 0) newLoops.push(loopId);
          });
          break;
        }
        loop$1.push(hbIdNext);
        const nextHb = this.halfBonds.get(hbIdNext);
        assert.assert(nextHb, `HalfBond ${hbIdNext} not found`);
        hbIdNext = nextHb.next;
      }
    });
    return {
      newLoops,
      bondsToMark: Array.from(bondsToMark)
    };
  }
  calcImplicitHydrogen(aid, includeAtomsInCollapsedSgroups = false) {
    if (atom.Atom.isHiddenLeavingGroupAtom(this, aid)) {
      return;
    }
    const atom$1 = this.atoms.get(aid);
    assert.assert(atom$1, `Atom ${aid} not found`);
    const charge = atom$1.charge ?? 0;
    const [conn, isAromatic] = this.calcConn(atom$1, includeAtomsInCollapsedSgroups);
    let correctConn = conn;
    atom$1.badConn = false;
    if (isAromatic) {
      if (atom$1.label === 'C' && charge === 0) {
        if (conn === 3) {
          atom$1.implicitH = -atom.radicalElectrons(atom$1.radical);
          return;
        }
        if (conn === 2) {
          atom$1.implicitH = 1 - atom.radicalElectrons(atom$1.radical);
          return;
        }
      } else if (atom$1.label === 'O' && charge === 0 || atom$1.label === 'N' && charge === 0 && conn === 3 || atom$1.label === 'N' && charge === 1 && conn === 3 || atom$1.label === 'S' && charge === 0 && conn === 3 || !atom$1.implicitH) {
        atom$1.implicitH = 0;
        return;
      } else if (!atom$1.hasImplicitH) {
        correctConn++;
      }
    }
    if (correctConn < 0 || atom$1.isQuery() || atom$1.attachmentPoints) {
      atom$1.implicitH = 0;
      return;
    }
    if (atom$1.explicitValence >= 0) {
      const elem = elements.Elements.get(atom$1.label);
      atom$1.implicitH = elem ? atom$1.explicitValence - atom$1.calcValenceMinusHyd(correctConn) : 0;
      if (atom$1.implicitH < 0) {
        atom$1.implicitH = 0;
        atom$1.badConn = true;
      }
    } else {
      atom$1.calcValence(correctConn);
    }
  }
  setImplicitHydrogen(list, includeAtomsInCollapsedSgroups = false) {
    this.sgroups.forEach(item => {
      if (item.data.fieldName === 'MRV_IMPLICIT_H') {
        const atom = this.atoms.get(item.atoms[0]);
        assert.assert(atom, `Atom ${item.atoms[0]} not found`);
        atom.hasImplicitH = true;
      }
    });
    if (!list) {
      this.atoms.forEach((_atom, aid) => {
        this.calcImplicitHydrogen(aid, includeAtomsInCollapsedSgroups);
      });
    } else {
      list.forEach(aid => {
        if (this.atoms.get(aid)) {
          this.calcImplicitHydrogen(aid, includeAtomsInCollapsedSgroups);
        }
      });
    }
  }
  setStereoLabelsToAtoms() {
    const stereAtomsMap = helpers.getStereoAtomsMap(this, Array.from(this.bonds.values()));
    this.atoms.forEach((atom, id) => {
      if (this?.atomGetNeighbors(id)?.length === 0) {
        atom.stereoLabel = null;
        atom.stereoParity = 0;
      } else {
        const stereoProp = stereAtomsMap.get(id);
        if (stereoProp) {
          atom.stereoLabel = stereoProp.stereoLabel;
          atom.stereoParity = stereoProp.stereoParity;
        }
      }
    });
  }
  atomGetNeighbors(aid) {
    return this.atoms.get(aid)?.neighbors.map(nei => {
      const hb = this.halfBonds.get(nei);
      assert.assert(hb, `HalfBond ${nei} not found`);
      return {
        aid: hb.end,
        bid: hb.bid
      };
    });
  }
  getComponents() {
    const connectedComponents = this.findConnectedComponents(true);
    const barriers = [];
    let arrowPos = null;
    this.rxnArrows.forEach(item => {
      arrowPos = item.center().x;
    });
    this.rxnPluses.forEach(item => {
      barriers.push(item.pp.x);
    });
    if (arrowPos !== null) barriers.push(arrowPos);
    barriers.sort((a, b) => a - b);
    const components = [];
    connectedComponents.forEach(component => {
      const bb = this.getCoordBoundingBox(component);
      const c = vec2.Vec2.lc2(bb.min, 0.5, bb.max, 0.5);
      let j = 0;
      while (c.x > barriers[j]) ++j;
      const existingComponent = components[j] ?? new pile.Pile();
      components[j] = existingComponent.union(component);
    });
    const reactants = [];
    const products = [];
    components.forEach(component => {
      if (!component) {
        return;
      }
      const rxnFragmentType = this.defineRxnFragmentTypeForAtomset(component, arrowPos ?? 0);
      if (rxnFragmentType === 1) reactants.push(component);else products.push(component);
    });
    return {
      reactants,
      products
    };
  }
  defineRxnFragmentTypeForAtomset(atomset, arrowpos) {
    const bb = this.getCoordBoundingBox(atomset);
    const c = vec2.Vec2.lc2(bb.min, 0.5, bb.max, 0.5);
    return c.x < arrowpos ? 1 : 2;
  }
  getBondFragment(bid) {
    const aid = this.bonds.get(bid)?.begin;
    return aid && this.atoms.get(aid)?.fragment;
  }
  bindSGroupsToFunctionalGroups() {
    this.sgroups.forEach(sgroup$1 => {
      if (functionalGroup.FunctionalGroup.isFunctionalGroup(sgroup$1) || sgroup.SGroup.isSuperAtom(sgroup$1)) {
        this.functionalGroups.add(new functionalGroup.FunctionalGroup(sgroup$1));
      }
    });
  }
  getGroupIdFromAtomId(atomId) {
    const firstSgroupId = [...(this.atoms.get(atomId)?.sgs.values() ?? [])][0];
    return _.isNumber(firstSgroupId) ? firstSgroupId : null;
  }
  getGroupIdFromAtomIdBySgroups(atomId) {
    for (const [groupId, sgroup] of Array.from(this.sgroups)) {
      if (sgroup.atoms.includes(atomId)) return groupId;
    }
    return null;
  }
  getGroupFromAtomId(atomId) {
    if (!_.isNumber(atomId)) {
      return undefined;
    }
    const sgroupId = this.getGroupIdFromAtomId(atomId);
    return _.isNumber(sgroupId) ? this.sgroups?.get(sgroupId) : undefined;
  }
  getGroupFromAtomIdBySgroups(atomId) {
    if (!_.isNumber(atomId)) {
      return undefined;
    }
    const sgroupId = this.getGroupIdFromAtomIdBySgroups(atomId);
    return this.sgroups?.get(sgroupId);
  }
  getGroupIdFromBondId(bondId) {
    const bond = this.bonds.get(bondId);
    if (!bond) return null;
    for (const [groupId, sgroup] of Array.from(this.sgroups)) {
      if (sgroup.atoms.includes(bond.begin) || sgroup.atoms.includes(bond.end)) {
        return groupId;
      }
    }
    return null;
  }
  getGroupFromBondId(atomId) {
    const sgroupId = this.getGroupIdFromBondId(atomId);
    if (!_.isNumber(sgroupId)) {
      return;
    }
    return this.sgroups?.get(sgroupId);
  }
  getGroupsIdsFromBondId(bondId) {
    const bond = this.bonds.get(bondId);
    if (!bond) return [];
    const groupsIds = [];
    for (const [groupId, sgroup] of Array.from(this.sgroups)) {
      if (sgroup.atoms.includes(bond.begin) || sgroup.atoms.includes(bond.end)) {
        groupsIds.push(groupId);
      }
    }
    return groupsIds;
  }
  getBondIdByHalfBond(halfBondId) {
    const halfBond = this.halfBonds.get(halfBondId);
    if (halfBond) {
      return halfBond.bid;
    }
    return undefined;
  }
  getSelectedVisibleAtoms(selection) {
    return selection?.atoms?.filter(atomId => {
      const atom = this.atoms.get(atomId);
      if (!atom) {
        return false;
      }
      const isAtomNotInContractedGroup = !functionalGroup.FunctionalGroup.isAtomInContractedFunctionalGroup(atom, this.sgroups, this.functionalGroups);
      if (isAtomNotInContractedGroup) {
        return true;
      }
      const groupId = this.getGroupIdFromAtomId(atomId);
      const sgroup = this.sgroups.get(groupId);
      return sgroup?.getAttachmentAtomId() === atomId;
    }) || [];
  }
  getRGroupAttachmentPointsByAtomId(atomId) {
    const rgroupAttachmentPoints = this.rgroupAttachmentPoints.filter((_id, attachmentPoint) => attachmentPoint.atomId === atomId);
    return [...rgroupAttachmentPoints.keys()];
  }
  isAtomFromMacromolecule(atomId) {
    const sgroup = this.getGroupFromAtomId(atomId);
    return sgroup instanceof monomerMicromolecule.MonomerMicromolecule;
  }
  isBondFromMacromolecule(bondOrBondId) {
    const bond$1 = bondOrBondId instanceof bond.Bond ? bondOrBondId : this.bonds.get(bondOrBondId);
    assert.assert(bond$1, 'Bond not found');
    return this.isAtomFromMacromolecule(bond$1.begin) || this.isAtomFromMacromolecule(bond$1.end);
  }
  isFunctionalGroupFromMacromolecule(functionalGroupId) {
    const functionalGroup = this.functionalGroups.get(functionalGroupId);
    return functionalGroup?.relatedSGroup instanceof monomerMicromolecule.MonomerMicromolecule;
  }
  isTargetFromMacromolecule(target) {
    return target && (target.map === 'functionalGroups' && this.isFunctionalGroupFromMacromolecule(target.id) || target.map === 'atoms' && this.isAtomFromMacromolecule(target.id) || target.map === 'bonds' && this.isBondFromMacromolecule(target.id));
  }
  disableInitiallySelected() {
    this.atoms.changeInitiallySelectedPropertiesForPool(true);
    this.bonds.changeInitiallySelectedPropertiesForPool(true);
    this.rxnPluses.changeInitiallySelectedPropertiesForPool(true);
    this.rxnArrows.changeInitiallySelectedPropertiesForPool(true);
    this.texts.changeInitiallySelectedPropertiesForPool(true);
  }
  enableInitiallySelected() {
    this.atoms.changeInitiallySelectedPropertiesForPool();
    this.bonds.changeInitiallySelectedPropertiesForPool();
    this.rxnPluses.changeInitiallySelectedPropertiesForPool();
    this.rxnArrows.changeInitiallySelectedPropertiesForPool();
    this.texts.changeInitiallySelectedPropertiesForPool();
  }
  applyMonomersTransformations(scaleFactor = 1) {
    this.scaleMonomerMicromoleculeSgroups(scaleFactor);
    const atomToBonds = new Map();
    this.bonds.forEach((bond, bondId) => {
      for (const atomId of [bond.begin, bond.end]) {
        const list = atomToBonds.get(atomId) ?? [];
        list.push(bondId);
        atomToBonds.set(atomId, list);
      }
    });
    this.sgroups.forEach(sGroup => {
      if (!(sGroup instanceof monomerMicromolecule.MonomerMicromolecule)) {
        return;
      }
      const center = sGroup.pp;
      if (!center) {
        return;
      }
      const rotateValue = sGroup.monomer.monomerItem.transformation?.rotate;
      if (rotateValue) {
        sGroup.atoms.forEach(atomId => {
          const atom = this.atoms.get(atomId);
          if (!atom) {
            return;
          }
          atom.pp = atom.pp.add(utils.rotateDelta(atom.pp, center, rotateValue));
        });
      }
      const flipValue = sGroup.monomer.monomerItem.transformation?.flip;
      if (flipValue) {
        sGroup.atoms.forEach(atomId => {
          const atom = this.atoms.get(atomId);
          if (!atom) {
            return;
          }
          atom.pp = atom.pp.add(utils.flipPointByCenter(atom.pp, center, flipValue));
        });
        const sGroupBonds = new Set(sGroup.atoms.flatMap(atomId => atomToBonds.get(atomId) ?? []));
        sGroupBonds.forEach(bondId => {
          const bond$1 = this.bonds.get(bondId);
          if (!bond$1 || bond$1.type !== bond.Bond.PATTERN.TYPE.SINGLE) {
            return;
          }
          if (bond$1.stereo === bond.Bond.PATTERN.STEREO.UP || bond$1.stereo === bond.Bond.PATTERN.STEREO.DOWN) {
            bond$1.stereo = bond$1.stereo === bond.Bond.PATTERN.STEREO.UP ? bond.Bond.PATTERN.STEREO.DOWN : bond.Bond.PATTERN.STEREO.UP;
          }
        });
      }
    });
  }
  applyStereoBondsToExpandedMonomers() {
    const expandedMonomers = [];
    this.sgroups.forEach(sgroup => {
      if (sgroup instanceof monomerMicromolecule.MonomerMicromolecule && sgroup.isExpanded()) {
        expandedMonomers.push(sgroup);
      }
    });
    if (expandedMonomers.length < 2) {
      return;
    }
    for (let i = 0; i < expandedMonomers.length; i++) {
      const firstMonomer = expandedMonomers[i];
      const firstMonomerAtoms = new Set(sgroup.SGroup.getAtoms(this, firstMonomer));
      const firstMonomerAttachmentPoints = firstMonomer.getAttachmentPoints();
      for (let j = i + 1; j < expandedMonomers.length; j++) {
        const secondMonomer = expandedMonomers[j];
        const secondMonomerAtoms = new Set(sgroup.SGroup.getAtoms(this, secondMonomer));
        const secondMonomerAttachmentPoints = secondMonomer.getAttachmentPoints();
        this.bonds.forEach((bond$1, bondId) => {
          const firstMonomerHasBondBegin = firstMonomerAtoms.has(bond$1.begin);
          const firstMonomerHasBondEnd = firstMonomerAtoms.has(bond$1.end);
          const secondMonomerHasBondBegin = secondMonomerAtoms.has(bond$1.begin);
          const secondMonomerHasBondEnd = secondMonomerAtoms.has(bond$1.end);
          const isBondConnectinBothMonomers = firstMonomerHasBondBegin && secondMonomerHasBondEnd || firstMonomerHasBondEnd && secondMonomerHasBondBegin;
          if (!isBondConnectinBothMonomers) {
            return;
          }
          const firstMonomerAtom = firstMonomerHasBondBegin ? bond$1.begin : bond$1.end;
          const secondMonomerAtom = secondMonomerHasBondBegin ? bond$1.begin : bond$1.end;
          const firstMonomerAttachmentPointInConnection = firstMonomerAttachmentPoints.find(attachmentPoint => attachmentPoint.atomId === firstMonomerAtom);
          const secondMonomerAttachmentPointInConnection = secondMonomerAttachmentPoints.find(attachmentPoint => attachmentPoint.atomId === secondMonomerAtom);
          if (!firstMonomerAttachmentPointInConnection || !secondMonomerAttachmentPointInConnection) {
            return;
          }
          const firstMonomerAttachmentPointBondStereo = getAttachmentPointStereoBond.getAttachmentPointStereoBond(firstMonomer, firstMonomerAttachmentPointInConnection);
          const secondMonomerAttachmentPointBondStereo = getAttachmentPointStereoBond.getAttachmentPointStereoBond(secondMonomer, secondMonomerAttachmentPointInConnection);
          const firstMonomerHasStereoBondOnAttachmentPoint = firstMonomerAttachmentPointBondStereo !== null && firstMonomerAttachmentPointBondStereo !== bond.Bond.PATTERN.STEREO.NONE;
          const secondMonomerHasStereoBondOnAttachmentPoint = secondMonomerAttachmentPointBondStereo !== null && secondMonomerAttachmentPointBondStereo !== bond.Bond.PATTERN.STEREO.NONE;
          if (firstMonomerHasStereoBondOnAttachmentPoint && !secondMonomerHasStereoBondOnAttachmentPoint) {
            if (bond$1.begin !== firstMonomerAtom) {
              this.flipBondAndSetStereo(bondId, bond$1, firstMonomerAttachmentPointBondStereo);
            } else {
              bond$1.stereo = firstMonomerAttachmentPointBondStereo;
            }
          } else if (!firstMonomerHasStereoBondOnAttachmentPoint && secondMonomerHasStereoBondOnAttachmentPoint) {
            if (bond$1.begin !== secondMonomerAtom) {
              this.flipBondAndSetStereo(bondId, bond$1, secondMonomerAttachmentPointBondStereo);
            } else {
              bond$1.stereo = secondMonomerAttachmentPointBondStereo;
            }
          } else if (firstMonomerHasStereoBondOnAttachmentPoint && secondMonomerHasStereoBondOnAttachmentPoint) {
            bond$1.stereo = bond.Bond.PATTERN.STEREO.NONE;
          }
        });
      }
    }
  }
  flipBondAndSetStereo(bondId, bond$1, stereo) {
    this.bonds.delete(bondId);
    const newBond = new bond.Bond({
      ...bond$1,
      begin: bond$1.end,
      end: bond$1.begin,
      stereo,
      beginSuperatomAttachmentPointNumber: bond$1.endSuperatomAttachmentPointNumber,
      endSuperatomAttachmentPointNumber: bond$1.beginSuperatomAttachmentPointNumber
    });
    this.bonds.set(bondId, newBond);
    this.bondInitHalfBonds(bondId);
    const newBondObj = this.bonds.get(bondId);
    if (newBondObj?.hb1 && newBondObj?.hb2) {
      this.halfBondUpdate(newBondObj.hb1);
      this.halfBondUpdate(newBondObj.hb2);
      this.atomAddNeighbor(newBondObj.hb1);
      this.atomAddNeighbor(newBondObj.hb2);
    }
  }
}

exports.Struct = Struct;
//# sourceMappingURL=struct.js.map
