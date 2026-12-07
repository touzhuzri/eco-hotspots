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
import { Box2Abs } from '../../../domain/entities/box2Abs.modern.js';
import { Vec2 } from '../../../domain/entities/vec2.modern.js';
import { LayerMap } from './generalEnumTypes.modern.js';
import ReObject from './reobject.modern.js';
import { Scale } from '../../../domain/helpers/scale.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/helpers/attachmentPointCalculations.modern.js';
import draw from '../draw.modern.js';
import util from '../util.modern.js';

const BORDER_EXT = new Vec2(0.05 * 3, 0.05 * 3);
const PADDING_VECTOR = new Vec2(0.2, 0.4);
class ReRGroup extends ReObject {
  labelBox;
  item;
  constructor(rgroup) {
    super('rgroup');
    this.labelBox = null;
    this.item = rgroup;
  }
  static isSelectable() {
    return false;
  }
  getAtoms(render) {
    let ret = [];
    this.item.frags.forEach(fid => {
      const frag = render.ctab.frags.get(fid);
      if (frag) {
        ret = ret.concat(frag.fragGetAtoms(render.ctab, fid));
      }
    });
    return ret;
  }
  getBonds(render) {
    let ret = [];
    this.item.frags.forEach(fid => {
      const frag = render.ctab.frags.get(fid);
      if (frag) {
        ret = ret.concat(frag.fragGetBonds(render.ctab, fid));
      }
    });
    return ret;
  }
  calcBBox(render) {
    let rGroupBoundingBox = null;
    this.item.frags.forEach(fid => {
      const frag = render.ctab.frags.get(fid);
      const fragBox = frag?.calcBBox(render.ctab, fid, render);
      if (fragBox) {
        rGroupBoundingBox = rGroupBoundingBox ? Box2Abs.union(rGroupBoundingBox, fragBox) : fragBox;
      }
    });
    const rGroupAttachmentPointsVBox = render.ctab.getRGroupAttachmentPointsVBoxByAtomIds(this.getAtoms(render));
    if (rGroupBoundingBox && rGroupAttachmentPointsVBox) {
      rGroupBoundingBox = Box2Abs.union(rGroupBoundingBox, rGroupAttachmentPointsVBox);
    }
    rGroupBoundingBox = rGroupBoundingBox ? rGroupBoundingBox.extend(BORDER_EXT, BORDER_EXT) : rGroupBoundingBox;
    return rGroupBoundingBox;
  }
  draw(render, options) {
    let bb = this.calcBBox(render);
    if (!bb) {
      return {
        data: []
      };
    } else {
      bb = bb.extend(PADDING_VECTOR, PADDING_VECTOR);
    }
    const ret = {
      data: []
    };
    const p0 = Scale.modelToCanvas(bb.p0, options);
    const p1 = Scale.modelToCanvas(bb.p1, options);
    const brackets = render.paper.set();
    rGroupdrawBrackets(brackets, render, bb);
    ret.data.push(brackets);
    const key = render.ctab.rgroups.keyOf(this);
    const labelSet = render.paper.set();
    const label = render.paper.text(p0.x, (p0.y + p1.y) / 2, 'R' + key + '=').attr({
      font: options.font,
      'font-size': options.fontRLabel,
      fill: 'black'
    });
    const labelBox = util.relBox(label.getBBox());
    label.translateAbs(-labelBox.width / 2 - options.lineWidth, 0);
    labelSet.push(label);
    const logicStyle = {
      font: options.font,
      'font-size': options.fontRLogic,
      fill: 'black'
    };
    const logic = [rLogicToString(key, this.item)];
    let shift = labelBox.height / 2 + options.lineWidth / 2;
    for (const logicItem of logic) {
      const logicPath = render.paper.text(p0.x, (p0.y + p1.y) / 2, logicItem).attr(logicStyle);
      const logicBox = util.relBox(logicPath.getBBox());
      shift += logicBox.height / 2;
      logicPath.translateAbs(-logicBox.width / 2 - 6 * options.lineWidth, shift);
      shift += logicBox.height / 2 + options.lineWidth / 2;
      ret.data.push(logicPath);
      labelSet.push(logicPath);
    }
    ret.data.push(label);
    this.labelBox = Box2Abs.fromRelBox(labelSet.getBBox()).transform(Scale.canvasToModel, render.options);
    return ret;
  }
  _draw(render, _rgid, attrs) {
    const vbox = this.getVBoxObj(render);
    if (!vbox) {
      return null;
    }
    const bb = vbox.extend(BORDER_EXT, BORDER_EXT);
    if (!bb) {
      return null;
    }
    const p0 = Scale.modelToCanvas(bb.p0, render.options);
    const p1 = Scale.modelToCanvas(bb.p1, render.options);
    return render.paper.rect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y, 0).attr(attrs);
  }
  drawHover(render) {
    const rgid = render.ctab.rgroups.keyOf(this);
    if (!rgid) {
      return null;
    }
    const ret = this._draw(render, rgid, render.options.hoverStyle);
    render.ctab.addReObjectPath(LayerMap.hovering, this.visel, ret);
    this.item.frags.forEach((_fnum, fid) => {
      render.ctab.frags.get(fid)?.drawHover(render);
    });
    return ret;
  }
  show(restruct, _id, options) {
    const {
      data
    } = this.draw(restruct.render, options);
    while (data.length > 0) {
      restruct.addReObjectPath(LayerMap.data, this.visel, data.shift(), null, true);
    }
  }
}
function rGroupdrawBrackets(set, render, bb, d) {
  const direction = Scale.modelToCanvas(d ?? new Vec2(1, 0), render.options);
  const bracketWidth = Math.min(0.25, bb.sz().x * 0.3);
  const bracketHeight = bb.p1.y - bb.p0.y;
  const cy = 0.5 * (bb.p1.y + bb.p0.y);
  const leftBracket = draw.bracket(render.paper, direction.negated(), direction.negated().rotateSC(1, 0), Scale.modelToCanvas(new Vec2(bb.p0.x, cy), render.options), bracketWidth, bracketHeight, render.options);
  const rightBracket = draw.bracket(render.paper, direction, direction.rotateSC(1, 0), Scale.modelToCanvas(new Vec2(bb.p1.x, cy), render.options), bracketWidth, bracketHeight, render.options);
  set.push(leftBracket, rightBracket);
}
function rLogicToString(id, rLogic) {
  const ifThen = rLogic.ifthen > 0 ? 'IF ' : '';
  const rangeExists = rLogic.range.startsWith('>') || rLogic.range.startsWith('<') || rLogic.range.startsWith('=');
  let range;
  if (rLogic.range.length > 0) {
    range = rangeExists ? rLogic.range : '=' + rLogic.range;
  } else {
    range = '>0';
  }
  const restH = rLogic.resth ? ' (RestH)' : '';
  const nextRg = rLogic.ifthen > 0 ? '\nTHEN R' + rLogic.ifthen.toString() : '';
  return `${ifThen}R${String(id)}${range}${restH}${nextRg}`;
}

export { ReRGroup as default };
//# sourceMappingURL=rergroup.modern.js.map
