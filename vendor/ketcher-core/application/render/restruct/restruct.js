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

var atom = require('../../../domain/entities/atom.js');
var bond = require('../../../domain/entities/bond.js');
var functionalGroup = require('../../../domain/entities/functionalGroup.js');
var sgroup = require('../../../domain/entities/sgroup.js');
var struct = require('../../../domain/entities/struct.js');
var box2Abs = require('../../../domain/entities/box2Abs.js');
var pile = require('../../../domain/entities/pile.js');
var pool = require('../../../domain/entities/pool.js');
require('../../../utilities/runAsyncAction.js');
require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
var assert = require('../../../utilities/assert.js');
var generalEnumTypes = require('./generalEnumTypes.js');
var reatom = require('./reatom.js');
var rebond = require('./rebond.js');
var redatasgroupdata = require('./redatasgroupdata.js');
var reenhancedFlag = require('./reenhancedFlag.js');
var refrag = require('./refrag.js');
var reloop = require('./reloop.js');
var rergroup = require('./rergroup.js');
var rerxnarrow = require('./rerxnarrow.js');
var rerxnplus = require('./rerxnplus.js');
var resgroup = require('./resgroup.js');
var resimpleObject = require('./resimpleObject.js');
var retext = require('./retext.js');
var util = require('../util.js');
var rergroupAttachmentPoint = require('./rergroupAttachmentPoint.js');
var reImage = require('./reImage.js');
require('../../../domain/constants/elements.js');
require('../../../domain/constants/element.types.js');
require('../../../domain/constants/generics.js');
var image = require('../../../domain/constants/image.js');
var multitailArrow = require('../../../domain/constants/multitailArrow.js');
require('../../../domain/constants/chains.js');
require('../../../domain/constants/monomers.js');
var remultitailArrow = require('./remultitailArrow.js');

