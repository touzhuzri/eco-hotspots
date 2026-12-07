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

var box2Abs = require('../../../domain/entities/box2Abs.js');
var fragment = require('../../../domain/entities/fragment.js');
var generalEnumTypes = require('./generalEnumTypes.js');
var reobject = require('./reobject.js');
require('../../../utilities/runAsyncAction.js');
require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
var assert = require('../../../utilities/assert.js');
var scale = require('../../../domain/helpers/scale.js');
require('../../../domain/constants/generics.js');
require('../../../domain/helpers/attachmentPointCalculations.js');

class ReEnhancedFlag extends reobject["default"] {
  #path = null;
  constructor() {
    super('enhancedFlag');
  }
  static isSelectable() {
    return true;
  }
  hoverPath(render) {
    assert.assert(this.#path, 'ReEnhancedFlag.hoverPath: enhanced flag path should be initialized');
    const box = box2Abs.Box2Abs.fromRelBox(this.#path.getBBox());
    const sz = box.p1.sub(box.p0);
    const p0 = box.p0.sub(render.options.offset);
    return render.paper.rect(p0.x, p0.y, sz.x, sz.y);
  }
  drawHover(render) {
    if (!this.#path?.attrs) return null;
    const ret = this.hoverPath(render).attr(render.options.hoverStyle);
    render.ctab.addReObjectPath(generalEnumTypes.LayerMap.hovering, this.visel, ret);
    return ret;
  }
  makeSelectionPlate(restruct, _paper, options) {
    if (!this.#path?.attrs) return null;
    return this.hoverPath(restruct.render).attr(options.selectionStyle);
  }
  show(restruct, fragmentId, options) {
    const render = restruct.render;
    const fragment$1 = restruct.molecule.frags.get(fragmentId);
    if (!fragment$1?.enhancedStereoFlag) {
      return;
    }
    const position = fragment$1.stereoFlagPosition || fragment.Fragment.getDefaultStereoFlagPosition(restruct.molecule, fragmentId);
    if (!position) {
      return;
    }
    const paper = render.paper;
    const ps = scale.Scale.modelToCanvas(position, options);
    const stereoFlagMap = {
      [fragment.StereoFlag.Abs]: options.absFlagLabel,
      [fragment.StereoFlag.And]: options.andFlagLabel,
      [fragment.StereoFlag.Mixed]: options.mixedFlagLabel,
      [fragment.StereoFlag.Or]: options.orFlagLabel
    };
    if (options.showStereoFlags && !options.ignoreChiralFlag) {
      this.#path = paper.text(ps.x, ps.y, fragment$1.enhancedStereoFlag ? stereoFlagMap[fragment$1.enhancedStereoFlag] ?? '' : '').attr({
        font: options.font,
        'font-size': options.fontszInPx,
        fill: '#000'
      });
    }
    render.ctab.addReObjectPath(generalEnumTypes.LayerMap.data, this.visel, this.#path, null, true);
  }
}

exports["default"] = ReEnhancedFlag;
//# sourceMappingURL=reenhancedFlag.js.map
