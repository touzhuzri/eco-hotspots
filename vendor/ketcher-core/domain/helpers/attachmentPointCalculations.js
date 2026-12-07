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

var coordinates = require('../../application/editor/shared/coordinates.js');
var vec2 = require('../entities/vec2.js');

function canvasToMonomerCoordinates(coordinatesOnCanvas, centerOFMonomer, monomerWidth, monomerHeight) {
  const zeroPointCoord = {
    x: centerOFMonomer.x - monomerWidth / 2,
    y: centerOFMonomer.y - monomerHeight / 2
  };
  const monomerCoord = {
    x: coordinatesOnCanvas.x - zeroPointCoord.x,
    y: coordinatesOnCanvas.y - zeroPointCoord.y
  };
  return monomerCoord;
}
function findLabelPoint(pointOnBorder, angle, lineLength, lineOffset, labelSize, isUsed) {
  const angleRadians = vec2.Vec2.degrees_to_radians(angle);
  const pointOfAttachment = vec2.Vec2.findSecondPoint(pointOnBorder, lineLength, angleRadians);
  const attachmentVector = {
    x: pointOfAttachment.x - pointOnBorder.x,
    y: pointOfAttachment.y - pointOnBorder.y
  };
  const rotatedVector = {
    x: -attachmentVector.y,
    y: attachmentVector.x
  };
  const normalizedVector = {
    x: rotatedVector.x / lineLength,
    y: rotatedVector.y / lineLength
  };
  const normalizedAttachmentVector = {
    x: attachmentVector.x / lineLength,
    y: attachmentVector.y / lineLength
  };
  let addedOrtogonalOffset = 0;
  const addedParallelOffset = lineOffset + Math.max(labelSize.x, labelSize.y) + 1;
  if (isUsed) {
    if (angle >= -270 && angle <= 0) {
      addedOrtogonalOffset = 5;
    } else if (angle >= -360 && angle < -270) {
      addedOrtogonalOffset = -5;
    }
  }
  const ortogonalOffset = {
    x: normalizedVector.x * addedOrtogonalOffset,
    y: normalizedVector.y * addedOrtogonalOffset
  };
  const parallelOffset = {
    x: normalizedAttachmentVector.x * addedParallelOffset,
    y: normalizedAttachmentVector.y * addedParallelOffset
  };
  const labelCoordinates = {
    x: pointOfAttachment.x + ortogonalOffset.x + parallelOffset.x - labelSize.x,
    y: pointOfAttachment.y + ortogonalOffset.y + parallelOffset.y + labelSize.y
  };
  return [labelCoordinates, pointOfAttachment];
}
function getSearchFunction(initialAngle, canvasOffset, monomer) {
  return function findPointOnMonomerBorder(coordStart, length, applyZoomForPositionCalculation, angle = initialAngle) {
    const angleRadians = vec2.Vec2.degrees_to_radians(angle);
    const secondPoint = vec2.Vec2.findSecondPoint(coordStart, length, angleRadians);
    const diff = vec2.Vec2.diff(new vec2.Vec2(coordStart.x, coordStart.y), new vec2.Vec2(secondPoint.x, secondPoint.y));
    if (diff.length() < 1.01) {
      return secondPoint;
    }
    const newLength = Math.round(diff.length() / 1.4);
    const newCoordStart = {
      x: secondPoint.x,
      y: secondPoint.y
    };
    const zoomedCoordinateOfSecondPoint = applyZoomForPositionCalculation ? coordinates.Coordinates.canvasToView(new vec2.Vec2(secondPoint)) : new vec2.Vec2(secondPoint);
    const newPointCoord = {
      x: Math.round(zoomedCoordinateOfSecondPoint.x) + canvasOffset.x,
      y: Math.round(zoomedCoordinateOfSecondPoint.y) + canvasOffset.y
    };
    const elementsAtPoint = document.elementsFromPoint(newPointCoord.x, newPointCoord.y);
    const isCurrentMonomerAtNewPoint = elementsAtPoint.some(element => element === monomer.renderer?.bodyElement?.node());
    let newAngle;
    if (isCurrentMonomerAtNewPoint) {
      newAngle = initialAngle;
    } else {
      newAngle = initialAngle - 180;
    }
    return findPointOnMonomerBorder(newCoordStart, newLength, applyZoomForPositionCalculation, newAngle);
  };
}
const anglesToSector = {
  '45': {
    min: 23,
    max: 68,
    center: 45
  },
  '90': {
    min: 68,
    max: 113,
    center: 90
  },
  '135': {
    min: 113,
    max: 148,
    center: 135
  },
  '180': {
    min: 148,
    max: 203,
    center: 180
  },
  '225': {
    min: 203,
    max: 248,
    center: 225
  },
  '270': {
    min: 248,
    max: 293,
    center: 270
  },
  '315': {
    min: 293,
    max: 228,
    center: 315
  },
  '360': {
    min: 338,
    max: 360,
    center: 360
  },
  '0': {
    min: 0,
    max: 23,
    center: 0
  }
};
exports.attachmentPointNumberToAngle = void 0;
(function (attachmentPointNumberToAngle) {
  attachmentPointNumberToAngle[attachmentPointNumberToAngle["R1"] = 0] = "R1";
  attachmentPointNumberToAngle[attachmentPointNumberToAngle["R2"] = 180] = "R2";
  attachmentPointNumberToAngle[attachmentPointNumberToAngle["R3"] = 270] = "R3";
  attachmentPointNumberToAngle[attachmentPointNumberToAngle["R4"] = 90] = "R4";
  attachmentPointNumberToAngle[attachmentPointNumberToAngle["R5"] = 45] = "R5";
  attachmentPointNumberToAngle[attachmentPointNumberToAngle["R6"] = 135] = "R6";
  attachmentPointNumberToAngle[attachmentPointNumberToAngle["R7"] = 315] = "R7";
  attachmentPointNumberToAngle[attachmentPointNumberToAngle["R8"] = 225] = "R8";
})(exports.attachmentPointNumberToAngle || (exports.attachmentPointNumberToAngle = {}));
const sectorsList = [45, 90, 135, 180, 225, 270, 315, 0, 360];
function checkFor0and360(sectorsList) {
  if (!sectorsList.includes(0) && sectorsList.includes(360)) {
    return sectorsList.filter(item => item !== 360);
  }
  if (!sectorsList.includes(360) && sectorsList.includes(0)) {
    return sectorsList.filter(item => item !== 0);
  }
  return sectorsList;
}
function getAttachmentPointLabelWithBinaryShift(attachmentPointNumber) {
  let attachmentPointLabel = '';
  for (let rgi = 0; rgi < 32; rgi++) {
    if (attachmentPointNumber & 1 << rgi) {
      attachmentPointLabel += getAttachmentPointLabel(rgi + 1);
    }
  }
  return attachmentPointLabel;
}
function isSingleRGroupAttachmentPoint(rGroupLabel) {
  if (rGroupLabel === 0) return false;
  const unsigned = rGroupLabel >>> 0;
  return (unsigned & unsigned - 1) === 0;
}
function getAttachmentPointLabel(attachmentPointNumber) {
  return `R${attachmentPointNumber}`;
}
function getAttachmentPointNumberFromLabel(attachmentPointLabel) {
  return Number(attachmentPointLabel.replace('R', ''));
}
const getNextFreeAttachmentPoint = (attachmentPoints, skipR1AndR2 = false) => {
  const orderedAttachmentPointNumbers = attachmentPoints.map(getAttachmentPointNumberFromLabel).sort((a, b) => a - b);
  let nextFreeAttachmentPointNumber = skipR1AndR2 ? 3 : 1;
  for (const number of orderedAttachmentPointNumbers) {
    if (number === nextFreeAttachmentPointNumber) {
      nextFreeAttachmentPointNumber++;
    } else {
      break;
    }
  }
  if (nextFreeAttachmentPointNumber > 8) {
    throw new Error('Cannot assign more than 8 attachment points');
  }
  return getAttachmentPointLabel(nextFreeAttachmentPointNumber);
};

exports.anglesToSector = anglesToSector;
exports.canvasToMonomerCoordinates = canvasToMonomerCoordinates;
exports.checkFor0and360 = checkFor0and360;
exports.findLabelPoint = findLabelPoint;
exports.getAttachmentPointLabel = getAttachmentPointLabel;
exports.getAttachmentPointLabelWithBinaryShift = getAttachmentPointLabelWithBinaryShift;
exports.getAttachmentPointNumberFromLabel = getAttachmentPointNumberFromLabel;
exports.getNextFreeAttachmentPoint = getNextFreeAttachmentPoint;
exports.getSearchFunction = getSearchFunction;
exports.isSingleRGroupAttachmentPoint = isSingleRGroupAttachmentPoint;
exports.sectorsList = sectorsList;
//# sourceMappingURL=attachmentPointCalculations.js.map
