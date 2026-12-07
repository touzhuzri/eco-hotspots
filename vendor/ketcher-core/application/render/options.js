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

var vec2 = require('../../domain/entities/vec2.js');
var utils = require('../editor/shared/utils.js');
var showHydrogenLabels = require('./restruct/showHydrogenLabels.js');
var constants = require('./renderers/constants.js');

function defaultOptions(renderOptions) {
  const options = getOptionsWithConvertedUnits(renderOptions);
  const scaleFactorMicro = options.microModeScale || 100;
  const scaleFactorMacro = options.macroModeScale || 200;
  if (options.rotationStep) {
    utils["default"].setFracAngle(options.rotationStep);
  }
  const labelFontSize = Math.ceil(1.9 * (scaleFactorMicro / 6));
  const subFontSize = Math.ceil(0.5 * labelFontSize);
  const defaultOptions = {
    'dearomatize-on-load': false,
    ignoreChiralFlag: false,
    disableQueryElements: null,
    showAtomIds: false,
    showBondIds: false,
    showHalfBondIds: false,
    showLoopIds: false,
    showValenceWarnings: true,
    autoScale: false,
    autoScaleMargin: 0,
    maxBondLength: 0,
    atomColoring: true,
    hideImplicitHydrogen: false,
    hideTerminalLabels: false,
    carbonExplicitly: false,
    showCharge: true,
    showHydrogenLabels: showHydrogenLabels.ShowHydrogenLabels.TerminalAndHetero,
    showValence: true,
    aromaticCircle: true,
    microModeScale: scaleFactorMicro,
    macroModeScale: scaleFactorMacro,
    zoom: 1,
    offset: new vec2.Vec2(),
    lineWidth: scaleFactorMicro / 20,
    bondSpace: options.bondSpacingInPx || scaleFactorMicro / 7,
    stereoBond: options.stereoBondWidthInPx || scaleFactorMicro / 7,
    subFontSize: options.fontszsubInPx || subFontSize,
    font: '30px Arial',
    fontszInPx: options.fontszInPx || labelFontSize,
    fontszsubInPx: options.fontszsubInPx || subFontSize,
    fontRLabel: (options.fontszInPx || labelFontSize) * 1.2,
    fontRLogic: (options.fontszInPx || labelFontSize) * 0.7,
    radiusScaleFactor: 0.38,
    lineattr: {
      stroke: '#000',
      'stroke-width': options.bondThicknessInPx || scaleFactorMicro / 20,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    },
    arrowSnappingStyle: {
      fill: '#365CFF',
      stroke: '#365CFF'
    },
    bondSnappingStyle: {
      fill: '#365CFF',
      stroke: '#365CFF',
      'stroke-width': options.bondThicknessInPx * 1.5
    },
    selectionStyle: {
      fill: constants.SELECTION_COLOR,
      stroke: constants.SELECTION_COLOR
    },
    hoverStyle: {
      stroke: '#0097A8',
      fill: constants.SELECTION_HOVERED_COLOR,
      'stroke-width': 0.6 * scaleFactorMicro / 20
    },
    innerHoverStyle: {
      stroke: constants.SELECTION_HOVERED_COLOR,
      fill: 'none',
      'stroke-width': 4.6 * scaleFactorMicro / 20
    },
    sgroupBracketStyle: {
      stroke: 'darkgray',
      'stroke-width': 0.5 * scaleFactorMicro / 20
    },
    lassoStyle: {
      stroke: constants.SELECTION_OUTLINE_COLOR,
      'stroke-width': '1px'
    },
    selectionStyleSimpleObject: {
      stroke: constants.SELECTION_COLOR,
      'stroke-width': scaleFactorMicro / 4,
      'stroke-linecap': 'round'
    },
    movingStyle: {
      cursor: 'all-scroll'
    },
    atomSelectionPlateRadius: options.fontszInPx || labelFontSize,
    contractedFunctionalGroupSize: 50,
    previewOpacity: 0.5,
    viewOnlyMode: false
  };
  return {
    ...defaultOptions,
    ...options
  };
}
const measureMap = {
  px: 1,
  cm: 37.795278,
  pt: 1.333333,
  inch: 96
};
function convertValue(value, measureFrom, measureTo) {
  const convertedValue = measureTo === 'px' || measureTo === 'pt' ? (value * measureMap[measureFrom] / measureMap[measureTo]).toFixed() : (value * measureMap[measureFrom] / measureMap[measureTo]).toFixed(3);
  return Number(convertedValue);
}
function convertHashSpacingToPx(value, measureFrom) {
  const convertedValue = value * measureMap[measureFrom] / measureMap.px;
  return Number(convertedValue.toFixed(1));
}
function getOptionsWithConvertedUnits(options) {
  const convertedOptions = {};
  const defaultUnit = 'px';
  if (options.fontsz !== undefined) {
    convertedOptions.fontszInPx = convertValue(options.fontsz, options.fontszUnit || defaultUnit, defaultUnit);
  }
  if (options.fontszsub !== undefined) {
    convertedOptions.fontszsubInPx = convertValue(options.fontszsub, options.fontszsubUnit || defaultUnit, defaultUnit);
  }
  if (options.bondSpacing !== undefined && options.bondLength !== undefined) {
    const convertedBondLength = convertValue(options.bondLength, options.bondLengthUnit || defaultUnit, defaultUnit);
    convertedOptions.bondSpacingInPx = options.bondSpacing / 100 * convertedBondLength;
  }
  if (options.bondThickness !== undefined) {
    convertedOptions.bondThicknessInPx = convertValue(options.bondThickness, options.bondThicknessUnit || defaultUnit, defaultUnit);
  }
  if (options.stereoBondWidth !== undefined) {
    convertedOptions.stereoBondWidthInPx = convertValue(options.stereoBondWidth, options.stereoBondWidthUnit || defaultUnit, defaultUnit);
  }
  if (options.bondLength !== undefined && options.bondLengthUnit !== undefined) {
    convertedOptions.microModeScale = convertValue(options.bondLength, options.bondLengthUnit || defaultUnit, defaultUnit);
  }
  if (options.hashSpacing !== undefined) {
    convertedOptions.hashSpacingInPx = convertHashSpacingToPx(options.hashSpacing, options.hashSpacingUnit || defaultUnit);
  }
  return {
    ...options,
    ...convertedOptions
  };
}

exports["default"] = defaultOptions;
exports.getOptionsWithConvertedUnits = getOptionsWithConvertedUnits;
//# sourceMappingURL=options.js.map
