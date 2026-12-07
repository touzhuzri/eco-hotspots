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
import { Atom } from '../../../domain/entities/atom.modern.js';
import { Bond } from '../../../domain/entities/bond.modern.js';
import { Vec2 } from '../../../domain/entities/vec2.modern.js';
import '../operations/atom/index.modern.js';
import '../operations/bond/index.modern.js';
import '../../render/restruct/generalEnumTypes.modern.js';
import '../../../utilities/runAsyncAction.modern.js';
import { KetcherLogger } from '../../../utilities/KetcherLogger.modern.js';
import '../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../utilities/clipboardUtils.modern.js';
import '../operations/OperationType.modern.js';
import '../operations/descriptors.modern.js';
import '../../../domain/entities/fragment.modern.js';
import '../../../domain/constants/elements.modern.js';
import '../../../domain/constants/element.types.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/constants/chains.modern.js';
import '../../../domain/constants/monomers.modern.js';
import '../../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../../domain/entities/sgroup.modern.js';
import '../../../domain/entities/rxnArrow.modern.js';
import '../../../domain/entities/simpleObject.modern.js';
import { isNumber } from 'lodash';
import utils from '../shared/utils.modern.js';
import '../../../domain/entities/text.modern.js';
import '../../../domain/entities/Axis.modern.js';
import '../../formatters/types/ket.modern.js';
import '../../../domain/helpers/monomers.modern.js';
import '../../../domain/entities/multitailArrow.modern.js';
import '../tools/Zoom.modern.js';
import '../../../domain/types/monomers.modern.js';
import '../../../domain/types/entities.modern.js';
import '../../../domain/entities/AmbiguousMonomer.modern.js';
import '../../../domain/entities/monomer-chains/types.modern.js';
import '../tools/types.modern.js';
import '../../../domain/entities/CoreAtom.modern.js';
import '../operations/ifThen.modern.js';
import '../operations/fragment.modern.js';
import '../operations/fragmentStereoAtom.modern.js';
import { CalcImplicitH } from '../operations/calcimplicitH.modern.js';
import '../../render/restruct/showHydrogenLabels.modern.js';
import '../../render/renderers/constants.modern.js';
import '../../render/raphael-ext.modern.js';
import 'svgpath';
import '../../render/render.constants.modern.js';
import '../../render/restruct/reatom.modern.js';
import '../../render/restruct/rergroup.modern.js';
import '../shared/constants.modern.js';
import 'paper';
import 'lodash/fp';
import '../../render/restruct/remultitailArrow.modern.js';
import '../../render/notifyRenderComplete.modern.js';
import 'd3';
import '../editorEvents.modern.js';
import '../../../domain/AttachmentPoint.modern.js';
import '../../../domain/entities/CoreBond.modern.js';
import '../../render/renderers/BondPathRenderer/constants.modern.js';
import '../../render/renderers/ChemRenderer.modern.js';
import '../../render/renderers/PeptideRenderer.modern.js';
import '../../render/renderers/PhosphateRenderer.modern.js';
import '../../render/renderers/SugarRenderer.modern.js';
import '../../render/renderers/RNABaseRenderer.modern.js';
import '../../render/renderers/UnsplitNucleotideRenderer.modern.js';
import '../../render/renderers/SGroupRenderer.modern.js';
import '../../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.modern.js';
import '../../render/renderers/sequence/SequenceNodeRendererFactory.modern.js';
import '../../render/render.types.modern.js';
import '../operations/rgroupAttachmentPoint/index.modern.js';
import '../operations/sgroup/index.modern.js';
import { atomForNewBond, atomGetAttr } from './utils.modern.js';
import { fromAtomsAttrs, mergeSgroups } from './atom.modern.js';
import { fromBondAddition, fromBondsAttrs } from './bond.modern.js';
import { fromBondStereoUpdate } from './bondStereo.modern.js';
import { Action } from './action.modern.js';
import closest from '../shared/closest.modern.js';
import { fromAromaticTemplateOnBond } from './aromaticFusing.modern.js';
import { fromPaste } from './paste.modern.js';
import { fromSgroupAddition } from './sgroup.modern.js';
import { AtomAdd } from '../operations/atom/AtomAdd.modern.js';
import { BondAdd } from '../operations/bond/BondAdd.modern.js';
import { BondAttr } from '../operations/bond/BondAttr.modern.js';

