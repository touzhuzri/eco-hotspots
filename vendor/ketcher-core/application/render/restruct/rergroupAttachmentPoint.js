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

var atom = require('../../../domain/entities/atom.js');
var bond = require('../../../domain/entities/bond.js');
var vec2 = require('../../../domain/entities/vec2.js');
var scale = require('../../../domain/helpers/scale.js');
require('../../../domain/constants/generics.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
var reobject = require('./reobject.js');
var draw = require('../draw.js');
var generalEnumTypes = require('./generalEnumTypes.js');

class ReRGroupAttachmentPoint extends reobject["default"] {
  item;
  reAtom;
  lineDirectionVector = new vec2.Vec2();
  static LINE_OUTLINE_WIDTH = 0.36;
  static OUTLINE_PADDING = 0.15;
  static CURVE_OUTLINE_WIDTH = 1;
  static CURVE_OUTLINE_HEIGHT = 0.42;
  constructor(item, reAtom) {
    super('rgroupAttachmentPoint');
    this.item = item;
    this.reAtom = reAtom;
  }
  get normalizedLineDirectionVector() {
    return this.lineDirectionVector.normalized();
  }
  get normalizedCurveDirectionVector() {
    return this.lineDirectionVector.rotate(Math.PI / 2).normalized();
  }
  get startPoint() {
    return this.reAtom.a.pp;
  }
  get middlePoint() {
    return this.outlineEndPoint.addScaled(this.normalizedLineDirectionVector, -ReRGroupAttachmentPoint.CURVE_OUTLINE_HEIGHT);
  }
  get endPoint() {
    return this.startPoint.add(this.lineDirectionVector);
  }
  get outlineEndPoint() {
    const length = this.lineDirectionVector.length() + ReRGroupAttachmentPoint.OUTLINE_PADDING;
    return this.startPoint.addScaled(this.normalizedLineDirectionVector, length);
  }
  static isSelectable() {
    return true;
  }
  getOutlinePoints(isHighlight = false) {
    const highlightPadding = isHighlight ? -0.1 : 0;
    const curveOutlineWidth = ReRGroupAttachmentPoint.CURVE_OUTLINE_WIDTH + highlightPadding;
    const lineOutlineWidth = ReRGroupAttachmentPoint.LINE_OUTLINE_WIDTH + highlightPadding;
    const topLeftPadPoint = this.outlineEndPoint.addScaled(this.normalizedCurveDirectionVector, -curveOutlineWidth / 2);
    const topLeftPoint = topLeftPadPoint.addScaled(this.normalizedCurveDirectionVector, ReRGroupAttachmentPoint.OUTLINE_PADDING);
    const topRightPadPoint = this.outlineEndPoint.addScaled(this.normalizedCurveDirectionVector, curveOutlineWidth / 2);
    const topRightPoint = topRightPadPoint.addScaled(this.normalizedCurveDirectionVector, -ReRGroupAttachmentPoint.OUTLINE_PADDING);
    const middleMostLeftPadPoint = this.middlePoint.addScaled(this.normalizedCurveDirectionVector, -curveOutlineWidth / 2);
    const middleMostLeftPoint = middleMostLeftPadPoint.addScaled(this.normalizedCurveDirectionVector, ReRGroupAttachmentPoint.OUTLINE_PADDING);
    const middleMostRightPadPoint = this.middlePoint.addScaled(this.normalizedCurveDirectionVector, curveOutlineWidth / 2);
    const middleMostRightPoint = middleMostRightPadPoint.addScaled(this.normalizedCurveDirectionVector, -ReRGroupAttachmentPoint.OUTLINE_PADDING);
    const middleLeftPoint = this.middlePoint.addScaled(this.normalizedCurveDirectionVector, -lineOutlineWidth / 2);
    const middleRightPoint = this.middlePoint.addScaled(this.normalizedCurveDirectionVector, lineOutlineWidth / 2);
    const bottomLeftPadPoint = this.startPoint.addScaled(this.normalizedCurveDirectionVector, -lineOutlineWidth / 2);
    const bottomLeftPoint = bottomLeftPadPoint.addScaled(this.normalizedLineDirectionVector, ReRGroupAttachmentPoint.OUTLINE_PADDING);
    const bottomRightPadPoint = this.startPoint.addScaled(this.normalizedCurveDirectionVector, lineOutlineWidth / 2);
    const bottomRightPoint = bottomRightPadPoint.addScaled(this.normalizedLineDirectionVector, ReRGroupAttachmentPoint.OUTLINE_PADDING);
    return [topLeftPadPoint, topLeftPoint, topRightPoint, topRightPadPoint, middleMostRightPadPoint, middleMostRightPoint, middleRightPoint, bottomRightPoint, bottomRightPadPoint, bottomLeftPadPoint, bottomLeftPoint, middleLeftPoint, middleMostLeftPoint, middleMostLeftPadPoint];
  }
  getDistanceTo(destination) {
    return vec2.Vec2.dist(destination, this.middlePoint);
  }
  makeHighlightePlate = (restruct, style) => {
    const {
      paper,
      options
    } = restruct.render;
    const hoverPlatePath = this.getHoverPlatePath(options, true);
    return paper.path(hoverPlatePath).attr(options.selectionStyle).attr(style);
  };
  show(restruct, rgroupAttachmentPointId) {
    const directionVector = this.getAttachmentPointDirectionVector(restruct.molecule);
    if (!directionVector) {
      return;
    }
    const geometry = getAttachmentPointGeometry(this.reAtom, restruct.render.options, directionVector);
    this.lineDirectionVector = directionVector;
    const attachmentPointShape = showAttachmentPointShape(restruct.render, geometry, directionVector, restruct.addReObjectPath.bind(restruct), this.visel);
    this.addTestAttributes(attachmentPointShape);
    const showLabel = isAttachmentPointLabelRequired(restruct);
    if (showLabel) {
      const labelText = this.item.type === 'primary' ? '1' : '2';
      showAttachmentPointLabel(restruct.render, geometry, restruct.addReObjectPath.bind(restruct), labelText, this.reAtom.color, this.visel);
    }
    const highlights = restruct.molecule.highlights;
    let isHighlighted = false;
    let highlightColor = '';
    highlights.forEach(highlight => {
      const hasCurrentHighlight = highlight.rgroupAttachmentPoints?.includes(rgroupAttachmentPointId);
      isHighlighted = isHighlighted || hasCurrentHighlight;
      if (hasCurrentHighlight) {
        highlightColor = highlight.color;
      }
    });
    if (isHighlighted) {
      const style = {
        fill: highlightColor,
        stroke: 'none'
      };
      const path = this.makeHighlightePlate(restruct, style);
      restruct.addReObjectPath(generalEnumTypes.LayerMap.hovering, this.visel, path);
    }
  }
  addTestAttributes(attachmentPointShape) {
    const attachmentPointElement = attachmentPointShape.items ? attachmentPointShape.items[0]?.node : attachmentPointShape.node;
    if (!attachmentPointElement) {
      return;
    }
    attachmentPointElement.setAttribute('data-testid', 'attachment-point');
    attachmentPointElement.setAttribute('data-primary-or-secondary', this.item.type);
    attachmentPointElement.setAttribute('data-attached-to-atomid', String(this.item.atomId));
  }
  getHoverPlatePath(options, isHighlight = false) {
    const outlinePoints = this.getOutlinePoints(isHighlight);
    const scaledOutlinePoints = outlinePoints.map(point => scale.Scale.modelToCanvas(point, options));
    const [topLeftPadPoint, topLeftPoint, topRightPoint, topRightPadPoint, middleMostRightPadPoint, middleMostRightPoint, middleRightPoint, bottomRightPoint, bottomRightPadPoint, bottomLeftPadPoint, bottomLeftPoint, middleLeftPoint, middleMostLeftPoint, middleMostLeftPadPoint] = scaledOutlinePoints;
    const pathString = `
      M ${topLeftPoint.x} ${topLeftPoint.y}
      L ${topRightPoint.x} ${topRightPoint.y}
      C ${topRightPadPoint.x} ${topRightPadPoint.y}, ${middleMostRightPadPoint.x} ${middleMostRightPadPoint.y}, ${middleMostRightPoint.x} ${middleMostRightPoint.y}
      L ${middleRightPoint.x} ${middleRightPoint.y}
      L ${bottomRightPoint.x} ${bottomRightPoint.y}
      C ${bottomRightPadPoint.x} ${bottomRightPadPoint.y}, ${bottomLeftPadPoint.x} ${bottomLeftPadPoint.y}, ${bottomLeftPoint.x} ${bottomLeftPoint.y}
      L ${middleLeftPoint.x} ${middleLeftPoint.y}
      L ${middleMostLeftPoint.x} ${middleMostLeftPoint.y}
      C ${middleMostLeftPadPoint.x} ${middleMostLeftPadPoint.y}, ${topLeftPadPoint.x} ${topLeftPadPoint.y}, ${topLeftPoint.x} ${topLeftPoint.y}
    `;
    return pathString;
  }
  makeHoverPlate(render) {
    const hoverPlatePath = this.getHoverPlatePath(render.options);
    return render.paper.path(hoverPlatePath).attr(render.options.hoverStyle);
  }
  makeSelectionPlate(_restruct, paper, options) {
    const hoverPlatePath = this.getHoverPlatePath(options);
    return paper.path(hoverPlatePath).attr(options.selectionStyle);
  }
  drawHover(render) {
    const hoverPlate = this.makeHoverPlate(render);
    render.ctab.addReObjectPath(generalEnumTypes.LayerMap.hovering, this.visel, hoverPlate);
    return hoverPlate;
  }
  getAttachmentPointDirectionVector(struct) {
    if (!this.reAtom.hasAttachmentPoint()) {
      return;
    }
    if (this.isTrisectionAttachmentPoint()) {
      return trisectionLargestSector(this.reAtom, struct, this.item.type);
    } else {
      const hasOnlyOneBond = this.reAtom.a.neighbors.length === 1;
      const directionVector = hasOnlyOneBond ? getAttachmentDirectionForOnlyOneBond(this.reAtom, struct) : this.reAtom.bisectLargestSector(struct);
      return directionVector;
    }
  }
  isTrisectionAttachmentPoint() {
    return this.reAtom.a.attachmentPoints === atom.AttachmentPoints.BothSides;
  }
}
function showAttachmentPointShape({
  options,
  paper
}, geometry, directionVector, addReObjectPath, visel) {
  const resultShape = draw["default"].rgroupAttachmentPoint(paper, geometry.shiftedStemStart, geometry.attachmentPointEnd, directionVector, options);
  addReObjectPath(generalEnumTypes.LayerMap.indices, visel, resultShape, geometry.atomPositionVector, true);
  return resultShape;
}
function trisectionLargestSector(atom, struct, attachmentPointType) {
  const {
    largestAngle,
    neighborAngle
  } = atom.getLargestSectorFromNeighbors(struct);
  const firstTrisectorAngle = neighborAngle + largestAngle / 3;
  const secondTrisectorAngle = neighborAngle + largestAngle * 2 / 3;
  return attachmentPointType === 'primary' ? newVectorFromAngle(firstTrisectorAngle) : newVectorFromAngle(secondTrisectorAngle);
}
function newVectorFromAngle(angle) {
  return new vec2.Vec2(Math.cos(angle), Math.sin(angle));
}
function isAttachmentPointLabelRequired(restruct) {
  return restruct.molecule.atoms.some(({
    attachmentPoints
  }) => attachmentPoints === atom.AttachmentPoints.SecondSideOnly || attachmentPoints === atom.AttachmentPoints.BothSides);
}
function getAttachmentDirectionForOnlyOneBond(atom, struct) {
  const DEGREE_120_FOR_ONE_BOND = 2 * Math.PI / 3;
  const DEGREE_180_FOR_TRIPLE_BOND = Math.PI;
  const onlyNeighbor = atom.a.neighbors[0];
  const neighbour = struct.halfBonds.get(onlyNeighbor);
  if (!neighbour) {
    throw new Error(`HalfBond not found for neighbor id ${onlyNeighbor} while resolving R-group attachment point direction`);
  }
  const angle = neighbour.ang;
  const isTripleBond = struct.bonds.get(neighbour.bid)?.type === bond.Bond.PATTERN.TYPE.TRIPLE;
  const finalAngle = angle + (isTripleBond ? DEGREE_180_FOR_TRIPLE_BOND : DEGREE_120_FOR_ONE_BOND);
  return newVectorFromAngle(finalAngle);
}
function showAttachmentPointLabel({
  options,
  paper
}, geometry, addReObjectPath, labelText, atomColor, visel) {
  const labelPath = draw["default"].rgroupAttachmentPointLabel(paper, geometry.labelPosition, labelText, options, atomColor);
  addReObjectPath(generalEnumTypes.LayerMap.indices, visel, labelPath, geometry.atomPositionVector, true);
}
function getLabelPositionForAttachmentPoint(atomPositionVector, directionVector, shapeHeight) {
  const normal = directionVector.rotateSC(1, 0);
  return atomPositionVector.addScaled(normal, 0.17 * shapeHeight).addScaled(directionVector, shapeHeight * 0.7);
}
function getAttachmentPointGeometry(atom, options, directionVector) {
  const atomPositionVector = scale.Scale.modelToCanvas(atom.a.pp, options);
  const nominalLength = options.microModeScale * 0.85;
  const attachmentPointEnd = atomPositionVector.addScaled(directionVector, nominalLength);
  const labelPosition = getLabelPositionForAttachmentPoint(atomPositionVector, directionVector, options.microModeScale);
  const rawStemStart = atom.getShiftedSegmentPosition(options, directionVector);
  const minStemLength = ReRGroupAttachmentPoint.OUTLINE_PADDING * options.microModeScale;
  const maxStartProjection = Math.max(nominalLength - minStemLength, 0);
  const rawProjection = vec2.Vec2.dot(rawStemStart.sub(atomPositionVector), directionVector);
  const shiftedStemStart = rawProjection > maxStartProjection ? atomPositionVector.addScaled(directionVector, maxStartProjection) : rawStemStart;
  return {
    atomPositionVector,
    shiftedStemStart,
    attachmentPointEnd,
    labelPosition
  };
}

exports.ReRGroupAttachmentPoint = ReRGroupAttachmentPoint;
//# sourceMappingURL=rergroupAttachmentPoint.js.map
