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

var pool = require('../../entities/pool.js');
var sgroup = require('../../entities/sgroup.js');
var vec2 = require('../../entities/vec2.js');
var sGroupAttachmentPoint = require('../../entities/sGroupAttachmentPoint.js');
var utils = require('./utils.js');
require('../../../utilities/runAsyncAction.js');
require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
var assert = require('../../../utilities/assert.js');

function readKeyValuePairs(str, valueString) {
  const ret = new pool.Pool();
  const partition = utils["default"].partitionLineFixed(str, 3, true);
  const count = utils["default"].parseDecimalInt(partition[0]);
  for (let i = 0; i < count; ++i) {
    const key = utils["default"].parseDecimalInt(partition[2 * i + 1]) - 1;
    const value = valueString ? partition[2 * i + 2].trim() : utils["default"].parseDecimalInt(partition[2 * i + 2]);
    ret.set(key, value);
  }
  return ret;
}
function readKeyMultiValuePairs(str, valueString) {
  const ret = [];
  const partition = utils["default"].partitionLineFixed(str, 3, true);
  const count = utils["default"].parseDecimalInt(partition[0]);
  for (let i = 0; i < count; ++i) {
    ret.push([utils["default"].parseDecimalInt(partition[2 * i + 1]) - 1, valueString ? partition[2 * i + 2].trim() : utils["default"].parseDecimalInt(partition[2 * i + 2])]);
  }
  return ret;
}
function postLoadMul(sgroup$1, mol, atomMap) {
  if (!mol || !atomMap) return;
  sgroup$1.data.mul = Number(sgroup$1.data.subscript);
  const atomReductionMap = {};
  sgroup$1.atoms = sgroup.SGroup.filterAtoms(sgroup$1.atoms, atomMap);
  sgroup$1.patoms = sgroup.SGroup.filterAtoms(sgroup$1.patoms, atomMap);
  for (let k = 1; k < sgroup$1.data.mul; ++k) {
    for (let m = 0; m < sgroup$1.patoms.length; ++m) {
      const raid = sgroup$1.atoms[k * sgroup$1.patoms.length + m];
      if (raid < 0) continue;
      if (sgroup$1.patoms[m] < 0) throw new Error('parent atom missing');
      atomReductionMap[raid] = sgroup$1.patoms[m];
    }
  }
  sgroup$1.patoms = sgroup.SGroup.removeNegative(sgroup$1.patoms);
  const patomsMap = identityMap(sgroup$1.patoms);
  const bondsToRemove = [];
  mol.bonds.forEach((bond, bid) => {
    const beginIn = bond.begin in atomReductionMap;
    const endIn = bond.end in atomReductionMap;
    const endInPatoms = bond.end in patomsMap;
    const beginInPatoms = bond.begin in patomsMap;
    if (beginIn && endIn || beginIn && endInPatoms || endIn && beginInPatoms) {
      bondsToRemove.push(bid);
    } else if (beginIn) bond.begin = atomReductionMap[bond.begin];else if (endIn) bond.end = atomReductionMap[bond.end];
  });
  for (const bondId of bondsToRemove) {
    mol.bonds.delete(bondId);
  }
  for (const a in atomReductionMap) {
    mol.atoms.delete(+a);
    atomMap[a] = -1;
  }
  sgroup$1.atoms = sgroup$1.patoms;
  sgroup$1.patoms = null;
}
function postLoadSru(sgroup) {
  sgroup.data.connectivity = (sgroup.data.connectivity || 'EU').trim().toLowerCase();
  sgroup.data.subtype = (sgroup.data.subtype || '').trim().toLowerCase();
}
function postLoadSup(sgroup) {
  sgroup.data.name = (sgroup.data.subscript || '').trim();
  sgroup.data.subscript = '';
}
function postLoadGen(sgroup, _mol, _atomMap) {
  sgroup.data.connectivity = (sgroup.data.connectivity || 'eu').trim().toLowerCase();
  sgroup.data.subtype = (sgroup.data.subtype || '').trim().toLowerCase();
}
function postLoadDat(sgroup$1, mol) {
  if (!sgroup$1.data.absolute && mol) {
    if (!sgroup$1.pp) {
      throw new Error('SGroup pp is not set');
    }
    sgroup$1.pp = sgroup$1.pp.add(sgroup.SGroup.getMassCentre(mol, sgroup$1.atoms));
  }
}
function postLoadMon(_sgroup) {
}
function postLoadMer(_sgroup) {
}
function postLoadCop(sgroup) {
  postLoadGen(sgroup);
}
function postLoadCro(_sgroup) {
}
function postLoadMod(_sgroup) {
}
function postLoadGra(_sgroup) {
}
function postLoadCom(_sgroup) {
}
function postLoadMix(_sgroup) {
}
function postLoadFor(_sgroup) {
}
function postLoadAny(_sgroup) {
}
const postLoadMap = {
  SUP: postLoadSup,
  MUL: postLoadMul,
  SRU: postLoadSru,
  MON: postLoadMon,
  MER: postLoadMer,
  COP: postLoadCop,
  CRO: postLoadCro,
  MOD: postLoadMod,
  GRA: postLoadGra,
  COM: postLoadCom,
  MIX: postLoadMix,
  FOR: postLoadFor,
  DAT: postLoadDat,
  ANY: postLoadAny,
  GEN: postLoadGen
};
const allowedSGroupTypes = new Set(Object.keys(postLoadMap));
function loadSGroup(mol, sg, atomMap) {
  sg.id = mol.sgroups.add(sg);
  if (allowedSGroupTypes.has(sg.type)) {
    const handler = postLoadMap[sg.type];
    if (typeof handler === 'function') {
      handler(sg, mol, atomMap);
    }
  }
  for (const atomId of sg.atoms) {
    const atom = mol.atoms.get(atomId);
    if (atom) atom.sgs.add(sg.id);
  }
  if (sg.type === 'DAT') mol.sGroupForest.insert(sg, -1, []);else mol.sGroupForest.insert(sg);
  return sg.id;
}
function initSGroup(sGroups, propData) {
  const kv = readKeyValuePairs(propData, true);
  for (const [key, type] of kv) {
    const sg = new sgroup.SGroup(type);
    sg.number = key;
    sGroups[key] = sg;
  }
}
function applySGroupProp(sGroups, propName, propData, numeric, core) {
  const kv = readKeyValuePairs(propData, !numeric);
  for (const key of kv.keys()) {
    (core ? sGroups[key] : sGroups[key].data)[propName] = kv.get(key);
  }
}
function applySGroupArrayProp(sGroups, propName, propData, shift) {
  const sid = utils["default"].parseDecimalInt(propData.slice(1, 4)) - 1;
  const num = utils["default"].parseDecimalInt(propData.slice(4, 8));
  let part = toIntArray(utils["default"].partitionLineFixed(propData.slice(8), 3, true));
  if (part.length !== num) throw new Error('File format invalid');
  if (shift) part = part.map(v => v + shift);
  sGroups[sid][propName] = sGroups[sid][propName].concat(part);
}
function applyDataSGroupName(sg, name) {
  sg.data.fieldName = name;
}
function applyDataSGroupExpand(sg, expanded) {
  sg.data.expanded = expanded;
}
function applyDataSGroupQuery(sg, query) {
  sg.data.query = query;
}
function applyDataSGroupQueryOp(sg, queryOp) {
  sg.data.queryOp = queryOp;
}
function applyDataSGroupDesc(sGroups, propData) {
  const split = utils["default"].partitionLine(propData, [4, 31, 2, 20, 2, 3], false);
  const id = utils["default"].parseDecimalInt(split[0]) - 1;
  const fieldName = split[1].trim();
  const fieldType = split[2].trim();
  const units = split[3].trim();
  const query = split[4].trim();
  const queryOp = split[5].trim();
  const sGroup = sGroups[id];
  sGroup.data.fieldType = fieldType;
  sGroup.data.fieldName = fieldName;
  sGroup.data.units = units;
  sGroup.data.query = query;
  sGroup.data.queryOp = queryOp;
}
function applyDataSGroupInfo(sg, propData) {
  const split = utils["default"].partitionLine(propData, [10 , 10 , 4 , 1 , 1 , 1 , 3 , 3 , 3 , 3 , 2 , 3 , 2 ], false);
  const x = Number.parseFloat(split[0]);
  const y = Number.parseFloat(split[1]);
  const attached = split[3].trim() === 'A';
  const absolute = split[4].trim() === 'A';
  const showUnits = split[5].trim() === 'U';
  const nCharsRaw = split[7].trim();
  const nCharsToDisplay = nCharsRaw === 'ALL' ? -1 : utils["default"].parseDecimalInt(nCharsRaw);
  const tagChar = split[10].trim();
  const daspPos = utils["default"].parseDecimalInt(split[11].trim());
  sg.pp = new vec2.Vec2(x, -y);
  sg.data.attached = attached;
  sg.data.absolute = absolute;
  sg.data.showUnits = showUnits;
  sg.data.nCharsToDisplay = nCharsToDisplay;
  sg.data.tagChar = tagChar;
  sg.data.daspPos = daspPos;
}
function applyDataSGroupInfoLine(sGroups, propData) {
  const id = utils["default"].parseDecimalInt(propData.substring(0, 4)) - 1;
  const sg = sGroups[id];
  applyDataSGroupInfo(sg, propData.substring(5));
}
function applyDataSGroupData(sg, data, finalize) {
  sg.data.fieldValue = (sg.data.fieldValue || '') + data;
  if (finalize) {
    sg.data.fieldValue = trimRight(sg.data.fieldValue);
    if (sg.data.fieldValue.startsWith('"') && sg.data.fieldValue.endsWith('"')) {
      sg.data.fieldValue = sg.data.fieldValue.substring(1, sg.data.fieldValue.length - 1);
    }
  }
}
function applyDataSGroupDataLine(sGroups, propData, finalize) {
  const id = utils["default"].parseDecimalInt(propData.substring(0, 5)) - 1;
  const data = propData.substring(5);
  const sg = sGroups[id];
  applyDataSGroupData(sg, data, finalize);
}
function toIntArray(strArray) {
  const ret = [];
  for (let j = 0; j < strArray.length; ++j) {
    ret[j] = utils["default"].parseDecimalInt(strArray[j]);
  }
  return ret;
}
function trimRight(str) {
  return str.trimEnd();
}
function identityMap(array) {
  const map = {};
  for (const item of array) map[item] = item;
  return map;
}
function parseSGroupSAPLineV2000(ctabString) {
  const [, sss, nn6] = utils["default"].partitionLine(ctabString.slice(0, 7), [1, 3, 3], false);
  const chunksNumberInLine = utils["default"].parseDecimalInt(nn6);
  assert.assert(chunksNumberInLine <= 6);
  const sGroupId = utils["default"].parseDecimalInt(sss) - 1;
  const attachmentPointsStr = ctabString.slice(7);
  const attachmentPoints = [];
  for (let i = 0; i < chunksNumberInLine; i++) {
    const CHUNK_SIZE = 11;
    const stringForParse = attachmentPointsStr.slice(i * CHUNK_SIZE);
    const CHUNK_PARTS_LENGTHS = [1, 3, 1, 3, 1, 2];
    const [, iii,, ooo,, cc] = utils["default"].partitionLine(stringForParse, CHUNK_PARTS_LENGTHS, false);
    const atomId = utils["default"].parseDecimalInt(iii) - 1;
    assert.assert(atomId >= 0);
    const leaveAtomParsedId = utils["default"].parseDecimalInt(ooo);
    const leaveAtomId = leaveAtomParsedId > 0 ? leaveAtomParsedId - 1 : undefined;
    attachmentPoints.push(new sGroupAttachmentPoint.SGroupAttachmentPoint(atomId, leaveAtomId, cc));
  }
  return {
    sGroupId,
    attachmentPoints
  };
}
var sGroup = {
  readKeyValuePairs,
  readKeyMultiValuePairs,
  loadSGroup,
  initSGroup,
  applySGroupProp,
  applySGroupArrayProp,
  applyDataSGroupName,
  applyDataSGroupQuery,
  applyDataSGroupQueryOp,
  applyDataSGroupDesc,
  applyDataSGroupInfo,
  applyDataSGroupData,
  applyDataSGroupInfoLine,
  applyDataSGroupDataLine,
  applyDataSGroupExpand,
  parseSGroupSAPLineV2000
};

exports["default"] = sGroup;
//# sourceMappingURL=parseSGroup.js.map
