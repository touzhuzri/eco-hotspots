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

var pile = require('../../../entities/pile.js');
var pool = require('../../../entities/pool.js');
var vec2 = require('../../../entities/vec2.js');

function prepareStructForKet(struct) {
  const ketNodes = [];
  const rgFrags = new Set();
  for (const [rgnumber, rgroup] of struct.rgroups.entries()) {
    rgroup.frags.forEach(frid => rgFrags.add(frid));
    const fragsAtoms = Array.from(rgroup.frags.values()).reduce((res, frid) => res.union(struct.getFragmentIds(frid)), new pile.Pile());
    ketNodes.push({
      type: 'rgroup',
      fragment: struct.clone(fragsAtoms),
      center: getFragmentCenter(struct, fragsAtoms),
      data: {
        rgnumber,
        rgroup
      }
    });
  }
  const filteredFragmentIds = Array.from(struct.frags.keys()).filter(fid => !rgFrags.has(fid));
  addMolecules(ketNodes, filteredFragmentIds, struct);
  struct.rxnArrows.forEach(item => {
    ketNodes.push({
      type: 'arrow',
      center: item.pos[0],
      data: {
        mode: item.mode,
        pos: item.pos,
        height: item.height
      }
    });
  });
  struct.rxnPluses.forEach(item => {
    ketNodes.push({
      type: 'plus',
      center: item.pp,
      data: {}
    });
  });
  struct.simpleObjects.forEach(item => {
    ketNodes.push({
      type: 'simpleObject',
      center: item.pos[0],
      data: {
        mode: item.mode,
        pos: item.pos
      }
    });
  });
  struct.texts.forEach(item => {
    ketNodes.push({
      type: 'text',
      center: item.position,
      data: {
        content: item.content,
        position: item.position,
        pos: item.pos
      }
    });
  });
  struct.images.forEach(image => {
    ketNodes.push(image.toKetNode());
  });
  struct.multitailArrows.forEach(multitailArrow => {
    ketNodes.push(multitailArrow.toKetNode());
  });
  ketNodes.forEach(ketNode => {
    if (ketNode.fragment) {
      const sgroups = Array.from(ketNode.fragment.sgroups.values());
      const filteredSGroups = sgroups.filter(sg => sg.atoms.every(atom => atom !== undefined));
      const filteredSGroupsMap = new pool.Pool();
      filteredSGroups.forEach((sg, index) => {
        filteredSGroupsMap.set(index, sg);
      });
      ketNode.fragment.sgroups = filteredSGroupsMap;
    }
  });
  return ketNodes;
}
function getFragmentCenter(struct, atomSet) {
  const bb = struct.getCoordBoundingBox(atomSet);
  return vec2.Vec2.centre(bb.min, bb.max);
}
function addMolecules(ketNodes, fragmentIds, struct) {
  const sGroupFragmentsMap = generateSGroupFragmentsMap(ketNodes, fragmentIds, struct);
  const mergedFragments = pile.Pile.unionIntersections(Array.from(sGroupFragmentsMap.values()));
  mergedFragments.forEach(fragments => {
    let atomSet = new pile.Pile();
    fragments.forEach(fragmentId => {
      atomSet = atomSet.union(struct.getFragmentIds(fragmentId));
    });
    ketNodes.push({
      type: 'molecule',
      fragment: struct.clone(atomSet),
      center: getFragmentCenter(struct, atomSet)
    });
  });
}
function generateSGroupFragmentsMap(ketNodes, fragmentIds, struct) {
  const sGroupFragmentsMap = new Map();
  fragmentIds.forEach(fragmentId => {
    const atomsInFragment = struct.getFragmentIds(fragmentId);
    let hasAtomInSGroup = false;
    atomsInFragment.forEach(atomId => {
      struct.atoms.get(atomId)?.sgs.forEach(sGroupId => {
        hasAtomInSGroup = true;
        const fragmentSet = sGroupFragmentsMap.get(sGroupId);
        if (fragmentSet) {
          fragmentSet.add(fragmentId);
        } else {
          sGroupFragmentsMap.set(sGroupId, new pile.Pile([fragmentId]));
        }
      });
    });
    if (!hasAtomInSGroup) {
      ketNodes.push({
        type: 'molecule',
        fragment: struct.clone(atomsInFragment),
        center: getFragmentCenter(struct, atomsInFragment)
      });
    }
  });
  return sGroupFragmentsMap;
}

exports.prepareStructForKet = prepareStructForKet;
//# sourceMappingURL=prepare.js.map
