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
import { Peptide } from '../Peptide.modern.js';
import { Phosphate } from '../Phosphate.modern.js';
import { Sugar } from '../Sugar.modern.js';
import { UnresolvedMonomer } from '../UnresolvedMonomer.modern.js';
import { UnsplitNucleotide } from '../UnsplitNucleotide.modern.js';
import { Nucleoside } from '../Nucleoside.modern.js';
import { Nucleotide } from '../Nucleotide.modern.js';
import { MonomerSequenceNode } from '../MonomerSequenceNode.modern.js';
import { EmptySequenceNode } from '../EmptySequenceNode.modern.js';
import { LinkerSequenceNode } from '../LinkerSequenceNode.modern.js';
import { AmbiguousMonomer } from '../AmbiguousMonomer.modern.js';
import { isValidNucleoside, isValidNucleotide, getNextMonomerInChain } from '../../helpers/monomers.modern.js';
import { EmptySubChain } from './EmptySubChain.modern.js';
import { AmbiguousMonomerSequenceNode } from '../AmbiguousMonomerSequenceNode.modern.js';
import { KetMonomerClass } from '../../constants/monomers.modern.js';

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
    if (isValidNucleoside(sugar, this.firstMonomer)) {
      this.lastSubChain.add(Nucleoside.fromSugar(sugar, false));
      return true;
    }
    if (isValidNucleotide(sugar, this.firstMonomer)) {
      this.lastSubChain.add(Nucleotide.fromSugar(sugar, false));
      return true;
    }
    return false;
  }
  addAmbiguousMonomer(monomer) {
    if (monomer.monomerClass === KetMonomerClass.Sugar) {
      if (this.tryAddAsNucleosideOrNucleotide(monomer)) {
        return;
      }
    }
    if (LinkerSequenceNode.isPartOfLinker(monomer)) {
      this.lastSubChain.add(new LinkerSequenceNode(monomer));
    } else {
      this.lastSubChain.add(new AmbiguousMonomerSequenceNode(monomer));
    }
  }
  add(monomer) {
    this.nodesChanged = true;
    this.createSubChainIfNeed(monomer);
    if (monomer instanceof Peptide || monomer instanceof UnsplitNucleotide || monomer instanceof UnresolvedMonomer) {
      this.lastSubChain.add(new MonomerSequenceNode(monomer));
      return;
    }
    if (monomer instanceof AmbiguousMonomer) {
      this.addAmbiguousMonomer(monomer);
      return;
    }
    if (monomer instanceof Sugar) {
      if (this.tryAddAsNucleosideOrNucleotide(monomer)) {
        return;
      }
    }
    const nextMonomer = getNextMonomerInChain(monomer);
    const isNextMonomerNucleosideOrNucleotideOrPeptide = () => {
      const isNucleosideOrNucleotide = nextMonomer instanceof Sugar && (isValidNucleotide(nextMonomer) || isValidNucleoside(nextMonomer));
      return isNucleosideOrNucleotide || nextMonomer instanceof Peptide;
    };
    if (monomer instanceof Phosphate && (!this.lastNode || this.lastNode instanceof Nucleoside || this.lastNode.lastMonomerInNode instanceof UnsplitNucleotide) && (!nextMonomer || isNextMonomerNucleosideOrNucleotideOrPeptide())) {
      this.lastSubChain.add(new MonomerSequenceNode(monomer));
      return;
    }
    this.lastSubChain.add(new LinkerSequenceNode(monomer, this.firstMonomer));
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
    this.fillSubChains(getNextMonomerInChain(this.lastNode?.lastMonomerInNode, this.firstMonomer));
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
    if (this.lastNode instanceof EmptySequenceNode) {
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
    return this.subChains.length === 1 && this.subChains[0].nodes.length === 1 && this.subChains[0].nodes[0] instanceof EmptySequenceNode;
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
    const emptySequenceNode = new EmptySequenceNode();
    const emptySubChain = new EmptySubChain();
    emptySubChain.add(emptySequenceNode);
    emptyChain.subChains.push(emptySubChain);
    return {
      emptyChain,
      emptySubChain,
      emptySequenceNode
    };
  }
  get isNewSequenceChain() {
    return this.length === 1 && this.firstNode instanceof EmptySequenceNode;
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

export { Chain };
//# sourceMappingURL=Chain.modern.js.map
