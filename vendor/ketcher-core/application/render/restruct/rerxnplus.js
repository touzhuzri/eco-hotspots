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
var generalEnumTypes = require('./generalEnumTypes.js');
var reobject = require('./reobject.js');
var scale = require('../../../domain/helpers/scale.js');
require('../../../domain/constants/generics.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
var draw = require('../draw.js');
var util = require('../util.js');

class ReRxnPlus extends reobject["default"] {
  item;
  constructor(plus) {
    super('rxnPlus');
    this.item = plus;
  }
  static isSelectable() {
    return true;
  }
  hoverPath(render) {
    const p = scale.Scale.modelToCanvas(this.item.pp, render.options);
    const s = render.options.microModeScale;
    return render.paper.rect(p.x - s / 4, p.y - s / 4, s / 2, s / 2, s / 8);
  }
  drawHover(render) {
    const ret = this.hoverPath(render).attr(render.options.hoverStyle);
    render.ctab.addReObjectPath(generalEnumTypes.LayerMap.hovering, this.visel, ret);
    return ret;
  }
  makeSelectionPlate(restruct, _paper, styles) {
    return this.hoverPath(restruct.render).attr(styles.selectionStyle);
  }
  show(restruct, _id, options) {
    const render = restruct.render;
    const centre = scale.Scale.modelToCanvas(this.item.pp, options);
    const path = draw["default"].plus(render.paper, centre, options);
    const offset = options.offset;
    if (offset != null) path.translateAbs(offset.x, offset.y);
    this.visel.add(path, box2Abs.Box2Abs.fromRelBox(util["default"].relBox(path.getBBox())));
    path.node?.setAttribute('data-testid', 'rxn-plus');
  }
}

exports["default"] = ReRxnPlus;
//# sourceMappingURL=rerxnplus.js.map
