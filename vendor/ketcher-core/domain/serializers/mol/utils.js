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

var bond = require('../../entities/bond.js');
var rxnArrow = require('../../entities/rxnArrow.js');
var rxnPlus = require('../../entities/rxnPlus.js');
var struct = require('../../entities/struct.js');
var vec2 = require('../../entities/vec2.js');
var rgroup = require('../../entities/rgroup.js');
var fragment = require('../../entities/fragment.js');

var FragmentType;
(function (FragmentType) {
  FragmentType[FragmentType["None"] = 0] = "None";
  FragmentType[FragmentType["Reactant"] = 1] = "Reactant";
  FragmentType[FragmentType["Product"] = 2] = "Product";
  FragmentType[FragmentType["Agent"] = 3] = "Agent";
})(FragmentType || (FragmentType = {}));
function paddedNum(number, width, precision) {
  const parsedNumber = Number.parseFloat(String(number));
  const numStr = parsedNumber.toFixed(precision || 0).replace(',', '.');
  if (numStr.length > width) throw new Error('number does not fit');
  return numStr.padStart(width);
}
function parseDecimalInt(str) {
  const val = Number.parseInt(str, 10);
  return Number.isNaN(val) ? 0 : val;
}
function partitionLine(str, parts, withspace = false) {
  const res = [];
  for (let i = 0, shift = 0; i < parts.length; ++i) {
    res.push(str.slice(shift, shift + parts[i]));
    if (withspace) shift++;
    shift += parts[i];
  }
  return res;
}
function partitionLineFixed(str, itemLength, withspace = false) {
  const res = [];
  const step = withspace ? itemLength + 1 : itemLength;
  let shift = 0;
  while (shift < str.length) {
    res.push(str.slice(shift, shift + itemLength));
    shift += step;
  }
  return res;
}
const fmtInfo = {
  bondTypeMap: {
    1: bond.Bond.PATTERN.TYPE.SINGLE,
    2: bond.Bond.PATTERN.TYPE.DOUBLE,
    3: bond.Bond.PATTERN.TYPE.TRIPLE,
    4: bond.Bond.PATTERN.TYPE.AROMATIC,
    5: bond.Bond.PATTERN.TYPE.SINGLE_OR_DOUBLE,
    6: bond.Bond.PATTERN.TYPE.SINGLE_OR_AROMATIC,
    7: bond.Bond.PATTERN.TYPE.DOUBLE_OR_AROMATIC,
    8: bond.Bond.PATTERN.TYPE.ANY,
    9: bond.Bond.PATTERN.TYPE.DATIVE,
    10: bond.Bond.PATTERN.TYPE.HYDROGEN
  },
  bondStereoMap: {
    0: bond.Bond.PATTERN.STEREO.NONE,
    1: bond.Bond.PATTERN.STEREO.UP,
    4: bond.Bond.PATTERN.STEREO.EITHER,
    6: bond.Bond.PATTERN.STEREO.DOWN,
    3: bond.Bond.PATTERN.STEREO.CIS_TRANS
  },
  v30bondStereoMap: {
    0: bond.Bond.PATTERN.STEREO.NONE,
    1: bond.Bond.PATTERN.STEREO.UP,
    2: bond.Bond.PATTERN.STEREO.EITHER,
    3: bond.Bond.PATTERN.STEREO.DOWN
  },
  bondTopologyMap: {
    0: bond.Bond.PATTERN.TOPOLOGY.EITHER,
    1: bond.Bond.PATTERN.TOPOLOGY.RING,
    2: bond.Bond.PATTERN.TOPOLOGY.CHAIN
  },
  countsLinePartition: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 6],
  atomLinePartition: [10, 10, 10, 1, 3, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3],
  bondLinePartition: [3, 3, 3, 3, 3, 3, 3],
  atomListHeaderPartition: [3, 1, 1, 4, 1, 1],
  atomListHeaderLength: 11,
  atomListHeaderItemLength: 4,
  chargeMap: [null, +3, +2, +1, null, -1, -2, -3],
  valenceMap: [undefined, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 0],
  implicitHydrogenMap: [undefined, 0, 1, 2, 3, 4],
  v30atomPropMap: {
    CHG: 'charge',
    RAD: 'radical',
    MASS: 'isotope',
    VAL: 'explicitValence',
    HCOUNT: 'hCount',
    INVRET: 'invRet',
    SUBST: 'substitutionCount',
    UNSAT: 'unsaturatedAtom',
    RBCNT: 'ringBondCount'
  },
  rxnItemsPartition: [3, 3, 3]
};
function calculateMedianBondLength(mols) {
  const lengths = [];
  for (const mol of mols) {
    for (const length of mol.getBondLengths()) {
      lengths.push(length);
    }
  }
  const median = struct.Struct.median(lengths);
  return median > 0 ? median : 1;
}
function rescaleMolecules(mols) {
  const medianBondLength = calculateMedianBondLength(mols);
  const scaleFactor = 1 / medianBondLength;
  if (!struct.Struct.isRescaleFactorSane(scaleFactor)) {
    return;
  }
  for (const mol of mols) {
    mol.scale(scaleFactor);
  }
}
function getFragmentType(index, nReactants, nProducts) {
  if (index < nReactants) {
    return FragmentType.Reactant;
  } else if (index < nReactants + nProducts) {
    return FragmentType.Product;
  } else {
    return FragmentType.Agent;
  }
}
function categorizeMolecules(mols, nReactants, nProducts) {
  const bbReact = [];
  const bbAgent = [];
  const bbProd = [];
  const molReact = [];
  const molAgent = [];
  const molProd = [];
  for (let j = 0; j < mols.length; ++j) {
    const mol = mols[j];
    const bb = mol.getCoordBoundingBoxObj();
    if (!bb) continue;
    const fragmentType = getFragmentType(j, nReactants, nProducts);
    if (fragmentType === FragmentType.Reactant) {
      bbReact.push(bb);
      molReact.push(mol);
    } else if (fragmentType === FragmentType.Agent) {
      bbAgent.push(bb);
      molAgent.push(mol);
    } else if (fragmentType === FragmentType.Product) {
      bbProd.push(bb);
      molProd.push(mol);
    }
    mol.atoms.forEach(atom => {
      atom.rxnFragmentType = fragmentType;
    });
  }
  return {
    bbReact,
    bbAgent,
    bbProd,
    molReact,
    molAgent,
    molProd
  };
}
function shiftMol(ret, mol, bb, xorig, over) {
  const d = new vec2.Vec2(xorig - bb.min.x, over ? 1 - bb.min.y : -(bb.min.y + bb.max.y) / 2);
  mol.atoms.forEach(atom => {
    atom.pp.add_(d);
  });
  mol.sgroups.forEach(item => {
    if (item.pp) item.pp.add_(d);
  });
  bb.min.add_(d);
  bb.max.add_(d);
  mol.mergeInto(ret);
  return bb.max.x - bb.min.x;
}
function layoutReactionFragments(ret, molReact, bbReact, molAgent, bbAgent, molProd, bbProd) {
  let xorig = 0;
  for (let j = 0; j < molReact.length; ++j) {
    xorig += shiftMol(ret, molReact[j], bbReact[j], xorig, false) + 2;
  }
  xorig += 2;
  for (let j = 0; j < molAgent.length; ++j) {
    xorig += shiftMol(ret, molAgent[j], bbAgent[j], xorig, true) + 2;
  }
  xorig += 2;
  for (let j = 0; j < molProd.length; ++j) {
    xorig += shiftMol(ret, molProd[j], bbProd[j], xorig, false) + 2;
  }
}
function mergeWithoutLayout(ret, molReact, molAgent, molProd) {
  for (const mol of molReact) mol.mergeInto(ret);
  for (const mol of molAgent) mol.mergeInto(ret);
  for (const mol of molProd) mol.mergeInto(ret);
}
function addPlusSigns(ret, boundingBoxes) {
  for (let j = 0; j < boundingBoxes.length - 1; ++j) {
    const bb1 = boundingBoxes[j];
    const bb2 = boundingBoxes[j + 1];
    const x = (bb1.max.x + bb2.min.x) / 2;
    const y = (bb1.max.y + bb1.min.y + bb2.max.y + bb2.min.y) / 4;
    ret.rxnPluses.add(new rxnPlus.RxnPlus({
      pp: new vec2.Vec2(x, y)
    }));
  }
}
function aggregateBoundingBoxes(boundingBoxes) {
  if (boundingBoxes.length === 0) return null;
  const bbAll = {
    max: new vec2.Vec2(boundingBoxes[0].max),
    min: new vec2.Vec2(boundingBoxes[0].min)
  };
  for (let j = 1; j < boundingBoxes.length; ++j) {
    bbAll.max = vec2.Vec2.max(bbAll.max, boundingBoxes[j].max);
    bbAll.min = vec2.Vec2.min(bbAll.min, boundingBoxes[j].min);
  }
  return bbAll;
}
function createReactionArrow(bb1, bb2) {
  const defaultArrowLength = 2;
  const defaultOffset = 3;
  if (!bb1 && !bb2) {
    return new rxnArrow.RxnArrow({
      mode: rxnArrow.RxnArrowMode.OpenAngle,
      pos: [new vec2.Vec2(0, 0), new vec2.Vec2(defaultArrowLength, 0)]
    });
  }
  let v1 = bb1 ? new vec2.Vec2(bb1.max.x, (bb1.max.y + bb1.min.y) / 2) : null;
  let v2 = bb2 ? new vec2.Vec2(bb2.min.x, (bb2.max.y + bb2.min.y) / 2) : null;
  if (!v1 && v2) {
    v1 = new vec2.Vec2(v2.x - defaultOffset, v2.y);
  }
  if (!v2 && v1) {
    v2 = new vec2.Vec2(v1.x + defaultOffset, v1.y);
  }
  const arrowCenter = vec2.Vec2.lc2(v1 || new vec2.Vec2(), 0.5, v2 || new vec2.Vec2(), 0.5);
  const arrowStart = new vec2.Vec2(arrowCenter.x - 0.5 * defaultArrowLength, arrowCenter.y, arrowCenter.z);
  const arrowEnd = new vec2.Vec2(arrowCenter.x + 0.5 * defaultArrowLength, arrowCenter.y, arrowCenter.z);
  return new rxnArrow.RxnArrow({
    mode: rxnArrow.RxnArrowMode.OpenAngle,
    pos: [arrowStart, arrowEnd]
  });
}
function rxnMerge(mols, nReactants, nProducts, _nAgents, shouldReactionRelayout) {
  const ret = new struct.Struct();
  {
    rescaleMolecules(mols);
  }
  const {
    bbReact,
    bbAgent,
    bbProd,
    molReact,
    molAgent,
    molProd
  } = categorizeMolecules(mols, nReactants, nProducts);
  if (shouldReactionRelayout) {
    layoutReactionFragments(ret, molReact, bbReact, molAgent, bbAgent, molProd, bbProd);
  } else {
    mergeWithoutLayout(ret, molReact, molAgent, molProd);
  }
  addPlusSigns(ret, bbReact);
  addPlusSigns(ret, bbProd);
  const bbReactAll = aggregateBoundingBoxes(bbReact);
  const bbProdAll = aggregateBoundingBoxes(bbProd);
  const arrow = createReactionArrow(bbReactAll, bbProdAll);
  ret.addRxnArrow(arrow);
  ret.isReaction = true;
  return ret;
}
function rgMerge(scaffold, rgroups) {
  const ret = new struct.Struct();
  scaffold.mergeInto(ret, null, null, false, true);
  Object.keys(rgroups).forEach(id => {
    const rgid = Number.parseInt(id, 10);
    for (const ctab of rgroups[rgid]) {
      ctab.rgroups.set(rgid, new rgroup.RGroup());
      const frag = new fragment.Fragment();
      const frid = ctab.frags.add(frag);
      ctab.rgroups.get(rgid)?.frags.add(frid);
      ctab.atoms.forEach(atom => {
        atom.fragment = frid;
      });
      ctab.mergeInto(ret);
    }
  });
  return ret;
}
var utils = {
  fmtInfo,
  paddedNum,
  parseDecimalInt,
  partitionLine,
  partitionLineFixed,
  rxnMerge,
  rgMerge
};

exports["default"] = utils;
//# sourceMappingURL=utils.js.map
