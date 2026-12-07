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

var BaseMonomer = require('./BaseMonomer.js');
var ChemSubChain = require('./monomer-chains/ChemSubChain.js');
var struct = require('./struct.js');
var resolveMonomerClass = require('../../application/editor/operations/monomer/resolveMonomerClass.js');
var ket = require('../../application/formatters/types/ket.js');
var PeptideSubChain = require('./monomer-chains/PeptideSubChain.js');
var PhosphateSubChain = require('./monomer-chains/PhosphateSubChain.js');
var RnaSubChain = require('./monomer-chains/RnaSubChain.js');
var Chem = require('./Chem.js');
var Peptide = require('./Peptide.js');
var Phosphate = require('./Phosphate.js');
var Sugar = require('./Sugar.js');
var RNABase = require('./RNABase.js');
var UnsplitNucleotide = require('./UnsplitNucleotide.js');
var editorSingleton = require('../../application/editor/editorSingleton.js');
var monomers$1 = require('../helpers/monomers.js');
var monomers = require('../constants/monomers.js');

const DEFAULT_VARIANT_MONOMER_LABEL = '%';
const MONOMER_CLASS_TO_CONSTRUCTOR = {
  [monomers.KetMonomerClass.CHEM]: Chem.Chem,
  [monomers.KetMonomerClass.AminoAcid]: Peptide.Peptide,
  [monomers.KetMonomerClass.Phosphate]: Phosphate.Phosphate,
  [monomers.KetMonomerClass.Sugar]: Sugar.Sugar,
  [monomers.KetMonomerClass.Base]: RNABase.RNABase,
  [monomers.KetMonomerClass.RNA]: UnsplitNucleotide.UnsplitNucleotide
};
class AmbiguousMonomer extends BaseMonomer.BaseMonomer {
  variantMonomerItem;
  monomers;
  monomerClass;
  subtype;
  constructor(variantMonomerItem, position, generateId = true) {
    const variantMonomerLabel = variantMonomerItem.subtype === ket.KetAmbiguousMonomerTemplateSubType.MIXTURE || variantMonomerItem.label?.length > 1 ? DEFAULT_VARIANT_MONOMER_LABEL : variantMonomerItem.label;
    super({
      label: variantMonomerLabel,
      props: {
        MonomerNaturalAnalogCode: '',
        MonomerName: variantMonomerLabel,
        Name: variantMonomerLabel
      },
      attachmentPoints: AmbiguousMonomer.getAttachmentPoints(variantMonomerItem.monomers),
      struct: new struct.Struct(),
      isAmbiguous: true
    }, position, {
      generateId
    });
    this.variantMonomerItem = variantMonomerItem;
    this.monomers = variantMonomerItem.monomers;
    this.monomerClass = AmbiguousMonomer.getMonomerClass(variantMonomerItem.monomers);
    this.subtype = variantMonomerItem.subtype;
  }
  static getMonomerClass(monomers$1) {
    const monomerClass = resolveMonomerClass.resolveMonomerClass(monomers$1[0].monomerItem);
    const containDifferentMonomerTypes = monomers$1.some(monomer => {
      const monomerClassToCompare = resolveMonomerClass.resolveMonomerClass(monomer.monomerItem);
      return monomerClass !== monomerClassToCompare;
    });
    if (containDifferentMonomerTypes) {
      return monomers.KetMonomerClass.CHEM;
    }
    return monomerClass;
  }
  static getAttachmentPoints(monomers) {
    const monomersAttachmentPoints = monomers.map(monomer => monomer.listOfAttachmentPoints);
    const possibleAttachmentPoints = monomersAttachmentPoints.flat();
    const attachmentPoints = possibleAttachmentPoints.filter(attachmentPointName => {
      return monomersAttachmentPoints.every(monomerAttachmentPoints => monomerAttachmentPoints.includes(attachmentPointName));
    });
    return attachmentPoints.map(attachmentPointName => {
      return {
        label: attachmentPointName,
        leavingGroup: {
          atoms: []
        },
        attachmentAtom: -1
      };
    });
  }
  get monomerCaps() {
    let monomerCaps;
    this.monomers.forEach(monomer => {
      if (monomer.monomerItem.props.MonomerCaps) {
        if (!monomerCaps) {
          monomerCaps = {
            ...monomer.monomerItem.props.MonomerCaps
          };
        } else {
          for (const [attachmentPointName, label] of Object.entries(monomer.monomerItem.props.MonomerCaps)) {
            if (!monomerCaps[attachmentPointName]) {
              delete monomerCaps[attachmentPointName];
            } else if (monomerCaps[attachmentPointName] !== label) {
              monomerCaps[attachmentPointName] = '';
            }
          }
        }
      }
    });
    return monomerCaps;
  }
  get isModification() {
    const ownTemplateIds = this.variantMonomerItem.options.map(option => option.templateId).sort();
    const monomersLibrary = editorSingleton.provideEditorInstance()?.monomersLibrary ?? [];
    const existsInLibrary = monomersLibrary.some(libraryItem => {
      if (!monomers$1.isAmbiguousMonomerLibraryItem(libraryItem) || libraryItem.subtype !== this.subtype) {
        return false;
      }
      const libraryTemplateIds = libraryItem.options.map(option => option.templateId).sort();
      return libraryTemplateIds.length === ownTemplateIds.length && libraryTemplateIds.every((id, index) => id === ownTemplateIds[index]);
    });
    return !existsInLibrary;
  }
  getValidSourcePoint(_secondMonomer) {
    return MONOMER_CLASS_TO_CONSTRUCTOR[this.monomerClass].prototype.getValidSourcePoint.call(this, _secondMonomer);
  }
  getValidTargetPoint(_firstMonomer) {
    return MONOMER_CLASS_TO_CONSTRUCTOR[this.monomerClass].prototype.getValidTargetPoint.call(this, _firstMonomer);
  }
  get SubChainConstructor() {
    const monomerClassToSubchainConstructor = {
      [monomers.KetMonomerClass.CHEM]: ChemSubChain.ChemSubChain,
      [monomers.KetMonomerClass.AminoAcid]: PeptideSubChain.PeptideSubChain,
      [monomers.KetMonomerClass.RNA]: RnaSubChain.RnaSubChain,
      [monomers.KetMonomerClass.DNA]: RnaSubChain.RnaSubChain,
      [monomers.KetMonomerClass.Sugar]: RnaSubChain.RnaSubChain,
      [monomers.KetMonomerClass.Phosphate]: PhosphateSubChain.PhosphateSubChain,
      [monomers.KetMonomerClass.Base]: ChemSubChain.ChemSubChain
    };
    return monomerClassToSubchainConstructor[this.monomerClass] || ChemSubChain.ChemSubChain;
  }
  isMonomerTypeDifferentForChaining(monomerToChain) {
    return MONOMER_CLASS_TO_CONSTRUCTOR[this.monomerClass].prototype.isMonomerTypeDifferentForChaining.call(this, monomerToChain);
  }
}

exports.AmbiguousMonomer = AmbiguousMonomer;
exports.DEFAULT_VARIANT_MONOMER_LABEL = DEFAULT_VARIANT_MONOMER_LABEL;
exports.MONOMER_CLASS_TO_CONSTRUCTOR = MONOMER_CLASS_TO_CONSTRUCTOR;
//# sourceMappingURL=AmbiguousMonomer.js.map
