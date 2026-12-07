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
import { BaseRenderer } from './BaseRenderer.modern.js';
import { SELECTION_COLOR } from './constants.modern.js';
import { Scale } from '../../../domain/helpers/scale.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/helpers/attachmentPointCalculations.modern.js';
import { Box2Abs } from '../../../domain/entities/box2Abs.modern.js';
import '../../../domain/entities/atom.modern.js';
import '../../../domain/constants/elements.modern.js';
import '../../../domain/constants/element.types.modern.js';
import '../../../domain/constants/chains.modern.js';
import '../../../domain/constants/monomers.modern.js';
import '../../../domain/entities/bond.modern.js';
import '../../../domain/entities/fragment.modern.js';
import '../../../utilities/runAsyncAction.modern.js';
import '../../../utilities/KetcherLogger.modern.js';
import '../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../utilities/clipboardUtils.modern.js';
import { SGroup } from '../../../domain/entities/sgroup.modern.js';
import { Vec2 } from '../../../domain/entities/vec2.modern.js';
import '../../../domain/entities/rxnArrow.modern.js';
import '../../../domain/entities/simpleObject.modern.js';
import 'lodash';
import '../../../domain/entities/text.modern.js';
import '../../../domain/entities/Axis.modern.js';
import '../../formatters/types/ket.modern.js';
import '../../../domain/helpers/monomers.modern.js';
import '../../../domain/entities/multitailArrow.modern.js';
import '../../editor/tools/Zoom.modern.js';
import '../../../domain/types/monomers.modern.js';
import '../../../domain/types/entities.modern.js';
import '../../../domain/entities/AmbiguousMonomer.modern.js';
import '../../../domain/entities/monomer-chains/types.modern.js';
import '../../editor/tools/types.modern.js';
import '../../../domain/entities/CoreAtom.modern.js';
import { SgContexts } from '../../editor/shared/constants.modern.js';
import { editorEvents } from '../../editor/editorEvents.modern.js';
import paperjs from 'paper';

