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
import { Action } from './action.modern.js';
import { checkAtomValence } from './atom.modern.js';
import { fromAtomMerge } from './atomMerge.modern.js';
import { fromBondsMerge } from './bond.modern.js';
import utils from '../shared/utils.modern.js';

function fromItemsFuse(restruct, items) {
  let action = new Action();
  if (!items) return action;
  const usedAtoms = new Set();
  const connectedAtomIds = getAllConnectedAtomsIds(restruct, mergeMapOfItemsToSet(items.atoms), mergeMapOfItemsToSet(items.bonds));
  items.atoms.forEach((dst, src) => {
    if (usedAtoms.has(dst) || usedAtoms.has(src)) return;
    action = fromAtomMerge(restruct, src, dst).mergeWith(action);
    usedAtoms.add(dst).add(src);
  });
  action = fromBondsMerge(restruct, items.bonds).mergeWith(action);
  action = valenceCheck(restruct, connectedAtomIds).mergeWith(action);
  return action;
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
    const mergeParams = utils.mergeBondsParams(struct, bond, struct, bondCI);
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
  let action = new Action();
  if (!atomIds) return action;
  const usedAtoms = new Set();
  atomIds.forEach(atomId => {
    if (usedAtoms.has(atomId)) return;
    action = checkAtomValence(restruct, atomId).mergeWith(action);
    usedAtoms.add(atomId);
  });
  return action;
}

export { fromItemsFuse, getHoverToFuse, getItemsToFuse, mergeMapOfItemsToSet };
//# sourceMappingURL=closelyFusing.modern.js.map
