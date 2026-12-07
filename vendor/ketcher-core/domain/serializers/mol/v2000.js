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

var atom = require('../../entities/atom.js');
var atomList = require('../../entities/atomList.js');
var bond = require('../../entities/bond.js');
var pool = require('../../entities/pool.js');
var rgroup = require('../../entities/rgroup.js');
var rgroupAttachmentPoint = require('../../entities/rgroupAttachmentPoint.js');
var sgroup = require('../../entities/sgroup.js');
var struct = require('../../entities/struct.js');
var vec2 = require('../../entities/vec2.js');
var elements = require('../../constants/elements.js');
require('../../constants/element.types.js');
require('../../constants/generics.js');
require('../../constants/chains.js');
require('../../constants/monomers.js');
var parseSGroup = require('./parseSGroup.js');
var utils = require('./utils.js');

function parseAtomLine(atomLine) {
  const atomSplit = utils["default"].partitionLine(atomLine, utils["default"].fmtInfo.atomLinePartition);
  const params = {
    pp: new vec2.Vec2(Number.parseFloat(atomSplit[0]), -Number.parseFloat(atomSplit[1]), Number.parseFloat(atomSplit[2])),
    label: atomSplit[4].trim(),
    explicitValence: utils["default"].fmtInfo.valenceMap[utils["default"].parseDecimalInt(atomSplit[10])],
    massDifference: utils["default"].parseDecimalInt(atomSplit[5]),
    charge: utils["default"].fmtInfo.chargeMap[utils["default"].parseDecimalInt(atomSplit[6])],
    hCount: utils["default"].parseDecimalInt(atomSplit[8]),
    stereoCare: utils["default"].parseDecimalInt(atomSplit[9]) !== 0,
    aam: utils["default"].parseDecimalInt(atomSplit[14]),
    invRet: utils["default"].parseDecimalInt(atomSplit[15]),
    exactChangeFlag: utils["default"].parseDecimalInt(atomSplit[16])
  };
  return new atom.Atom(params);
}
function parseBondLine(bondLine) {
  const bondSplit = utils["default"].partitionLine(bondLine, utils["default"].fmtInfo.bondLinePartition);
  const params = {
    begin: utils["default"].parseDecimalInt(bondSplit[0]) - 1,
    end: utils["default"].parseDecimalInt(bondSplit[1]) - 1,
    type: utils["default"].fmtInfo.bondTypeMap[utils["default"].parseDecimalInt(bondSplit[2])],
    stereo: utils["default"].fmtInfo.bondStereoMap[utils["default"].parseDecimalInt(bondSplit[3])],
    xxx: bondSplit[4],
    topology: utils["default"].fmtInfo.bondTopologyMap[utils["default"].parseDecimalInt(bondSplit[5])],
    reactingCenterStatus: utils["default"].parseDecimalInt(bondSplit[6])
  };
  return new bond.Bond(params);
}
function parseAtomListLine(atomListLine) {
  const split = utils["default"].partitionLine(atomListLine, utils["default"].fmtInfo.atomListHeaderPartition);
  const number = utils["default"].parseDecimalInt(split[0]) - 1;
  const notList = split[2].trim() === 'T';
  const count = utils["default"].parseDecimalInt(split[4].trim());
  const ids = atomListLine.slice(utils["default"].fmtInfo.atomListHeaderLength);
  const list = [];
  const itemLength = utils["default"].fmtInfo.atomListHeaderItemLength;
  for (let i = 0; i < count; ++i) {
    list[i] = utils["default"].parseDecimalInt(ids.slice(i * itemLength, (i + 1) * itemLength - 1));
  }
  return {
    aid: number,
    atomList: new atomList.AtomList({
      notList,
      ids: list
    })
  };
}
function handleAliasProperty(line, ctabLines, shift, props) {
  const propValue = ctabLines[shift];
  const isPseudo = /'.+'/.test(propValue);
  const propType = isPseudo ? 'pseudo' : 'alias';
  if (!props.get(propType)) {
    props.set(propType, new pool.Pool());
  }
  const aliasPool = props.get(propType);
  if (aliasPool) {
    aliasPool.set(utils["default"].parseDecimalInt(line.slice(3)) - 1, propValue);
  }
}
function handleSimpleAtomProperty(propName, propertyData, props) {
  if (!props.get(propName)) {
    props.set(propName, parseSGroup["default"].readKeyValuePairs(propertyData, false));
  }
}
function handleSubstitutionProperty(propertyData, props) {
  if (!props.get('substitutionCount')) {
    props.set('substitutionCount', new pool.Pool());
  }
  const subLabels = props.get('substitutionCount');
  if (!subLabels) {
    return;
  }
  const arrs = parseSGroup["default"].readKeyMultiValuePairs(propertyData, false);
  for (const a2r of arrs) {
    subLabels.set(a2r[0], a2r[1]);
  }
}
function handleRGroupProperty(propertyData, props) {
  if (!props.get('rglabel')) {
    props.set('rglabel', new pool.Pool());
  }
  const rglabels = props.get('rglabel');
  if (!rglabels) {
    return;
  }
  const a2rs = parseSGroup["default"].readKeyMultiValuePairs(propertyData, false);
  for (const a2r of a2rs) {
    const rg = Number(a2r[1]);
    rglabels.set(a2r[0], (rglabels.get(a2r[0]) || 0) | 1 << rg - 1);
  }
}
function handleRGroupLogic(propertyData, rLogic) {
  const data = propertyData.slice(4);
  const rgid = utils["default"].parseDecimalInt(data.slice(0, 3).trim());
  const iii = utils["default"].parseDecimalInt(data.slice(4, 7).trim());
  const hhh = utils["default"].parseDecimalInt(data.slice(8, 11).trim());
  const ooo = data.slice(12).trim();
  const logic = {
    resth: hhh === 1,
    range: ooo
  };
  if (iii > 0) {
    logic.ifthen = iii;
  }
  rLogic[rgid] = logic;
}
function handleAtomListProperty(propertyData, props) {
  const pool$1 = parsePropertyLineAtomList(utils["default"].partitionLine(propertyData, [1, 3, 3, 1, 1, 1]), utils["default"].partitionLineFixed(propertyData.slice(10), 4, false));
  if (!props.get('atomList')) {
    props.set('atomList', new pool.Pool());
  }
  if (!props.get('label')) {
    props.set('label', new pool.Pool());
  }
  const labelPool = props.get('label');
  const atomListPool = props.get('atomList');
  if (!labelPool || !atomListPool) {
    return;
  }
  pool$1.forEach((atomList, aid) => {
    labelPool.set(aid, 'L#');
    atomListPool.set(aid, atomList);
  });
}
function handleSGroupDataProperty(type, propertyData, sGroups) {
  const sid = utils["default"].parseDecimalInt(propertyData.slice(0, 4)) - 1;
  const value = propertyData.slice(4).trim();
  if (type === 'SMT') {
    sGroups[sid].data.subscript = value;
  } else {
    sGroups[sid].data.class = value;
  }
}
function handleSGroupExpandedProperty(propertyData, sGroups) {
  const expandedSGroups = propertyData.slice(7).trim().split('   ');
  expandedSGroups.forEach(eg => {
    const sGroupId = Number(eg) - 1;
    sGroups[sGroupId].data.expanded = true;
  });
}
function handleSGroupAttachmentProperty(propertyData, sGroups) {
  const {
    sGroupId,
    attachmentPoints
  } = parseSGroup["default"].parseSGroupSAPLineV2000(propertyData);
  attachmentPoints.forEach(attachmentPoint => {
    sGroups[sGroupId].addAttachmentPoint(attachmentPoint);
  });
}
function processMPropertyLine(type, propertyData, props, sGroups, rLogic) {
  switch (type) {
    case 'END':
      return true;
    case 'CHG':
      handleSimpleAtomProperty('charge', propertyData, props);
      break;
    case 'RAD':
      handleSimpleAtomProperty('radical', propertyData, props);
      break;
    case 'ISO':
      handleSimpleAtomProperty('isotope', propertyData, props);
      break;
    case 'RBC':
      handleSimpleAtomProperty('ringBondCount', propertyData, props);
      break;
    case 'SUB':
      handleSubstitutionProperty(propertyData, props);
      break;
    case 'UNS':
      handleSimpleAtomProperty('unsaturatedAtom', propertyData, props);
      break;
    case 'RGP':
      handleRGroupProperty(propertyData, props);
      break;
    case 'LOG':
      handleRGroupLogic(propertyData, rLogic);
      break;
    case 'APO':
      handleSimpleAtomProperty('attachmentPoints', propertyData, props);
      break;
    case 'ALS':
      handleAtomListProperty(propertyData, props);
      break;
    case 'STY':
      parseSGroup["default"].initSGroup(sGroups, propertyData);
      break;
    case 'SST':
      parseSGroup["default"].applySGroupProp(sGroups, 'subtype', propertyData);
      break;
    case 'SLB':
      parseSGroup["default"].applySGroupProp(sGroups, 'label', propertyData, true);
      break;
    case 'SPL':
      parseSGroup["default"].applySGroupProp(sGroups, 'parent', propertyData, true, true);
      break;
    case 'SCN':
      parseSGroup["default"].applySGroupProp(sGroups, 'connectivity', propertyData);
      break;
    case 'SAL':
      parseSGroup["default"].applySGroupArrayProp(sGroups, 'atoms', propertyData, -1);
      break;
    case 'SBL':
      parseSGroup["default"].applySGroupArrayProp(sGroups, 'bonds', propertyData, -1);
      break;
    case 'SPA':
      parseSGroup["default"].applySGroupArrayProp(sGroups, 'patoms', propertyData, -1);
      break;
    case 'SMT':
    case 'SCL':
      handleSGroupDataProperty(type, propertyData, sGroups);
      break;
    case 'SDT':
      parseSGroup["default"].applyDataSGroupDesc(sGroups, propertyData);
      break;
    case 'SDD':
      parseSGroup["default"].applyDataSGroupInfoLine(sGroups, propertyData);
      break;
    case 'SCD':
      parseSGroup["default"].applyDataSGroupDataLine(sGroups, propertyData, false);
      break;
    case 'SED':
      parseSGroup["default"].applyDataSGroupDataLine(sGroups, propertyData, true);
      break;
    case 'SDS':
      handleSGroupExpandedProperty(propertyData, sGroups);
      break;
    case 'SAP':
      handleSGroupAttachmentProperty(propertyData, sGroups);
      break;
  }
  return false;
}
function parsePropertyLines(_ctab, ctabLines, shift, end, sGroups, rLogic) {
  const props = new Map();
  while (shift < end) {
    const line = ctabLines[shift];
    if (line.startsWith('A')) {
      handleAliasProperty(line, ctabLines, ++shift, props);
    } else if (line.startsWith('M')) {
      const type = line.slice(3, 6);
      const propertyData = line.slice(6);
      const shouldBreak = processMPropertyLine(type, propertyData, props, sGroups, rLogic);
      if (shouldBreak) {
        break;
      }
    }
    ++shift;
  }
  return props;
}
function applyAtomProp(atoms, values, propId) {
  values.forEach((propVal, aid) => {
    const atom = atoms.get(aid);
    if (atom) {
      atom[propId] = propVal;
    }
  });
}
function createRGroupAttachmentPointsFromAtoms(struct) {
  struct.atoms.forEach((atom$1, atomId) => {
    if (!atom$1.attachmentPoints) {
      return;
    }
    const attachmentPoints = atom$1.attachmentPoints;
    if (attachmentPoints === atom.AttachmentPoints.FirstSideOnly) {
      struct.rgroupAttachmentPoints.add(new rgroupAttachmentPoint.RGroupAttachmentPoint(atomId, 'primary'));
    } else if (attachmentPoints === atom.AttachmentPoints.SecondSideOnly) {
      struct.rgroupAttachmentPoints.add(new rgroupAttachmentPoint.RGroupAttachmentPoint(atomId, 'secondary'));
    } else if (attachmentPoints === atom.AttachmentPoints.BothSides) {
      struct.rgroupAttachmentPoints.add(new rgroupAttachmentPoint.RGroupAttachmentPoint(atomId, 'primary'));
      struct.rgroupAttachmentPoints.add(new rgroupAttachmentPoint.RGroupAttachmentPoint(atomId, 'secondary'));
    }
  });
}
function parseCTabV2000(ctabLines, countsSplit, ignoreChiralFlag) {
  const ctab = new struct.Struct();
  let i;
  const atomCount = utils["default"].parseDecimalInt(countsSplit[0]);
  const bondCount = utils["default"].parseDecimalInt(countsSplit[1]);
  const atomListCount = utils["default"].parseDecimalInt(countsSplit[2]);
  const isAbs = utils["default"].parseDecimalInt(countsSplit[4]) === 1 || ignoreChiralFlag;
  const isAnd = utils["default"].parseDecimalInt(countsSplit[4]) === 0 && !ignoreChiralFlag;
  const stextLinesCount = utils["default"].parseDecimalInt(countsSplit[5]);
  const propertyLinesCount = utils["default"].parseDecimalInt(countsSplit[10]);
  let shift = 0;
  const atomLines = ctabLines.slice(shift, shift + atomCount);
  shift += atomCount;
  const bondLines = ctabLines.slice(shift, shift + bondCount);
  shift += bondCount;
  const atomListLines = ctabLines.slice(shift, shift + atomListCount);
  shift += atomListCount + stextLinesCount;
  const atoms = atomLines.map(parseAtomLine);
  atoms.forEach(atom => ctab.atoms.add(atom));
  const bonds = bondLines.map(parseBondLine);
  bonds.forEach(bond => {
    const beginAtom = ctab.atoms.get(bond.begin);
    if (beginAtom) {
      if (bond.stereo && isAbs) {
        beginAtom.stereoLabel = atom.StereoLabel.Abs;
      }
      if (bond.stereo && isAnd) {
        beginAtom.stereoLabel = `${atom.StereoLabel.And}1`;
      }
    }
    ctab.bonds.add(bond);
  });
  const atomLists = atomListLines.map(parseAtomListLine);
  atomLists.forEach(pair => {
    const atom = ctab.atoms.get(pair.aid);
    if (!atom) {
      throw new Error('Atom index out of range for atom list');
    }
    atom.atomList = pair.atomList;
    atom.label = 'L#';
  });
  const sGroups = {};
  const rLogic = {};
  const props = parsePropertyLines(ctab, ctabLines, shift, Math.min(ctabLines.length, shift + propertyLinesCount), sGroups, rLogic);
  props.forEach((values, propId) => {
    applyAtomProp(ctab.atoms, values, propId);
  });
  const atomMap = {};
  let sid;
  for (sid in sGroups) {
    const sg = sGroups[sid];
    if (sg.type === 'DAT' && sg.atoms.length === 0) {
      const parent = sGroups[sid].parent;
      if (parent >= 0) {
        const psg = sGroups[parent - 1];
        if (psg.type === 'GEN') sg.atoms = [].slice.call(psg.atoms);
      }
    }
  }
  for (sid in sGroups) parseSGroup["default"].loadSGroup(ctab, sGroups[sid], atomMap);
  const emptyGroups = [];
  for (sid in sGroups) {
    sgroup.SGroup.filter(ctab, sGroups[sid], atomMap);
    if (sGroups[sid].atoms.length === 0 && !sGroups[sid].allAtoms) {
      emptyGroups.push(+sid);
    }
  }
  for (i = 0; i < emptyGroups.length; ++i) {
    ctab.sGroupForest.remove(emptyGroups[i]);
    ctab.sgroups.delete(emptyGroups[i]);
  }
  for (const id in rLogic) {
    const rgid = Number.parseInt(id, 10);
    ctab.rgroups.set(rgid, new rgroup.RGroup(rLogic[rgid]));
  }
  createRGroupAttachmentPointsFromAtoms(ctab);
  return ctab;
}
function parseRg2000(ctabLines, ignoreChiralFlag) {
  ctabLines = ctabLines.slice(7);
  if (ctabLines[0].trim() !== '$CTAB') throw new Error('RGFile format invalid');
  let i = 1;
  while (!ctabLines[i].startsWith('$')) i++;
  if (ctabLines[i].trim() !== '$END CTAB') {
    throw new Error('RGFile format invalid');
  }
  const coreLines = ctabLines.slice(1, i);
  ctabLines = ctabLines.slice(i + 1);
  const fragmentLines = {};
  while (true) {
    if (ctabLines.length === 0) throw new Error('Unexpected end of file');
    let line = ctabLines[0].trim();
    if (line === '$END MOL') {
      break;
    }
    if (line !== '$RGP') throw new Error('RGFile format invalid');
    const rgid = Number.parseInt(ctabLines[1].trim(), 10);
    fragmentLines[rgid] = [];
    ctabLines = ctabLines.slice(2);
    while (true) {
      if (ctabLines.length === 0) throw new Error('Unexpected end of file');
      line = ctabLines[0].trim();
      if (line === '$END RGP') {
        ctabLines = ctabLines.slice(1);
        break;
      }
      if (line !== '$CTAB') throw new Error('RGFile format invalid');
      i = 1;
      while (!ctabLines[i].startsWith('$')) i++;
      if (ctabLines[i].trim() !== '$END CTAB') {
        throw new Error('RGFile format invalid');
      }
      fragmentLines[rgid].push(ctabLines.slice(1, i));
      ctabLines = ctabLines.slice(i + 1);
    }
  }
  const core = parseCTab(coreLines, ignoreChiralFlag);
  const frag = {};
  {
    for (const strId in fragmentLines) {
      const id = Number.parseInt(strId, 10);
      frag[id] = [];
      for (const fragmentLine of fragmentLines[id]) {
        frag[id].push(parseCTab(fragmentLine, ignoreChiralFlag));
      }
    }
  }
  return utils["default"].rgMerge(core, frag);
}
function parseRxn2000(ctabLines, shouldReactionRelayout, ignoreChiralFlag) {
  ctabLines = ctabLines.slice(4);
  const countsSplit = utils["default"].partitionLine(ctabLines[0], utils["default"].fmtInfo.rxnItemsPartition);
  const nReactants = utils["default"].parseDecimalInt(countsSplit[0]);
  const nProducts = utils["default"].parseDecimalInt(countsSplit[1]);
  const nAgents = utils["default"].parseDecimalInt(countsSplit[2]);
  ctabLines = ctabLines.slice(1);
  const mols = [];
  while (ctabLines.length > 0 && ctabLines[0].startsWith('$MOL')) {
    ctabLines = ctabLines.slice(1);
    let n = 0;
    while (n < ctabLines.length && !ctabLines[n].startsWith('$MOL')) n++;
    const lines = ctabLines.slice(0, n);
    let struct;
    if (lines[0].startsWith('$MDL')) {
      struct = parseRg2000(lines, ignoreChiralFlag);
    } else {
      struct = parseCTab(lines.slice(3), ignoreChiralFlag);
      struct.name = lines[0].trim();
    }
    mols.push(struct);
    ctabLines = ctabLines.slice(n);
  }
  return utils["default"].rxnMerge(mols, nReactants, nProducts, nAgents, shouldReactionRelayout);
}
function parseCTab(ctabLines, ignoreChiralFlag) {
  const countsSplit = utils["default"].partitionLine(ctabLines[0], utils["default"].fmtInfo.countsLinePartition);
  ctabLines = ctabLines.slice(1);
  return parseCTabV2000(ctabLines, countsSplit, ignoreChiralFlag);
}
function labelsListToIds(labels) {
  const ids = [];
  for (const label of labels) {
    const element = elements.Elements.get(label.trim());
    if (element) {
      ids.push(element.number);
    }
  }
  return ids;
}
function parsePropertyLineAtomList(hdr, lst) {
  const aid = utils["default"].parseDecimalInt(hdr[1]) - 1;
  const count = utils["default"].parseDecimalInt(hdr[2]);
  const notList = hdr[4].trim() === 'T';
  const ids = labelsListToIds(lst.slice(0, count));
  const ret = new pool.Pool();
  ret.set(aid, new atomList.AtomList({
    notList,
    ids
  }));
  return ret;
}
var v2000 = {
  parseCTabV2000,
  parseRg2000,
  parseRxn2000
};

exports["default"] = v2000;
//# sourceMappingURL=v2000.js.map
