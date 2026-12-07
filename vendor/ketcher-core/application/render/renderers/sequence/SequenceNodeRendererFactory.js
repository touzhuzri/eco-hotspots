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

var Chem = require('../../../../domain/entities/Chem.js');
var Peptide = require('../../../../domain/entities/Peptide.js');
var Phosphate = require('../../../../domain/entities/Phosphate.js');
var Nucleotide = require('../../../../domain/entities/Nucleotide.js');
var Nucleoside = require('../../../../domain/entities/Nucleoside.js');
var EmptySequenceNode = require('../../../../domain/entities/EmptySequenceNode.js');
var LinkerSequenceNode = require('../../../../domain/entities/LinkerSequenceNode.js');
var UnresolvedMonomer = require('../../../../domain/entities/UnresolvedMonomer.js');
var UnsplitNucleotide = require('../../../../domain/entities/UnsplitNucleotide.js');
var vec2 = require('../../../../domain/entities/vec2.js');
var PeptideSequenceItemRenderer = require('./PeptideSequenceItemRenderer.js');
var ChemSequenceItemRenderer = require('./ChemSequenceItemRenderer.js');
var PhosphateSequenceItemRenderer = require('./PhosphateSequenceItemRenderer.js');
var NucleotideSequenceItemRenderer = require('./NucleotideSequenceItemRenderer.js');
var EmptySequenceItemRenderer = require('./EmptySequenceItemRenderer.js');
var NucleosideSequenceItemRenderer = require('./NucleosideSequenceItemRenderer.js');
var UnresolvedMonomerSequenceItemRenderer = require('./UnresolvedMonomerSequenceItemRenderer.js');
var UnsplitNucleotideSequenceItemRenderer = require('./UnsplitNucleotideSequenceItemRenderer.js');
var AmbiguousMonomerSequenceNode = require('../../../../domain/entities/AmbiguousMonomerSequenceNode.js');
var AmbiguousSequenceItemRenderer = require('./AmbiguousSequenceItemRenderer.js');
var BackBoneSequenceItemRenderer = require('./BackBoneSequenceItemRenderer.js');
var BackBoneSequenceNode = require('../../../../domain/entities/BackBoneSequenceNode.js');

const DEFAULT_MONOMER_SIZE = {
  width: 0,
  height: 0
};
const DEFAULT_SCALED_MONOMER_POSITION = new vec2.Vec2(0, 0);
class SequenceNodeRendererFactory {
  static fromNode(node, firstMonomerInChainPosition, monomerIndexInChain, isLastMonomerInChain, chain, nodeIndexOverall, editingNodeIndexOverall, twoStrandedNode, renderer, previousRowsWithAntisense = 0) {
    const monomerSize = renderer?.monomerSize ?? DEFAULT_MONOMER_SIZE;
    const scaledMonomerPosition = renderer?.scaledMonomerPosition ?? DEFAULT_SCALED_MONOMER_POSITION;
    const createRenderer = (RendererClass, rendererNode) => new RendererClass(rendererNode, firstMonomerInChainPosition, monomerIndexInChain, isLastMonomerInChain, chain, nodeIndexOverall, editingNodeIndexOverall, monomerSize, scaledMonomerPosition, twoStrandedNode, previousRowsWithAntisense);
    if (node instanceof Nucleotide.Nucleotide) {
      return createRenderer(NucleotideSequenceItemRenderer.NucleotideSequenceItemRenderer, node);
    }
    if (node instanceof Nucleoside.Nucleoside) {
      return createRenderer(NucleosideSequenceItemRenderer.NucleosideSequenceItemRenderer, node);
    }
    if (node instanceof EmptySequenceNode.EmptySequenceNode) {
      return createRenderer(EmptySequenceItemRenderer.EmptySequenceItemRenderer, node);
    }
    if (node instanceof BackBoneSequenceNode.BackBoneSequenceNode) {
      return createRenderer(BackBoneSequenceItemRenderer.BackBoneSequenceItemRenderer, node);
    }
    if (node instanceof LinkerSequenceNode.LinkerSequenceNode) {
      return createRenderer(ChemSequenceItemRenderer.ChemSequenceItemRenderer, node);
    }
    if (node instanceof AmbiguousMonomerSequenceNode.AmbiguousMonomerSequenceNode) {
      return createRenderer(AmbiguousSequenceItemRenderer.AmbiguousSequenceItemRenderer, node);
    }
    if (node.monomer instanceof Phosphate.Phosphate) {
      return createRenderer(PhosphateSequenceItemRenderer.PhosphateSequenceItemRenderer, node);
    }
    if (node.monomer instanceof Peptide.Peptide) {
      return createRenderer(PeptideSequenceItemRenderer.PeptideSequenceItemRenderer, node);
    }
    if (node.monomer instanceof UnresolvedMonomer.UnresolvedMonomer) {
      return createRenderer(UnresolvedMonomerSequenceItemRenderer.UnresolvedMonomerSequenceItemRenderer, node);
    }
    if (node.monomer instanceof UnsplitNucleotide.UnsplitNucleotide) {
      return createRenderer(UnsplitNucleotideSequenceItemRenderer.UnsplitNucleotideSequenceItemRenderer, node);
    }
    if (node.monomer instanceof Chem.Chem) {
      return createRenderer(ChemSequenceItemRenderer.ChemSequenceItemRenderer, node);
    }
    return createRenderer(ChemSequenceItemRenderer.ChemSequenceItemRenderer, node);
  }
}

exports.SequenceNodeRendererFactory = SequenceNodeRendererFactory;
//# sourceMappingURL=SequenceNodeRendererFactory.js.map
