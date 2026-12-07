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

var editorSingleton = require('../../application/editor/editorSingleton.js');
var Sugar = require('./Sugar.js');
require('../../utilities/runAsyncAction.js');
require('../../utilities/KetcherLogger.js');
require('../../utilities/keynorm.js');
require('react-device-detect');
require('../../utilities/clipboardUtils.js');
var assert = require('../../utilities/assert.js');
var monomers = require('../helpers/monomers.js');
var coordinates = require('../../application/editor/shared/coordinates.js');
var vec2 = require('./vec2.js');
var rna = require('../helpers/rna.js');
var monomers$1 = require('../constants/monomers.js');
require('../constants/elements.js');
require('../constants/element.types.js');
require('../constants/generics.js');
require('../constants/chains.js');
var layout = require('../constants/layout.js');
var monomerSizeState = require('../../application/render/renderers/monomerSizeState.js');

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
      assert.assert(monomers.isValidNucleotide(sugar), 'Nucleotide is not valid. Please check nucleotide parts connections.');
      const isNucleoside = monomers.isValidNucleoside(sugar);
      assert.assert(!isNucleoside, 'Nucleotide is nucleoside because it is a last sugar+base of rna chain');
    }
    return new Nucleotide(sugar, monomers.getRnaBaseFromSugar(sugar), monomers.getPhosphateFromSugar(sugar));
  }
  static createOnCanvas(rnaBaseName, position, sugarName = monomers$1.RNA_DNA_NON_MODIFIED_PART.SUGAR_RNA) {
    const editor = editorSingleton.provideEditorInstance();
    const isDnaSugar = sugarName === monomers$1.RNA_DNA_NON_MODIFIED_PART.SUGAR_DNA;
    const rnaBaseLibraryItem = rna.getRnaPartLibraryItem(editor, rnaBaseName, monomers$1.KetMonomerClass.Base, isDnaSugar);
    const phosphateLibraryItem = rna.getRnaPartLibraryItem(editor, monomers$1.RNA_DNA_NON_MODIFIED_PART.PHOSPHATE);
    const sugarLibraryItem = rna.getRnaPartLibraryItem(editor, sugarName, monomers$1.KetMonomerClass.Sugar);
    if (!sugarLibraryItem || !rnaBaseLibraryItem || !phosphateLibraryItem) {
      return;
    }
    const topLeftItemPosition = position;
    const bottomItemPosition = position.add(coordinates.Coordinates.canvasToModel(new vec2.Vec2(0, layout.SnakeLayoutCellWidth + monomerSizeState.getMonomerSize().height)));
    const {
      command: modelChanges,
      monomers
    } = editor.drawingEntitiesManager.addRnaPreset({
      sugar: sugarLibraryItem,
      sugarPosition: topLeftItemPosition,
      rnaBase: rnaBaseLibraryItem,
      rnaBasePosition: bottomItemPosition,
      phosphate: phosphateLibraryItem,
      phosphatePosition: topLeftItemPosition.add(coordinates.Coordinates.canvasToModel(new vec2.Vec2(layout.SnakeLayoutCellWidth, 0)))
    });
    const sugar = monomers.find(monomer => monomer instanceof Sugar.Sugar);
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

exports.Nucleotide = Nucleotide;
//# sourceMappingURL=Nucleotide.js.map
