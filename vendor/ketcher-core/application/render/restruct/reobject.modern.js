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
import { Scale } from '../../../domain/helpers/scale.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/helpers/attachmentPointCalculations.modern.js';
import Visel from './visel.modern.js';
import '../../../domain/constants/elements.modern.js';
import '../../../domain/constants/element.types.modern.js';
import { IMAGE_KEY } from '../../../domain/constants/image.modern.js';
import '../../../domain/constants/chains.modern.js';
import '../../../domain/constants/monomers.modern.js';

class ReObject {
  visel;
  hover = false;
  hovering = null;
  selected = false;
  selectionPlate = null;
  constructor(viselType) {
    this.visel = new Visel(viselType);
  }
  changeSelectionStyle(options, drawOutline = true) {
    const {
      hoverStyle
    } = options;
    if (['simpleObject', IMAGE_KEY].includes(this.visel.type)) {
      this.hovering?.attr({
        'fill-opacity': this.selected ? 1 : 0
      });
    } else {
      this.hovering?.attr({
        fill: hoverStyle.fill,
        'fill-opacity': this.selected ? 1 : 0,
        stroke: drawOutline ? hoverStyle.stroke : 'none'
      });
    }
  }
  getVBoxObj(render) {
    let vbox = this.visel.boundingBox;
    if (vbox === null) return null;
    if (render.options.offset) {
      vbox = vbox.translate(render.options.offset.negated());
    }
    return vbox.transform(Scale.canvasToModel, render.options);
  }
  setHover(hover, render, drawOutline = true) {
    const {
      options
    } = render;
    if (hover) {
      let noredraw = 'hovering' in this && this.hovering !== null;
      if (noredraw) {
        if (this.hovering.type === 'set') {
          if (!this.hovering[0]) return;
          noredraw = !this.hovering[0].removed;
        } else {
          noredraw = !this.hovering.removed;
        }
      }
      if (noredraw) {
        this.changeSelectionStyle(options, drawOutline);
        this.hovering.show();
      } else {
        render.paper.setStart();
        this.drawHover(render, drawOutline);
        this.hovering = render.paper.setFinish();
      }
    } else if (this.hovering) {
      this.changeSelectionStyle(options, drawOutline);
      this.hovering.hide();
    }
    this.hover = hover;
  }
  drawHover(_render, _drawOutline) {
    throw new Error('ReObject.drawHover is not overridden.');
  }
  makeSelectionPlate(_restruct, _paper, _styles) {
    throw new Error('ReObject.makeSelectionPlate is not overridden');
  }
}

export { ReObject as default };
//# sourceMappingURL=reobject.modern.js.map
