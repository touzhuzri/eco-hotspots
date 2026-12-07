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

var action = require('./action.js');
var atom = require('./atom.js');
var atomMerge = require('./atomMerge.js');
var bond = require('./bond.js');
var utils = require('../shared/utils.js');

function fromItemsFuse(restruct, items) {
  let action$1 = new action.Action();
  if (!items) return action$1;
  const usedAtoms = new Set();
  const connectedAtomIds = getAllConnectedAtomsIds(restruct, mergeMapOfItemsToSet(items.atoms), mergeMapOfItemsToSet(items.bonds));
  items.atoms.forEach((dst, src) => {
    if (usedAtoms.has(dst) || usedAtoms.has(src)) return;
    action$1 = atomMerge.fromAtomMerge(restruct, src, dst).mergeWith(action$1);
    usedAtoms.add(dst).add(src);
  });
  action$1 = bond.fromBondsMerge(restruct, items.bonds).mergeWith(action$1);
  action$1 = valenceCheck(restruct, connectedAtomIds).mergeWith(action$1);
  return action$1;
}
function getItemsToFuse(editor, items) {
  const struct = editor.render.ctab.molecule;
  const mergeItems = items || {
    atoms: Array.from(struct.atoms.keys()),
    bonds: Array.from(struct.bonds.keys())
  };
  return closestToMerge(struct, editor.findMerge(mergeItems, ['atoms', 'bonds']));
}
function getHoverToFuse(items) {
  if (!items) return null;
  const hoverItems = {
    atoms: Array.from(items.atoms.values()),
    bonds: Array.from(items.bonds.values()),
    ...(items.functionalGroups && {
      functionalGroups: Array.from(items.functionalGroups.values())
    }),
    ...(items.atomToFunctionalGroup && {
      sgroups: Array.from(items.atomToFunctionalGroup.values())
    })
  };
  return {
    map: 'merge',
    id: +Date.now(),
    items: hoverItems
  };
}
function mergeMapOfItemsToSet(items) {
  const itemsSet = new Set();
  items.forEach((value, key) => {
    itemsSet.add(value).add(key);
  });
  return itemsSet;
}
function closestToMerge(struct, closestMap) {
  const mergeMap = {
    atoms: new Map(closestMap.atoms),
    bonds: new Map(closestMap.bonds),
    atomToFunctionalGroup: new Map(closestMap.atomToFunctionalGroup)
  };
  closestMap.bonds.forEach((dstId, srcId) => {
    const bond = struct.bonds.get(srcId);
    const bondCI = struct.bonds.get(dstId);
    if (!bond || !bondCI) {
      mergeMap.bonds.delete(srcId);
      return;
    }
    const mergeParams = utils["default"].mergeBondsParams(struct, bond, struct, bondCI);
    if (mergeParams?.merged) {
      mergeMap.atoms.delete(bond.begin);
      mergeMap.atoms.delete(bond.end);
    } else {
      mergeMap.bonds.delete(srcId);
    }
  });
  if (mergeMap.atoms.size === 0 && mergeMap.bonds.size === 0 && mergeMap.atomToFunctionalGroup.size === 0) {
    return null;
  }
  return mergeMap;
}
function getAllConnectedAtomsIds(restruct, atomsIds, bondsIds) {
  const initialAtoms = new Set(atomsIds);
  const connectedAtoms = new Set();
  for (const bondId of bondsIds) {
    const bond = restruct.bonds.get(bondId);
    if (bond) {
      const {
        begin,
        end
      } = bond.b;
      initialAtoms.add(begin).add(end);
    }
  }
  for (const initialAtom of initialAtoms) {
    if (connectedAtoms.has(initialAtom)) continue;
    const relevantConnectedComponent = [...restruct.connectedComponents.values()].find(component => component.has(initialAtom));
    if (relevantConnectedComponent) relevantConnectedComponent.forEach(id => connectedAtoms.add(id));
  }
  return connectedAtoms;
}
function valenceCheck(restruct, atomIds) {
  let action$1 = new action.Action();
  if (!atomIds) return action$1;
  const usedAtoms = new Set();
  atomIds.forEach(atomId => {
    if (usedAtoms.has(atomId)) return;
    action$1 = atom.checkAtomValence(restruct, atomId).mergeWith(action$1);
    usedAtoms.add(atomId);
  });
  return action$1;
}

exports.fromItemsFuse = fromItemsFuse;
exports.getHoverToFuse = getHoverToFuse;
exports.getItemsToFuse = getItemsToFuse;
exports.mergeMapOfItemsToSet = mergeMapOfItemsToSet;
//# sourceMappingURL=closelyFusing.js.map
