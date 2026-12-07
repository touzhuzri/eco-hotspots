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
var vec2 = require('../../../domain/entities/vec2.js');
var reobject = require('./reobject.js');
var scale = require('../../../domain/helpers/scale.js');
require('../../../domain/constants/generics.js');
require('../../../domain/helpers/attachmentPointCalculations.js');

class ReFrag extends reobject["default"] {
  item;
  constructor(frag) {
    super('frag');
    this.item = frag;
  }
  static isSelectable() {
    return false;
  }
  fragGetAtoms(restruct, fid) {
    return Array.from(restruct.atoms.keys()).filter(aid => restruct.atoms.get(aid)?.a.fragment === fid);
  }
  fragGetBonds(restruct, fid) {
    return Array.from(restruct.bonds.keys()).filter(bid => {
      const bond = restruct.bonds.get(bid)?.b;
      if (!bond) {
        return false;
      }
      const firstFrag = restruct.atoms.get(bond.begin)?.a.fragment;
      const secondFrag = restruct.atoms.get(bond.end)?.a.fragment;
      return firstFrag === fid && secondFrag === fid;
    });
  }
  calcBBox(restruct, fid, render) {
    let ret;
    restruct.atoms.forEach(atom => {
      if (atom.a.fragment !== fid) {
        return;
      }
      let bba = atom.visel.boundingBox;
      if (!bba) {
        bba = new box2Abs.Box2Abs(atom.a.pp, atom.a.pp);
        const ext = new vec2.Vec2(0.05 * 3, 0.05 * 3);
        bba = bba.extend(ext, ext);
      } else {
        if (!render) {
          render = global._ui_editor;
        }
        bba = bba.translate((render.options.offset ?? new vec2.Vec2()).negated()).transform(scale.Scale.canvasToModel, render.options);
      }
      ret = ret ? box2Abs.Box2Abs.union(ret, bba) : bba;
    });
    return ret;
  }
  _draw(render, fid, attrs) {
    const bb = this.calcBBox(render.ctab, fid, render);
    if (bb) {
      const p0 = scale.Scale.modelToCanvas(new vec2.Vec2(bb.p0.x, bb.p0.y), render.options);
      const p1 = scale.Scale.modelToCanvas(new vec2.Vec2(bb.p1.x, bb.p1.y), render.options);
      return render.paper.rect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y, 0).attr(attrs);
    }
  }
  draw(_render) {
    return null;
  }
  drawHover(_render) {
  }
  setHover(hover, render) {
    let fid = render.ctab.frags.keyOf(this);
    if (!fid && fid !== 0) {
      return;
    }
    fid = Number.parseInt(String(fid), 10);
    render.ctab.atoms.forEach(atom => {
      if (atom.a.fragment === fid) {
        atom.setHover(hover, render);
      }
    });
    render.ctab.bonds.forEach(bond => {
      if (render.ctab.atoms.get(bond.b.begin)?.a.fragment === fid) {
        bond.setHover(hover, render);
      }
    });
  }
}

exports["default"] = ReFrag;
//# sourceMappingURL=refrag.js.map