const benzeneMoleculeName = 'Benzene';
const cyclopentadieneMoleculeName = 'Cyclopentadiene';
const benzeneDoubleBondIndexes = [2, 4];
function fromTemplateOnCanvas(restruct, template, pos, angle = 0, isPreview = true) {
  const [action, pasteItems, items] = fromPaste(restruct, template.molecule, pos, angle, isPreview);
  action.addOp(new CalcImplicitH(pasteItems.atoms).perform(restruct));
  return [action, pasteItems, items];
}
function extraBondAction(restruct, aid, angle) {
  let action = new Action();
  const frid = atomGetAttr(restruct, aid, 'fragment');
  let additionalAtom;
  if (angle === null) {
    const middleAtom = atomForNewBond(restruct, aid);
    const actionRes = fromBondAddition(restruct, {
      type: 1
    }, aid, middleAtom.atom, undefined, middleAtom.pos.get_xy0());
    action = actionRes[0];
    action.operations.reverse();
    additionalAtom = actionRes[2];
  } else {
    const pivotAtom = restruct.molecule.atoms.get(aid);
    if (!pivotAtom) {
      KetcherLogger.error(`template.ts::extraBondAction: atom ${aid} not found`);
      return {
        action,
        aid1: aid
      };
    }
    const operation = new AtomAdd({
      label: 'C',
      fragment: frid
    }, new Vec2(1, 0).rotate(angle).add(pivotAtom.pp).get_xy0());
    action.addOp(operation.perform(restruct));
    const newAtomId = operation.data.aid;
    if (!isNumber(newAtomId)) {
      KetcherLogger.error('template.ts::extraBondAction: atom id was not assigned after AtomAdd');
      return {
        action,
        aid1: aid
      };
    }
    action.addOp(new BondAdd(aid, newAtomId, {
      type: 1
    }).perform(restruct));
    additionalAtom = newAtomId;
  }
  return {
    action,
    aid1: additionalAtom
  };
}
function fromTemplateOnAtom(restruct, template, aid, angle, extraBond, isPreview = false) {
  let action = new Action();
  const tmpl = template.molecule;
  const struct = restruct.molecule;
  const isTmplSingleGroup = template.molecule.isSingleGroup();
  let atom = struct.atoms.get(aid);
  if (!atom) {
    KetcherLogger.error(`template.ts::fromTemplateOnAtom: atom ${aid} not found`);
    return [action, {
      atoms: [],
      bonds: []
    }];
  }
  const clickedAtom = atom;
  let aid1 = aid;
  let delta;
  if (extraBond) {
    const extraRes = extraBondAction(restruct, aid, angle);
    action = extraRes.action;
    aid1 = extraRes.aid1;
    const atom1 = struct.atoms.get(aid1);
    if (!atom1) {
      KetcherLogger.error(`template.ts::fromTemplateOnAtom: extra bond atom ${aid1} not found`);
      return [action, {
        atoms: [],
        bonds: []
      }];
    }
    atom = atom1;
    delta = utils.calcAngle(clickedAtom.pp, atom.pp) - template.angle0;
  } else {
    delta = (angle ?? utils.calcAngle(atom.pp, atomForNewBond(restruct, aid).pos)) - template.angle0;
  }
  const map = new Map();
  const tmplAttachAtom = tmpl.atoms.get(template.aid);
  if (!tmplAttachAtom) {
    KetcherLogger.error(`template.ts::fromTemplateOnAtom: template attachment atom ${template.aid} not found`);
    return [action, {
      atoms: [],
      bonds: []
    }];
  }
  const xy0 = tmplAttachAtom.pp;
  const frid = atomGetAttr(restruct, aid, 'fragment');
  const pasteItems = {
    atoms: [],
    bonds: []
  };
  tmpl.atoms.forEach((a, id) => {
    const attrs = Atom.getAttrHash(a);
    attrs.fragment = frid;
    if (id === template.aid) {
      action.mergeWith(fromAtomsAttrs(restruct, aid1, attrs, true));
      map.set(id, aid1);
      pasteItems.atoms.push(aid1);
    } else {
      const v = Vec2.diff(a.pp, xy0).rotate(delta).add(atom.pp);
      const operation = new AtomAdd(attrs, v.get_xy0()).perform(restruct);
      action.addOp(operation);
      map.set(id, operation.data.aid);
      pasteItems.atoms.push(operation.data.aid);
    }
  });
  if (!isTmplSingleGroup) mergeSgroups(action, restruct, pasteItems.atoms, aid);
  tmpl.bonds.forEach(bond => {
    const operation = new BondAdd(map.get(bond.begin), map.get(bond.end), bond).perform(restruct);
    action.addOp(operation);
    new BondAttr(operation.data.bid, 'isPreview', isPreview).perform(restruct);
    pasteItems.bonds.push(operation.data.bid);
  });
  tmpl.sgroups.forEach(sg => {
    const newsgid = restruct.molecule.sgroups.newId();
    const sgAtoms = sg.atoms.map(aid => map.get(aid));
    const attachmentPoints = sg.cloneAttachmentPoints(map);
    const sgAction = fromSgroupAddition(restruct, sg.type, sgAtoms, {
      ...sg.data,
      expanded: isPreview ? true : sg.data.expanded
    }, newsgid, attachmentPoints, atom.pp, sg.type === 'SUP' ? sg.isExpanded() : null, sg.data.name);
    sgAction.operations.reverse();
    sgAction.operations.forEach(oper => {
      action.addOp(oper);
    });
  });
  action.operations.reverse();
  action.addOp(new CalcImplicitH([...pasteItems.atoms, aid]).perform(restruct));
  if (pasteItems.bonds.length) {
    const firstPastedBond = restruct.molecule.bonds.get(pasteItems.bonds[0]);
    if (!firstPastedBond) {
      KetcherLogger.error(`template.ts::fromTemplateOnAtom: pasted bond ${pasteItems.bonds[0]} not found`);
      return [action, pasteItems];
    }
    action.mergeWith(fromBondStereoUpdate(restruct, firstPastedBond));
  }
  return [action, pasteItems];
}
function fromTemplateOnBondAction(restruct, template, bid, events, flip, force, isPreview = false) {
  if (!force) return fromTemplateOnBond(restruct, template, bid, flip);
  const simpleFusing = (restruct, template, bid) => fromTemplateOnBond(restruct, template, bid, flip, isPreview);
  return fromAromaticTemplateOnBond(restruct, template, bid, events, simpleFusing);
}
function getConnectingBond(template, struct, bondId, bond) {
  const isBenzeneTemplate = template.name === benzeneMoleculeName;
  const isCyclopentadieneTemplate = template.name === cyclopentadieneMoleculeName;
  if (template.bonds.size && (isBenzeneTemplate || isCyclopentadieneTemplate)) {
    const {
      beginBondIds,
      endBondIds
    } = Bond.getBondNeighbourIds(struct, bondId);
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
      return Bond.getBenzeneConnectingBondType(bond, beginBond, endBond);
    }
    if (isCyclopentadieneTemplate) {
      return Bond.getCyclopentadieneFusingBondType(bond, beginBond, endBond);
    }
  }
  return null;
}
function placeTemplateAtoms(restruct, tmpl, struct, tmplBond, tmplBegin, bond, atomsMap, frid, angle, scale, action, pasteItems) {
  const bondBeginAtom = struct.atoms.get(bond.begin);
  if (!bondBeginAtom) {
    KetcherLogger.error(`template.ts::placeTemplateAtoms: bond begin atom ${bond.begin} not found`);
    return;
  }
  tmpl.atoms.forEach((atom, id) => {
    const attrs = Atom.getAttrHash(atom);
    attrs.fragment = frid;
    if (id === tmplBond.begin || id === tmplBond.end) {
      const mappedAtomId = atomsMap.get(id);
      if (mappedAtomId === undefined) {
        KetcherLogger.error(`template.ts::placeTemplateAtoms: mapped atom for template atom ${id} not found`);
        return;
      }
      action.mergeWith(fromAtomsAttrs(restruct, mappedAtomId, attrs, true));
      return;
    }
    const v = Vec2.diff(atom.pp, tmplBegin.pp).rotate(angle).scaled(scale).add(bondBeginAtom.pp);
    const mergeA = closest.atom(restruct, v, null, 0.1);
    if (mergeA === null) {
      const operation = new AtomAdd(attrs, v).perform(restruct);
      action.addOp(operation);
      atomsMap.set(id, operation.data.aid);
      pasteItems.atoms.push(operation.data.aid);
    } else {
      atomsMap.set(id, mergeA.id);
      const mappedAtomId = atomsMap.get(id);
      if (mappedAtomId === undefined) {
        KetcherLogger.error(`template.ts::placeTemplateAtoms: mapped atom for template atom ${id} not found after merge`);
        return;
      }
      action.mergeWith(fromAtomsAttrs(restruct, mappedAtomId, attrs, true));
    }
  });
  mergeSgroups(action, restruct, pasteItems.atoms, bond.begin);
}
function placeTemplateBonds(restruct, tmpl, struct, tmplBond, bond, bid, atomsMap, fusingBondType, isPreview, action, pasteItems) {
  const isFusingBenzeneBySpecialRules = fusingBondType !== null;
  tmpl.bonds.forEach((tBond, tBondIndex) => {
    const beginAtomId = atomsMap.get(tBond.begin);
    const endAtomId = atomsMap.get(tBond.end);
    if (beginAtomId === undefined || endAtomId === undefined) {
      KetcherLogger.error(`template.ts::placeTemplateBonds: mapped atoms for template bond (${tBond.begin}, ${tBond.end}) not found`);
      return;
    }
    const existId = struct.findBondId(beginAtomId, endAtomId);
    let previewBondId;
    if (existId === null) {
      const operation = new BondAdd(beginAtomId, endAtomId, tBond).perform(restruct);
      action.addOp(operation);
      const newBondId = operation.data.bid;
      previewBondId = newBondId;
      if (isFusingBenzeneBySpecialRules) {
        const isBenzeneTemplate = tmpl.name === benzeneMoleculeName;
        const isCyclopentadieneTemplate = tmpl.name === cyclopentadieneMoleculeName;
        if (isBenzeneTemplate) {
          const newBondType = benzeneDoubleBondIndexes.includes(tBondIndex) ? Bond.PATTERN.TYPE.DOUBLE : Bond.PATTERN.TYPE.SINGLE;
          action.addOp(new BondAttr(newBondId, 'type', newBondType).perform(restruct));
        }
        if (isCyclopentadieneTemplate) {
          const {
            beginBondIds,
            endBondIds
          } = Bond.getBondNeighbourIds(struct, bid);
          const bondBegin = struct.bonds.get(beginBondIds[0]);
          const bondEnd = struct.bonds.get(endBondIds[0]);
          const newBondType = Bond.getCyclopentadieneDoubleBondIndexes(bond, bondBegin, bondEnd).includes(tBondIndex) ? Bond.PATTERN.TYPE.DOUBLE : Bond.PATTERN.TYPE.SINGLE;
          action.addOp(new BondAttr(newBondId, 'type', newBondType).perform(restruct));
        }
      }
      pasteItems.bonds.push(newBondId);
    } else {
      const commonBond = bond.type > tmplBond.type ? bond : tmplBond;
      action.mergeWith(fromBondsAttrs(restruct, existId, commonBond, true));
      if (isFusingBenzeneBySpecialRules && fusingBondType) {
        action.addOp(new BondAttr(bid, 'type', fusingBondType).perform(restruct));
      }
      previewBondId = bid;
    }
    action.addOp(new BondAttr(previewBondId, 'isPreview', isPreview).perform(restruct));
  });
}
function applyTemplatePostProcessing(restruct, bond, pasteItems, action) {
  if (pasteItems.atoms.length) {
    action.addOp(new CalcImplicitH([bond.begin, bond.end, ...pasteItems.atoms]).perform(restruct));
  }
  if (pasteItems.bonds.length) {
    const firstPastedBond = restruct.molecule.bonds.get(pasteItems.bonds[0]);
    if (!firstPastedBond) {
      KetcherLogger.error(`template.ts::applyTemplatePostProcessing: pasted bond ${pasteItems.bonds[0]} not found`);
      return;
    }
    action.mergeWith(fromBondStereoUpdate(restruct, firstPastedBond));
  }
}
function fromTemplateOnBond(restruct, template, bid, flip, isPreview = false) {
  const action = new Action();
  const tmpl = template.molecule;
  const struct = restruct.molecule;
  const bond = struct.bonds.get(bid);
  const tmplBond = tmpl.bonds.get(template.bid);
  if (!bond || !tmplBond) {
    KetcherLogger.error(`template.ts::fromTemplateOnBond: bond ${bid} or template bond ${template.bid} not found`);
    return [action, {
      atoms: [],
      bonds: []
    }];
  }
  const tmplBegin = tmpl.atoms.get(flip ? tmplBond.end : tmplBond.begin);
  if (!tmplBegin) {
    KetcherLogger.error(`template.ts::fromTemplateOnBond: template begin atom not found`);
    return [action, {
      atoms: [],
      bonds: []
    }];
  }
  const atomsMap = new Map([[tmplBond.begin, flip ? bond.end : bond.begin], [tmplBond.end, flip ? bond.begin : bond.end]]);
  const bondAtoms = {
    begin: flip ? tmplBond.end : tmplBond.begin,
    end: flip ? tmplBond.begin : tmplBond.end
  };
  const mergeParams = utils.mergeBondsParams(struct, bond, tmpl, bondAtoms);
  if (!mergeParams) return [action, {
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
  placeTemplateAtoms(restruct, tmpl, struct, tmplBond, tmplBegin, bond, atomsMap, frid, angle, scale, action, pasteItems);
  const fusingBondType = getConnectingBond(tmpl, struct, bid, bond);
  placeTemplateBonds(restruct, tmpl, struct, tmplBond, bond, bid, atomsMap, fusingBondType, isPreview, action, pasteItems);
  applyTemplatePostProcessing(restruct, bond, pasteItems, action);
  action.operations.reverse();
  return [action, pasteItems];
}

export { fromTemplateOnAtom, fromTemplateOnBondAction, fromTemplateOnCanvas };
//# sourceMappingURL=template.modern.js.map
