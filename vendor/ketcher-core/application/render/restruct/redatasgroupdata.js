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

var generalEnumTypes = require('./generalEnumTypes.js');
var reobject = require('./reobject.js');
var scale = require('../../../domain/helpers/scale.js');
require('../../../domain/constants/generics.js');
require('../../../domain/helpers/attachmentPointCalculations.js');

class ReDataSGroupData extends reobject["default"] {
  sgroup;
  constructor(sgroup) {
    super('sgroupData');
    this.sgroup = sgroup;
  }
  static isSelectable() {
    return true;
  }
  hoverPath(render) {
    const box = this.sgroup.dataArea;
    if (!box) {
      return render.paper.rect(0, 0, 0, 0);
    }
    const p0 = scale.Scale.modelToCanvas(box.p0, render.options);
    const sz = scale.Scale.modelToCanvas(box.p1, render.options).sub(p0);
    return render.paper.rect(p0.x, p0.y, sz.x, sz.y);
  }
  drawHover(render) {
    const ret = this.hoverPath(render).attr(render.options.hoverStyle);
    render.ctab.addReObjectPath(generalEnumTypes.LayerMap.hovering, this.visel, ret);
    return ret;
  }
  makeSelectionPlate(restruct, _paper, styles) {
    return this.hoverPath(restruct.render).attr(styles.selectionStyle);
  }
}

exports["default"] = ReDataSGroupData;
//# sourceMappingURL=redatasgroupdata.js.map
