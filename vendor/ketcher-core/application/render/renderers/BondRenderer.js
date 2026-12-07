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

var editorSingleton = require('../../editor/editorSingleton.js');
var BaseRenderer = require('./BaseRenderer.js');
var coordinates = require('../../editor/shared/coordinates.js');
var CoreBond = require('../../../domain/entities/CoreBond.js');
var bond = require('../../../domain/entities/bond.js');
var sgroup = require('../../../domain/entities/sgroup.js');
var scale = require('../../../domain/helpers/scale.js');
require('../../../domain/constants/generics.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
var box2Abs = require('../../../domain/entities/box2Abs.js');
var vec2 = require('../../../domain/entities/vec2.js');
require('../../../utilities/runAsyncAction.js');
var KetcherLogger = require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
var SingleBondPathRenderer = require('./BondPathRenderer/SingleBondPathRenderer.js');
var SingleUpBondPathRenderer = require('./BondPathRenderer/SingleUpBondPathRenderer.js');
var SingleDownBondPathRenderer = require('./BondPathRenderer/SingleDownBondPathRenderer.js');
var DoubleBondPathRenderer = require('./BondPathRenderer/DoubleBondPathRenderer.js');
var DoubleCisTransBondPathRenderer = require('./BondPathRenderer/DoubleCisTransBondPathRenderer.js');
var TripleBondPathRenderer = require('./BondPathRenderer/TripleBondPathRenderer.js');
var SingleDoubleBondPathRenderer = require('./BondPathRenderer/SingleDoubleBondPathRenderer.js');
var SingleUpDownBondPathRenderer = require('./BondPathRenderer/SingleUpDownBondPathRenderer.js');
var util = require('../util.js');
var editorEvents = require('../../editor/editorEvents.js');
var constants = require('./constants.js');

const BOND_WIDTH = 2;
const SCALE_FACTOR = 40;
const LINE_WIDTH = SCALE_FACTOR / 20;
const BOND_SPACE = SCALE_FACTOR / 7;
const FONT_SIZE_LABEL = Math.ceil(1.9 * (SCALE_FACTOR / 6));
const TOPOLOGY_OFFSET_X_MULTIPLIER = 2;
const TOPOLOGY_OFFSET_Y_MULTIPLIER = 1;
class BondRenderer extends BaseRenderer.BaseRenderer {
  bond;
  selectionElement;
  constructor(bond) {
    super(bond);
    this.bond = bond;
    bond.setRenderer(this);
  }
  get labelTooltipText() {
    const struct = this.bond.firstAtom.monomer.monomerItem.struct;
    if (!struct) {
      return null;
    }
    let tooltipText = null;
    struct.sgroups.forEach(sgroup$1 => {
      if (tooltipText || sgroup$1.type !== sgroup.SGroup.TYPES.DAT || !sgroup.SGroup.getBonds(struct, sgroup$1).includes(this.bond.bondIdInMicroMode)) {
        return;
      }
      tooltipText = `${sgroup$1.data.fieldName}=${sgroup$1.data.fieldValue}`;
    });
    return tooltipText;
  }
  get scaledPosition() {
    const startPositionInPixels = scale.Scale.modelToCanvas(this.bond.startPosition, this.editorSettings);
    const endPositionInPixels = scale.Scale.modelToCanvas(this.bond.endPosition, this.editorSettings);
    return {
      startPosition: startPositionInPixels,
      endPosition: endPositionInPixels
    };
  }
  get scaledCenter() {
    return scale.Scale.modelToCanvas(this.bond.center, this.editorSettings);
  }
  getDoubleBondShiftForChain(firstHalfEdge, secondHalfEdge) {
    if (!firstHalfEdge || !secondHalfEdge) return 0;
    const nLeft = (firstHalfEdge.sinToLeftNeighborHalfEdge > 0.3 ? 1 : 0) + (secondHalfEdge.sinToRightNeighborHalfEdge > 0.3 ? 1 : 0);
    const nRight = (secondHalfEdge.sinToLeftNeighborHalfEdge > 0.3 ? 1 : 0) + (firstHalfEdge.sinToRightNeighborHalfEdge > 0.3 ? 1 : 0);
    if (nLeft > nRight) return -1;
    if (nLeft < nRight) return 1;
    if ((firstHalfEdge.sinToLeftNeighborHalfEdge > 0.3 ? 1 : 0) + (firstHalfEdge.sinToRightNeighborHalfEdge > 0.3 ? 1 : 0) === 1) return 1;
    return 0;
  }
  getDoubleBondShiftForLoop(loop1HalfEdgesAmount, loop2HalfEdgesAmount, loop1DoubleBondsAmount, loop2DoubleBondsAmount) {
    const BENZENE_RING_BONDS_AMOUNT = 6;
    if (loop1HalfEdgesAmount === BENZENE_RING_BONDS_AMOUNT && loop2HalfEdgesAmount !== BENZENE_RING_BONDS_AMOUNT && (loop1DoubleBondsAmount > 1 || loop2DoubleBondsAmount === 1)) return -1;
    if (loop2HalfEdgesAmount === BENZENE_RING_BONDS_AMOUNT && loop1HalfEdgesAmount !== BENZENE_RING_BONDS_AMOUNT && (loop2DoubleBondsAmount > 1 || loop1DoubleBondsAmount === 1)) return 1;
    if (loop2HalfEdgesAmount * loop1DoubleBondsAmount > loop1HalfEdgesAmount * loop2DoubleBondsAmount) return -1;
    if (loop2HalfEdgesAmount * loop1DoubleBondsAmount < loop1HalfEdgesAmount * loop2DoubleBondsAmount) return 1;
    if (loop2HalfEdgesAmount > loop1HalfEdgesAmount) return -1;
    return 1;
  }
  getDoubleBondShift(viewModel, firstHalfEdge, secondHalfEdge) {
    if (!firstHalfEdge || !secondHalfEdge) {
      return this.getDoubleBondShiftForChain(firstHalfEdge, secondHalfEdge);
    }
    const loop1Id = firstHalfEdge.loopId || -1;
    const loop2Id = secondHalfEdge.loopId || -1;
    const loop1 = viewModel.loops.get(loop1Id);
    const loop2 = viewModel.loops.get(loop2Id);
    if (loop1 && loop2) {
      return this.getDoubleBondShiftForLoop(loop1.halfEdges.length, loop2.halfEdges.length, loop1.doubleBondsAmount, loop2.doubleBondsAmount);
    } else if (loop1) {
      return -1;
    } else if (loop2) {
      return 1;
    } else {
      return this.getDoubleBondShiftForChain(firstHalfEdge, secondHalfEdge);
    }
  }
  shiftPositionIfAtomLabelVisible(position, atom, halfEdge) {
    if (!atom.renderer?.isLabelVisible) {
      return position;
    }
    const atomLabelBBoxes = atom.renderer?.labelBBoxes;
    const atomPositionInPixels = atom.renderer.scaledPosition;
    let shiftValue = 0;
    atomLabelBBoxes?.forEach(labelSymbolBBox => {
      const relativeLabelSymbolBox2Abs = new box2Abs.Box2Abs(labelSymbolBBox.x, labelSymbolBBox.y, labelSymbolBBox.x + labelSymbolBBox.width, labelSymbolBBox.y + labelSymbolBBox.height);
      const absoluteLabelSymbolBox2Abs = relativeLabelSymbolBox2Abs.translate(atomPositionInPixels);
      shiftValue = Math.max(shiftValue, util["default"].shiftRayBox(atomPositionInPixels, halfEdge.direction, absoluteLabelSymbolBox2Abs));
    });
    return position.addScaled(halfEdge.direction, BOND_WIDTH + shiftValue);
  }
  get cipElementId() {
    return `cip-bond-${this.bond.id}`;
  }
  getBondFromMoleculeStruct() {
    return this.bond.firstAtom.monomer.monomerItem.struct?.bonds.get(this.bond.bondIdInMicroMode);
  }
  appendSelection() {
    const pathShape = this.getSelectionContour();
    if (!pathShape) {
      return;
    }
    if (this.selectionElement) {
      this.selectionElement.attr('d', pathShape);
    } else {
      this.selectionElement = this.canvas?.insert('path', ':first-child').attr('d', pathShape).attr('fill', constants.SELECTION_COLOR).attr('class', 'dynamic-element');
    }
    this.rootElement?.select(`#${this.cipElementId} rect`)?.attr('fill', constants.SELECTION_COLOR);
  }
  removeSelection() {
    this.selectionElement?.remove();
    this.selectionElement = undefined;
    this.rootElement?.select(`#${this.cipElementId} rect`)?.attr('fill', '#f5f5f5');
  }
  appendHover() {
    if (this.hoverElement) {
      return this.hoverElement;
    }
    const pathShape = this.getSelectionContour();
    if (!pathShape) {
      return;
    }
    this.hoverElement = this.canvas?.insert('path', ':first-child').attr('d', pathShape).attr('fill', 'none').attr('stroke', '#0097A8').attr('stroke-width', 1.2).attr('class', 'dynamic-element');
    return this.hoverElement;
  }
  removeHover() {
    this.hoverElement?.remove();
    this.hoverElement = undefined;
  }
  redrawHover() {
    if (this.drawingEntity.hovered) {
      const hoverElement = this.appendHover();
      if (hoverElement) {
        this.hoverElement = hoverElement;
      }
      if (this.bond.selected) {
        this.selectionElement?.attr('fill', constants.SELECTION_HOVERED_COLOR);
      }
    } else {
      this.removeHover();
      this.hoverElement = undefined;
      if (this.bond.selected) {
        this.selectionElement?.attr('fill', constants.SELECTION_COLOR);
      }
    }
  }
  drawSelection() {
    if (!this.rootElement) {
      return;
    }
    if (this.bond.selected) {
      this.appendSelection();
    } else {
      this.removeSelection();
    }
  }
  appendRootElement() {
    const rootElement = this.canvas.append('g').data([this]).attr('class', 'atomic-bond').attr('data-testid', 'bond').attr('data-bondtype', this.bond.type).attr('data-bondstereo', this.bond.stereo).attr('data-bondid', this.bond.id).attr('data-fromatomid', this.bond.firstAtom.id).attr('data-toatomid', this.bond.secondAtom.id);
    const bondFromStruct = this.getBondFromMoleculeStruct();
    if (bondFromStruct) {
      rootElement.attr('data-topology', bondFromStruct.topology);
      rootElement.attr('data-reacting-center', bondFromStruct.reactingCenterStatus);
    }
    rootElement.attr('transform', `translate(${this.scaledPosition.startPosition.x}, ${this.scaledPosition.startPosition.y})`);
    return rootElement;
  }
  getSelectionPoints() {
    const editor = editorSingleton.provideEditorInstance();
    const viewModel = editor.viewModel;
    const halfEdges = viewModel.bondsToHalfEdges.get(this.bond);
    const firstHalfEdge = halfEdges?.[0];
    const secondHalfEdge = halfEdges?.[1];
    const bond = this.bond;
    const bondSpacingInPx = 6;
    const stereoBondWidth = 6;
    const regularSelectionThikness = bondSpacingInPx + BOND_WIDTH;
    if (!firstHalfEdge || !secondHalfEdge) {
      KetcherLogger.KetcherLogger.warn('Failed to draw selection for bond. There is no no half edges.');
      return [];
    }
    let halfEdgeStart = coordinates.Coordinates.modelToCanvas(firstHalfEdge.position);
    let halfEdgeEnd = coordinates.Coordinates.modelToCanvas(secondHalfEdge.position);
    halfEdgeStart = this.shiftPositionIfAtomLabelVisible(halfEdgeStart, this.bond.firstAtom, firstHalfEdge);
    halfEdgeEnd = this.shiftPositionIfAtomLabelVisible(halfEdgeEnd, this.bond.secondAtom, secondHalfEdge);
    const isStereoBond = bond.stereo !== 0 && bond.stereo !== 3;
    const addPadding = isStereoBond ? 0 : -2;
    const contourStart = vec2.Vec2.getLinePoint(halfEdgeEnd, halfEdgeStart, addPadding);
    const contourEnd = vec2.Vec2.getLinePoint(halfEdgeStart, halfEdgeEnd, addPadding);
    const stereoBondStartHeightCoef = 0.5;
    const bondPadding = 0.5;
    const addStart = isStereoBond ? stereoBondWidth * stereoBondStartHeightCoef : regularSelectionThikness + bondPadding;
    const stereoBondEndHeightCoef = 1;
    const addEnd = isStereoBond ? stereoBondWidth + regularSelectionThikness * stereoBondEndHeightCoef / stereoBondWidth : regularSelectionThikness + bondPadding;
    const contourPaddedStart = vec2.Vec2.getLinePoint(contourStart, contourEnd, addEnd);
    const contourPaddedEnd = vec2.Vec2.getLinePoint(contourEnd, contourStart, addStart);
    const startPoint = contourStart.add(new vec2.Vec2(addEnd, 0));
    const endPoint = contourEnd.add(new vec2.Vec2(addStart, 0));
    const padStartPoint = contourPaddedStart.add(new vec2.Vec2(addEnd, 0));
    const padEndPoint = contourPaddedEnd.add(new vec2.Vec2(addStart, 0));
    const angle = Math.atan2(firstHalfEdge.direction.y, firstHalfEdge.direction.x) * 180 / Math.PI;
    const startTop = startPoint.rotateAroundOrigin(angle + 90, new vec2.Vec2(contourStart.x, contourStart.y));
    const startBottom = startPoint.rotateAroundOrigin(angle - 90, new vec2.Vec2(contourStart.x, contourStart.y));
    const startPadTop = padStartPoint.rotateAroundOrigin(angle + 90, contourPaddedStart);
    const startPadBottom = padStartPoint.rotateAroundOrigin(angle - 90, contourPaddedStart);
    const endTop = endPoint.rotateAroundOrigin(angle + 90, contourEnd);
    const endBottom = endPoint.rotateAroundOrigin(angle - 90, contourEnd);
    const endPadTop = padEndPoint.rotateAroundOrigin(angle + 90, contourPaddedEnd);
    const endPadBottom = padEndPoint.rotateAroundOrigin(angle - 90, contourPaddedEnd);
    return [startPadTop, startTop, endTop, endPadTop, endPadBottom, endBottom, startPadBottom, startBottom];
  }
  getHoverContourPath() {
    return this.getSelectionContour();
  }
  getSelectionContour() {
    const selectionPoints = this.getSelectionPoints();
    if (selectionPoints.length !== 8) {
      return undefined;
    }
    const [startPadTop, startTop, endTop, endPadTop, endPadBottom, endBottom, startPadBottom, startBottom] = selectionPoints;
    return `
      M ${startTop.x} ${startTop.y}
      L ${endTop.x} ${endTop.y}
      C ${endPadTop.x} ${endPadTop.y}, ${endPadBottom.x} ${endPadBottom.y}, ${endBottom.x} ${endBottom.y}
      L ${startBottom.x} ${startBottom.y}
      C ${startPadBottom.x} ${startPadBottom.y}, ${startPadTop.x} ${startPadTop.y}, ${startTop.x} ${startTop.y}
    `;
  }
  moveSelection() {
    if (!this.rootElement) {
      return;
    }
    this.drawSelection();
    this.move();
  }
  createBondHoverablePath(paths) {
    if (!this.rootElement) {
      return;
    }
    paths.forEach(({
      d,
      attrs
    }) => {
      const path = this.rootElement?.append('path').attr('d', d).attr('stroke', 'black').attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
      Object.entries(attrs).forEach(([key, value]) => {
        path?.attr(key, value);
      });
    });
    const combinedPath = paths.reduce((acc, {
      d
    }) => {
      return acc + d;
    }, '');
    const combinedPathWidth = paths.reduce((acc, {
      attrs
    }) => {
      const strokeWidth = Number(attrs['stroke-width'] ?? BOND_WIDTH);
      return acc + strokeWidth;
    }, 0);
    const hoverPath = this.rootElement.append('path').attr('d', combinedPath).attr('fill', 'none').attr('stroke', 'transparent')
    .attr('stroke-width', `${combinedPathWidth * 4}`);
    hoverPath.on('mouseenter', event => {
      editorEvents.editorEvents.mouseOverDrawingEntity.dispatch(event);
      this.appendHover();
    }).on('mouseleave', event => {
      editorEvents.editorEvents.mouseLeaveDrawingEntity.dispatch(event);
      this.removeHover();
    });
  }
  get halfEdges() {
    const editor = editorSingleton.provideEditorInstance();
    const viewModel = editor.viewModel;
    return viewModel.bondsToHalfEdges.get(this.bond);
  }
  get bondVectors() {
    const halfEdges = this.halfEdges;
    const firstHalfEdge = halfEdges?.[0];
    const secondHalfEdge = halfEdges?.[1];
    if (!firstHalfEdge || !secondHalfEdge) {
      return undefined;
    }
    let startPosition = new vec2.Vec2(0, 0);
    let endPosition = coordinates.Coordinates.modelToCanvas(secondHalfEdge.position).sub(this.scaledPosition.startPosition);
    startPosition = this.shiftPositionIfAtomLabelVisible(startPosition, this.bond.firstAtom, firstHalfEdge);
    endPosition = this.shiftPositionIfAtomLabelVisible(endPosition, this.bond.secondAtom, secondHalfEdge);
    return {
      startPosition,
      endPosition,
      firstHalfEdge,
      secondHalfEdge
    };
  }
  show() {
    const editor = editorSingleton.provideEditorInstance();
    const viewModel = editor.viewModel;
    this.rootElement = this.rootElement || this.appendRootElement();
    const bondVectors = this.bondVectors;
    if (!bondVectors) {
      KetcherLogger.KetcherLogger.warn('Failed to draw a bond. No half edges found.');
      return;
    }
    let bondSVGPaths = [];
    switch (this.bond.type) {
      case CoreBond.BondType.Single:
        if (this.bond.stereo === CoreBond.BondStereo.Up) {
          bondSVGPaths = SingleUpBondPathRenderer["default"].preparePaths(bondVectors, viewModel);
        } else if (this.bond.stereo === CoreBond.BondStereo.Down) {
          bondSVGPaths = SingleDownBondPathRenderer["default"].preparePaths(bondVectors);
        } else if (this.bond.stereo === CoreBond.BondStereo.Either) {
          bondSVGPaths = SingleUpDownBondPathRenderer["default"].preparePaths(bondVectors);
        } else {
          bondSVGPaths = SingleBondPathRenderer["default"].preparePaths(bondVectors);
        }
        break;
      case CoreBond.BondType.Double:
        if (this.bond.stereo === CoreBond.BondStereo.CisTrans) {
          bondSVGPaths = DoubleCisTransBondPathRenderer["default"].preparePaths(bondVectors);
        } else {
          bondSVGPaths = DoubleBondPathRenderer["default"].preparePaths(bondVectors, this.getDoubleBondShift(viewModel, bondVectors.firstHalfEdge, bondVectors.secondHalfEdge));
        }
        break;
      case CoreBond.BondType.Triple:
        bondSVGPaths = TripleBondPathRenderer["default"].preparePaths(bondVectors);
        break;
      case CoreBond.BondType.Aromatic:
      case CoreBond.BondType.SingleAromatic:
      case CoreBond.BondType.DoubleAromatic:
        {
          const firstHalfEdge = bondVectors.firstHalfEdge;
          const secondHalfEdge = bondVectors.secondHalfEdge;
          const firstLoop = firstHalfEdge && firstHalfEdge.loopId >= 0 ? viewModel.loops.get(firstHalfEdge.loopId) : null;
          const secondLoop = secondHalfEdge && secondHalfEdge.loopId >= 0 ? viewModel.loops.get(secondHalfEdge.loopId) : null;
          const inConvexAromaticLoop = firstLoop?.aromatic && firstLoop?.isConvex || secondLoop?.aromatic && secondLoop?.isConvex;
          if (inConvexAromaticLoop) {
            bondSVGPaths = SingleBondPathRenderer["default"].preparePaths(bondVectors);
          } else {
            bondSVGPaths = DoubleBondPathRenderer["default"].preparePaths(bondVectors, this.getDoubleBondShift(viewModel, bondVectors.firstHalfEdge, bondVectors.secondHalfEdge), this.bond.type);
          }
          break;
        }
      case CoreBond.BondType.SingleDouble:
        bondSVGPaths = SingleDoubleBondPathRenderer["default"].preparePaths(bondVectors);
        break;
      case CoreBond.BondType.Any:
      case CoreBond.BondType.Dative:
      case CoreBond.BondType.Hydrogen:
        bondSVGPaths = SingleBondPathRenderer["default"].preparePaths(bondVectors, this.bond.type);
        break;
    }
    this.createBondHoverablePath(bondSVGPaths);
    this.appendBondProperties();
    this.appendStereochemistry();
  }
  get topologyElementId() {
    return `topology-bond-${this.bond.id}`;
  }
  get reactingCenterElementId() {
    return `reacting-center-bond-${this.bond.id}`;
  }
  appendBondProperties() {
    const bondFromStruct = this.getBondFromMoleculeStruct();
    if (!bondFromStruct) {
      return;
    }
    this.appendTopologyMark(bondFromStruct);
    this.appendReactingCenterMark(bondFromStruct);
  }
  appendTopologyMark(bondFromStruct) {
    if (!this.rootElement) {
      return;
    }
    let mark = null;
    if (bondFromStruct.customQuery) {
      mark = bondFromStruct.customQuery;
      if (bondFromStruct.customQuery.length > 8) {
        mark = `${bondFromStruct.customQuery.substring(0, 8)}...`;
      }
    } else if (bondFromStruct.topology === bond.Bond.PATTERN.TOPOLOGY.RING) {
      mark = 'rng';
    } else if (bondFromStruct.topology === bond.Bond.PATTERN.TOPOLOGY.CHAIN) {
      mark = 'chn';
    }
    if (!mark) {
      return;
    }
    const halfEdges = this.halfEdges;
    const firstHalfEdge = halfEdges?.[0];
    const secondHalfEdge = halfEdges?.[1];
    if (!firstHalfEdge || !secondHalfEdge) {
      return;
    }
    const bondVectors = this.bondVectors;
    if (!bondVectors) {
      return;
    }
    const center = bondVectors.endPosition.add(bondVectors.startPosition).scaled(0.5);
    const direction = bondVectors.endPosition.sub(bondVectors.startPosition).normalized();
    let normal = new vec2.Vec2(-direction.y, direction.x);
    const doubleBondShift = this.getDoubleBondShift(editorSingleton.provideEditorInstance().viewModel, firstHalfEdge, secondHalfEdge);
    let fixed = LINE_WIDTH;
    if (doubleBondShift > 0) {
      normal = normal.scaled(-doubleBondShift);
    } else if (doubleBondShift === 0) {
      fixed += BOND_SPACE / 2;
    }
    const offset = new vec2.Vec2(TOPOLOGY_OFFSET_X_MULTIPLIER, TOPOLOGY_OFFSET_Y_MULTIPLIER).scaled(BOND_SPACE);
    if (bondFromStruct.type === bond.Bond.PATTERN.TYPE.TRIPLE) {
      fixed += BOND_SPACE;
    }
    const position = center.add(new vec2.Vec2(normal.x * (offset.x + fixed), normal.y * (offset.y + fixed)));
    const topologyGroup = this.rootElement.append('g').attr('id', this.topologyElementId);
    const topologyText = topologyGroup.append('text').text(mark).attr('font-family', 'Arial').attr('font-size', `${FONT_SIZE_LABEL}px`).attr('fill', '#000').attr('pointer-events', 'none');
    const textNode = topologyText.node();
    if (textNode) {
      const box = textNode.getBBox();
      topologyText.attr('x', position.x - box.width / 2).attr('y', position.y + box.height / 4);
    }
  }
  appendReactingCenterMark(bondFromStruct) {
    if (!this.rootElement) {
      return;
    }
    const reactingCenterStatus = bondFromStruct.reactingCenterStatus;
    if (reactingCenterStatus === null || reactingCenterStatus === undefined || reactingCenterStatus === bond.Bond.PATTERN.REACTING_CENTER.UNMARKED) {
      return;
    }
    const bondVectors = this.bondVectors;
    if (!bondVectors) {
      return;
    }
    const center = bondVectors.endPosition.add(bondVectors.startPosition).scaled(0.5);
    const direction = bondVectors.endPosition.sub(bondVectors.startPosition).normalized();
    const normal = new vec2.Vec2(-direction.y, direction.x);
    const lw = LINE_WIDTH;
    const bs = BOND_SPACE / 2;
    const alongIntRc = lw;
    const alongIntMadeBroken = 2 * lw;
    const alongSz = 1.5 * bs;
    const acrossInt = 1.5 * bs;
    const acrossSz = 3 * bs;
    const tiltTan = 0.2;
    const points = [];
    switch (reactingCenterStatus) {
      case bond.Bond.PATTERN.REACTING_CENTER.NOT_CENTER:
        points.push(center.addScaled(normal, acrossSz).addScaled(direction, tiltTan * acrossSz));
        points.push(center.addScaled(normal, -acrossSz).addScaled(direction, -tiltTan * acrossSz));
        points.push(center.addScaled(normal, acrossSz).addScaled(direction, -tiltTan * acrossSz));
        points.push(center.addScaled(normal, -acrossSz).addScaled(direction, tiltTan * acrossSz));
        break;
      case bond.Bond.PATTERN.REACTING_CENTER.CENTER:
        points.push(center.addScaled(normal, acrossSz).addScaled(direction, tiltTan * acrossSz).addScaled(direction, alongIntRc));
        points.push(center.addScaled(normal, -acrossSz).addScaled(direction, -tiltTan * acrossSz).addScaled(direction, alongIntRc));
        points.push(center.addScaled(normal, acrossSz).addScaled(direction, tiltTan * acrossSz).addScaled(direction, -alongIntRc));
        points.push(center.addScaled(normal, -acrossSz).addScaled(direction, -tiltTan * acrossSz).addScaled(direction, -alongIntRc));
        points.push(center.addScaled(direction, alongSz).addScaled(normal, acrossInt));
        points.push(center.addScaled(direction, -alongSz).addScaled(normal, acrossInt));
        points.push(center.addScaled(direction, alongSz).addScaled(normal, -acrossInt));
        points.push(center.addScaled(direction, -alongSz).addScaled(normal, -acrossInt));
        break;
      case bond.Bond.PATTERN.REACTING_CENTER.MADE_OR_BROKEN:
        points.push(center.addScaled(normal, acrossSz).addScaled(direction, alongIntMadeBroken));
        points.push(center.addScaled(normal, -acrossSz).addScaled(direction, alongIntMadeBroken));
        points.push(center.addScaled(normal, acrossSz).addScaled(direction, -alongIntMadeBroken));
        points.push(center.addScaled(normal, -acrossSz).addScaled(direction, -alongIntMadeBroken));
        break;
      case bond.Bond.PATTERN.REACTING_CENTER.ORDER_CHANGED:
        points.push(center.addScaled(normal, acrossSz));
        points.push(center.addScaled(normal, -acrossSz));
        break;
      case bond.Bond.PATTERN.REACTING_CENTER.MADE_OR_BROKEN_AND_CHANGED:
        points.push(center.addScaled(normal, acrossSz).addScaled(direction, alongIntMadeBroken));
        points.push(center.addScaled(normal, -acrossSz).addScaled(direction, alongIntMadeBroken));
        points.push(center.addScaled(normal, acrossSz).addScaled(direction, -alongIntMadeBroken));
        points.push(center.addScaled(normal, -acrossSz).addScaled(direction, -alongIntMadeBroken));
        points.push(center.addScaled(normal, acrossSz));
        points.push(center.addScaled(normal, -acrossSz));
        break;
      default:
        return;
    }
    if (points.length === 0) {
      return;
    }
    let pathD = '';
    for (let i = 0; i < points.length; i += 2) {
      const p1 = points[i];
      const p2 = points[i + 1];
      if (p1 && p2) {
        pathD += `M${p1.x},${p1.y}L${p2.x},${p2.y}`;
      }
    }
    this.rootElement.append('path').attr('id', this.reactingCenterElementId).attr('d', pathD).attr('stroke', 'black').attr('stroke-width', LINE_WIDTH).attr('fill', 'none').attr('pointer-events', 'none');
  }
  appendStereochemistry() {
    const cipValue = this.bond.cip;
    if (!cipValue) {
      return;
    }
    const cipGroup = this.rootElement?.append('g')?.attr('id', this.cipElementId);
    const cipText = cipGroup?.append('text').text(`(${cipValue})`).attr('font-family', 'Arial').attr('font-size', '13px').attr('pointer-events', 'none');
    const textNode = cipText?.node();
    if (textNode) {
      const box = textNode.getBBox();
      cipText?.attr('x', 0)?.attr('y', -box.y);
      const rectWidth = box.width + 2;
      const rectHeight = box.height + 2;
      cipGroup?.insert('rect', 'text').attr('x', 0).attr('y', 0).attr('width', rectWidth).attr('height', rectHeight).attr('rx', 3).attr('ry', 3).attr('fill', '#f5f5f5');
      cipGroup?.attr('transform', `
        translate(${-this.scaledPosition.startPosition.x}, ${-this.scaledPosition.startPosition.y})
        translate(${this.scaledCenter.x - rectWidth / 2}, ${this.scaledCenter.y - rectHeight / 2})
        `);
    }
  }
  remove() {
    super.remove();
    this.removeHover();
    this.removeSelection();
  }
  setVisibility(isVisible) {
    super.setVisibility(isVisible);
    const display = isVisible ? '' : 'none';
    this.rootElement?.style('display', display);
    this.selectionElement?.style('display', display);
  }
  move() {
    if (!this.rootElement) {
      return;
    }
    this.remove();
    this.show();
  }
  appendHoverAreaElement() {
  }
}

exports.BondRenderer = BondRenderer;
//# sourceMappingURL=BondRenderer.js.map
