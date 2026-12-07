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

var SnakeMode = require('../../../editor/modes/SnakeMode.js');
var editorEvents = require('../../../editor/editorEvents.js');
var editorSingleton = require('../../../editor/editorSingleton.js');
var coordinates = require('../../../editor/shared/coordinates.js');
var SideChainConnectionBondRendererUtility = require('./SideChainConnectionBondRendererUtility.js');
var SVGPathDAttributeUtility = require('./SVGPathDAttributeUtility.js');
require('../../../../utilities/runAsyncAction.js');
require('../../../../utilities/KetcherLogger.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');
var assert = require('../../../../utilities/assert.js');
var HydrogenBond = require('../../../../domain/entities/HydrogenBond.js');
var monomers = require('../../../../domain/helpers/monomers.js');
var _ = require('lodash');
var BaseRenderer = require('../BaseRenderer.js');
var constants = require('../constants.js');
var helpers = require('./helpers.js');
require('../../../../domain/constants/elements.js');
require('../../../../domain/constants/element.types.js');
require('../../../../domain/constants/generics.js');
require('../../../../domain/constants/chains.js');
require('../../../../domain/constants/monomers.js');
var layout = require('../../../../domain/constants/layout.js');

var LineDirection;
(function (LineDirection) {
  LineDirection["Horizontal"] = "Horizontal";
  LineDirection["Vertical"] = "Vertical";
})(LineDirection || (LineDirection = {}));
const LINE_FROM_MONOMER_LENGTH = 15;
const VERTICAL_LINE_LENGTH = 21;
const RNA_ANTISENSE_CHAIN_VERTICAL_LINE_LENGTH = 20;
const RNA_SENSE_CHAIN_VERTICAL_LINE_LENGTH = 210;
const SIDE_CONNECTION_BODY_ELEMENT_CLASS = 'polymer-bond-body';
class SnakeModePolymerBondRenderer extends BaseRenderer.BaseRenderer {
  polymerBond;
  editorEvents;
  isSnakeBond = false;
  selectionElement;
  path = '';
  previousStateOfIsMonomersOnSameHorizontalLine = false;
  sideConnectionBondTurnPoint;
  hoverLineAreaElement;
  constructor(polymerBond) {
    super(polymerBond);
    this.polymerBond = polymerBond;
    this.polymerBond.setRenderer(this);
    this.editorEvents = editorEvents.editorEvents;
    this.calculateIsSnakeBond();
  }
  get isSnake() {
    return true;
  }
  get isHydrogenBond() {
    return this.polymerBond instanceof HydrogenBond.HydrogenBond;
  }
  get rootBBox() {
    const rootNode = this.rootElement?.node();
    if (!rootNode) return undefined;
    return rootNode.getBBox();
  }
  get width() {
    return this.rootBBox?.width ?? 0;
  }
  get height() {
    return this.rootBBox?.height ?? 0;
  }
  get scaledPosition() {
    const startPositionInPixels = coordinates.Coordinates.modelToCanvas(this.polymerBond.startPosition);
    const endPositionInPixels = coordinates.Coordinates.modelToCanvas(this.polymerBond.endPosition);
    return {
      startPosition: startPositionInPixels,
      endPosition: endPositionInPixels
    };
  }
  getSideConnectionEndpointAngle(monomer) {
    const editor = editorSingleton.provideEditorInstance();
    const matrix = editor.drawingEntitiesManager.canvasMatrix;
    const cells = matrix?.polymerBondToCells.get(this.polymerBond);
    const startCellDirection = cells?.[0].connections?.find(connection => connection.polymerBond === this.polymerBond)?.direction;
    const endCellDirection = cells?.[cells.length - 1].connections?.find(connection => connection.polymerBond === this.polymerBond)?.direction;
    const startCellMonomer = cells?.[0].monomer;
    const endpointDirection = monomer === startCellMonomer ? startCellDirection : endCellDirection;
    const startCellNormalizedDirection = _.isNumber(startCellDirection) ? startCellDirection : startCellDirection?.y;
    const endCellNormalizedDirection = _.isNumber(endCellDirection) ? endCellDirection : endCellDirection?.y;
    const normalizedDirection = _.isNumber(endpointDirection) ? endpointDirection : endpointDirection?.y;
    const endpointAngle = normalizedDirection === 0 ? -Math.PI / 2 : Math.PI / 2;
    if (startCellDirection === 90 && endCellDirection === 90) {
      return monomer === startCellMonomer ? -Math.PI / 2 : Math.PI / 2;
    }
    if (startCellNormalizedDirection === 0 && endCellNormalizedDirection === 270) {
      return Math.PI / 2;
    }
    return endpointAngle;
  }
  moveSelection() {
    if (this.previousStateOfIsMonomersOnSameHorizontalLine === this.polymerBond.isHorizontal) {
      assert.assert(this.rootElement);
      this.moveStart();
      this.moveEnd();
    } else {
      this.remove();
      this.show();
    }
    this.previousStateOfIsMonomersOnSameHorizontalLine = this.polymerBond.isHorizontal;
  }
  appendBond(rootElement) {
    const editor = editorSingleton.provideEditorInstance();
    const matrix = editor.drawingEntitiesManager.canvasMatrix;
    const cells = matrix?.polymerBondToCells.get(this.polymerBond);
    if ((this.polymerBond.isSideChainConnection || this.isSideChainLikeBackbone) && (!this.isHydrogenBond || editor.mode instanceof SnakeMode.SnakeMode) && cells) {
      this.appendSideConnectionBond(rootElement, cells);
    } else if (this.isSnakeBond && this.polymerBond.finished && !this.polymerBond.isHorizontal) {
      this.appendSnakeBond(rootElement);
    } else {
      this.appendBondGraph(rootElement);
    }
    return this.bodyElement;
  }
  appendSnakeBond(rootElement) {
    const startPosition = this.scaledPosition.startPosition;
    const endPosition = this.scaledPosition.endPosition;
    this.updateSnakeBondPath(startPosition, endPosition);
    this.bodyElement = rootElement.append('path').attr('stroke', this.polymerBond.finished ? '#333333' : '#0097A8').attr('stroke-width', 1).attr('class', 'selection-area').attr('d', this.path).attr('fill-opacity', 0).attr('pointer-events', 'stroke').attr('data-testid', 'bond').attr('data-bondtype', 'covalent').attr('data-bondid', this.polymerBond.id).attr('data-frommonomerid', this.polymerBond.firstMonomer.id).attr('data-tomonomerid', this.polymerBond.secondMonomer?.id).attr('data-fromattachmentpoint', this.polymerBond.firstMonomer.getAttachmentPointByBond(this.polymerBond)).attr('data-toattachmentpoint', this.polymerBond.secondMonomer?.getAttachmentPointByBond(this.polymerBond));
    return this.bodyElement;
  }
  appendSideConnectionBond(rootElement, cells) {
    const firstCell = cells[0];
    const firstCellConnection = firstCell.connections.find(connection => {
      return connection.polymerBond === this.polymerBond;
    });
    const isVerticalConnection = firstCellConnection.isVertical;
    const isStraightVerticalConnection = (cells.length === 2 || cells.reduce((isStraight, cell, index) => {
      if (!isStraight || index === 0 || index === cells.length - 1) {
        return isStraight;
      }
      return cell.x === firstCell.x && !cell.monomer;
    }, true)) && isVerticalConnection;
    const isFirstMonomerOfBondInFirstCell = firstCell.node?.monomers.includes(this.polymerBond.firstMonomer);
    const isTwoNeighborRowsConnection = cells.every(cell => cell.y === firstCell.y || cell.y === firstCell.y + 1);
    const startPosition = isFirstMonomerOfBondInFirstCell ? this.scaledPosition.startPosition : this.scaledPosition.endPosition;
    const endPosition = isFirstMonomerOfBondInFirstCell ? this.scaledPosition.endPosition : this.scaledPosition.startPosition;
    const xDirection = startPosition.x >= (this.sideConnectionBondTurnPoint ?? endPosition.x) ? 180 : 0;
    let pathDAttributeValue = SVGPathDAttributeUtility.SVGPathDAttributeUtility.generateMoveTo(startPosition.x, startPosition.y) + ' ';
    const cos = Math.cos(xDirection * Math.PI / 180);
    let previousConnection;
    let previousCell;
    const horizontalPartIntersectionsOffset = firstCellConnection.xOffset;
    const areCellsOnSameRow = cells.every(cell => {
      return cell.y === firstCell.y;
    });
    const isSecondCellEmpty = cells[1].node === null;
    if (areCellsOnSameRow) {
      {
        const absoluteLineY = startPosition.y - SideChainConnectionBondRendererUtility.SideChainConnectionBondRendererUtility.bondEndLength - horizontalPartIntersectionsOffset * 3;
        pathDAttributeValue += SVGPathDAttributeUtility.SVGPathDAttributeUtility.generateAbsoluteLine(startPosition.x, absoluteLineY) + ' ';
      }
      pathDAttributeValue += SideChainConnectionBondRendererUtility.SideChainConnectionBondRendererUtility.generateBend(0, -1, cos, -1) + ' ';
    } else {
      {
        const absoluteLineY = startPosition.y + SideChainConnectionBondRendererUtility.SideChainConnectionBondRendererUtility.bondEndLength + horizontalPartIntersectionsOffset * 3;
        pathDAttributeValue += SVGPathDAttributeUtility.SVGPathDAttributeUtility.generateAbsoluteLine(startPosition.x, absoluteLineY) + ' ';
      }
      if (!isStraightVerticalConnection && !isSecondCellEmpty && !isTwoNeighborRowsConnection) {
        pathDAttributeValue += SideChainConnectionBondRendererUtility.SideChainConnectionBondRendererUtility.generateBend(0, 1, cos, 1) + ' ';
      }
    }
    if (isVerticalConnection && !isStraightVerticalConnection) {
      const direction = this.sideConnectionBondTurnPoint && startPosition.x < this.sideConnectionBondTurnPoint ? 0 : 180;
      const result = SideChainConnectionBondRendererUtility.SideChainConnectionBondRendererUtility.calculatePathPartAndTurnPoint({
        cell: firstCell,
        connection: firstCellConnection,
        direction,
        horizontal: true,
        turnPoint: this.sideConnectionBondTurnPoint ?? 0,
        turnPointIsUsed: this.sideConnectionBondTurnPoint !== undefined
      });
      pathDAttributeValue += result.pathPart;
      this.sideConnectionBondTurnPoint = result.turnPoint;
    }
    let maxHorizontalOffset = 0;
    cells.forEach((cell, cellIndex) => {
      const cellConnection = cell.connections.find(connection => {
        return connection.polymerBond === this.polymerBond;
      });
      const isLastCell = cellIndex === cells.length - 1;
      let _xDirection = xDirection;
      if (this.sideConnectionBondTurnPoint) {
        _xDirection = endPosition.x < this.sideConnectionBondTurnPoint ? 180 : 0;
      }
      const maxXOffset = cell.connections.reduce((max, connection) => {
        return connection.isVertical || max > connection.xOffset ? max : connection.xOffset;
      }, 0);
      maxHorizontalOffset = Math.max(maxHorizontalOffset, maxXOffset);
      if (isLastCell) {
        if (isStraightVerticalConnection) {
          return;
        }
        const directionObject = cellConnection.direction;
        const yDirection = isVerticalConnection ? 90 : directionObject.y;
        const sin = Math.sin(yDirection * Math.PI / 180);
        const cos = Math.cos(_xDirection * Math.PI / 180);
        if (!areCellsOnSameRow) {
          {
            const absoluteLineY = endPosition.y - SideChainConnectionBondRendererUtility.SideChainConnectionBondRendererUtility.cellHeight / 2 - SideChainConnectionBondRendererUtility.SideChainConnectionBondRendererUtility.smoothCornerSize - sin * (cellConnection.yOffset ?? 0) * 3 - (isTwoNeighborRowsConnection ? maxHorizontalOffset - cellConnection.xOffset : cellConnection.xOffset) * 3;
            pathDAttributeValue += SVGPathDAttributeUtility.SVGPathDAttributeUtility.generateVerticalAbsoluteLine(absoluteLineY) + ' ';
          }
          pathDAttributeValue += SideChainConnectionBondRendererUtility.SideChainConnectionBondRendererUtility.generateBend(0, sin, cos, 1) + ' ';
        }
        pathDAttributeValue += SVGPathDAttributeUtility.SVGPathDAttributeUtility.generateHorizontalAbsoluteLine(endPosition.x - SideChainConnectionBondRendererUtility.SideChainConnectionBondRendererUtility.smoothCornerSize * cos) + ' ';
        pathDAttributeValue += SideChainConnectionBondRendererUtility.SideChainConnectionBondRendererUtility.generateBend(cos, 0, cos, 1) + ' ';
        return;
      }
      if (cell.node === null) {
        return;
      }
      if (previousConnection && previousConnection.direction !== cellConnection.direction) {
        const horizontal = new Set([0, 180]).has(previousConnection.direction);
        const direction = horizontal ? xDirection :
        previousConnection.direction;
        const result = SideChainConnectionBondRendererUtility.SideChainConnectionBondRendererUtility.calculatePathPartAndTurnPoint({
          cell: previousCell,
          connection: previousConnection,
          direction,
          horizontal,
          turnPoint: this.sideConnectionBondTurnPoint ?? 0,
          turnPointIsUsed: this.sideConnectionBondTurnPoint !== undefined
        });
        pathDAttributeValue += result.pathPart;
        this.sideConnectionBondTurnPoint = result.turnPoint;
      }
      previousCell = cell;
      previousConnection = cellConnection;
    });
    pathDAttributeValue += SVGPathDAttributeUtility.SVGPathDAttributeUtility.generateAbsoluteLine(endPosition.x, endPosition.y) + ' ';
    this.bodyElement = rootElement.append('path').attr('class', `${SIDE_CONNECTION_BODY_ELEMENT_CLASS}`).attr('stroke', this.isHydrogenBond || this.isSideChainLikeBackbone ? '#333333' : '#43B5C0').attr('stroke-width', 1).attr('d', pathDAttributeValue).attr('fill', 'none').attr('stroke-dasharray', this.isHydrogenBond ? '2' : '0').attr('pointer-events', 'all').attr('data-testid', 'bond').attr('data-bondtype', this.isHydrogenBond ? 'hydrogen' : 'covalent').attr('data-bondid', this.polymerBond.id).attr('data-frommonomerid', this.polymerBond.firstMonomer.id).attr('data-tomonomerid', this.polymerBond.secondMonomer?.id);
    if (!this.isHydrogenBond && this.bodyElement) {
      this.bodyElement.attr('data-fromattachmentpoint', this.polymerBond.firstMonomer.getAttachmentPointByBond(this.polymerBond) ?? '').attr('data-toattachmentpoint', this.polymerBond.secondMonomer?.getAttachmentPointByBond(this.polymerBond) ?? '');
    }
    this.path = pathDAttributeValue;
    return this.bodyElement;
  }
  getMonomerWidth() {
    return this.polymerBond.firstMonomer.renderer?.monomerSize.width ?? 0;
  }
  getMonomerHeight() {
    return this.polymerBond.firstMonomer.renderer?.monomerSize.height ?? 0;
  }
  get isSideChainLikeBackbone() {
    return !this.polymerBond.isSideChainConnection && this.polymerBond.isOverlappedByMonomer;
  }
  updateSnakeBondPath(_startPosition, _endPosition, reCheckAttachmentPoint = true) {
    const isR1TheCurrentAttachmentPointOfFirstMonomer = this.polymerBond.firstMonomer.getAttachmentPointByBond(this.polymerBond) === 'R1' || this.polymerBond.firstMonomer.getPotentialAttachmentPointByBond(this.polymerBond) === 'R1';
    const isAntisense = this.polymerBond.firstMonomer.monomerItem.isAntisense;
    const startPosition = isAntisense ? _endPosition : _startPosition;
    const endPosition = isAntisense ? _startPosition : _endPosition;
    const distanceY = Math.abs(endPosition.y - startPosition.y);
    let verticalLineLength = distanceY - layout.SnakeLayoutCellWidth / 2 - 5;
    if (isAntisense) {
      verticalLineLength = RNA_ANTISENSE_CHAIN_VERTICAL_LINE_LENGTH;
    } else if (this.polymerBond.firstMonomer.monomerItem.isSense && this.polymerBond.hasAntisenseInRow) {
      verticalLineLength = RNA_SENSE_CHAIN_VERTICAL_LINE_LENGTH;
    }
    if (this.isSecondMonomerBottomRight(startPosition, endPosition)) {
      if (isR1TheCurrentAttachmentPointOfFirstMonomer && reCheckAttachmentPoint) {
        this.updateSnakeBondPath(endPosition, startPosition, false);
        return;
      }
      this.addLine(LineDirection.Horizontal, LINE_FROM_MONOMER_LENGTH + this.getMonomerWidth() / 2, startPosition);
      this.path = this.path.concat(helpers.generateCornerFromLeftToBottom());
      this.addLine(LineDirection.Vertical, endPosition.y - startPosition.y - helpers.DOUBLE_CORNER_LENGTH);
      this.path = this.path.concat(helpers.generateCornerFromTopToRight());
      this.addLine(LineDirection.Horizontal, endPosition.x - startPosition.x - helpers.DOUBLE_CORNER_LENGTH - LINE_FROM_MONOMER_LENGTH - this.getMonomerWidth() / 2);
    } else if (this.isSecondMonomerTopRight(startPosition, endPosition)) {
      if (isR1TheCurrentAttachmentPointOfFirstMonomer && reCheckAttachmentPoint) {
        this.updateSnakeBondPath(endPosition, startPosition, false);
        return;
      }
      this.addLine(LineDirection.Horizontal, LINE_FROM_MONOMER_LENGTH + this.getMonomerWidth() / 2, startPosition);
      this.path = this.path.concat(helpers.generateCornerFromLeftToTop());
      this.addLine(LineDirection.Vertical, endPosition.y - startPosition.y - helpers.DOUBLE_CORNER_LENGTH + this.getMonomerHeight() / 2);
      this.path = this.path.concat(helpers.generateCornerFromBottomToRight());
      this.addLine(LineDirection.Horizontal, endPosition.x - startPosition.x - helpers.DOUBLE_CORNER_LENGTH - LINE_FROM_MONOMER_LENGTH - this.getMonomerWidth() / 2);
    } else if (this.isSecondMonomerBottomLeft(startPosition, endPosition)) {
      if (isR1TheCurrentAttachmentPointOfFirstMonomer && reCheckAttachmentPoint) {
        this.updateSnakeBondPath(endPosition, startPosition, false);
        return;
      }
      this.addLine(LineDirection.Horizontal, LINE_FROM_MONOMER_LENGTH - (this.polymerBond.firstMonomer.monomerItem.isAntisense ? 10 : 0) + this.getMonomerWidth() / 2, startPosition);
      this.path = this.path.concat(helpers.generateCornerFromLeftToBottom());
      this.addLine(LineDirection.Vertical, verticalLineLength);
      this.path = this.path.concat(helpers.generateCornerFromTopToLeft());
      this.addLine(LineDirection.Horizontal, -(startPosition.x - (this.polymerBond.nextRowPositionX ?? endPosition.x) + LINE_FROM_MONOMER_LENGTH * 2 + this.getMonomerWidth()));
      this.path = this.path.concat(helpers.generateCornerFromRightToBottom());
      this.addLine(LineDirection.Vertical, endPosition.y - startPosition.y - helpers.CORNER_LENGTH * 4 - verticalLineLength);
      this.path = this.path.concat(helpers.generateCornerFromTopToRight());
      this.addLine(LineDirection.Horizontal, this.polymerBond.nextRowPositionX ? endPosition.x - this.polymerBond.nextRowPositionX + this.getMonomerWidth() : LINE_FROM_MONOMER_LENGTH + this.getMonomerWidth() / 2);
    } else if (this.isSecondMonomerTopLeft(startPosition, endPosition)) {
      if (isR1TheCurrentAttachmentPointOfFirstMonomer && reCheckAttachmentPoint) {
        this.updateSnakeBondPath(endPosition, startPosition, false);
        return;
      }
      this.addLine(LineDirection.Horizontal, LINE_FROM_MONOMER_LENGTH + this.getMonomerWidth() / 2, startPosition);
      this.path = this.path.concat(helpers.generateCornerFromLeftToBottom());
      this.addLine(LineDirection.Vertical, this.getMonomerHeight());
      this.path = this.path.concat(helpers.generateCornerFromTopToLeft());
      this.addLine(LineDirection.Horizontal, -(startPosition.x - endPosition.x + LINE_FROM_MONOMER_LENGTH * 2 + this.getMonomerWidth()));
      this.path = this.path.concat(helpers.generateCornerFromRightToTop());
      this.addLine(LineDirection.Vertical, endPosition.y - startPosition.y - this.getMonomerHeight());
      this.path = this.path.concat(helpers.generateCornerFromBottomToRight());
      this.addLine(LineDirection.Horizontal, LINE_FROM_MONOMER_LENGTH + this.getMonomerWidth() / 2);
    } else if (this.isSecondMonomerLeft(startPosition, endPosition)) {
      if (isR1TheCurrentAttachmentPointOfFirstMonomer && reCheckAttachmentPoint) {
        this.updateSnakeBondPath(endPosition, startPosition, false);
        return;
      }
      this.addLine(LineDirection.Horizontal, LINE_FROM_MONOMER_LENGTH + this.getMonomerWidth() / 2, startPosition);
      this.path = this.path.concat(helpers.generateCornerFromLeftToBottom());
      this.addLine(LineDirection.Vertical, endPosition.y - startPosition.y + this.getMonomerHeight());
      this.path = this.path.concat(helpers.generateCornerFromTopToLeft());
      this.addLine(LineDirection.Horizontal, -(startPosition.x - endPosition.x + LINE_FROM_MONOMER_LENGTH * 2 + this.getMonomerWidth()));
      this.path = this.path.concat(helpers.generateCornerFromRightToTop());
      this.addLine(LineDirection.Vertical, -this.getMonomerHeight());
      this.path = this.path.concat(helpers.generateCornerFromBottomToRight());
      this.addLine(LineDirection.Horizontal, LINE_FROM_MONOMER_LENGTH + this.getMonomerWidth() / 2);
    } else {
      this.addRandomLine(startPosition, endPosition);
    }
  }
  isSecondMonomerTopRight(startPosition, endPosition) {
    return startPosition.y - endPosition.y > helpers.DOUBLE_CORNER_LENGTH && endPosition.x - startPosition.x > helpers.DOUBLE_CORNER_LENGTH + LINE_FROM_MONOMER_LENGTH + this.getMonomerWidth();
  }
  isSecondMonomerBottomRight(startPosition, endPosition) {
    return endPosition.y - startPosition.y > helpers.DOUBLE_CORNER_LENGTH && endPosition.x - startPosition.x > helpers.DOUBLE_CORNER_LENGTH + LINE_FROM_MONOMER_LENGTH + this.getMonomerWidth();
  }
  isSecondMonomerBottomLeft(startPosition, endPosition) {
    return endPosition.y - startPosition.y >= 2 * (VERTICAL_LINE_LENGTH + helpers.DOUBLE_CORNER_LENGTH) && endPosition.x - startPosition.x <= helpers.DOUBLE_CORNER_LENGTH + LINE_FROM_MONOMER_LENGTH + this.getMonomerWidth();
  }
  isSecondMonomerTopLeft(startPosition, endPosition) {
    return startPosition.y - endPosition.y > 0 && endPosition.x - startPosition.x <= helpers.DOUBLE_CORNER_LENGTH + LINE_FROM_MONOMER_LENGTH + this.getMonomerWidth();
  }
  isSecondMonomerLeft(startPosition, endPosition) {
    return startPosition.y - endPosition.y < 0 && startPosition.y - endPosition.y > -2 * (VERTICAL_LINE_LENGTH + helpers.DOUBLE_CORNER_LENGTH) && endPosition.x - startPosition.x <= helpers.DOUBLE_CORNER_LENGTH + LINE_FROM_MONOMER_LENGTH + this.getMonomerWidth();
  }
  addLine(lineDirection, length, startPosition) {
    const start = startPosition ? SVGPathDAttributeUtility.SVGPathDAttributeUtility.generateMoveTo(Math.round(startPosition.x), Math.round(startPosition.y)) : this.path;
    const line = lineDirection === LineDirection.Horizontal ? `l${length}, 0` : `l 0, ${length}`;
    this.path = `${start} ${line}`;
  }
  addRandomLine(startPosition, endPosition) {
    const start = SVGPathDAttributeUtility.SVGPathDAttributeUtility.generateMoveTo(Math.round(startPosition.x), Math.round(startPosition.y));
    const line = SVGPathDAttributeUtility.SVGPathDAttributeUtility.generateAbsoluteLine(Math.round(endPosition.x), Math.round(endPosition.y));
    this.path = `${start} ${line}`;
  }
  appendBondGraph(rootElement) {
    this.bodyElement = rootElement.append('line').attr('stroke', this.polymerBond.finished ? '#333333' : '#0097A8').attr('stroke-width', 1).attr('stroke-dasharray', this.isHydrogenBond ? '2' : '0').attr('class', 'selection-area').attr('x1', this.scaledPosition.startPosition.x).attr('y1', this.scaledPosition.startPosition.y).attr('x2', this.scaledPosition.endPosition.x).attr('y2', this.scaledPosition.endPosition.y).attr('pointer-events', this.polymerBond.finished ? 'stroke' : 'none').attr('data-testid', 'bond').attr('data-bondtype', this.isHydrogenBond ? 'hydrogen' : 'covalent').attr('data-bondid', this.polymerBond.id).attr('data-frommonomerid', this.polymerBond.firstMonomer.id).attr('data-tomonomerid', this.polymerBond.secondMonomer?.id);
    if (!this.isHydrogenBond && this.bodyElement) {
      this.bodyElement.attr('data-fromattachmentpoint', this.polymerBond.firstMonomer.getAttachmentPointByBond(this.polymerBond) ?? '').attr('data-toattachmentpoint', this.polymerBond.secondMonomer?.getAttachmentPointByBond(this.polymerBond) ?? '');
    }
    return this.bodyElement;
  }
  appendRootElement() {
    return this.canvas.insert('g', `.monomer`).data([this]).on('mouseover', event => {
      this.editorEvents.mouseOverPolymerBond.dispatch(event);
      this.editorEvents.mouseOverDrawingEntity.dispatch(event);
    }).on('mousemove', event => {
      this.editorEvents.mouseOnMovePolymerBond.dispatch(event);
    }).on('mouseout', event => {
      this.editorEvents.mouseLeavePolymerBond.dispatch(event);
      this.editorEvents.mouseLeaveDrawingEntity.dispatch(event);
    }).attr('pointer-events', this.polymerBond.finished ? 'stroke' : 'none');
  }
  show(_theme, force = false) {
    if (force) {
      this.sideConnectionBondTurnPoint = undefined;
    }
    this.rootElement = this.rootElement ?? this.appendRootElement();
    this.appendBond(this.rootElement);
    this.appendHoverAreaElement();
    this.drawSelection();
  }
  get isSideConnectionBondDrawn() {
    return (this.polymerBond.isSideChainConnection || this.isSideChainLikeBackbone) && this.path;
  }
  drawSelection() {
    if (this.polymerBond.selected) {
      this.selectionElement?.remove();
      if (this.isSnakeBond && !this.polymerBond.isHorizontal || this.isSideConnectionBondDrawn) {
        this.selectionElement = this.rootElement?.insert('path', ':first-child').attr('stroke', '#57FF8F').attr('stroke-width', 2).attr('fill-opacity', 0).attr('d', this.path).attr('class', 'dynamic-element');
      } else {
        this.selectionElement = this.rootElement?.insert('line', ':first-child').attr('stroke', constants.SELECTION_COLOR).attr('x1', this.scaledPosition.startPosition.x).attr('y1', this.scaledPosition.startPosition.y).attr('x2', this.scaledPosition.endPosition.x).attr('y2', this.scaledPosition.endPosition.y).attr('stroke-width', '5').attr('class', 'dynamic-element');
      }
    } else {
      this.selectionElement?.remove();
    }
  }
  moveEnd() {
    if (this.isSnakeBond && !this.polymerBond.isHorizontal && this.polymerBond.finished) {
      this.moveSnakeBondEnd();
    } else {
      this.moveGraphBondEnd();
    }
  }
  moveSnakeBond() {
    const startPosition = this.scaledPosition.startPosition;
    const endPosition = this.scaledPosition.endPosition;
    this.updateSnakeBondPath(startPosition, endPosition);
    assert.assert(this.bodyElement);
    assert.assert(this.hoverAreaElement);
    this.bodyElement.attr('d', this.path);
    this.hoverAreaElement.attr('d', this.path);
    this.selectionElement?.attr('d', this.path);
  }
  moveSnakeBondEnd() {
    this.moveSnakeBond();
  }
  moveGraphBondEnd() {
    assert.assert(this.bodyElement);
    assert.assert(this.hoverLineAreaElement);
    this.bodyElement.attr('x2', this.scaledPosition.endPosition.x).attr('y2', this.scaledPosition.endPosition.y);
    this.hoverLineAreaElement.attr('x2', this.scaledPosition.endPosition.x).attr('y2', this.scaledPosition.endPosition.y);
    this.hoverCircleAreaElement?.attr('cx', this.scaledPosition.endPosition.x).attr('cy', this.scaledPosition.endPosition.y);
    this.selectionElement?.attr('x2', this.scaledPosition.endPosition.x)?.attr('y2', this.scaledPosition.endPosition.y);
  }
  moveStart() {
    if (this.isSnakeBond && !this.polymerBond.isHorizontal) {
      this.moveSnakeBondStart();
    } else {
      this.moveGraphBondStart();
    }
  }
  moveSnakeBondStart() {
    this.moveSnakeBond();
  }
  moveGraphBondStart() {
    assert.assert(this.bodyElement);
    assert.assert(this.hoverLineAreaElement);
    this.bodyElement.attr('x1', this.scaledPosition.startPosition.x).attr('y1', this.scaledPosition.startPosition.y);
    this.hoverLineAreaElement.attr('x1', this.scaledPosition.startPosition.x).attr('y1', this.scaledPosition.startPosition.y);
    this.selectionElement?.attr('x1', this.scaledPosition.startPosition.x)?.attr('y1', this.scaledPosition.startPosition.y);
  }
  appendHoverAreaElement() {
    if (this.isSnakeBond && !this.polymerBond.isHorizontal || this.isSideConnectionBondDrawn) {
      this.hoverAreaElement = this.rootElement?.append('path').attr('stroke', 'transparent').attr('d', this.path).attr('fill-opacity', 0).attr('stroke-width', '5');
    } else {
      this.hoverLineAreaElement = this.rootElement?.append('line').attr('stroke', 'transparent').attr('x1', this.scaledPosition.startPosition.x).attr('y1', this.scaledPosition.startPosition.y).attr('x2', this.scaledPosition.endPosition.x).attr('y2', this.scaledPosition.endPosition.y).attr('stroke-width', '10');
      this.hoverAreaElement = this.hoverLineAreaElement;
      this.hoverCircleAreaElement = this.rootElement?.append('circle').attr('cursor', 'pointer').attr('r', '1').attr('fill', 'transparent').attr('pointer-events', 'none').attr('stroke-width', '10').attr('cx', this.scaledPosition.endPosition.x).attr('cy', this.scaledPosition.endPosition.y);
    }
  }
  updateAllSideConnectionBondsColor(getColor) {
    const editor = editorSingleton.provideEditorInstance();
    const allSideConnectionBondsBodyElements = editor.canvas.querySelectorAll(`.${SIDE_CONNECTION_BODY_ELEMENT_CLASS}`);
    Array.from(allSideConnectionBondsBodyElements).forEach(bondBodyElement => {
      const renderer = bondBodyElement.__data__;
      bondBodyElement.setAttribute('stroke', getColor(renderer));
    });
  }
  appendHover() {
    assert.assert(this.bodyElement);
    if (this.polymerBond.isSideChainConnection) {
      this.updateAllSideConnectionBondsColor(renderer => renderer.isHydrogenBond ? 'lightgrey' : '#C0E2E6');
    }
    this.bodyElement.attr('stroke', '#0097A8').attr('pointer-events', 'none');
    if (this.polymerBond.selected && this.selectionElement) {
      this.selectionElement.attr('stroke', constants.SELECTION_HOVERED_COLOR);
    }
  }
  removeHover() {
    assert.assert(this.bodyElement);
    assert.assert(this.hoverAreaElement);
    if (this.polymerBond.isSideChainConnection) {
      this.updateAllSideConnectionBondsColor(renderer => renderer.polymerBond.isSideChainConnection && !renderer.isHydrogenBond ? '#43B5C0' : '#333333');
    }
    this.bodyElement.attr('stroke', this.polymerBond.isSideChainConnection && !this.isHydrogenBond ? '#43B5C0' : '#333333').attr('pointer-events', 'stroke');
    if (this.polymerBond.selected && this.selectionElement) {
      this.selectionElement.attr('stroke', constants.SELECTION_COLOR);
    }
    return this.hoverAreaElement.attr('stroke', 'transparent');
  }
  calculateIsSnakeBond() {
    if (this.polymerBond.isSideChainConnection) {
      this.isSnakeBond = false;
      return;
    }
    if (monomers.getSugarFromRnaBase(this.polymerBond.firstMonomer) || monomers.getSugarFromRnaBase(this.polymerBond.secondMonomer)) {
      this.isSnakeBond = false;
      return;
    }
    this.isSnakeBond = true;
  }
  remove() {
    const isSideChainConnection = this.bodyElement?.attr('class')?.includes(SIDE_CONNECTION_BODY_ELEMENT_CLASS);
    super.remove();
    if (this.polymerBond.hovered) {
      this.editorEvents.mouseLeaveMonomer.dispatch();
    }
    if (isSideChainConnection) {
      this.updateAllSideConnectionBondsColor(renderer => renderer.polymerBond.isSideChainConnection && !renderer.isHydrogenBond ? '#43B5C0' : '#333333');
    }
  }
}

exports.SnakeModePolymerBondRenderer = SnakeModePolymerBondRenderer;
//# sourceMappingURL=SnakeModePolymerBondRenderer.js.map
