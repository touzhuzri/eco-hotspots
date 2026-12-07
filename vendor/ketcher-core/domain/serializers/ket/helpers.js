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

var Axis = require('../../entities/Axis.js');
var vec2 = require('../../entities/vec2.js');
var _ = require('lodash');
var ket = require('../../../application/formatters/types/ket.js');
require('../../constants/elements.js');
require('../../constants/element.types.js');
require('../../constants/generics.js');
require('../../constants/chains.js');
var monomers$1 = require('../../constants/monomers.js');
var monomers = require('../../helpers/monomers.js');

const hasNumericYCoordinate = value => typeof value === 'object' && value !== null && 'y' in value && typeof value.y === 'number';
const customizer = value => {
  if (hasNumericYCoordinate(value) && value.y) {
    const clonedValue = _.cloneDeep(value);
    clonedValue.y = -clonedValue.y;
    return clonedValue;
  }
  return undefined;
};
const getNodeWithInvertedYCoord = node => _.cloneDeepWith(node, customizer);
const setMonomerTemplatePrefix = templateName => `monomerTemplate-${templateName}`;
const setMonomerPrefix = monomerId => `monomer${monomerId}`;
const setMonomerGroupTemplatePrefix = templateName => `${ket.KetTemplateType.MONOMER_GROUP_TEMPLATE}-${templateName}`;
const setAmbiguousMonomerTemplatePrefix = templateName => `ambiguousMonomerTemplate-${templateName}`;
const setAmbiguousMonomerPrefix = monomerId => `ambiguousMonomer${monomerId}`;
const getKetRef = entityId => {
  return {
    $ref: entityId
  };
};
const getMonomerTemplateRefFromMonomerItem = monomerItem => {
  const {
    props
  } = monomerItem;
  if (props.id) {
    return setMonomerTemplatePrefix(props.id);
  }
  return setMonomerTemplatePrefix(monomers.getMonomerUniqueKey(monomerItem));
};
const getHELMClassByKetMonomerClass = monomerClass => {
  if (monomerClass === monomers$1.KetMonomerClass.AminoAcid) {
    return monomers$1.MONOMER_CONST.PEPTIDE;
  }
  if (monomerClass === monomers$1.KetMonomerClass.CHEM) {
    return monomers$1.MONOMER_CONST.CHEM;
  }
  return monomers$1.MONOMER_CONST.RNA;
};
const fillNaturalAnalogueForPhosphateAndSugar = (naturalAnalogue, monomerClass) => {
  if (naturalAnalogue !== '') {
    return naturalAnalogue;
  }
  if (monomerClass === monomers$1.KetMonomerClass.Sugar) {
    return monomers$1.RNA_DNA_NON_MODIFIED_PART.SUGAR_RNA;
  }
  if (monomerClass === monomers$1.KetMonomerClass.Phosphate) {
    return monomers$1.RNA_DNA_NON_MODIFIED_PART.PHOSPHATE;
  }
  return naturalAnalogue;
};
const rotateCoordAxisBy180Degrees = (position, axis) => {
  const rotatedPosition = {
    x: position.x,
    y: position.y,
    z: position.z
  };
  rotatedPosition[axis] = -rotatedPosition[axis];
  return new vec2.Vec2(rotatedPosition.x, rotatedPosition.y, rotatedPosition.z);
};
const switchIntoChemistryCoordSystem = position => {
  return rotateCoordAxisBy180Degrees(position, Axis.Axis.y);
};
const modifyTransformation = transformation => {
  const {
    rotate
  } = transformation;
  const newTransformation = _.cloneDeep(transformation);
  if (rotate) {
    newTransformation.rotate = -rotate;
  }
  return newTransformation;
};
const populateStructWithSelection = (populatedStruct, selection, resetSelection = false) => {
  if (!selection) {
    return populatedStruct;
  }
  Object.keys(selection).forEach(entity => {
    const selectedEntities = selection[entity];
    populatedStruct[entity]?.forEach((value, key) => {
      if (typeof value.setInitiallySelected === 'function') {
        if (resetSelection) {
          value.setInitiallySelected(selectedEntities.includes(key) || undefined);
        } else if (selectedEntities.includes(key)) {
          value.setInitiallySelected(true);
        }
      }
    });
  });
  return populatedStruct;
};

exports.fillNaturalAnalogueForPhosphateAndSugar = fillNaturalAnalogueForPhosphateAndSugar;
exports.getHELMClassByKetMonomerClass = getHELMClassByKetMonomerClass;
exports.getKetRef = getKetRef;
exports.getMonomerTemplateRefFromMonomerItem = getMonomerTemplateRefFromMonomerItem;
exports.getNodeWithInvertedYCoord = getNodeWithInvertedYCoord;
exports.modifyTransformation = modifyTransformation;
exports.populateStructWithSelection = populateStructWithSelection;
exports.setAmbiguousMonomerPrefix = setAmbiguousMonomerPrefix;
exports.setAmbiguousMonomerTemplatePrefix = setAmbiguousMonomerTemplatePrefix;
exports.setMonomerGroupTemplatePrefix = setMonomerGroupTemplatePrefix;
exports.setMonomerPrefix = setMonomerPrefix;
exports.setMonomerTemplatePrefix = setMonomerTemplatePrefix;
exports.switchIntoChemistryCoordSystem = switchIntoChemistryCoordSystem;
//# sourceMappingURL=helpers.js.map
