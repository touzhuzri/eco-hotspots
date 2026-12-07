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

var Peptide = require('../Peptide.js');
var Phosphate = require('../Phosphate.js');
var Sugar = require('../Sugar.js');
var UnresolvedMonomer = require('../UnresolvedMonomer.js');
var UnsplitNucleotide = require('../UnsplitNucleotide.js');
var Nucleoside = require('../Nucleoside.js');
var Nucleotide = require('../Nucleotide.js');
var MonomerSequenceNode = require('../MonomerSequenceNode.js');
var EmptySequenceNode = require('../EmptySequenceNode.js');
var LinkerSequenceNode = require('../LinkerSequenceNode.js');
var AmbiguousMonomer = require('../AmbiguousMonomer.js');
var monomers = require('../../helpers/monomers.js');
var EmptySubChain = require('./EmptySubChain.js');
var AmbiguousMonomerSequenceNode = require('../AmbiguousMonomerSequenceNode.js');
var monomers$1 = require('../../constants/monomers.js');

let id = 0;
class Chain {
  subChains = [];
  firstMonomer;
  isCyclic = false;
  id;
  nodesChanged = true;
  nodesCache = [];
  monomersCache = [];
  bondsCache = [];
  constructor(firstMonomer, isCyclic) {
    this.id = id++;
    if (firstMonomer) {
      this.firstMonomer = firstMonomer;
      this.fillSubChains(firstMonomer);
    }
    if (isCyclic) {
      this.isCyclic = isCyclic;
    }
  }
  recalculateNodes() {
    if (this.nodesChanged || this.subChains.some(subChain => subChain.modified)) {
      this.nodesCache = this.subChains.flatMap(subChain => subChain.nodes);
      this.monomersCache = this.nodesCache.flatMap(node => node.monomers);
      this.bondsCache = this.subChains.flatMap(subChain => subChain.bonds);
      this.nodesChanged = false;
      this.subChains.forEach(subChain => {
        subChain.modified = false;
      });
    }
  }
  createSubChainIfNeed(monomer) {
    const needCreateNewSubchain = !this.lastNode?.monomer || monomer.isMonomerTypeDifferentForChaining(this.lastNode.monomer);
    if (needCreateNewSubchain) {
      this.subChains.push(new monomer.SubChainConstructor());
    }
  }
  tryAddAsNucleosideOrNucleotide(sugar) {
    if (monomers.isValidNucleoside(sugar, this.firstMonomer)) {
      this.lastSubChain.add(Nucleoside.Nucleoside.fromSugar(sugar, false));
      return true;
    }
    if (monomers.isValidNucleotide(sugar, this.firstMonomer)) {
      this.lastSubChain.add(Nucleotide.Nucleotide.fromSugar(sugar, false));
      return true;
    }
    return false;
  }
  addAmbiguousMonomer(monomer) {
    if (monomer.monomerClass === monomers$1.KetMonomerClass.Sugar) {
      if (this.tryAddAsNucleosideOrNucleotide(monomer)) {
        return;
      }
    }
    if (LinkerSequenceNode.LinkerSequenceNode.isPartOfLinker(monomer)) {
      this.lastSubChain.add(new LinkerSequenceNode.LinkerSequenceNode(monomer));
    } else {
      this.lastSubChain.add(new AmbiguousMonomerSequenceNode.AmbiguousMonomerSequenceNode(monomer));
    }
  }
  add(monomer) {
    this.nodesChanged = true;
    this.createSubChainIfNeed(monomer);
    if (monomer instanceof Peptide.Peptide || monomer instanceof UnsplitNucleotide.UnsplitNucleotide || monomer instanceof UnresolvedMonomer.UnresolvedMonomer) {
      this.lastSubChain.add(new MonomerSequenceNode.MonomerSequenceNode(monomer));
      return;
    }
    if (monomer instanceof AmbiguousMonomer.AmbiguousMonomer) {
      this.addAmbiguousMonomer(monomer);
      return;
    }
    if (monomer instanceof Sugar.Sugar) {
      if (this.tryAddAsNucleosideOrNucleotide(monomer)) {
        return;
      }
    }
    const nextMonomer = monomers.getNextMonomerInChain(monomer);
    const isNextMonomerNucleosideOrNucleotideOrPeptide = () => {
      const isNucleosideOrNucleotide = nextMonomer instanceof Sugar.Sugar && (monomers.isValidNucleotide(nextMonomer) || monomers.isValidNucleoside(nextMonomer));
      return isNucleosideOrNucleotide || nextMonomer instanceof Peptide.Peptide;
    };
    if (monomer instanceof Phosphate.Phosphate && (!this.lastNode || this.lastNode instanceof Nucleoside.Nucleoside || this.lastNode.lastMonomerInNode instanceof UnsplitNucleotide.UnsplitNucleotide) && (!nextMonomer || isNextMonomerNucleosideOrNucleotideOrPeptide())) {
      this.lastSubChain.add(new MonomerSequenceNode.MonomerSequenceNode(monomer));
      return;
    }
    this.lastSubChain.add(new LinkerSequenceNode.LinkerSequenceNode(monomer, this.firstMonomer));
  }
  addNode(node) {
    this.createSubChainIfNeed(node.monomer);
    this.lastSubChain.add(node);
    this.nodesChanged = true;
    return this;
  }
  fillSubChains(monomer) {
    if (!monomer) return;
    this.add(monomer);
    this.fillSubChains(monomers.getNextMonomerInChain(this.lastNode?.lastMonomerInNode, this.firstMonomer));
  }
  get lastSubChain() {
    return this.subChains[this.subChains.length - 1];
  }
  get nodes() {
    this.recalculateNodes();
    return this.nodesCache;
  }
  get lastNode() {
    return this.lastSubChain?.lastNode;
  }
  get lastNonEmptyNode() {
    if (this.lastNode instanceof EmptySequenceNode.EmptySequenceNode) {
      const nodes = this.nodes;
      return nodes[nodes.length - 2];
    } else {
      return this.lastNode;
    }
  }
  get firstSubChain() {
    return this.subChains[0];
  }
  get firstNode() {
    return this.firstSubChain?.firstNode;
  }
  get length() {
    let length = 0;
    this.subChains.forEach(subChain => {
      length += subChain.length;
    });
    return length;
  }
  get isEmpty() {
    return this.subChains.length === 1 && this.subChains[0].nodes.length === 1 && this.subChains[0].nodes[0] instanceof EmptySequenceNode.EmptySequenceNode;
  }
  get isAntisense() {
    return this.nodes.some(node => node.monomer.monomerItem.isAntisense);
  }
  forEachNode(callback) {
    let nodeIndex = 0;
    this.subChains.forEach(subChain => {
      subChain.nodes.forEach(node => {
        callback({
          node,
          subChain,
          nodeIndex
        });
        nodeIndex++;
      });
    });
  }
  forEachNodeReversed(callback) {
    let nodeIndex = this.length - 1;
    for (let i = this.subChains.length - 1; i >= 0; i--) {
      for (let j = this.subChains[i].nodes.length - 1; j >= 0; j--) {
        callback({
          node: this.subChains[i].nodes[j],
          subChain: this.subChains[i],
          nodeIndex
        });
        nodeIndex--;
      }
    }
  }
  static createChainWithEmptyNode() {
    const emptyChain = new Chain();
    const emptySequenceNode = new EmptySequenceNode.EmptySequenceNode();
    const emptySubChain = new EmptySubChain.EmptySubChain();
    emptySubChain.add(emptySequenceNode);
    emptyChain.subChains.push(emptySubChain);
    return {
      emptyChain,
      emptySubChain,
      emptySequenceNode
    };
  }
  get isNewSequenceChain() {
    return this.length === 1 && this.firstNode instanceof EmptySequenceNode.EmptySequenceNode;
  }
  get monomers() {
    this.recalculateNodes();
    return this.monomersCache;
  }
  get bonds() {
    this.recalculateNodes();
    return this.bondsCache;
  }
}

exports.Chain = Chain;
//# sourceMappingURL=Chain.js.map
