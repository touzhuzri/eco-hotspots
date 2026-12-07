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
import { BaseMonomer } from './BaseMonomer.modern.js';
import { ChemSubChain } from './monomer-chains/ChemSubChain.modern.js';
import { Struct } from './struct.modern.js';
import { resolveMonomerClass } from '../../application/editor/operations/monomer/resolveMonomerClass.modern.js';
import { KetAmbiguousMonomerTemplateSubType } from '../../application/formatters/types/ket.modern.js';
import { PeptideSubChain } from './monomer-chains/PeptideSubChain.modern.js';
import { PhosphateSubChain } from './monomer-chains/PhosphateSubChain.modern.js';
import { RnaSubChain } from './monomer-chains/RnaSubChain.modern.js';
import { Chem } from './Chem.modern.js';
import { Peptide } from './Peptide.modern.js';
import { Phosphate } from './Phosphate.modern.js';
import { Sugar } from './Sugar.modern.js';
import { RNABase } from './RNABase.modern.js';
import { UnsplitNucleotide } from './UnsplitNucleotide.modern.js';
import { provideEditorInstance } from '../../application/editor/editorSingleton.modern.js';
import { isAmbiguousMonomerLibraryItem } from '../helpers/monomers.modern.js';
import { KetMonomerClass } from '../constants/monomers.modern.js';

const DEFAULT_VARIANT_MONOMER_LABEL = '%';
const MONOMER_CLASS_TO_CONSTRUCTOR = {
  [KetMonomerClass.CHEM]: Chem,
  [KetMonomerClass.AminoAcid]: Peptide,
  [KetMonomerClass.Phosphate]: Phosphate,
  [KetMonomerClass.Sugar]: Sugar,
  [KetMonomerClass.Base]: RNABase,
  [KetMonomerClass.RNA]: UnsplitNucleotide
};
class AmbiguousMonomer extends BaseMonomer {
  variantMonomerItem;
  monomers;
  monomerClass;
  subtype;
  constructor(variantMonomerItem, position, generateId = true) {
    const variantMonomerLabel = variantMonomerItem.subtype === KetAmbiguousMonomerTemplateSubType.MIXTURE || variantMonomerItem.label?.length > 1 ? DEFAULT_VARIANT_MONOMER_LABEL : variantMonomerItem.label;
    super({
      label: variantMonomerLabel,
      props: {
        MonomerNaturalAnalogCode: '',
        MonomerName: variantMonomerLabel,
        Name: variantMonomerLabel
      },
      attachmentPoints: AmbiguousMonomer.getAttachmentPoints(variantMonomerItem.monomers),
      struct: new Struct(),
      isAmbiguous: true
    }, position, {
      generateId
    });
    this.variantMonomerItem = variantMonomerItem;
    this.monomers = variantMonomerItem.monomers;
    this.monomerClass = AmbiguousMonomer.getMonomerClass(variantMonomerItem.monomers);
    this.subtype = variantMonomerItem.subtype;
  }
  static getMonomerClass(monomers) {
    const monomerClass = resolveMonomerClass(monomers[0].monomerItem);
    const containDifferentMonomerTypes = monomers.some(monomer => {
      const monomerClassToCompare = resolveMonomerClass(monomer.monomerItem);
      return monomerClass !== monomerClassToCompare;
    });
    if (containDifferentMonomerTypes) {
      return KetMonomerClass.CHEM;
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
    const monomersLibrary = provideEditorInstance()?.monomersLibrary ?? [];
    const existsInLibrary = monomersLibrary.some(libraryItem => {
      if (!isAmbiguousMonomerLibraryItem(libraryItem) || libraryItem.subtype !== this.subtype) {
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
      [KetMonomerClass.CHEM]: ChemSubChain,
      [KetMonomerClass.AminoAcid]: PeptideSubChain,
      [KetMonomerClass.RNA]: RnaSubChain,
      [KetMonomerClass.DNA]: RnaSubChain,
      [KetMonomerClass.Sugar]: RnaSubChain,
      [KetMonomerClass.Phosphate]: PhosphateSubChain,
      [KetMonomerClass.Base]: ChemSubChain
    };
    return monomerClassToSubchainConstructor[this.monomerClass] || ChemSubChain;
  }
  isMonomerTypeDifferentForChaining(monomerToChain) {
    return MONOMER_CLASS_TO_CONSTRUCTOR[this.monomerClass].prototype.isMonomerTypeDifferentForChaining.call(this, monomerToChain);
  }
}

export { AmbiguousMonomer, DEFAULT_VARIANT_MONOMER_LABEL, MONOMER_CLASS_TO_CONSTRUCTOR };
//# sourceMappingURL=AmbiguousMonomer.modern.js.map
