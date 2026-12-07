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

require('../../utilities/runAsyncAction.js');
require('../../utilities/KetcherLogger.js');
require('../../utilities/keynorm.js');
require('react-device-detect');
require('../../utilities/clipboardUtils.js');
var assert = require('../../utilities/assert.js');
var monomers = require('../helpers/monomers.js');
var vec2 = require('./vec2.js');
var coordinates = require('../../application/editor/shared/coordinates.js');
var editorSingleton = require('../../application/editor/editorSingleton.js');
var monomers$2 = require('../types/monomers.js');
require('../types/entities.js');
var Command = require('./Command.js');
var rna = require('../helpers/rna.js');
var monomers$1 = require('../constants/monomers.js');
require('../constants/elements.js');
require('../constants/element.types.js');
require('../constants/generics.js');
require('../constants/chains.js');
var layout = require('../constants/layout.js');
var monomerSizeState = require('../../application/render/renderers/monomerSizeState.js');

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
      assert.assert(monomers.isValidNucleoside(sugar), 'Created nucleoside is not valid. Please check nucleotide parts connections.');
      const isNucleotide = monomers.isValidNucleotide(sugar);
      assert.assert(!isNucleotide, 'Created nucleoside is nucleotide.');
    }
    return new Nucleoside(sugar, monomers.getRnaBaseFromSugar(sugar));
  }
  static createOnCanvas(rnaBaseName, position, sugarName = monomers$1.RNA_DNA_NON_MODIFIED_PART.SUGAR_RNA, isAntisense = false) {
    const editor = editorSingleton.provideEditorInstance();
    const isDnaSugar = sugarName === monomers$1.RNA_DNA_NON_MODIFIED_PART.SUGAR_DNA;
    const rnaBaseLibraryItem = rna.getRnaPartLibraryItem(editor, rnaBaseName, monomers$1.KetMonomerClass.Base, isDnaSugar);
    const sugarLibraryItem = rna.getRnaPartLibraryItem(editor, sugarName, monomers$1.KetMonomerClass.Sugar);
    if (!sugarLibraryItem || !rnaBaseLibraryItem) {
      return;
    }
    const topLeftItemPosition = position;
    const bottomItemPosition = position.add(coordinates.Coordinates.canvasToModel(new vec2.Vec2(0, layout.SnakeLayoutCellWidth + monomerSizeState.getMonomerSize().height)));
    const modelChanges = new Command.Command();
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
    modelChanges.merge(editor.drawingEntitiesManager.createPolymerBond(sugar, rnaBase, monomers$2.AttachmentPointName.R3, monomers$2.AttachmentPointName.R1));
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
    const isNotLastNode = !!monomers.getNextMonomerInChain(this.sugar);
    return this.rnaBase.isModification || this.sugar.isModification || isNotLastNode;
  }
}

exports.Nucleoside = Nucleoside;
//# sourceMappingURL=Nucleoside.js.map
