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
import '../../utilities/runAsyncAction.modern.js';
import '../../utilities/KetcherLogger.modern.js';
import '../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../utilities/clipboardUtils.modern.js';
import { assert } from '../../utilities/assert.modern.js';
import { isValidNucleoside, isValidNucleotide, getRnaBaseFromSugar, getNextMonomerInChain } from '../helpers/monomers.modern.js';
import { Vec2 } from './vec2.modern.js';
import { Coordinates } from '../../application/editor/shared/coordinates.modern.js';
import { provideEditorInstance } from '../../application/editor/editorSingleton.modern.js';
import { AttachmentPointName } from '../types/monomers.modern.js';
import '../types/entities.modern.js';
import { Command } from './Command.modern.js';
import { getRnaPartLibraryItem } from '../helpers/rna.modern.js';
import { RNA_DNA_NON_MODIFIED_PART, KetMonomerClass } from '../constants/monomers.modern.js';
import '../constants/elements.modern.js';
import '../constants/element.types.modern.js';
import '../constants/generics.modern.js';
import '../constants/chains.modern.js';
import { SnakeLayoutCellWidth } from '../constants/layout.modern.js';
import { getMonomerSize } from '../../application/render/renderers/monomerSizeState.modern.js';

class Nucleoside {
  sugar;
  rnaBase;
  monomersCache = [];
  constructor(sugar, rnaBase) {
    this.sugar = sugar;
    this.rnaBase = rnaBase;
    this.monomersCache = [sugar, rnaBase];
  }
  static fromSugar(sugar, needValidation = true) {
    if (needValidation) {
      assert(isValidNucleoside(sugar), 'Created nucleoside is not valid. Please check nucleotide parts connections.');
      const isNucleotide = isValidNucleotide(sugar);
      assert(!isNucleotide, 'Created nucleoside is nucleotide.');
    }
    return new Nucleoside(sugar, getRnaBaseFromSugar(sugar));
  }
  static createOnCanvas(rnaBaseName, position, sugarName = RNA_DNA_NON_MODIFIED_PART.SUGAR_RNA, isAntisense = false) {
    const editor = provideEditorInstance();
    const isDnaSugar = sugarName === RNA_DNA_NON_MODIFIED_PART.SUGAR_DNA;
    const rnaBaseLibraryItem = getRnaPartLibraryItem(editor, rnaBaseName, KetMonomerClass.Base, isDnaSugar);
    const sugarLibraryItem = getRnaPartLibraryItem(editor, sugarName, KetMonomerClass.Sugar);
    if (!sugarLibraryItem || !rnaBaseLibraryItem) {
      return;
    }
    const topLeftItemPosition = position;
    const bottomItemPosition = position.add(Coordinates.canvasToModel(new Vec2(0, SnakeLayoutCellWidth + getMonomerSize().height)));
    const modelChanges = new Command();
    modelChanges.merge(editor.drawingEntitiesManager.addMonomer({
      ...sugarLibraryItem,
      isAntisense
    }, isAntisense ? bottomItemPosition : topLeftItemPosition));
    modelChanges.merge(editor.drawingEntitiesManager.addMonomer({
      ...rnaBaseLibraryItem,
      isAntisense
    }, isAntisense ? topLeftItemPosition : bottomItemPosition));
    const sugar = modelChanges.operations[0].monomer;
    const rnaBase = modelChanges.operations[1].monomer;
    modelChanges.merge(editor.drawingEntitiesManager.createPolymerBond(sugar, rnaBase, AttachmentPointName.R3, AttachmentPointName.R1));
    return {
      modelChanges,
      node: Nucleoside.fromSugar(sugar, false)
    };
  }
  isMonomerTypeDifferentForChaining(monomerToChain) {
    return this.sugar.isMonomerTypeDifferentForChaining(monomerToChain);
  }
  get SubChainConstructor() {
    return this.sugar.SubChainConstructor;
  }
  get monomer() {
    return this.sugar;
  }
  get monomers() {
    return this.monomersCache;
  }
  get firstMonomerInNode() {
    return this.sugar;
  }
  get lastMonomerInNode() {
    return this.sugar;
  }
  get renderer() {
    return this.monomer.renderer;
  }
  get modified() {
    const isNotLastNode = !!getNextMonomerInChain(this.sugar);
    return this.rnaBase.isModification || this.sugar.isModification || isNotLastNode;
  }
}

export { Nucleoside };
//# sourceMappingURL=Nucleoside.modern.js.map