const BORDER_EXT = new Vec2(0.05 * 3, 0.05 * 3);
const DEFAULT_PADDING_VECTOR = new Vec2(0.2, 0.4);
const COP_PADDING_VECTOR = new Vec2(1.2, 1.2);
const BRACKET_STROKE = '#a9a9a9';
const DATA_SGROUP_BACKGROUND = '#F5F5F5';
const FONT_FAMILY = 'Arial';
const FONT_SIZE_SCALE_MULTIPLIER = 1.9;
const FONT_SIZE_SCALE_BASE = 6;
const LINE_WIDTH_SCALE_BASE = 20;
const ATTACHED_LABEL_VERTICAL_SHIFT_FACTOR = 0.8;
const INDEX_LABEL_VERTICAL_SHIFT = 4;
const HOVER_RECT_PADDING = 4;
const HOVER_RECT_RADIUS = 4;
const HOVER_STROKE = '#0097A8';
const HOVER_STROKE_WIDTH = 1.2;
class SGroupRenderer extends BaseRenderer {
  sgroupDrawingEntity;
  labelElements = [];
  atomRenderers = new Map();
  bondRenderers = new Map();
  constructor(sgroupDrawingEntity) {
    super(sgroupDrawingEntity);
    this.sgroupDrawingEntity = sgroupDrawingEntity;
    this.sgroupDrawingEntity.setRenderer(this);
  }
  get struct() {
    return this.sgroupDrawingEntity.monomer.monomerItem.struct;
  }
  get sgroup() {
    return this.sgroupDrawingEntity.sgroup;
  }
  get labelTooltipText() {
    if (this.sgroup.type !== SGroup.TYPES.DAT) {
      return null;
    }
    return `${this.sgroup.data.fieldName}=${this.sgroup.data.fieldValue}`;
  }
  addLabelElement(element) {
    this.labelElements.push(element);
    return element;
  }
  show() {
    if (this.sgroup.data.fieldName === 'MRV_IMPLICIT_H') {
      return;
    }
    this.rootElement = this.canvas.insert('g', '.monomer').data([this]).attr('data-testid', 's-group').attr('data-sgroup-type', this.sgroup.type).attr('data-sgroup-expanded', String(this.sgroup.isExpanded())).attr('data-sgroup-id', this.sgroupDrawingEntity.sgroupIdInMicroMode);
    if (this.sgroup.type === SGroup.TYPES.DAT) {
      this.drawDataSGroup();
    } else {
      this.drawBracketSGroup();
    }
    this.appendHoverAreaElement();
  }
  drawBracketSGroup() {
    const bracketBox = this.calculateBracketBox();
    if (!bracketBox || this.sgroup.isSuperatomWithoutLabel) {
      return;
    }
    this.sgroup.bracketBox = bracketBox;
    this.sgroup.bracketDirection = new Vec2(1, 0);
    this.sgroup.areas = [bracketBox];
    if (this.sgroup.isContracted()) {
      this.drawContractedSGroupLabel();
      return;
    }
    const options = {};
    switch (this.sgroup.type) {
      case SGroup.TYPES.MUL:
        options.lowerIndexText = String(this.sgroup.data.mul);
        break;
      case SGroup.TYPES.SRU:
        {
          const connectivity = this.sgroup.data.connectivity === 'ht' ? '' : this.sgroup.data.connectivity || 'eu';
          options.lowerIndexText = this.sgroup.data.subscript || 'n';
          options.upperIndexText = connectivity;
          break;
        }
      case SGroup.TYPES.COP:
        options.upperIndexText = this.sgroup.data.connectivity || 'eu';
        if (this.sgroup.data.subtype) {
          options.lowerIndexText = this.sgroup.data.subtype;
        }
        break;
      case SGroup.TYPES.SUP:
        options.lowerIndexText = this.sgroup.superatomLabel;
        options.indexAttribute = {
          'font-style': 'italic'
        };
        break;
    }
    this.drawBrackets(bracketBox, options);
  }
  drawContractedSGroupLabel() {
    const label = this.sgroup.superatomLabel;
    if (!label) {
      return;
    }
    const {
      position
    } = this.sgroup.getContractedPosition(this.struct);
    this.appendText(Scale.modelToCanvas(position, this.editorSettings), label, {
      'font-weight': 'bold'
    });
  }
  getSGroupAtomIds() {
    return new Set(SGroup.getAtoms(this.struct, this.sgroup));
  }
  applyExpandedStateToStructure(atomRenderers, bondRenderers) {
    this.atomRenderers = atomRenderers;
    this.bondRenderers = bondRenderers;
    if (this.sgroup.isExpanded()) {
      return;
    }
    const sgroupAtomIds = this.getSGroupAtomIds();
    atomRenderers.forEach(atomRenderer => {
      if (atomRenderer.atom.monomer === this.sgroupDrawingEntity.monomer && sgroupAtomIds.has(atomRenderer.atom.atomIdInMicroMode)) {
        atomRenderer.setVisibility(false);
      }
    });
    bondRenderers.forEach(bondRenderer => {
      const {
        firstAtom,
        secondAtom
      } = bondRenderer.bond;
      const isSameMonomer = firstAtom.monomer === this.sgroupDrawingEntity.monomer && secondAtom.monomer === this.sgroupDrawingEntity.monomer;
      const isBondInsideSGroup = sgroupAtomIds.has(firstAtom.atomIdInMicroMode) && sgroupAtomIds.has(secondAtom.atomIdInMicroMode);
      if (isSameMonomer && isBondInsideSGroup) {
        bondRenderer.setVisibility(false);
      }
    });
  }
  drawDataSGroup() {
    this.sgroup.bracketBox = this.calculateBracketBox();
    if (this.sgroup.pp === null) {
      this.sgroup.calculatePP(this.struct);
    }
    if (this.sgroup.data.attached) {
      SGroup.getAtoms(this.struct, this.sgroup).forEach(atomId => {
        const atom = this.struct.atoms.get(atomId);
        if (!atom) {
          return;
        }
        const position = Scale.modelToCanvas(atom.pp, this.editorSettings).add(new Vec2(this.editorSettings.microModeScale / LINE_WIDTH_SCALE_BASE, 0));
        this.appendValue(position, bbox => this.getAttachedDataSGroupLabelShift(position, bbox));
      });
      return;
    }
    if (this.sgroup.pp) {
      const position = Scale.modelToCanvas(this.sgroup.pp, this.editorSettings);
      this.appendValue(position, bbox => this.sgroup.data.context === SgContexts.Bond ? this.getCenteredDataSGroupLabelShift(position, bbox) : this.getAbsoluteDataSGroupLabelShift(position, bbox));
    }
  }
  calculateBracketBox() {
    const contentBoxes = [];
    SGroup.getAtoms(this.struct, this.sgroup).forEach(atomId => {
      const atom = this.struct.atoms.get(atomId);
      if (!atom) {
        return;
      }
      contentBoxes.push(new Box2Abs(atom.pp, atom.pp).extend(BORDER_EXT, BORDER_EXT));
    });
    const bracketBox = contentBoxes.reduce((box, contentBox) => box ? Box2Abs.union(box, contentBox) : contentBox, null);
    if (!bracketBox) {
      return null;
    }
    const paddingVector = SGroup.isCOPGroup(this.sgroup) ? COP_PADDING_VECTOR : DEFAULT_PADDING_VECTOR;
    return bracketBox.extend(paddingVector, paddingVector);
  }
  drawBrackets(bracketBox, {
    lowerIndexText,
    upperIndexText,
    indexAttribute
  }) {
    const brackets = this.getBracketParameters(bracketBox);
    const rightBracket = brackets.reduce((currentRightBracket, bracket) => this.isMoreRightwardBracket(bracket, currentRightBracket) ? bracket : currentRightBracket, brackets[0]);
    brackets.forEach(bracket => this.appendBracket(bracket));
    if (lowerIndexText) {
      this.appendIndex(lowerIndexText, rightBracket, true, indexAttribute);
    }
    if (upperIndexText) {
      this.appendIndex(upperIndexText, rightBracket, false, indexAttribute);
    }
  }
  isMoreRightwardBracket(bracket, rightBracket) {
    return !rightBracket || rightBracket.angleDirection.x < bracket.angleDirection.x || rightBracket.angleDirection.x === bracket.angleDirection.x && rightBracket.angleDirection.y > bracket.angleDirection.y;
  }
  getBracketParameters(bracketBox) {
    const angleDirection = this.sgroup.bracketDirection;
    const bracketDirection = angleDirection.rotateSC(1, 0);
    const bracketWidth = Math.min(0.25, bracketBox.sz().x * 0.3);
    const leftCenter = Vec2.lc2(angleDirection, bracketBox.p0.x, bracketDirection, 0.5 * (bracketBox.p0.y + bracketBox.p1.y));
    const rightCenter = Vec2.lc2(angleDirection, bracketBox.p1.x, bracketDirection, 0.5 * (bracketBox.p0.y + bracketBox.p1.y));
    const bracketHeight = bracketBox.sz().y;
    return [{
      center: leftCenter,
      direction: angleDirection.negated().rotateSC(1, 0),
      angleDirection: angleDirection.negated(),
      width: bracketWidth,
      height: bracketHeight
    }, {
      center: rightCenter,
      direction: bracketDirection,
      angleDirection,
      width: bracketWidth,
      height: bracketHeight
    }];
  }
  appendBracket({
    center,
    direction,
    angleDirection,
    width,
    height
  }) {
    const scaledCenter = Scale.modelToCanvas(center, this.editorSettings);
    const scaledDirection = Scale.modelToCanvas(direction, this.editorSettings);
    const scaledAngleDirection = Scale.modelToCanvas(angleDirection, this.editorSettings);
    const bracketPoint0 = scaledCenter.addScaled(scaledDirection, -0.5 * height);
    const bracketPoint1 = scaledCenter.addScaled(scaledDirection, 0.5 * height);
    const bracketArc0 = bracketPoint0.addScaled(scaledAngleDirection, -width);
    const bracketArc1 = bracketPoint1.addScaled(scaledAngleDirection, -width);
    this.rootElement?.append('path').attr('d', `M${bracketArc0.x},${bracketArc0.y}L${bracketPoint0.x},${bracketPoint0.y}L${bracketPoint1.x},${bracketPoint1.y}L${bracketArc1.x},${bracketArc1.y}`).attr('fill', 'none').attr('stroke', BRACKET_STROKE).attr('stroke-width', 1);
  }
  appendIndex(text, bracket, isLowerText, indexAttribute) {
    const bracketEdge = bracket.center.addScaled(bracket.direction, (isLowerText ? 0.5 : -0.5) * bracket.height);
    const position = Scale.modelToCanvas(bracketEdge.addScaled(bracket.angleDirection, 0.05), this.editorSettings).add(new Vec2(0, INDEX_LABEL_VERTICAL_SHIFT));
    this.appendText(position, text, indexAttribute);
  }
  getCenteredDataSGroupLabelShift(position, bbox) {
    return new Vec2(position.x - bbox.x - bbox.width / 2, position.y - bbox.y - bbox.height / 2);
  }
  getAbsoluteDataSGroupLabelShift(position, bbox) {
    return new Vec2(position.x - bbox.x, position.y - bbox.y - bbox.height);
  }
  getAttachedDataSGroupLabelShift(position, bbox) {
    return new Vec2(position.x - bbox.x, position.y - bbox.y - ATTACHED_LABEL_VERTICAL_SHIFT_FACTOR * bbox.height);
  }
  appendValue(scaledPosition, getLabelShift) {
    const valueGroup = this.addLabelElement(this.canvas.append('g'));
    const textElement = this.appendText(scaledPosition, this.sgroup.data.fieldValue, undefined, valueGroup);
    const bbox = textElement?.node()?.getBBox();
    if (!bbox) {
      return;
    }
    const valueBackgroundColor = this.sgroup.selected ? SELECTION_COLOR : DATA_SGROUP_BACKGROUND;
    valueGroup.insert('rect', 'text').attr('x', bbox.x - 1).attr('y', bbox.y - 1).attr('width', bbox.width + 2).attr('height', bbox.height + 2).attr('rx', 3).attr('ry', 3).attr('fill', valueBackgroundColor).attr('stroke', valueBackgroundColor);
    const valueBBox = valueGroup.node()?.getBBox();
    if (!valueBBox) {
      return;
    }
    const labelShift = getLabelShift(valueBBox);
    valueGroup.attr('transform', `translate(${labelShift.x},${labelShift.y})`);
  }
  appendText(position, text, attributes, parent) {
    const textElement = (parent || this.canvas).append('text').attr('x', position.x).attr('y', position.y).attr('font-size', Math.ceil(FONT_SIZE_SCALE_MULTIPLIER * (this.editorSettings.macroModeScale / FONT_SIZE_SCALE_BASE))).attr('font-family', FONT_FAMILY).attr('data-testid', 's-group-label').attr('data-label-text', text).text(text);
    if (!parent) {
      this.addLabelElement(textElement);
    }
    if (attributes) {
      Object.entries(attributes).forEach(([attribute, value]) => {
        textElement?.attr(attribute, value);
      });
    }
    return textElement;
  }
  moveLabelsToFront() {
    this.labelElements.forEach(labelElement => {
      labelElement.raise();
    });
  }
  remove() {
    super.remove();
    this.labelElements.forEach(labelElement => {
      labelElement.remove();
    });
    this.labelElements = [];
  }
  setVisibility(isVisible) {
    super.setVisibility(isVisible);
    this.labelElements.forEach(labelElement => {
      labelElement.style('opacity', isVisible ? 1 : 0);
    });
  }
  drawSelection() {
  }
  moveSelection() {
  }
  getScaledBracketBox() {
    return this.sgroup.bracketBox?.transform(Scale.modelToCanvas, this.editorSettings);
  }
  setHoverRectAttributes(element) {
    const scaledBracketBox = this.getScaledBracketBox();
    if (!scaledBracketBox) {
      return;
    }
    const size = scaledBracketBox.sz();
    element.attr('x', scaledBracketBox.p0.x - HOVER_RECT_PADDING).attr('y', scaledBracketBox.p0.y - HOVER_RECT_PADDING).attr('width', size.x + HOVER_RECT_PADDING * 2).attr('height', size.y + HOVER_RECT_PADDING * 2).attr('rx', HOVER_RECT_RADIUS).attr('ry', HOVER_RECT_RADIUS);
  }
  getSGroupAtomRenderers() {
    const sgroupAtomIds = this.getSGroupAtomIds();
    return [...this.atomRenderers.values()].filter(atomRenderer => atomRenderer.atom.monomer === this.sgroupDrawingEntity.monomer && sgroupAtomIds.has(atomRenderer.atom.atomIdInMicroMode));
  }
  getSGroupBondRenderers() {
    const sgroupAtomIds = this.getSGroupAtomIds();
    return [...this.bondRenderers.values()].filter(bondRenderer => {
      const {
        firstAtom,
        secondAtom
      } = bondRenderer.bond;
      const isSameMonomer = firstAtom.monomer === this.sgroupDrawingEntity.monomer && secondAtom.monomer === this.sgroupDrawingEntity.monomer;
      return isSameMonomer && sgroupAtomIds.has(firstAtom.atomIdInMicroMode) && sgroupAtomIds.has(secondAtom.atomIdInMicroMode);
    });
  }
  getAtomHoverPath(atomRenderer) {
    const contour = atomRenderer.getHoverContour();
    if (contour.type === 'circle') {
      return new paperjs.Path.Circle(new paperjs.Point(contour.center.x, contour.center.y), contour.radius);
    }
    return new paperjs.Path.Rectangle(new paperjs.Rectangle(contour.x, contour.y, contour.width, contour.height), new paperjs.Size(contour.radius, contour.radius));
  }
  getBondHoverPath(bondRenderer) {
    const pathData = bondRenderer.getHoverContourPath();
    return pathData ? new paperjs.CompoundPath(pathData) : null;
  }
  getCombinedStructureHoverPathData() {
    paperjs.setup(document.createElement('canvas'));
    const hoverPaths = [...this.getSGroupAtomRenderers().map(atomRenderer => this.getAtomHoverPath(atomRenderer)), ...this.getSGroupBondRenderers().map(bondRenderer => this.getBondHoverPath(bondRenderer)).filter(path => path !== null)];
    let combinedPath;
    hoverPaths.forEach(path => {
      if (!path.closed) {
        path.closePath();
      }
      combinedPath = combinedPath ? combinedPath.unite(path) : path;
    });
    return combinedPath?.pathData;
  }
  appendHover() {
    if (!this.rootElement || this.hoverElement || !this.sgroup.bracketBox) {
      return;
    }
    const hoverGroup = this.rootElement.insert('g', ':first-child').attr('pointer-events', 'none').attr('class', 'dynamic-element');
    const combinedPathData = this.getCombinedStructureHoverPathData();
    if (combinedPathData) {
      hoverGroup.append('path').attr('d', combinedPathData).attr('fill', 'none').attr('stroke', HOVER_STROKE).attr('stroke-width', HOVER_STROKE_WIDTH);
    }
    const hoverRect = hoverGroup.append('rect').attr('fill', 'none').attr('stroke', HOVER_STROKE).attr('stroke-width', HOVER_STROKE_WIDTH);
    this.setHoverRectAttributes(hoverRect);
    this.hoverElement = hoverGroup;
    return this.hoverElement;
  }
  removeHover() {
    this.hoverElement?.remove();
    this.hoverElement = undefined;
  }
  appendHoverAreaElement() {
    if (!this.rootElement || !this.sgroup.bracketBox) {
      return;
    }
    this.hoverAreaElement = this.rootElement.insert('rect', ':first-child').data([this]).attr('fill', 'none').attr('stroke', 'none').attr('pointer-events', 'all').attr('class', 'dynamic-element');
    this.setHoverRectAttributes(this.hoverAreaElement);
    this.hoverAreaElement.on('mouseover', event => {
      editorEvents.mouseOverDrawingEntity.dispatch(event);
      this.appendHover();
    }).on('mouseleave', event => {
      editorEvents.mouseLeaveDrawingEntity.dispatch(event);
      this.removeHover();
    });
  }
}

export { SGroupRenderer };
//# sourceMappingURL=SGroupRenderer.modern.js.map
