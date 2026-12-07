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

var functionalGroup = require('../../../domain/entities/functionalGroup.js');
var sgroup = require('../../../domain/entities/sgroup.js');
var monomerMicromolecule = require('../../../domain/entities/monomerMicromolecule.js');
var box2Abs = require('../../../domain/entities/box2Abs.js');
var vec2 = require('../../../domain/entities/vec2.js');
var constants = require('../../editor/shared/constants.js');
var redatasgroupdata = require('./redatasgroupdata.js');
var generalEnumTypes = require('./generalEnumTypes.js');
var reobject = require('./reobject.js');
var scale = require('../../../domain/helpers/scale.js');
require('../../../domain/constants/generics.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
var draw = require('../draw.js');
var util = require('../util.js');
var toFixed = require('../../../utilities/toFixed.js');
require('../../../utilities/runAsyncAction.js');
require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
var bracketParams = require('../bracket-params.js');
var paperjs = require('paper');

function _interopDefaultLegacy (e) { return e && typeof e === 'object' && 'default' in e ? e : { 'default': e }; }

var paperjs__default = /*#__PURE__*/_interopDefaultLegacy(paperjs);

function paperPathFromSVGElement(element) {
  const tagName = element.tagName;
  let path;
  if (tagName === 'circle') {
    const cx = Number.parseFloat(element.getAttribute('cx') ?? '0');
    const cy = Number.parseFloat(element.getAttribute('cy') ?? '0');
    const r = Number.parseFloat(element.getAttribute('r') ?? '0');
    path = new paperjs__default["default"].Path.Circle(new paperjs__default["default"].Point(cx, cy), r);
  } else if (tagName === 'rect') {
    const x = Number.parseFloat(element.getAttribute('x') ?? '0');
    const y = Number.parseFloat(element.getAttribute('y') ?? '0');
    const width = Number.parseFloat(element.getAttribute('width') ?? '0');
    const height = Number.parseFloat(element.getAttribute('height') ?? '0');
    path = new paperjs__default["default"].Path.Rectangle(new paperjs__default["default"].Rectangle(x, y, width, height), new paperjs__default["default"].Size(Number.parseFloat(element.getAttribute('rx') || '0'), Number.parseFloat(element.getAttribute('ry') || '0')));
  } else if (tagName === 'path') {
    const d = element.getAttribute('d');
    path = d ? new paperjs__default["default"].CompoundPath(d) : undefined;
  }
  return path;
}
class ReSGroup extends reobject["default"] {
  item;
  render;
  expandedMonomerAttachmentPoints;
  constructor(sgroup) {
    super('sgroup');
    this.item = sgroup;
  }
  static isSelectable() {
    return false;
  }
  draw(remol, sgroup$1) {
    this.render = remol.render;
    let set = this.render.paper.set();
    sgroup.SGroup.bracketPos(sgroup$1, remol.molecule, remol, this.render);
    const bracketBox = sgroup$1.bracketBox;
    if (!bracketBox) {
      return set;
    }
    const direction = sgroup$1.bracketDirection;
    sgroup$1.areas = [bracketBox];
    if (sgroup$1.isExpanded()) {
      const SGroupdrawBracketsOptions = {
        set,
        render: this.render,
        sgroup: sgroup$1,
        bracketBox,
        direction
      };
      switch (sgroup$1.type) {
        case 'MUL':
          {
            SGroupdrawBracketsOptions.lowerIndexText = String(sgroup$1.data.mul);
            break;
          }
        case 'SRU':
          {
            let connectivity = sgroup$1.data.connectivity || 'eu';
            if (connectivity === 'ht') connectivity = '';
            const subscript = sgroup$1.data.subscript || 'n';
            SGroupdrawBracketsOptions.lowerIndexText = subscript;
            SGroupdrawBracketsOptions.upperIndexText = connectivity;
            break;
          }
        case 'COP':
          {
            const connectivity = sgroup$1.data.connectivity || 'eu';
            SGroupdrawBracketsOptions.upperIndexText = connectivity;
            const subtype = sgroup$1.data.subtype;
            if (sgroup$1.data.subtype) {
              SGroupdrawBracketsOptions.lowerIndexText = subtype;
            }
            break;
          }
        case 'SUP':
          {
            const superatomClass = sgroup$1.data.class;
            SGroupdrawBracketsOptions.lowerIndexText = sgroup$1.superatomLabel;
            SGroupdrawBracketsOptions.upperIndexText = null;
            SGroupdrawBracketsOptions.indexAttribute = {
              'font-style': 'italic'
            };
            SGroupdrawBracketsOptions.superatomClass = superatomClass;
            break;
          }
        case 'DAT':
          {
            set = drawGroupDat(remol, sgroup$1);
            break;
          }
      }
      const sgroupTypesWithBrackets = ['MUL', 'SRU', 'SUP', 'GEN', 'COP', 'queryComponent'];
      if (sgroupTypesWithBrackets.includes(sgroup$1.type) && !sgroup$1.isSuperatomWithoutLabel && !(sgroup$1 instanceof monomerMicromolecule.MonomerMicromolecule)) {
        SGroupdrawBrackets(SGroupdrawBracketsOptions);
      }
    }
    return set;
  }
  getTextHighlightDimensions(render, padding = 0) {
    let startX = 0;
    let startY = 0;
    let width = 0;
    let height = 0;
    const sGroup = this.item;
    if (sGroup) {
      if (sGroup?.isContracted()) {
        const {
          atomId
        } = sGroup.getContractedPosition(render.ctab.molecule);
        const reSGroupAtom = render.ctab.atoms.get(atomId);
        const sGroupTextBoundingBox = reSGroupAtom?.visel.boundingBox || reSGroupAtom?.visel.oldBoundingBox;
        if (sGroupTextBoundingBox) {
          const {
            p0,
            p1
          } = sGroupTextBoundingBox;
          width = p1.x - p0.x + padding * 2;
          height = p1.y - p0.y + padding * 2;
          startX = p0.x - padding;
          startY = p0.y - padding;
        }
      }
    }
    return {
      startX,
      startY,
      width,
      height
    };
  }
  getContractedSelectionContour(render) {
    const {
      paper,
      options
    } = render;
    const {
      fontszInPx,
      radiusScaleFactor
    } = options;
    const radius = fontszInPx * radiusScaleFactor * 2;
    const {
      startX,
      startY,
      width,
      height
    } = this.getTextHighlightDimensions(render, fontszInPx / 2);
    return paper.rect(startX, startY, width, height, radius);
  }
  makeSelectionPlate(restruct, _paper, options) {
    const sgroup = this.item;
    const functionalGroups = restruct.molecule.functionalGroups;
    const render = restruct.render;
    if (functionalGroup.FunctionalGroup.isContractedFunctionalGroup(sgroup?.id, functionalGroups)) {
      return this.getContractedSelectionContour(render).attr(options.selectionStyle);
    }
  }
  drawHover(render) {
    const options = render.options;
    const paper = render.paper;
    const sGroupItem = this.item;
    if (sGroupItem) {
      const {
        a0,
        a1,
        b0,
        b1
      } = getHighlighPathInfo(sGroupItem, render);
      const functionalGroups = render.ctab.molecule.functionalGroups;
      const hoversToCombine = [];
      const otherHovers = paper.set();
      if (functionalGroup.FunctionalGroup.isContractedFunctionalGroup(sGroupItem.id, functionalGroups)) {
        sGroupItem.hovering = this.getContractedSelectionContour(render).attr(options.hoverStyle);
        hoversToCombine.push(sGroupItem.hovering);
      } else if (!this.selected) {
        sGroupItem.hovering = paper.path('M{0},{1}L{2},{3}L{4},{5}L{6},{7}L{0},{1}', toFixed.toFixed(a0.x), toFixed.toFixed(a0.y), toFixed.toFixed(a1.x), toFixed.toFixed(a1.y), toFixed.toFixed(b1.x), toFixed.toFixed(b1.y), toFixed.toFixed(b0.x), toFixed.toFixed(b0.y)).attr(options.hoverStyle);
        otherHovers.push(sGroupItem.hovering);
      }
      sgroup.SGroup.getAtoms(render.ctab.molecule, sGroupItem).forEach(aid => {
        const atom = render?.ctab?.atoms?.get(aid);
        hoversToCombine.push(atom?.makeHoverPlate(render));
      });
      sgroup.SGroup.getBonds(render.ctab.molecule, sGroupItem).forEach(bid => {
        hoversToCombine.push(render?.ctab?.bonds?.get(bid)?.makeHoverPlate(render));
      });
      const elements = [];
      hoversToCombine.forEach(item => {
        if (item?.node) {
          elements.push(item.node);
          item.node.remove();
        }
      });
      paperjs__default["default"].setup(document.createElement('canvas'));
      let combinedPath;
      elements.forEach(el => {
        const paperPath = paperPathFromSVGElement(el);
        if (!paperPath) {
          return;
        }
        if (!paperPath.closed) {
          paperPath.closePath();
        }
        if (!combinedPath) {
          combinedPath = paperPath;
        } else {
          combinedPath = combinedPath.unite(paperPath);
        }
      });
      if (!combinedPath) {
        return;
      }
      const combinedPathD = combinedPath.pathData;
      render.ctab.addReObjectPath(generalEnumTypes.LayerMap.hovering, this.visel, paper.path(combinedPathD).attr(options.hoverStyle));
      render.ctab.addReObjectPath(generalEnumTypes.LayerMap.hovering, this.visel, otherHovers);
    }
  }
  setHover(hover, render) {
    super.setHover(hover, render);
    if (!hover || this.selected) {
      this.expandedMonomerAttachmentPoints?.hide();
      return;
    }
    if (!this.expandedMonomerAttachmentPoints?.length || this.expandedMonomerAttachmentPoints?.[0]?.removed) {
      this.expandedMonomerAttachmentPoints = undefined;
    }
    if (this.expandedMonomerAttachmentPoints) {
      this.expandedMonomerAttachmentPoints.show();
    } else {
      const paper = render.paper;
      const sGroupItem = this.item;
      if (!sGroupItem) {
        return;
      }
      const set = paper.set();
      render.paper.setStart();
      sgroup.SGroup.getAtoms(render.ctab.molecule, sGroupItem).forEach(aid => {
        const atom = render?.ctab?.atoms?.get(aid);
        set.push(atom?.makeMonomerAttachmentPointHighlightPlate(render));
      });
      render.ctab.addReObjectPath(generalEnumTypes.LayerMap.atom, this.visel, set);
      this.expandedMonomerAttachmentPoints = render.paper.setFinish();
    }
  }
  show(restruct) {
    const render = restruct.render;
    const sgroup = this.item;
    if (sgroup && sgroup.data.fieldName !== 'MRV_IMPLICIT_H') {
      const remol = render.ctab;
      const path = this.draw(remol, sgroup);
      const includeInBoundingBox = !(sgroup instanceof monomerMicromolecule.MonomerMicromolecule && sgroup.isExpanded());
      restruct.addReObjectPath(generalEnumTypes.LayerMap.data, this.visel, path, null, includeInBoundingBox);
      this.setHover(this.hover, render);
    }
  }
}
function SGroupdrawBrackets({
  set,
  render,
  bracketBox,
  direction,
  lowerIndexText,
  upperIndexText,
  indexAttribute,
  superatomClass
}) {
  const brackets = getBracketParameters(bracketBox, direction);
  let rightBracketIndex = -1;
  for (let i = 0; i < brackets.length; ++i) {
    const bracket = brackets[i];
    const path = draw["default"].bracket(render.paper, scale.Scale.modelToCanvas(bracket.bracketAngleDirection, render.options), scale.Scale.modelToCanvas(bracket.bracketDirection, render.options), scale.Scale.modelToCanvas(bracket.center, render.options), bracket.width, bracket.height, render.options);
    set.push(path);
    if (rightBracketIndex < 0 || brackets[rightBracketIndex].bracketAngleDirection.x < bracket.bracketAngleDirection.x || brackets[rightBracketIndex].bracketAngleDirection.x === bracket.bracketAngleDirection.x && brackets[rightBracketIndex].bracketAngleDirection.y > bracket.bracketAngleDirection.y) {
      rightBracketIndex = i;
    }
  }
  const bracketR = brackets[rightBracketIndex];
  function renderIndex(text, isLowerText = false, superatomClass) {
    let path;
    let lowerPath;
    const bracketPoint1 = new vec2.Vec2(set[rightBracketIndex].getPath()[1][1], set[rightBracketIndex].getPath()[1][2], 0);
    const bracketPoint2 = new vec2.Vec2(set[rightBracketIndex].getPath()[2][1], set[rightBracketIndex].getPath()[2][2], 0);
    if (bracketPoint2.y === bracketPoint1.y) {
      lowerPath = bracketPoint2.x > bracketPoint1.x ? bracketPoint1 : bracketPoint2;
    } else {
      lowerPath = bracketPoint2.y > bracketPoint1.y ? bracketPoint2 : bracketPoint1;
    }
    if (isLowerText) {
      path = lowerPath;
    } else {
      path = lowerPath.x === bracketPoint1.x && lowerPath.y === bracketPoint1.y ? bracketPoint2 : bracketPoint1;
    }
    const indexPos = new vec2.Vec2(path.x, path.y);
    const iconSize = superatomClass === sgroup.SUPERATOM_CLASS.BASE ? 14 : 12;
    const iconOffsetFromBracket = 8;
    const textOffsetFromBracket = 2;
    let icon;
    if (superatomClass === sgroup.SUPERATOM_CLASS.SUGAR) {
      icon = render.paper.rect(indexPos.x + iconOffsetFromBracket, indexPos.y - iconSize / 2, iconSize, iconSize, 2);
    } else if (superatomClass === sgroup.SUPERATOM_CLASS.PHOSPHATE) {
      icon = render.paper.circle(indexPos.x + iconSize / 2 + iconOffsetFromBracket, indexPos.y, iconSize / 2);
    } else if (superatomClass === sgroup.SUPERATOM_CLASS.BASE) {
      const rhombusPath = `M${indexPos.x + iconSize / 2 + iconOffsetFromBracket},${indexPos.y - iconSize / 2}
                         L${indexPos.x + iconSize + iconOffsetFromBracket},${indexPos.y}
                         L${indexPos.x + iconSize / 2 + iconOffsetFromBracket},${indexPos.y + iconSize / 2}
                         L${indexPos.x + iconOffsetFromBracket},${indexPos.y} Z`;
      icon = render.paper.path(rhombusPath);
    }
    if (icon && indexAttribute) {
      icon.attr({
        stroke: '#B4B9D6',
        strokeWidth: '1.4'
      });
      set.push(icon);
    }
    const textPosition = new vec2.Vec2(indexPos.x, indexPos.y);
    const indexPath = render.paper.text(textPosition.x, textPosition.y, text).attr({
      font: render.options.font,
      'font-size': render.options.fontszsubInPx
    });
    if (isLowerText) {
      indexPath.node?.setAttribute('data-testid', 's-group-label');
      indexPath.node?.setAttribute('data-label-text', text);
    }
    if (indexAttribute) indexPath.attr(indexAttribute);
    const indexBox = box2Abs.Box2Abs.fromRelBox(util["default"].relBox(indexPath.getBBox()));
    const t = Math.max(util["default"].shiftRayBox(indexPos, bracketR.bracketAngleDirection.negated(), indexBox), 3) + (icon ? iconOffsetFromBracket : textOffsetFromBracket);
    indexPath.translateAbs(t * bracketR.bracketAngleDirection.x + (icon ? iconSize + iconOffsetFromBracket / 2 : 0), t * bracketR.bracketAngleDirection.y);
    set.push(indexPath);
  }
  if (lowerIndexText) {
    renderIndex(lowerIndexText, true, superatomClass);
  }
  if (upperIndexText) renderIndex(upperIndexText);
}
function showValue(paper, pos, sgroup, options, value = sgroup.data.fieldValue) {
  const text = paper.text(pos?.x, pos?.y, value).attr({
    font: options.font,
    'font-size': options.fontszsubInPx
  });
  text.node?.setAttribute('data-testid', 's-group-label');
  text.node?.setAttribute('data-label-text', value);
  const box = text.getBBox();
  let rect = paper.rect(box.x - 1, box.y - 1, box.width + 2, box.height + 2, 3, 3);
  rect = sgroup.selected ? rect.attr(options.selectionStyle) : rect.attr({
    fill: '#fff',
    stroke: '#fff'
  });
  const set = paper.set();
  set.push(rect, text.toFront());
  return set;
}
function drawGroupDat(restruct, sgroup) {
  if (sgroup.pp === null) sgroup.calculatePP(restruct.molecule);
  return sgroup.data.attached ? drawAttachedDat(restruct, sgroup) : drawAbsoluteDat(restruct, sgroup);
}
function drawAbsoluteDat(restruct, sgroup) {
  const render = restruct.render;
  const options = render.options;
  const paper = render.paper;
  const set = paper.set();
  const ps = sgroup?.pp?.scaled(options.microModeScale);
  const name = showValue(paper, ps, sgroup, options);
  if (sgroup.data.context !== constants.SgContexts.Bond) {
    const box = util["default"].relBox(name.getBBox());
    name.translateAbs(0.5 * box.width, -0.5 * box.height);
  }
  set.push(name);
  const sbox = box2Abs.Box2Abs.fromRelBox(util["default"].relBox(name.getBBox()));
  sgroup.dataArea = sbox.transform(scale.Scale.canvasToModel, render.options);
  if (!restruct.sgroupData.has(sgroup.id)) {
    restruct.sgroupData.set(sgroup.id, new redatasgroupdata["default"](sgroup));
  }
  return set;
}
function drawAttachedDat(restruct, sgroup$1) {
  const render = restruct.render;
  const options = render.options;
  const paper = render.paper;
  const set = paper.set();
  sgroup.SGroup.getAtoms(restruct.molecule, sgroup$1).forEach(aid => {
    const atom = restruct.atoms.get(aid);
    if (atom) {
      const p = scale.Scale.modelToCanvas(atom.a.pp, options);
      const bb = atom.visel.boundingBox;
      if (bb !== null) p.x = Math.max(p.x, bb.p1.x);
      p.x += options.lineWidth;
      const nameI = showValue(paper, p, sgroup$1, options);
      const boxI = util["default"].relBox(nameI.getBBox());
      nameI.translateAbs(0.5 * boxI.width, -0.3 * boxI.height);
      set.push(nameI);
      let sboxI = box2Abs.Box2Abs.fromRelBox(util["default"].relBox(nameI.getBBox()));
      sboxI = sboxI.transform(scale.Scale.canvasToModel, render.options);
      sgroup$1.areas.push(sboxI);
    }
  });
  return set;
}
function getBracketParameters(bracketBox, direction) {
  const brackets = [];
  const bracketDirection = direction.rotateSC(1, 0);
  const bracketWidth = Math.min(0.25, bracketBox.sz().x * 0.3);
  const leftCenter = vec2.Vec2.lc2(direction, bracketBox.p0.x, bracketDirection, 0.5 * (bracketBox.p0.y + bracketBox.p1.y));
  const rightCenter = vec2.Vec2.lc2(direction, bracketBox.p1.x, bracketDirection, 0.5 * (bracketBox.p0.y + bracketBox.p1.y));
  const bracketHeight = bracketBox.sz().y;
  brackets.push(new bracketParams["default"](leftCenter, direction.negated(), bracketWidth, bracketHeight), new bracketParams["default"](rightCenter, direction, bracketWidth, bracketHeight));
  return brackets;
}
function getHighlighPathInfo(sgroup, render) {
  const options = render.options;
  const sGroupBracketBox = sgroup.bracketBox;
  if (!sGroupBracketBox) {
    throw new Error('SGroup bracket box is not defined');
  }
  let bracketBox = sGroupBracketBox.transform(scale.Scale.modelToCanvas, options);
  const lineWidth = options.lineWidth;
  const vext = new vec2.Vec2(lineWidth * 4, lineWidth * 6);
  bracketBox = bracketBox.extend(vext, vext);
  const direction = sgroup.bracketDirection;
  const bracketDirection = direction.rotateSC(1, 0);
  const a0 = vec2.Vec2.lc2(direction, bracketBox.p0.x, bracketDirection, bracketBox.p0.y);
  const a1 = vec2.Vec2.lc2(direction, bracketBox.p0.x, bracketDirection, bracketBox.p1.y);
  const b0 = vec2.Vec2.lc2(direction, bracketBox.p1.x, bracketDirection, bracketBox.p0.y);
  const b1 = vec2.Vec2.lc2(direction, bracketBox.p1.x, bracketDirection, bracketBox.p1.y);
  const size = options.contractedFunctionalGroupSize;
  let startX = (b0.x + a0.x) / 2 - size / 2;
  let startY = (a1.y + a0.y) / 2 - size / 2;
  const {
    position: contractedPosition
  } = sgroup.getContractedPosition(render.ctab.molecule);
  if (contractedPosition) {
    const shift = new vec2.Vec2(size / 2, size / 2, 0);
    const hoverPp = vec2.Vec2.diff(contractedPosition.scaled(40), shift);
    startX = hoverPp.x;
    startY = hoverPp.y;
  }
  return {
    a0,
    a1,
    b0,
    b1,
    startX,
    startY,
    size
  };
}

exports["default"] = ReSGroup;
exports.paperPathFromSVGElement = paperPathFromSVGElement;
//# sourceMappingURL=resgroup.js.map
