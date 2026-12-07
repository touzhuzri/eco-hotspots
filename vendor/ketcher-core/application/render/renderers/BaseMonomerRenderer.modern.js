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
import { editorEvents } from '../../editor/editorEvents.modern.js';
import { provideEditorInstance } from '../../editor/editorSingleton.modern.js';
import { Coordinates } from '../../editor/shared/coordinates.modern.js';
import { SELECTION_COLOR } from './constants.modern.js';
import '../../../utilities/runAsyncAction.modern.js';
import '../../../utilities/KetcherLogger.modern.js';
import '../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../utilities/clipboardUtils.modern.js';
import { assert } from '../../../utilities/assert.modern.js';
import { AttachmentPoint } from '../../../domain/AttachmentPoint.modern.js';
import { Vec2 } from '../../../domain/entities/vec2.modern.js';
import { sectorsList, anglesToSector, checkFor0and360, attachmentPointNumberToAngle } from '../../../domain/helpers/attachmentPointCalculations.modern.js';
import { BaseRenderer } from './BaseRenderer.modern.js';
import { monomerEntityFactory } from '../../../domain/helpers/monomerEntityFactory.modern.js';
import { AmbiguousMonomer } from '../../../domain/entities/AmbiguousMonomer.modern.js';
import { setMonomerSize, getMonomerSize } from './monomerSizeState.modern.js';
import { createRectHighlightPath } from './monomerHighlightShapes.modern.js';

