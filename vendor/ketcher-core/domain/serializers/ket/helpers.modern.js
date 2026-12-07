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
import { Axis } from '../../entities/Axis.modern.js';
import { Vec2 } from '../../entities/vec2.modern.js';
import { cloneDeepWith, cloneDeep } from 'lodash';
import { KetTemplateType } from '../../../application/formatters/types/ket.modern.js';
import '../../constants/elements.modern.js';
import '../../constants/element.types.modern.js';
import '../../constants/generics.modern.js';
import '../../constants/chains.modern.js';
import { KetMonomerClass, MONOMER_CONST, RNA_DNA_NON_MODIFIED_PART } from '../../constants/monomers.modern.js';
import { getMonomerUniqueKey } from '../../helpers/monomers.modern.js';

const hasNumericYCoordinate = value => typeof value === 'object' && value !== null && 'y' in value && typeof value.y === 'number';
const customizer = value => {
  if (hasNumericYCoordinate(value) && value.y) {
    const clonedValue = cloneDeep(value);
    clonedValue.y = -clonedValue.y;
    return clonedValue;
  }
  return undefined;
};
const getNodeWithInvertedYCoord = node => cloneDeepWith(node, customizer);
const setMonomerTemplatePrefix = templateName => `monomerTemplate-${templateName}`;
const setMonomerPrefix = monomerId => `monomer${monomerId}`;
const setMonomerGroupTemplatePrefix = templateName => `${KetTemplateType.MONOMER_GROUP_TEMPLATE}-${templateName}`;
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
  return setMonomerTemplatePrefix(getMonomerUniqueKey(monomerItem));
};
const getHELMClassByKetMonomerClass = monomerClass => {
  if (monomerClass === KetMonomerClass.AminoAcid) {
    return MONOMER_CONST.PEPTIDE;
  }
  if (monomerClass === KetMonomerClass.CHEM) {
    return MONOMER_CONST.CHEM;
  }
  return MONOMER_CONST.RNA;
};
const fillNaturalAnalogueForPhosphateAndSugar = (naturalAnalogue, monomerClass) => {
  if (naturalAnalogue !== '') {
    return naturalAnalogue;
  }
  if (monomerClass === KetMonomerClass.Sugar) {
    return RNA_DNA_NON_MODIFIED_PART.SUGAR_RNA;
  }
  if (monomerClass === KetMonomerClass.Phosphate) {
    return RNA_DNA_NON_MODIFIED_PART.PHOSPHATE;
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
  return new Vec2(rotatedPosition.x, rotatedPosition.y, rotatedPosition.z);
};
const switchIntoChemistryCoordSystem = position => {
  return rotateCoordAxisBy180Degrees(position, Axis.y);
};
const modifyTransformation = transformation => {
  const {
    rotate
  } = transformation;
  const newTransformation = cloneDeep(transformation);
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

export { fillNaturalAnalogueForPhosphateAndSugar, getHELMClassByKetMonomerClass, getKetRef, getMonomerTemplateRefFromMonomerItem, getNodeWithInvertedYCoord, modifyTransformation, populateStructWithSelection, setAmbiguousMonomerPrefix, setAmbiguousMonomerTemplatePrefix, setMonomerGroupTemplatePrefix, setMonomerPrefix, setMonomerTemplatePrefix, switchIntoChemistryCoordSystem };
//# sourceMappingURL=helpers.modern.js.map
