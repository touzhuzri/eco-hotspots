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

var monomers = require('../../../../domain/constants/monomers.js');
require('../../../formatters/types/ket.js');

const resolveMonomerClass = monomer => {
  if (monomer.props.MonomerClass === monomers.KetMonomerClass.RNA || monomer.props.MonomerClass === monomers.KetMonomerClass.DNA) {
    return monomers.KetMonomerClass.RNA;
  }
  if (monomer.props.MonomerClass === monomers.KetMonomerClass.AminoAcid || monomer.props.MonomerType === monomers.MONOMER_CONST.PEPTIDE) {
    return monomers.KetMonomerClass.AminoAcid;
  }
  if (monomer.props.MonomerClass === monomers.KetMonomerClass.Sugar || monomer.props.MonomerType === monomers.MONOMER_CONST.RNA && monomer.props.MonomerNaturalAnalogCode === monomers.MONOMER_CONST.R) {
    return monomers.KetMonomerClass.Sugar;
  }
  if (monomer.props.MonomerClass === monomers.KetMonomerClass.Phosphate || monomer.props.MonomerType === monomers.MONOMER_CONST.RNA && monomer.props.MonomerNaturalAnalogCode === monomers.MONOMER_CONST.P) {
    return monomers.KetMonomerClass.Phosphate;
  }
  if (monomer.props.MonomerClass === monomers.KetMonomerClass.Base || monomer.props.MonomerType === monomers.MONOMER_CONST.RNA && [...monomers.rnaDnaNaturalAnalogues, ...monomers.unknownNaturalAnalogues].includes(monomer.props.MonomerNaturalAnalogCode)) {
    return monomers.KetMonomerClass.Base;
  }
  return monomers.KetMonomerClass.CHEM;
};

exports.resolveMonomerClass = resolveMonomerClass;
//# sourceMappingURL=resolveMonomerClass.js.map
