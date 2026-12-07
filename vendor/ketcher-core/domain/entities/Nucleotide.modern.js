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
import { provideEditorInstance } from '../../application/editor/editorSingleton.modern.js';
import { Sugar } from './Sugar.modern.js';
import '../../utilities/runAsyncAction.modern.js';
import '../../utilities/KetcherLogger.modern.js';
import '../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../utilities/clipboardUtils.modern.js';
import { assert } from '../../utilities/assert.modern.js';
import { isValidNucleotide, isValidNucleoside, getRnaBaseFromSugar, getPhosphateFromSugar } from '../helpers/monomers.modern.js';
import { Coordinates } from '../../application/editor/shared/coordinates.modern.js';
import { Vec2 } from './vec2.modern.js';
import { getRnaPartLibraryItem } from '../helpers/rna.modern.js';
import { RNA_DNA_NON_MODIFIED_PART, KetMonomerClass } from '../constants/monomers.modern.js';
import '../constants/elements.modern.js';
import '../constants/element.types.modern.js';
import '../constants/generics.modern.js';
import '../constants/chains.modern.js';
import { SnakeLayoutCellWidth } from '../constants/layout.modern.js';
import { getMonomerSize } from '../../application/render/renderers/monomerSizeState.modern.js';

class Nucleotide {
  sugar;
  rnaBase;
  phosphate;
  monomersCache = [];
  constructor(sugar, rnaBase, phosphate) {
    this.sugar = sugar;
    this.rnaBase = rnaBase;
    this.phosphate = phosphate;
    this.monomersCache = [sugar, rnaBase, phosphate];
  }
  toString() {
    return `sugar: ${this.sugar.constructor.name}, ` + `rnaBase: ${this.rnaBase.constructor.name}, ` + `phosphate: ${this.phosphate.constructor.name}`;
  }
  static fromSugar(sugar, needValidation = true) {
    if (needValidation) {
      assert(isValidNucleotide(sugar), 'Nucleotide is not valid. Please check nucleotide parts connections.');
      const isNucleoside = isValidNucleoside(sugar);
      assert(!isNucleoside, 'Nucleotide is nucleoside because it is a last sugar+base of rna chain');
    }
    return new Nucleotide(sugar, getRnaBaseFromSugar(sugar), getPhosphateFromSugar(sugar));
  }
  static createOnCanvas(rnaBaseName, position, sugarName = RNA_DNA_NON_MODIFIED_PART.SUGAR_RNA) {
    const editor = provideEditorInstance();
    const isDnaSugar = sugarName === RNA_DNA_NON_MODIFIED_PART.SUGAR_DNA;
    const rnaBaseLibraryItem = getRnaPartLibraryItem(editor, rnaBaseName, KetMonomerClass.Base, isDnaSugar);
    const phosphateLibraryItem = getRnaPartLibraryItem(editor, RNA_DNA_NON_MODIFIED_PART.PHOSPHATE);
    const sugarLibraryItem = getRnaPartLibraryItem(editor, sugarName, KetMonomerClass.Sugar);
    if (!sugarLibraryItem || !rnaBaseLibraryItem || !phosphateLibraryItem) {
      return;
    }
    const topLeftItemPosition = position;
    const bottomItemPosition = position.add(Coordinates.canvasToModel(new Vec2(0, SnakeLayoutCellWidth + getMonomerSize().height)));
    const {
      command: modelChanges,
      monomers
    } = editor.drawingEntitiesManager.addRnaPreset({
      sugar: sugarLibraryItem,
      sugarPosition: topLeftItemPosition,
      rnaBase: rnaBaseLibraryItem,
      rnaBasePosition: bottomItemPosition,
      phosphate: phosphateLibraryItem,
      phosphatePosition: topLeftItemPosition.add(Coordinates.canvasToModel(new Vec2(SnakeLayoutCellWidth, 0)))
    });
    const sugar = monomers.find(monomer => monomer instanceof Sugar);
    return {
      modelChanges,
      node: Nucleotide.fromSugar(sugar, false)
    };
  }
  isMonomerTypeDifferentForChaining(monomerToChain) {
    return this.sugar.isMonomerTypeDifferentForChaining(monomerToChain);
  }
  get SubChainConstructor() {
    return this.sugar.SubChainConstructor;
  }
  get monomer() {
    return this.firstMonomerInNode;
  }
  get monomers() {
    return this.monomersCache;
  }
  get firstMonomerInNode() {
    return this.isFiveEndPhosphate ? this.phosphate : this.sugar;
  }
  get lastMonomerInNode() {
    return this.isFiveEndPhosphate ? this.sugar : this.phosphate;
  }
  get renderer() {
    return this.monomer.renderer;
  }
  get modified() {
    return this.rnaBase.isModification || this.sugar.isModification || this.phosphate.isModification;
  }
  get isFiveEndPhosphate() {
    return this.sugar.attachmentPointsToBonds.R1?.getAnotherEntity(this.sugar) === this.phosphate && this.phosphate.attachmentPointsToBonds.R2?.getAnotherEntity(this.phosphate) === this.sugar;
  }
}

export { Nucleotide };
//# sourceMappingURL=Nucleotide.modern.js.map
