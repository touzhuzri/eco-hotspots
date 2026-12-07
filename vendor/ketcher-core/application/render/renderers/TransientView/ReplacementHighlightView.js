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

var TransientView = require('./TransientView.js');
var PolymerBond = require('../../../../domain/entities/PolymerBond.js');
var BaseMonomerRenderer = require('../BaseMonomerRenderer.js');
var monomerHighlightShapes = require('../monomerHighlightShapes.js');
var paperjs = require('paper');

function _interopDefaultLegacy (e) { return e && typeof e === 'object' && 'default' in e ? e : { 'default': e }; }

var paperjs__default = /*#__PURE__*/_interopDefaultLegacy(paperjs);

const OUTLINE_COLOR = '#167782';
const OUTLINE_THICKNESS = 1;
const OUTLINE_GAP = 6;
const NECK_HALF_WIDTH = 0.6;
class ReplacementHighlightView extends TransientView.TransientView {
  static viewName = 'ReplacementHighlightView';
  static collectPathData(monomers) {
    const pathData = monomers.map(monomer => monomer.renderer.getHighlightPath(OUTLINE_GAP));
    const monomerSet = new Set(monomers);
    const processedBonds = new Set();
    for (const monomer of monomers) {
      const from = monomer.renderer.center;
      for (const bond of Object.values(monomer.attachmentPointsToBonds)) {
        if (!(bond instanceof PolymerBond.PolymerBond) || processedBonds.has(bond)) {
          continue;
        }
        const otherMonomer = bond.getAnotherMonomer(monomer);
        if (!otherMonomer || !monomerSet.has(otherMonomer)) {
          continue;
        }
        processedBonds.add(bond);
        const to = otherMonomer.renderer.center;
        pathData.push(monomerHighlightShapes.createSegmentHighlightPath(from, to, NECK_HALF_WIDTH + OUTLINE_GAP));
      }
    }
    return pathData;
  }
  static getUnitedPathData(pathsData) {
    paperjs__default["default"].setup(document.createElement('canvas'));
    let combinedPath;
    pathsData.forEach(pathData => {
      const path = new paperjs__default["default"].CompoundPath(pathData);
      if (!path.closed) {
        path.closePath();
      }
      if (!combinedPath) {
        combinedPath = path;
        return;
      }
      const unitedPath = combinedPath.unite(path);
      combinedPath.remove();
      path.remove();
      combinedPath = unitedPath;
    });
    return combinedPath?.pathData;
  }
  static show(transientLayer, params) {
    const monomers = params.monomers.filter(monomer => monomer.renderer instanceof BaseMonomerRenderer.BaseMonomerRenderer);
    if (monomers.length === 0) {
      return;
    }
    const pathsData = ReplacementHighlightView.collectPathData(monomers);
    const pathData = ReplacementHighlightView.getUnitedPathData(pathsData);
    if (!pathData) {
      return;
    }
    transientLayer.append('path').attr('d', pathData).attr('fill', '#fff').attr('opacity', '0.65').attr('stroke', OUTLINE_COLOR).attr('stroke-width', OUTLINE_THICKNESS).attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round').attr('pointer-events', 'none');
  }
}

exports.ReplacementHighlightView = ReplacementHighlightView;
//# sourceMappingURL=ReplacementHighlightView.js.map