const labelPositions = {};
const MONOMER_CSS_CLASS = 'monomer';
class BaseMonomerRenderer extends BaseRenderer {
  monomer;
  monomerHoveredElementId;
  monomerSymbolElementId;
  monomerAutochainPreviewElementId;
  scale;
  editorEvents;
  editor;
  selectionCircle;
  selectionBorder;
  freeSectorsList = sectorsList;
  attachmentPoints = [];
  hoveredAttachmentPoint = null;
  _dragTargetAttachmentPoint = null;
  _dragCircleHoverAttachmentPoint = null;
  monomerSymbolElement;
  monomerSize;
  enumerationElement;
  enumeration = null;
  terminalIndicatorElement;
  CHAIN_START_TERMINAL_INDICATOR_TEXT = '';
  CHAIN_END_TERMINAL_INDICATOR_TEXT = '';
  static isSelectable() {
    return true;
  }
  static get selectionCircleRadius() {
    return 21;
  }
  constructor(monomer, monomerHoveredElementId, monomerSymbolElementId, monomerAutochainPreviewElementId, scale) {
    super(monomer);
    this.monomer = monomer;
    this.monomerHoveredElementId = monomerHoveredElementId;
    this.monomerSymbolElementId = monomerSymbolElementId;
    this.monomerAutochainPreviewElementId = monomerAutochainPreviewElementId;
    this.scale = scale;
    this.monomer.setRenderer(this);
    this.editorEvents = editorEvents;
    this.editor = provideEditorInstance();
    this.monomerSymbolElement = document.querySelector(`${monomerSymbolElementId} .monomer-body`);
    this.monomerSize = {
      width: +(this.monomerSymbolElement?.getAttribute('data-actual-width') ?? 0),
      height: +(this.monomerSymbolElement?.getAttribute('data-actual-height') ?? 0)
    };
    setMonomerSize(this.monomerSize);
  }
  isSnakeBondForAttachmentPoint(attachmentPointName) {
    const renderer = this.monomer.attachmentPointsToBonds[attachmentPointName]?.renderer;
    if (!renderer) return false;
    if ('isSnake' in renderer) {
      return renderer.isSnake && !renderer.polymerBond.isHorizontal;
    }
    return false;
  }
  static get monomerSize() {
    return getMonomerSize();
  }
  get center() {
    return new Vec2(this.scaledMonomerPosition.x + this.monomerSize.width / 2, this.scaledMonomerPosition.y + this.monomerSize.height / 2);
  }
  getHighlightPath(offset = 0) {
    return createRectHighlightPath(this.center, this.monomerSize.width, this.monomerSize.height, offset);
  }
  get textColor() {
    const WHITE = 'white';
    const colorsMap = {
      D: WHITE,
      F: WHITE,
      K: WHITE,
      Q: WHITE,
      R: WHITE,
      W: WHITE,
      Y: WHITE
    };
    return colorsMap[this.monomer.monomerItem.props.MonomerNaturalAnalogCode] ?? 'black';
  }
  getMonomerColor(theme) {
    return theme.monomer.color[this.monomer.monomerItem.props.MonomerNaturalAnalogCode]?.regular ?? theme.monomer.color.X.regular;
  }
  getPeptideColor(theme) {
    const naturalAnalogCode = this.monomer.monomerItem.props.MonomerNaturalAnalogCode;
    const peptideColor = theme.peptide.color[naturalAnalogCode]?.regular;
    return peptideColor ?? this.getMonomerColor(theme);
  }
  redrawAttachmentPoints() {
    this.hoveredAttachmentPoint = null;
    if (!this.rootElement) return;
    if (this.monomer.attachmentPointsVisible) {
      this.removeAttachmentPoints();
      this.drawAttachmentPoints();
    } else {
      this.removeAttachmentPoints();
    }
  }
  updateAttachmentPoints() {
    this.hoveredAttachmentPoint = null;
    if (!this.rootElement) return;
    if (this.attachmentPoints.length > 0) {
      this.attachmentPoints.forEach(point => {
        point.updateAttachmentPointStyleForHover();
      });
    } else {
      this.drawAttachmentPoints();
    }
  }
  redrawAttachmentPointsCoordinates() {
    const chosenAttachmentPointName = this.monomer.chosenFirstAttachmentPointForBond;
    const chosenAttachmentPoint = this.attachmentPoints.find(item => item.getAttachmentPointName() === chosenAttachmentPointName);
    const angle = chosenAttachmentPoint?.getAngle();
    const allAngles = this.attachmentPoints.map(item => {
      return item.getAngle();
    });
    const isSectorOccupied = allAngles.some(item => {
      if (angle !== item && typeof angle === 'number') {
        return Math.abs(angle - item) < 20 || Math.abs(angle - item) > 340;
      }
      return false;
    });
    if (isSectorOccupied) {
      this.redrawAttachmentPoints();
      return;
    }
    const attachmentPoint = this.attachmentPoints.find(item => item.getAttachmentPointName() === chosenAttachmentPointName);
    assert(attachmentPoint);
    attachmentPoint.updateCoords();
  }
  drawAttachmentPoints(appendFn) {
    if (this.attachmentPoints.length) {
      return;
    }
    const appendFnToUse = appendFn ?? this.appendAttachmentPoint.bind(this);
    const hasDragTarget = this._dragTargetAttachmentPoint !== null;
    if (!hasDragTarget) {
      this.monomer.usedAttachmentPointsNamesList.forEach(item => {
        const attachmentPoint = appendFnToUse(item);
        const angle = attachmentPoint.getAngle();
        this.attachmentPoints.push(attachmentPoint);
        const newList = this.freeSectorsList.filter(item => {
          return anglesToSector[item].min > angle || anglesToSector[item].max <= angle;
        });
        this.freeSectorsList = checkFor0and360(newList);
      });
    }
    const unrenderedAtPoints = [];
    this.monomer.unUsedAttachmentPointsNamesList.forEach(item => {
      const properAngleForFreeAttachmentPoint = attachmentPointNumberToAngle[item];
      if (this.freeSectorsList.includes(properAngleForFreeAttachmentPoint)) {
        const attachmentPoint = appendFnToUse(item, properAngleForFreeAttachmentPoint);
        this.attachmentPoints.push(attachmentPoint);
        const newList = this.freeSectorsList.filter(item => {
          return item !== properAngleForFreeAttachmentPoint;
        });
        this.freeSectorsList = checkFor0and360(newList);
      } else {
        unrenderedAtPoints.push(item);
      }
    });
    unrenderedAtPoints.forEach(item => {
      const customAngle = this.freeSectorsList.shift();
      const attachmentPoint = appendFnToUse(item, customAngle);
      this.attachmentPoints.push(attachmentPoint);
    });
  }
  prepareAttachmentPointsParams(attachmentPointName, customAngle) {
    if (!this.rootElement) {
      throw new Error('Cannot prepare attachment point params before the root element is appended.');
    }
    let rotation;
    if (!this.monomer.isAttachmentPointUsed(attachmentPointName)) {
      rotation = attachmentPointNumberToAngle[attachmentPointName];
    }
    return {
      rootElement: this.rootElement,
      monomer: this.monomer,
      bodyWidth: this.monomerSize.width,
      bodyHeight: this.monomerSize.height,
      canvas: this.canvasWrapper,
      attachmentPointName,
      isUsed: this.monomer.isAttachmentPointUsed(attachmentPointName),
      isPotentiallyUsed: this.monomer.isAttachmentPointPotentiallyUsed(attachmentPointName) || this.hoveredAttachmentPoint === attachmentPointName,
      angle: customAngle ?? rotation,
      applyZoomForPositionCalculation: true,
      isSnake: this.isSnakeBondForAttachmentPoint(attachmentPointName),
      isDragTarget: this._dragTargetAttachmentPoint === attachmentPointName,
      isDragCircleHover: this._dragCircleHoverAttachmentPoint === attachmentPointName
    };
  }
  appendAttachmentPoint(attachmentPointName, customAngle) {
    const attachmentPointParams = this.prepareAttachmentPointsParams(attachmentPointName, customAngle);
    return new AttachmentPoint(attachmentPointParams);
  }
  removeAttachmentPoints() {
    this.attachmentPoints.forEach(item => {
      item.removeAttachmentPoint();
    });
    this.attachmentPoints = [];
    this.freeSectorsList = sectorsList;
  }
  hoverAttachmentPoint(attachmentPointName) {
    this.hoveredAttachmentPoint = attachmentPointName;
  }
  setDragTargetAttachmentPoint(attachmentPointName) {
    this._dragTargetAttachmentPoint = attachmentPointName;
  }
  setDragCircleHoverAttachmentPoint(attachmentPointName) {
    this._dragCircleHoverAttachmentPoint = attachmentPointName;
  }
  raiseAttachmentPoints() {
    this.attachmentPoints.forEach(attachmentPoint => {
      attachmentPoint.raise();
    });
  }
  appendRootElement(canvas) {
    let monomerTypeAttribute = '';
    if (this.monomer instanceof AmbiguousMonomer) {
      monomerTypeAttribute = AmbiguousMonomer.getMonomerClass(this.monomer.monomers);
    } else if (this.monomer.monomerItem.props.isMicromoleculeFragment) {
      monomerTypeAttribute = 'CHEM';
    } else if (this.monomer.monomerItem.props.MonomerClass) {
      monomerTypeAttribute = this.monomer.monomerItem.props.MonomerClass;
    }
    const rootElement = canvas.append('g').data([this]).attr('class', MONOMER_CSS_CLASS).attr('transition', 'transform 0.2s').attr('data-testid', 'monomer').attr('data-monomertype', monomerTypeAttribute).attr('data-monomeralias', this.monomer.label).attr('data-monomerid', this.monomer.id).attr('data-naturalAnalogue', this.monomer.monomerItem.props.MonomerNaturalAnalogCode).attr('data-number-of-attachment-points', this.monomer.listOfAttachmentPoints.length).attr('data-hydrogen-connection-number', this.monomer.hydrogenBonds.length).attr('transform', `translate(${this.scaledMonomerPosition.x}, ${this.scaledMonomerPosition.y}) scale(${this.scale ?? 1})`);
    this.monomer.listOfAttachmentPoints.forEach(attachmentPoint => {
      rootElement.attr(`data-${attachmentPoint}`, !!this.monomer.attachmentPointsToBonds[attachmentPoint]);
    });
    return rootElement;
  }
  appendLabel(rootElement) {
    const fontSize = 6;
    const textElement = rootElement.append('text').text(this.monomer.label).attr('fill', this.textColor).attr('font-size', `${fontSize}px`).attr('line-height', `${fontSize}px`).attr('font-weight', '700').style('cursor', 'pointer').style('user-select', 'none').attr('pointer-events', 'none');
    const [, monomerClass] = monomerEntityFactory(this.monomer instanceof AmbiguousMonomer ? this.monomer.variantMonomerItem : this.monomer.monomerItem);
    const monomerUniqueKey = this.monomer.label + monomerClass;
    if (!labelPositions[monomerUniqueKey]) {
      const textBBox = textElement.node().getBBox();
      labelPositions[monomerUniqueKey] = {
        x: this.width / 2 - textBBox.width / 2,
        y: this.height / 2
      };
    }
    textElement.attr('x', labelPositions[monomerUniqueKey]?.x ?? 0).attr('y', labelPositions[monomerUniqueKey]?.y ?? 0);
    if (this.scale && this.scale !== 1) {
      labelPositions[monomerUniqueKey] = undefined;
    }
  }
  setLabelVisibility(isVisible) {
    this.rootElement?.select('text').style('opacity', isVisible ? 1 : 0);
  }
  appendHover(hoverAreaElement) {
    let cursor = 'default';
    if (this.hoverElement) this.hoverElement.remove();
    if (this.editor.selectedTool?.name === 'select-tool') cursor = 'move';
    return hoverAreaElement.style('cursor', cursor).append('use').attr('href', this.monomerHoveredElementId).attr('pointer-events', 'none').attr('class', 'dynamic-element');
  }
  removeHover() {
    if (!this.hoverElement) return;
    this.hoverElement.remove();
  }
  static getScaledMonomerPosition(positionInAngstoms, monomerSize = {
    width: 0,
    height: 0
  }) {
    const monomerPositionInPixels = Coordinates.modelToCanvas(positionInAngstoms);
    return new Vec2(monomerPositionInPixels.x - monomerSize.width / 2, monomerPositionInPixels.y - monomerSize.height / 2);
  }
  get scaledMonomerPosition() {
    return BaseMonomerRenderer.getScaledMonomerPosition(this.monomer.position, this.monomerSize);
  }
  get scaledPosition() {
    return this.scaledMonomerPosition;
  }
  appendSelection() {
    if (this.selectionCircle) {
      this.selectionCircle.attr('cx', this.center.x).attr('cy', this.center.y);
    } else {
      this.selectionCircle = this.canvas?.insert('circle', ':first-child').attr('r', `${BaseMonomerRenderer.selectionCircleRadius}px`).attr('opacity', '0.7').attr('cx', this.center.x).attr('cy', this.center.y).attr('fill', SELECTION_COLOR).attr('class', 'dynamic-element');
    }
  }
  removeSelection() {
    this.selectionCircle?.remove();
    this.selectionBorder?.remove();
    this.selectionCircle = undefined;
    this.selectionBorder = undefined;
  }
  appendHoverAreaElement() {
    this.hoverAreaElement = this.rootElement;
  }
  appendEvents() {
    if (!this.bodyElement) {
      return;
    }
    this.bodyElement.on('mouseover', event => {
      this.editorEvents.mouseOverDrawingEntity.dispatch(event);
      this.editorEvents.mouseOverMonomer.dispatch(event);
    }).on('mousemove', event => {
      this.editorEvents.mouseOnMoveMonomer.dispatch(event);
    }).on('mouseleave', event => {
      if (event.relatedTarget?.__data__ instanceof AttachmentPoint) {
        return;
      }
      this.editorEvents.mouseLeaveDrawingEntity.dispatch(event);
      this.editorEvents.mouseLeaveMonomer.dispatch(event);
    }).on('mouseup', event => {
      this.editorEvents.mouseUpMonomer.dispatch(event);
    });
  }
  setEnumeration(enumeration) {
    this.enumeration = enumeration;
  }
  appendEnumeration() {
    assert(this.rootElement);
    assert(this.enumerationElementPosition);
    this.enumerationElement = this.rootElement.append('text').attr('direction', 'rtl').attr('fill', '#7C7C7F').attr('font-size', '6px').attr('line-height', '7px').attr('font-weight', '500').attr('text-align', 'right').attr('style', 'user-select: none;').attr('pointer-events', 'none').attr('x', this.enumerationElementPosition.x).attr('y', this.enumerationElementPosition.y).text(this.enumeration);
    this.raiseAttachmentPoints();
  }
  redrawEnumeration(needToDrawTerminalIndicator) {
    this.redrawChainTerminalIndicator(needToDrawTerminalIndicator);
    if (!this.enumerationElement) return;
    this.enumerationElement.text(this.enumeration);
  }
  redrawChainTerminalIndicator(needToDraw) {
    if (!this.rootElement || !this.CHAIN_START_TERMINAL_INDICATOR_TEXT || !this.beginningElementPosition) {
      return;
    }
    this.terminalIndicatorElement?.remove();
    if (!needToDraw) {
      return;
    }
    this.terminalIndicatorElement = this.rootElement.append('text').attr('direction', 'rtl').attr('fill', '#0097A8').attr('font-size', '6px').attr('line-height', '7px').attr('font-weight', '700').attr('text-align', 'right').attr('style', 'user-select: none;').attr('pointer-events', 'none').attr('x', this.beginningElementPosition.x).attr('y', this.beginningElementPosition.y).text(this.monomer.monomerItem.isAntisense ? this.CHAIN_END_TERMINAL_INDICATOR_TEXT : this.CHAIN_START_TERMINAL_INDICATOR_TEXT);
    this.raiseAttachmentPoints();
  }
  drawModification() {
    const config = this.modificationConfig;
    const DARK_COLOR = '#333333';
    const LIGHT_COLOR = 'white';
    if (config && this.monomer.isModification) {
      let fillColor;
      if (config.requiresFill) {
        const isTextColorDark = this.textColor === DARK_COLOR;
        fillColor = isTextColorDark ? LIGHT_COLOR : DARK_COLOR;
      }
      const useElement = this.rootElement?.append('use').attr('xlink:href', config.backgroundId).attr('pointer-events', 'none').attr('class', 'modification-background');
      if (fillColor) {
        useElement?.attr('fill', fillColor);
      }
    }
  }
  show(theme) {
    this.rootElement = this.rootElement ?? this.appendRootElement(this.scale ? this.canvasWrapper : this.canvas);
    this.bodyElement = this.appendBody(this.rootElement, theme);
    this.bodyElement?.attr('data-testid', 'shape');
    this.appendEvents();
    this.drawModification();
    this.appendLabel(this.rootElement);
    this.appendHoverAreaElement();
    if (this.monomer.selected) {
      this.drawSelection();
    }
    this.redrawAttachmentPoints();
  }
  drawSelection() {
    if (!this.rootElement) {
      return;
    }
    if (this.monomer.selected) {
      this.appendSelection();
      this.raiseElement();
    } else {
      this.removeSelection();
    }
  }
  raiseElement() {
    this.selectionCircle?.raise();
    this.rootElement?.raise();
  }
  moveSelection() {
    assert(this.rootElement);
    this.appendSelection();
    this.move();
  }
  move() {
    this.rootElement?.attr('transform', `translate(${this.scaledMonomerPosition.x}, ${this.scaledMonomerPosition.y}) scale(${this.scale ?? 1})`);
  }
  remove() {
    this.rootElement?.remove();
    this.rootElement = undefined;
    this.removeSelection();
    if (this.monomer.hovered) {
      this.editorEvents.mouseLeaveMonomer.dispatch();
    }
  }
}

export { BaseMonomerRenderer, MONOMER_CSS_CLASS };
//# sourceMappingURL=BaseMonomerRenderer.modern.js.map