class ReStruct {
  static maps = {
    atoms: reatom["default"],
    bonds: rebond["default"],
    rxnPluses: rerxnplus["default"],
    rxnArrows: rerxnarrow["default"],
    frags: refrag["default"],
    rgroups: rergroup["default"],
    rgroupAttachmentPoints: rergroupAttachmentPoint.ReRGroupAttachmentPoint,
    sgroupData: redatasgroupdata["default"],
    enhancedFlags: reenhancedFlag["default"],
    sgroups: resgroup["default"],
    reloops: reloop["default"],
    simpleObjects: resimpleObject["default"],
    texts: retext["default"],
    [image.IMAGE_KEY]: reImage.ReImage,
    [multitailArrow.MULTITAIL_ARROW_KEY]: remultitailArrow.ReMultitailArrow
  };
  render;
  molecule;
  atoms = new Map();
  bonds = new Map();
  visibleAtoms = new Map();
  visibleBonds = new Map();
  reloops = new Map();
  rxnPluses = new Map();
  rxnArrows = new Map();
  frags = new pool.Pool();
  rgroups = new pool.Pool();
  rgroupAttachmentPoints = new pool.Pool();
  sgroups = new Map();
  sgroupData = new Map();
  enhancedFlags = new Map();
  simpleObjects = new Map();
  texts = new Map();
  images = new Map();
  multitailArrows = new Map();
  initialized = false;
  layers = {};
  connectedComponents = new pool.Pool();
  ccFragmentType = new pool.Pool();
  structChanged = false;
  needRecalculateVisibleAtomsAndBonds = false;
  atomsChanged = new Map();
  simpleObjectsChanged = new Map();
  rxnArrowsChanged = new Map();
  rxnPlusesChanged = new Map();
  enhancedFlagsChanged = new Map();
  bondsChanged = new Map();
  textsChanged = new Map();
  imagesChanged = new Map();
  multitailArrowsChanged = new Map();
  snappingBonds = [];
  highlightOutlinePaths = [];
  constructor(molecule, render) {
    this.render = render;
    this.molecule = molecule || new struct.Struct();
    this.initLayers();
    this.clearMarks();
    molecule.atoms.forEach((atom, aid) => {
      this.atoms.set(aid, new reatom["default"](atom));
    });
    molecule.bonds.forEach((bond, bid) => {
      this.bonds.set(bid, new rebond["default"](bond));
    });
    molecule.loops.forEach((loop, lid) => {
      this.reloops.set(lid, new reloop["default"](loop));
    });
    molecule.rxnPluses.forEach((item, id) => {
      this.rxnPluses.set(id, new rerxnplus["default"](item));
    });
    molecule.rxnArrows.forEach((item, id) => {
      this.rxnArrows.set(id, new rerxnarrow["default"](item));
    });
    molecule.simpleObjects.forEach((item, id) => {
      this.simpleObjects.set(id, new resimpleObject["default"](item));
    });
    molecule.texts.forEach((item, id) => {
      this.texts.set(id, new retext["default"](item));
    });
    molecule.frags.forEach((item, id) => {
      this.frags.set(id, new refrag["default"](item));
      if (item) this.enhancedFlags.set(id, new reenhancedFlag["default"]());
    });
    molecule.rgroups.forEach((item, id) => {
      this.rgroups.set(id, new rergroup["default"](item));
    });
    molecule.rgroupAttachmentPoints.forEach((item, id) => {
      const reAtom = this.atoms.get(item.atomId);
      assert.assert(reAtom != null);
      this.rgroupAttachmentPoints.set(id, new rergroupAttachmentPoint.ReRGroupAttachmentPoint(item, reAtom));
    });
    molecule.sgroups.forEach((item, id) => {
      this.sgroups.set(id, new resgroup["default"](item));
      if (item.type === 'DAT' && !item.data.attached) {
        this.sgroupData.set(id, new redatasgroupdata["default"](item));
      }
    });
    molecule.images.forEach((item, id) => {
      this.images.set(id, new reImage.ReImage(item));
    });
    molecule.multitailArrows.forEach((item, id) => {
      this.multitailArrows.set(id, new remultitailArrow.ReMultitailArrow(item));
    });
  }
  get visibleRGroupAttachmentPoints() {
    const sgroups = this.molecule.sgroups;
    const functionalGroups = this.molecule.functionalGroups;
    return this.rgroupAttachmentPoints.filter((_id, reItem) => {
      const atomId = reItem.item.atomId;
      const atom = this.molecule.atoms.get(atomId);
      assert.assert(atom != null);
      return !functionalGroup.FunctionalGroup.isAtomInContractedFunctionalGroup(atom, sgroups, functionalGroups);
    });
  }
  connectedComponentRemoveAtom(aid, reAtom) {
    const atom = reAtom || this.atoms.get(aid);
    if (!atom || atom.component < 0) return;
    const cc = this.connectedComponents.get(atom.component);
    if (!cc) return;
    cc.delete(aid);
    if (cc.size < 1) this.connectedComponents.delete(atom.component);
    atom.component = -1;
  }
  clearConnectedComponents() {
    this.connectedComponents.clear();
    this.atoms.forEach(atom => {
      atom.component = -1;
    });
  }
  getConnectedComponent(aid, adjacentComponents) {
    const list = Array.isArray(aid) ? Array.from(aid) : [aid];
    const ids = new pile.Pile();
    while (list.length > 0) {
      const aid = list.pop();
      if (aid === undefined) break;
      ids.add(aid);
      const atom = this.atoms.get(aid);
      if (!atom) continue;
      if (atom.component >= 0) adjacentComponents.add(atom.component);
      atom.a.neighbors.forEach(neighbor => {
        const halfBond = this.molecule.halfBonds.get(neighbor);
        if (!halfBond) return;
        const neiId = halfBond.end;
        if (!ids.has(neiId)) list.push(neiId);
      });
    }
    return ids;
  }
  addConnectedComponent(idSet) {
    const compId = this.connectedComponents.add(idSet);
    const adjacentComponents = new pile.Pile();
    const aidSet = this.getConnectedComponent(Array.from(idSet), adjacentComponents);
    adjacentComponents.delete(compId);
    let type = -1;
    aidSet.forEach(aid => {
      const atom = this.atoms.get(aid);
      if (!atom) return;
      atom.component = compId;
      if (atom.a.rxnFragmentType !== -1) type = atom.a.rxnFragmentType;
    });
    this.ccFragmentType.set(compId, type);
    return compId;
  }
  removeConnectedComponent(ccid) {
    const connectedComponent = this.connectedComponents.get(ccid);
    if (!connectedComponent) {
      return false;
    }
    connectedComponent.forEach(aid => {
      const atom = this.atoms.get(aid);
      if (atom) atom.component = -1;
    });
    return this.connectedComponents.delete(ccid);
  }
  assignConnectedComponents() {
    this.atoms.forEach((atom, aid) => {
      if (atom.component >= 0) return;
      const adjacentComponents = new pile.Pile();
      const idSet = this.getConnectedComponent(aid, adjacentComponents);
      adjacentComponents.forEach(ccid => {
        this.removeConnectedComponent(ccid);
      });
      this.addConnectedComponent(idSet);
    });
  }
  initLayers() {
    for (const group in generalEnumTypes.LayerMap) {
      this.layers[generalEnumTypes.LayerMap[group]] = this.render.paper.rect(0, 0, 10, 10).attr({
        class: group + 'Layer',
        fill: '#000',
        opacity: '0.0'
      }).toFront();
    }
  }
  addReObjectPath(group, visel, path, pos = null, visible = false) {
    if (!path || !this.layers[group].node.parentNode) return;
    const paths = Array.isArray(path) ? path : [path];
    paths.forEach(path => {
      const offset = this.render.options.offset;
      let bb = visible ? box2Abs.Box2Abs.fromRelBox(util["default"].relBox(path.getBBox())) : null;
      const ext = pos && bb ? bb.translate(pos.negated()) : null;
      if (offset !== null) {
        path.translateAbs(offset.x, offset.y);
        bb = bb ? bb.translate(offset) : null;
      }
      visel.add(path, bb, ext);
      path.insertBefore(this.layers[generalEnumTypes.LayerMap[group]]);
    });
  }
  moveReObjectOnTopOfLayer(visel, layerKey) {
    const layer = this.layers[layerKey];
    if (!layer) {
      return;
    }
    visel.paths.forEach(path => {
      path.insertBefore(layer);
    });
  }
  movePathOnTopOfLayer(path, layerKey) {
    const layer = this.layers[layerKey];
    if (!layer) {
      return;
    }
    path.insertBefore(layer);
  }
  clearMarks() {
    Object.keys(ReStruct.maps).forEach(map => {
      this[map + 'Changed'] = new Map();
    });
    this.structChanged = false;
  }
  markItemRemoved() {
    this.structChanged = true;
  }
  markBond(bid, mark) {
    this.markItem('bonds', bid, mark);
  }
  markAtom(aid, mark) {
    this.markItem('atoms', aid, mark);
  }
  markRgroupAttachmentPoint(rgAPid, mark) {
    this.markItem('rgroupAttachmentPoints', rgAPid, mark);
  }
  markItem(map, id, mark) {
    const mapChanged = this[map + 'Changed'];
    const value = mapChanged.has(id) ? Math.max(mark, mapChanged.get(id)) : mark;
    mapChanged.set(id, value);
    if (this[map].has(id)) this.clearVisel(this[map].get(id).visel);
  }
  clearVisel(visel) {
    visel.paths.forEach(path => {
      path.remove();
    });
    visel.clear();
  }
  eachItem(func) {
    Object.keys(ReStruct.maps).forEach(map => {
      this[map].forEach(func);
    });
  }
  getSelectionBoxCenter(selection) {
    let boundingBox = null;
    for (const atomId of selection.atoms ?? []) {
      const reAtom = this.atoms.get(atomId);
      if (!reAtom) continue;
      const atomPositionPoint = reAtom.a.pp;
      const atomBox = new box2Abs.Box2Abs(atomPositionPoint, atomPositionPoint);
      boundingBox = boundingBox == null ? atomBox : box2Abs.Box2Abs.union(boundingBox, atomBox);
    }
    const selectionExceptAtoms = {
      ...selection
    };
    delete selectionExceptAtoms.atoms;
    const selectionExceptAtomsBoundingBox = this.getBoundingBoxForSelection(selectionExceptAtoms);
    if (selectionExceptAtomsBoundingBox) {
      boundingBox = boundingBox ? box2Abs.Box2Abs.union(boundingBox, selectionExceptAtomsBoundingBox) : selectionExceptAtomsBoundingBox;
    }
    return boundingBox?.centre();
  }
  getVBoxObj(selection) {
    if (isSelectionEmpty(selection)) {
      selection = this.getAllElementsAsSelectionMap();
    }
    let boundingBox = this.getBoundingBoxForSelection(selection);
    boundingBox = boundingBox || new box2Abs.Box2Abs(0, 0, 0, 0);
    return boundingBox;
  }
  getAllElementsAsSelectionMap() {
    const selection = {};
    Object.keys(ReStruct.maps).forEach(map => {
      selection[map] = Array.from(this[map].keys());
    });
    return selection;
  }
  getBoundingBoxForSelection(selection) {
    let boundingBox = null;
    Object.keys(ReStruct.maps).forEach(elementKey => {
      selection[elementKey]?.forEach(elementId => {
        const element = this[elementKey].get(elementId);
        if (element) {
          const box = element.getVBoxObj(this.render);
          if (box) {
            boundingBox = boundingBox ? box2Abs.Box2Abs.union(boundingBox, box) : box.clone();
          }
        }
      });
    });
    return boundingBox;
  }
  translate(d) {
    this.eachItem(item => item.visel.translate(d));
  }
  scale(s) {
    this.eachItem(item => scaleVisel(item.visel, s));
  }
  clearVisels() {
    this.eachItem(item => this.clearVisel(item.visel));
  }
  recalculateVisibleAtomsAndBonds() {
    this.visibleAtoms = new Map();
    this.visibleBonds = new Map();
    this.atoms.forEach((atom$1, aid) => {
      if ((!functionalGroup.FunctionalGroup.isAtomInContractedFunctionalGroup(atom$1.a, this.molecule.sgroups, this.molecule.functionalGroups) || this.molecule.getGroupFromAtomId(aid)?.getContractedPosition(this.molecule).atomId === aid) && !atom.Atom.isHiddenLeavingGroupAtom(this.molecule, aid)) {
        this.visibleAtoms.set(aid, atom$1);
      }
    });
    this.bonds.forEach((bond$1, bid) => {
      if (!functionalGroup.FunctionalGroup.isBondInContractedFunctionalGroup(bond$1.b, this.molecule.sgroups, this.molecule.functionalGroups) && !sgroup.SGroup.isBondInContractedSGroup(bond$1.b, this.molecule.sgroups) && !bond.Bond.isBondToHiddenLeavingGroup(this.molecule, bond$1.b)) {
        this.visibleBonds.set(bid, bond$1);
      }
    });
  }
  update(force) {
    force = force || !this.initialized;
    if (force || this.needRecalculateVisibleAtomsAndBonds) {
      this.recalculateVisibleAtomsAndBonds();
      this.needRecalculateVisibleAtomsAndBonds = false;
    }
    Object.keys(ReStruct.maps).forEach(map => {
      const mapChanged = this[map + 'Changed'];
      if (force) {
        this[map].forEach((_item, id) => mapChanged.set(id, 1));
      } else {
        mapChanged.forEach((_value, id) => {
          if (!this[map].has(id)) mapChanged.delete(id);
        });
      }
    });
    this.atomsChanged.forEach((_value, aid) => this.connectedComponentRemoveAtom(aid));
    const emptyFrags = this.frags.filter((fid, frag) => !frag.calcBBox(this.render.ctab, fid, this.render));
    emptyFrags.forEach((frag, fid) => {
      this.clearVisel(frag.visel);
      this.frags.delete(fid);
      this.molecule.frags.delete(fid);
    });
    Object.keys(ReStruct.maps).forEach(map => {
      const mapChanged = this[map + 'Changed'];
      mapChanged.forEach((_value, id) => {
        if (this[map].has(id) && this[map].get(id).visel) {
          this.clearVisel(this[map].get(id).visel);
        }
        this.structChanged = this.structChanged || mapChanged.get(id) > 0;
      });
    });
    this.sgroups.forEach(sgroup => {
      this.clearVisel(sgroup.visel);
      sgroup.hovering = null;
      sgroup.selectionPlate = null;
    });
    this.frags.forEach(frag => {
      this.clearVisel(frag.visel);
    });
    this.rgroups.forEach(rgroup => {
      this.clearVisel(rgroup.visel);
    });
    if (force) {
      this.clearConnectedComponents();
      this.molecule.initHalfBonds();
      this.molecule.initNeighbors();
    }
    const atomsChangedArray = Array.from(this.atomsChanged.keys());
    this.molecule.updateHalfBonds(atomsChangedArray);
    this.molecule.sortNeighbors(atomsChangedArray);
    this.assignConnectedComponents();
    this.initialized = true;
    this.verifyLoops();
    const updLoops = force || this.structChanged;
    if (updLoops) this.updateLoops();
    this.showAtoms();
    this.showBonds();
    this.showRgroupAttachmentPoints();
    if (updLoops) this.showLoops();
    this.showReactionSymbols();
    this.showSGroups();
    this.showFragments();
    this.showRGroups();
    this.showEnhancedFlags();
    this.showSimpleObjects();
    this.showTexts();
    this.showImages();
    this.showMultitailArrows();
    this.showHighlightOutlines();
    this.clearMarks();
    return true;
  }
  showHighlightOutlines() {
    this.highlightOutlinePaths.forEach(entry => entry.remove());
    this.highlightOutlinePaths = [];
    const namespace = 'http://www.w3.org/2000/svg';
    this.molecule.highlights.forEach(highlight => {
      if (!highlight.outline) {
        return;
      }
      const plates = [];
      const add = contour => {
        if (contour) {
          plates.push(contour);
        }
      };
      highlight.atoms.forEach(atomId => {
        add(this.atoms.get(atomId)?.getSelectionContour(this.render));
      });
      highlight.bonds.forEach(bondId => {
        add(this.bonds.get(bondId)?.getSelectionContour(this.render, true));
      });
      if (plates.length === 0) {
        return;
      }
      const parent = plates[0].node.parentNode;
      if (!parent) {
        plates.forEach(plate => plate.remove());
        return;
      }
      const filterId = this.ensureHighlightOutlineFilter();
      const group = document.createElementNS(namespace, 'g');
      group.setAttribute('filter', `url(#${filterId})`);
      group.setAttribute('pointer-events', 'none');
      plates.forEach(plate => {
        plate.node.setAttribute('fill', highlight.color);
        plate.node.setAttribute('stroke', 'none');
        group.appendChild(plate.node);
      });
      parent.appendChild(group);
      this.highlightOutlinePaths.push({
        remove: () => {
          plates.forEach(plate => plate.remove());
          group.remove();
        }
      });
    });
  }
  ensureHighlightOutlineFilter() {
    const filterId = 'ketcher-highlight-outline';
    const scale = this.render.options.microModeScale ?? 100;
    const ringRadius = String(scale / 20);
    const svg = this.render.paper.canvas;
    if (!svg) {
      return filterId;
    }
    const existingDilate = svg.querySelector(`#${filterId} feMorphology`);
    if (existingDilate) {
      existingDilate.setAttribute('radius', ringRadius);
      return filterId;
    }
    const namespace = 'http://www.w3.org/2000/svg';
    let defs = svg.querySelector('defs');
    if (!defs) {
      defs = document.createElementNS(namespace, 'defs');
      svg.insertBefore(defs, svg.firstChild);
    }
    const filter = document.createElementNS(namespace, 'filter');
    filter.setAttribute('id', filterId);
    filter.setAttribute('x', '-50%');
    filter.setAttribute('y', '-50%');
    filter.setAttribute('width', '200%');
    filter.setAttribute('height', '200%');
    const dilate = document.createElementNS(namespace, 'feMorphology');
    dilate.setAttribute('in', 'SourceGraphic');
    dilate.setAttribute('operator', 'dilate');
    dilate.setAttribute('radius', ringRadius);
    dilate.setAttribute('result', 'dilated');
    const ring = document.createElementNS(namespace, 'feComposite');
    ring.setAttribute('in', 'dilated');
    ring.setAttribute('in2', 'SourceAlpha');
    ring.setAttribute('operator', 'out');
    filter.appendChild(dilate);
    filter.appendChild(ring);
    defs.appendChild(filter);
    return filterId;
  }
  updateLoops() {
    this.reloops.forEach(reloop => {
      this.clearVisel(reloop.visel);
    });
    const ret = this.molecule.findLoops();
    ret.bondsToMark.forEach(bid => {
      this.markBond(bid, 1);
    });
    ret.newLoops.forEach(loopId => {
      const loop = this.molecule.loops.get(loopId);
      if (loop === undefined) return;
      this.reloops.set(loopId, new reloop["default"](loop));
    });
  }
  showLoops() {
    const options = this.render.options;
    this.reloops.forEach((reloop, rlid) => {
      reloop.show(this, rlid, options);
    });
  }
  showSimpleObjects() {
    const options = this.render.options;
    this.simpleObjectsChanged.forEach((_value, id) => {
      const simpleObject = this.simpleObjects.get(id);
      if (simpleObject) simpleObject.show(this, options);
    });
  }
  showTexts() {
    const options = this.render.options;
    this.textsChanged.forEach((_value, id) => {
      const text = this.texts.get(id);
      if (text) text.show(this, id, options);
    });
  }
  showReactionSymbols() {
    const options = this.render.options;
    this.rxnArrowsChanged.forEach((_value, id) => {
      const arrow = this.rxnArrows.get(id);
      if (arrow) arrow.show(this, id, options);
    });
    this.rxnPlusesChanged.forEach((_value, id) => {
      const plus = this.rxnPluses.get(id);
      if (plus) plus.show(this, id, options);
    });
  }
  showSGroups() {
    this.molecule.sGroupForest.getSGroupsBFS().reverse().forEach(id => {
      const resgroup = this.sgroups.get(id);
      if (!resgroup) return;
      resgroup.show(this);
    });
  }
  showFragments() {
    this.frags.forEach(frag => {
      const path = frag.draw(this.render);
      if (path) {
        this.addReObjectPath(generalEnumTypes.LayerMap.data, frag.visel, path, null, true);
      }
    });
  }
  showRGroups() {
    const options = this.render.options;
    this.rgroups.forEach((rgroup, id) => {
      rgroup.show(this, id, options);
    });
  }
  loopRemove(loopId) {
    const reloop = this.reloops.get(loopId);
    if (!reloop) {
      return;
    }
    this.clearVisel(reloop.visel);
    reloop.loop.hbs.forEach(hbid => {
      const hb = this.molecule.halfBonds.get(hbid);
      if (!hb) return;
      hb.loop = -1;
      this.markBond(hb.bid, 1);
      this.markAtom(hb.begin, 1);
    });
    this.reloops.delete(loopId);
    this.molecule.loops.delete(loopId);
  }
  verifyLoops() {
    this.reloops.forEach((reloop, rlid) => {
      if (!reloop.isValid(this.molecule, rlid)) this.loopRemove(rlid);
    });
  }
  getRGroupAttachmentPointsVBoxByAtomIds(atomsIds) {
    let allAtomAttachmentPointsVBox = null;
    atomsIds.forEach(atomId => {
      const attachmentPointIds = this.molecule.getRGroupAttachmentPointsByAtomId(atomId);
      const oneAtomAttachmentPointsVBox = attachmentPointIds.reduce((previousVBox, attachmentPointId) => {
        const attachmentPoint = this.rgroupAttachmentPoints.get(attachmentPointId);
        assert.assert(attachmentPoint != null);
        const currentVBox = attachmentPoint.getVBoxObj(this.render);
        return previousVBox && currentVBox ? box2Abs.Box2Abs.union(previousVBox, currentVBox) : currentVBox;
      }, null);
      if (allAtomAttachmentPointsVBox && oneAtomAttachmentPointsVBox) {
        allAtomAttachmentPointsVBox = box2Abs.Box2Abs.union(allAtomAttachmentPointsVBox, oneAtomAttachmentPointsVBox);
      } else {
        allAtomAttachmentPointsVBox = allAtomAttachmentPointsVBox ?? oneAtomAttachmentPointsVBox;
      }
    });
    return allAtomAttachmentPointsVBox;
  }
  showRgroupAttachmentPoints() {
    this.rgroupAttachmentPoints.forEach((_value, id) => {
      const rgroupAttachmentPoint = this.rgroupAttachmentPoints.get(id);
      if (rgroupAttachmentPoint?.visel) {
        this.clearVisel(rgroupAttachmentPoint.visel);
      }
      const attachedAtomId = rgroupAttachmentPoint?.item.atomId;
      const sgroup = this.molecule.getGroupFromAtomId(attachedAtomId);
      const isInsideContractedSGroup = Boolean(sgroup?.isContracted());
      if (isInsideContractedSGroup) {
        return;
      }
      rgroupAttachmentPoint?.show(this, id);
    });
  }
  showAtoms() {
    const options = this.render.options;
    this.atomsChanged.forEach((_value, aid) => {
      const atom = this.atoms.get(aid);
      if (atom) atom.show(this, aid, options);
    });
  }
  showEnhancedFlags() {
    const options = this.render.options;
    this.enhancedFlagsChanged.forEach((_value, chid) => {
      const flag = this.enhancedFlags.get(chid);
      if (flag) flag.show(this, chid, options);
    });
  }
  showBonds() {
    const options = this.render.options;
    this.bondsChanged.forEach((_value, bid) => {
      const bond = this.bonds.get(bid);
      if (bond) {
        bond.show(this, bid, options);
      }
    });
  }
  showImages() {
    const options = this.render.options;
    this.imagesChanged.forEach((_, id) => {
      const image = this.images.get(id);
      if (image) {
        image.show(this, options);
      }
    });
  }
  showMultitailArrows() {
    this.multitailArrowsChanged.forEach((_, id) => {
      const multitailArrow = this.multitailArrows.get(id);
      if (multitailArrow) {
        multitailArrow.show(this, this.render.options);
      }
    });
  }
  setSelection(selection) {
    const atoms = [];
    Object.keys(ReStruct.maps).forEach(map => {
      const [mapValues] = this[map].values();
      if (ReStruct.maps[map].isSelectable() || mapValues instanceof resgroup["default"]) {
        this[map].forEach((item, id) => {
          if (item instanceof reatom["default"]) {
            let sgroup;
            for (const sgId of item.a.sgs.values()) {
              sgroup = sgId;
            }
            atoms.push({
              selected: item.selected,
              sgroup
            });
          }
          if (item instanceof resgroup["default"] && functionalGroup.FunctionalGroup.isContractedFunctionalGroup(item?.item?.id, this.molecule.functionalGroups)) {
            const sGroupAtoms = atoms.filter(atom => atom.sgroup === item?.item?.id);
            item.selected = sGroupAtoms.length > 0 && sGroupAtoms.some(atom => atom.selected);
          }
          const selected = selection === undefined ? item.selected : selection?.[map]?.includes(id) ?? false;
          this.showItemSelection(item, selected);
        });
      }
    });
  }
  showItemSelection(item, selected) {
    const exists = isSelectionSvgObjectExists(item);
    item.selected = selected;
    if (item instanceof redatasgroupdata["default"]) item.sgroup.selected = selected;
    if (selected) {
      if (!exists) {
        const render = this.render;
        const options = render.options;
        const paper = render.paper;
        item.selectionPlate = item.makeSelectionPlate(this, paper, options);
        this.addReObjectPath(generalEnumTypes.LayerMap.selectionPlate, item.visel, item.selectionPlate);
        if (typeof item.makeAdditionalInfo === 'function') {
          item.additionalInfo = item.makeAdditionalInfo(this);
          this.addReObjectPath(generalEnumTypes.LayerMap.additionalInfo, item.visel, item.additionalInfo);
        }
      }
      if (item.selectionPlate) {
        item.selectionPlate.show();
        item.additionalInfo?.show();
        item.cip?.rectangle.attr({
          fill: '#7f7',
          stroke: '#7f7'
        });
        item.showPoints?.();
      }
    } else if (exists && item.selectionPlate) {
      item.selectionPlate.hide();
      item.hidePoints?.();
      item.additionalInfo?.hide();
      item.cip?.rectangle.attr({
        fill: '#fff',
        stroke: '#fff'
      });
    }
  }
  addSnappingBonds(bondId) {
    this.snappingBonds.push(bondId);
  }
  clearSnappingBonds() {
    this.snappingBonds = [];
  }
  isSnappingBond(bondId) {
    return this.snappingBonds.includes(bondId);
  }
}
function isSelectionEmpty(selection) {
  if (!selection) return true;
  const anySelection = Object.keys(ReStruct.maps).some(map => selection[map] && selection[map].length > 0);
  return !anySelection;
}
function scaleRPath(path, scaleFactor) {
  if (path.type === 'set') {
    const pathItems = Array.from({
      length: path.length
    }, (_, index) => path[index]);
    for (const pathItem of pathItems) {
      scaleRPath(pathItem, scaleFactor);
    }
  } else {
    if (path.attrs !== undefined) {
      if ('font-size' in path.attrs) {
        path.attr('font-size', path.attrs['font-size'] * scaleFactor);
      } else if ('stroke-width' in path.attrs) {
        path.attr('stroke-width', path.attrs['stroke-width'] * scaleFactor);
      }
    }
    path.scale(scaleFactor, scaleFactor, 0, 0);
  }
}
function scaleVisel(visel, s) {
  for (const viselPath of visel.paths) scaleRPath(viselPath, s);
}
function isSelectionSvgObjectExists(item) {
  return item && item.selectionPlate !== null && (!item.selectionPlate?.items && !item.selectionPlate?.removed || Array.isArray(item.selectionPlate?.items) && !item.selectionPlate[0]?.removed);
}

exports["default"] = ReStruct;
//# sourceMappingURL=restruct.js.map
