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
var bond$1 = require('../../../domain/entities/bond.js');
var vec2 = require('../../../domain/entities/vec2.js');
require('../operations/atom/index.js');
require('../operations/bond/index.js');
require('../../render/restruct/generalEnumTypes.js');
require('../../../utilities/runAsyncAction.js');
var KetcherLogger = require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
require('../operations/OperationType.js');
require('../operations/descriptors.js');
require('../../../domain/entities/fragment.js');
require('../../../domain/constants/elements.js');
require('../../../domain/constants/element.types.js');
require('../../../domain/constants/generics.js');
require('../../../domain/constants/chains.js');
require('../../../domain/constants/monomers.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
require('../../../domain/entities/sgroup.js');
require('../../../domain/entities/rxnArrow.js');
require('../../../domain/entities/simpleObject.js');
var _ = require('lodash');
var utils = require('../shared/utils.js');
require('../../../domain/entities/text.js');
require('../../../domain/entities/Axis.js');
require('../../formatters/types/ket.js');
require('../../../domain/helpers/monomers.js');
require('../../../domain/entities/multitailArrow.js');
require('../tools/Zoom.js');
require('../../../domain/types/monomers.js');
require('../../../domain/types/entities.js');
require('../../../domain/entities/AmbiguousMonomer.js');
require('../../../domain/entities/monomer-chains/types.js');
require('../tools/types.js');
require('../../../domain/entities/CoreAtom.js');
require('../operations/ifThen.js');
require('../operations/fragment.js');
require('../operations/fragmentStereoAtom.js');
var calcimplicitH = require('../operations/calcimplicitH.js');
require('../../render/restruct/showHydrogenLabels.js');
require('../../render/renderers/constants.js');
require('../../render/raphael-ext.js');
require('svgpath');
require('../../render/render.constants.js');
require('../../render/restruct/reatom.js');
require('../../render/restruct/rergroup.js');
require('../shared/constants.js');
require('paper');
require('lodash/fp');
require('../../render/restruct/remultitailArrow.js');
require('../../render/notifyRenderComplete.js');
require('d3');
require('../editorEvents.js');
require('../../../domain/AttachmentPoint.js');
require('../../../domain/entities/CoreBond.js');
require('../../render/renderers/BondPathRenderer/constants.js');
require('../../render/renderers/ChemRenderer.js');
require('../../render/renderers/PeptideRenderer.js');
require('../../render/renderers/PhosphateRenderer.js');
require('../../render/renderers/SugarRenderer.js');
require('../../render/renderers/RNABaseRenderer.js');
require('../../render/renderers/UnsplitNucleotideRenderer.js');
require('../../render/renderers/SGroupRenderer.js');
require('../../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.js');
require('../../render/renderers/sequence/SequenceNodeRendererFactory.js');
require('../../render/render.types.js');
require('../operations/rgroupAttachmentPoint/index.js');
require('../operations/sgroup/index.js');
var utils$1 = require('./utils.js');
var atom$1 = require('./atom.js');
var bond = require('./bond.js');
var bondStereo = require('./bondStereo.js');
var action = require('./action.js');
var closest = require('../shared/closest.js');
var aromaticFusing = require('./aromaticFusing.js');
var paste = require('./paste.js');
var sgroup = require('./sgroup.js');
var AtomAdd = require('../operations/atom/AtomAdd.js');
var BondAdd = require('../operations/bond/BondAdd.js');
var BondAttr = require('../operations/bond/BondAttr.js');

const benzeneMoleculeName = 'Benzene';
const cyclopentadieneMoleculeName = 'Cyclopentadiene';
const benzeneDoubleBondIndexes = [2, 4];
function fromTemplateOnCanvas(restruct, template, pos, angle = 0, isPreview = true) {
  const [action, pasteItems, items] = paste.fromPaste(restruct, template.molecule, pos, angle, isPreview);
  action.addOp(new calcimplicitH.CalcImplicitH(pasteItems.atoms).perform(restruct));
  return [action, pasteItems, items];
}
function extraBondAction(restruct, aid, angle) {
  let action$1 = new action.Action();
  const frid = utils$1.atomGetAttr(restruct, aid, 'fragment');
  let additionalAtom;
  if (angle === null) {
    const middleAtom = utils$1.atomForNewBond(restruct, aid);
    const actionRes = bond.fromBondAddition(restruct, {
      type: 1
    }, aid, middleAtom.atom, undefined, middleAtom.pos.get_xy0());
    action$1 = actionRes[0];
    action$1.operations.reverse();
    additionalAtom = actionRes[2];
  } else {
    const pivotAtom = restruct.molecule.atoms.get(aid);
    if (!pivotAtom) {
      KetcherLogger.KetcherLogger.error(`template.ts::extraBondAction: atom ${aid} not found`);
      return {
        action: action$1,
        aid1: aid
      };
    }
    const operation = new AtomAdd.AtomAdd({
      label: 'C',
      fragment: frid
    }, new vec2.Vec2(1, 0).rotate(angle).add(pivotAtom.pp).get_xy0());
    action$1.addOp(operation.perform(restruct));
    const newAtomId = operation.data.aid;
    if (!_.isNumber(newAtomId)) {
      KetcherLogger.KetcherLogger.error('template.ts::extraBondAction: atom id was not assigned after AtomAdd');
      return {
        action: action$1,
        aid1: aid
      };
    }
    action$1.addOp(new BondAdd.BondAdd(aid, newAtomId, {
      type: 1
    }).perform(restruct));
    additionalAtom = newAtomId;
  }
  return {
    action: action$1,
    aid1: additionalAtom
  };
}
function fromTemplateOnAtom(restruct, template, aid, angle, extraBond, isPreview = false) {
  let action$1 = new action.Action();
  const tmpl = template.molecule;
  const struct = restruct.molecule;
  const isTmplSingleGroup = template.molecule.isSingleGroup();
  let atom$2 = struct.atoms.get(aid);
  if (!atom$2) {
    KetcherLogger.KetcherLogger.error(`template.ts::fromTemplateOnAtom: atom ${aid} not found`);
    return [action$1, {
      atoms: [],
      bonds: []
    }];
  }
  const clickedAtom = atom$2;
  let aid1 = aid;
  let delta;
  if (extraBond) {
    const extraRes = extraBondAction(restruct, aid, angle);
    action$1 = extraRes.action;
    aid1 = extraRes.aid1;
    const atom1 = struct.atoms.get(aid1);
    if (!atom1) {
      KetcherLogger.KetcherLogger.error(`template.ts::fromTemplateOnAtom: extra bond atom ${aid1} not found`);
      return [action$1, {
        atoms: [],
        bonds: []
      }];
    }
    atom$2 = atom1;
    delta = utils["default"].calcAngle(clickedAtom.pp, atom$2.pp) - template.angle0;
  } else {
    delta = (angle ?? utils["default"].calcAngle(atom$2.pp, utils$1.atomForNewBond(restruct, aid).pos)) - template.angle0;
  }
  const map = new Map();
  const tmplAttachAtom = tmpl.atoms.get(template.aid);
  if (!tmplAttachAtom) {
    KetcherLogger.KetcherLogger.error(`template.ts::fromTemplateOnAtom: template attachment atom ${template.aid} not found`);
    return [action$1, {
      atoms: [],
      bonds: []
    }];
  }
  const xy0 = tmplAttachAtom.pp;
  const frid = utils$1.atomGetAttr(restruct, aid, 'fragment');
  const pasteItems = {
    atoms: [],
    bonds: []
  };
  tmpl.atoms.forEach((a, id) => {
    const attrs = atom.Atom.getAttrHash(a);
    attrs.fragment = frid;
    if (id === template.aid) {
      action$1.mergeWith(atom$1.fromAtomsAttrs(restruct, aid1, attrs, true));
      map.set(id, aid1);
      pasteItems.atoms.push(aid1);
    } else {
      const v = vec2.Vec2.diff(a.pp, xy0).rotate(delta).add(atom$2.pp);
      const operation = new AtomAdd.AtomAdd(attrs, v.get_xy0()).perform(restruct);
      action$1.addOp(operation);
      map.set(id, operation.data.aid);
      pasteItems.atoms.push(operation.data.aid);
    }
  });
  if (!isTmplSingleGroup) atom$1.mergeSgroups(action$1, restruct, pasteItems.atoms, aid);
  tmpl.bonds.forEach(bond => {
    const operation = new BondAdd.BondAdd(map.get(bond.begin), map.get(bond.end), bond).perform(restruct);
    action$1.addOp(operation);
    new BondAttr.BondAttr(operation.data.bid, 'isPreview', isPreview).perform(restruct);
    pasteItems.bonds.push(operation.data.bid);
  });
  tmpl.sgroups.forEach(sg => {
    const newsgid = restruct.molecule.sgroups.newId();
    const sgAtoms = sg.atoms.map(aid => map.get(aid));
    const attachmentPoints = sg.cloneAttachmentPoints(map);
    const sgAction = sgroup.fromSgroupAddition(restruct, sg.type, sgAtoms, {
      ...sg.data,
      expanded: isPreview ? true : sg.data.expanded
    }, newsgid, attachmentPoints, atom$2.pp, sg.type === 'SUP' ? sg.isExpanded() : null, sg.data.name);
    sgAction.operations.reverse();
    sgAction.operations.forEach(oper => {
      action$1.addOp(oper);
    });
  });
  action$1.operations.reverse();
  action$1.addOp(new calcimplicitH.CalcImplicitH([...pasteItems.atoms, aid]).perform(restruct));
  if (pasteItems.bonds.length) {
    const firstPastedBond = restruct.molecule.bonds.get(pasteItems.bonds[0]);
    if (!firstPastedBond) {
      KetcherLogger.KetcherLogger.error(`template.ts::fromTemplateOnAtom: pasted bond ${pasteItems.bonds[0]} not found`);
      return [action$1, pasteItems];
    }
    action$1.mergeWith(bondStereo.fromBondStereoUpdate(restruct, firstPastedBond));
  }
  return [action$1, pasteItems];
}
function fromTemplateOnBondAction(restruct, template, bid, events, flip, force, isPreview = false) {
  if (!force) return fromTemplateOnBond(restruct, template, bid, flip);
  const simpleFusing = (restruct, template, bid) => fromTemplateOnBond(restruct, template, bid, flip, isPreview);
  return aromaticFusing.fromAromaticTemplateOnBond(restruct, template, bid, events, simpleFusing);
}
function getConnectingBond(template, struct, bondId, bond) {
  const isBenzeneTemplate = template.name === benzeneMoleculeName;
  const isCyclopentadieneTemplate = template.name === cyclopentadieneMoleculeName;
  if (template.bonds.size && (isBenzeneTemplate || isCyclopentadieneTemplate)) {
    const {
      beginBondIds,
      endBondIds
    } = bond$1.Bond.getBondNeighbourIds(struct, bondId);
    const isOnlyTwoConnectingBonds = beginBondIds.length === 1 && endBondIds.length === 1;
    if (!isOnlyTwoConnectingBonds) {
      return null;
    }
    const beginBond = struct.bonds.get(beginBondIds[0]);
    const endBond = struct.bonds.get(endBondIds[0]);
    if (!beginBond || !endBond) {
      throw new Error('Incorrect bond id was provided');
    }
    if (isBenzeneTemplate) {
      return bond$1.Bond.getBenzeneConnectingBondType(bond, beginBond, endBond);
    }
    if (isCyclopentadieneTemplate) {
      return bond$1.Bond.getCyclopentadieneFusingBondType(bond, beginBond, endBond);
    }
  }
  return null;
}
function placeTemplateAtoms(restruct, tmpl, struct, tmplBond, tmplBegin, bond, atomsMap, frid, angle, scale, action, pasteItems) {
  const bondBeginAtom = struct.atoms.get(bond.begin);
  if (!bondBeginAtom) {
    KetcherLogger.KetcherLogger.error(`template.ts::placeTemplateAtoms: bond begin atom ${bond.begin} not found`);
    return;
  }
  tmpl.atoms.forEach((atom$2, id) => {
    const attrs = atom.Atom.getAttrHash(atom$2);
    attrs.fragment = frid;
    if (id === tmplBond.begin || id === tmplBond.end) {
      const mappedAtomId = atomsMap.get(id);
      if (mappedAtomId === undefined) {
        KetcherLogger.KetcherLogger.error(`template.ts::placeTemplateAtoms: mapped atom for template atom ${id} not found`);
        return;
      }
      action.mergeWith(atom$1.fromAtomsAttrs(restruct, mappedAtomId, attrs, true));
      return;
    }
    const v = vec2.Vec2.diff(atom$2.pp, tmplBegin.pp).rotate(angle).scaled(scale).add(bondBeginAtom.pp);
    const mergeA = closest["default"].atom(restruct, v, null, 0.1);
    if (mergeA === null) {
      const operation = new AtomAdd.AtomAdd(attrs, v).perform(restruct);
      action.addOp(operation);
      atomsMap.set(id, operation.data.aid);
      pasteItems.atoms.push(operation.data.aid);
    } else {
      atomsMap.set(id, mergeA.id);
      const mappedAtomId = atomsMap.get(id);
      if (mappedAtomId === undefined) {
        KetcherLogger.KetcherLogger.error(`template.ts::placeTemplateAtoms: mapped atom for template atom ${id} not found after merge`);
        return;
      }
      action.mergeWith(atom$1.fromAtomsAttrs(restruct, mappedAtomId, attrs, true));
    }
  });
  atom$1.mergeSgroups(action, restruct, pasteItems.atoms, bond.begin);
}
function placeTemplateBonds(restruct, tmpl, struct, tmplBond, bond$2, bid, atomsMap, fusingBondType, isPreview, action, pasteItems) {
  const isFusingBenzeneBySpecialRules = fusingBondType !== null;
  tmpl.bonds.forEach((tBond, tBondIndex) => {
    const beginAtomId = atomsMap.get(tBond.begin);
    const endAtomId = atomsMap.get(tBond.end);
    if (beginAtomId === undefined || endAtomId === undefined) {
      KetcherLogger.KetcherLogger.error(`template.ts::placeTemplateBonds: mapped atoms for template bond (${tBond.begin}, ${tBond.end}) not found`);
      return;
    }
    const existId = struct.findBondId(beginAtomId, endAtomId);
    let previewBondId;
    if (existId === null) {
      const operation = new BondAdd.BondAdd(beginAtomId, endAtomId, tBond).perform(restruct);
      action.addOp(operation);
      const newBondId = operation.data.bid;
      previewBondId = newBondId;
      if (isFusingBenzeneBySpecialRules) {
        const isBenzeneTemplate = tmpl.name === benzeneMoleculeName;
        const isCyclopentadieneTemplate = tmpl.name === cyclopentadieneMoleculeName;
        if (isBenzeneTemplate) {
          const newBondType = benzeneDoubleBondIndexes.includes(tBondIndex) ? bond$1.Bond.PATTERN.TYPE.DOUBLE : bond$1.Bond.PATTERN.TYPE.SINGLE;
          action.addOp(new BondAttr.BondAttr(newBondId, 'type', newBondType).perform(restruct));
        }
        if (isCyclopentadieneTemplate) {
          const {
            beginBondIds,
            endBondIds
          } = bond$1.Bond.getBondNeighbourIds(struct, bid);
          const bondBegin = struct.bonds.get(beginBondIds[0]);
          const bondEnd = struct.bonds.get(endBondIds[0]);
          const newBondType = bond$1.Bond.getCyclopentadieneDoubleBondIndexes(bond$2, bondBegin, bondEnd).includes(tBondIndex) ? bond$1.Bond.PATTERN.TYPE.DOUBLE : bond$1.Bond.PATTERN.TYPE.SINGLE;
          action.addOp(new BondAttr.BondAttr(newBondId, 'type', newBondType).perform(restruct));
        }
      }
      pasteItems.bonds.push(newBondId);
    } else {
      const commonBond = bond$2.type > tmplBond.type ? bond$2 : tmplBond;
      action.mergeWith(bond.fromBondsAttrs(restruct, existId, commonBond, true));
      if (isFusingBenzeneBySpecialRules && fusingBondType) {
        action.addOp(new BondAttr.BondAttr(bid, 'type', fusingBondType).perform(restruct));
      }
      previewBondId = bid;
    }
    action.addOp(new BondAttr.BondAttr(previewBondId, 'isPreview', isPreview).perform(restruct));
  });
}
function applyTemplatePostProcessing(restruct, bond, pasteItems, action) {
  if (pasteItems.atoms.length) {
    action.addOp(new calcimplicitH.CalcImplicitH([bond.begin, bond.end, ...pasteItems.atoms]).perform(restruct));
  }
  if (pasteItems.bonds.length) {
    const firstPastedBond = restruct.molecule.bonds.get(pasteItems.bonds[0]);
    if (!firstPastedBond) {
      KetcherLogger.KetcherLogger.error(`template.ts::applyTemplatePostProcessing: pasted bond ${pasteItems.bonds[0]} not found`);
      return;
    }
    action.mergeWith(bondStereo.fromBondStereoUpdate(restruct, firstPastedBond));
  }
}
function fromTemplateOnBond(restruct, template, bid, flip, isPreview = false) {
  const action$1 = new action.Action();
  const tmpl = template.molecule;
  const struct = restruct.molecule;
  const bond = struct.bonds.get(bid);
  const tmplBond = tmpl.bonds.get(template.bid);
  if (!bond || !tmplBond) {
    KetcherLogger.KetcherLogger.error(`template.ts::fromTemplateOnBond: bond ${bid} or template bond ${template.bid} not found`);
    return [action$1, {
      atoms: [],
      bonds: []
    }];
  }
  const tmplBegin = tmpl.atoms.get(flip ? tmplBond.end : tmplBond.begin);
  if (!tmplBegin) {
    KetcherLogger.KetcherLogger.error(`template.ts::fromTemplateOnBond: template begin atom not found`);
    return [action$1, {
      atoms: [],
      bonds: []
    }];
  }
  const atomsMap = new Map([[tmplBond.begin, flip ? bond.end : bond.begin], [tmplBond.end, flip ? bond.begin : bond.end]]);
  const bondAtoms = {
    begin: flip ? tmplBond.end : tmplBond.begin,
    end: flip ? tmplBond.begin : tmplBond.end
  };
  const mergeParams = utils["default"].mergeBondsParams(struct, bond, tmpl, bondAtoms);
  if (!mergeParams) return [action$1, {
    atoms: [],
    bonds: []
  }];
  const {
    angle,
    scale
  } = mergeParams;
  const frid = struct.getBondFragment(bid);
  const pasteItems = {
    atoms: [],
    bonds: []
  };
  placeTemplateAtoms(restruct, tmpl, struct, tmplBond, tmplBegin, bond, atomsMap, frid, angle, scale, action$1, pasteItems);
  const fusingBondType = getConnectingBond(tmpl, struct, bid, bond);
  placeTemplateBonds(restruct, tmpl, struct, tmplBond, bond, bid, atomsMap, fusingBondType, isPreview, action$1, pasteItems);
  applyTemplatePostProcessing(restruct, bond, pasteItems, action$1);
  action$1.operations.reverse();
  return [action$1, pasteItems];
}

exports.fromTemplateOnAtom = fromTemplateOnAtom;
exports.fromTemplateOnBondAction = fromTemplateOnBondAction;
exports.fromTemplateOnCanvas = fromTemplateOnCanvas;
//# sourceMappingURL=template.js.map
