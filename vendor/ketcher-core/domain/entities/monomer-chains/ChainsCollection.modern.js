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
import { Chain } from './Chain.modern.js';
import { AmbiguousMonomer } from '../AmbiguousMonomer.modern.js';
import { Chem } from '../Chem.modern.js';
import { IsChainCycled } from './types.modern.js';
import { Peptide } from '../Peptide.modern.js';
import { Phosphate } from '../Phosphate.modern.js';
import { RNABase } from '../RNABase.modern.js';
import { Sugar } from '../Sugar.modern.js';
import { UnresolvedMonomer } from '../UnresolvedMonomer.modern.js';
import { UnsplitNucleotide } from '../UnsplitNucleotide.modern.js';
import { getPreviousMonomerInChain, isRnaBaseOrAmbiguousRnaBase, getRnaBaseFromSugar, isMonomerConnectedToR2RnaBase, isLinearChem, getNextMonomerInChain, isRnaBaseApplicableForAntisense } from '../../helpers/monomers.modern.js';
import { MonomerToAtomBond } from '../MonomerToAtomBond.modern.js';
import { isMonomerSgroupWithAttachmentPoints } from '../../../utilities/monomers.modern.js';

class ChainsCollection {
  chains = [];
  get monomerToChain() {
    const monomerToChain = new Map();
    this.chains.forEach(chain => {
      chain.forEachNode(({
        node
      }) => {
        node.monomers.forEach(monomer => {
          monomerToChain.set(monomer, chain);
        });
      });
    });
    return monomerToChain;
  }
  get monomerToNode() {
    const monomerToNode = new Map();
    this.forEachNode(({
      node
    }) => {
      node.monomers.forEach(monomer => {
        monomerToNode.set(monomer, node);
      });
    });
    return monomerToNode;
  }
  rearrange() {
    this.chains.sort((chain1, chain2) => {
      const X_COORDINATE_REDUCTION_FACTOR = 0.01;
      const chain1Weight = (chain1.firstNode?.monomer.position.x ?? 0) * X_COORDINATE_REDUCTION_FACTOR + (chain1.firstNode?.monomer.position.y ?? 0);
      const chain2Weight = (chain2.firstNode?.monomer.position.x ?? 0) * X_COORDINATE_REDUCTION_FACTOR + (chain2.firstNode?.monomer.position.y ?? 0);
      if (chain1Weight !== chain2Weight) {
        return chain1Weight - chain2Weight;
      }
      return (chain1.firstNode?.monomer.id ?? 0) - (chain2.firstNode?.monomer.id ?? 0);
    });
    const reorderedChains = new Set();
    const monomerToChain = this.monomerToChain;
    this.chains.forEach(chain => {
      reorderedChains.add(chain);
      chain.forEachNode(({
        node
      }) => {
        node.monomers.forEach(monomer => {
          const sideConnections = monomer.sideConnections;
          if (sideConnections.length) {
            sideConnections.forEach(sideConnection => {
              const anotherMonomer = sideConnection.getAnotherMonomer(monomer);
              const anotherChain = anotherMonomer && monomerToChain.get(anotherMonomer);
              if (anotherChain && !reorderedChains.has(anotherChain)) {
                reorderedChains.add(anotherChain);
              }
            });
          }
        });
      });
    });
    this.chains = [...reorderedChains.values()];
    this.reorderChainsPutSenseChainOrderInAccordanceAntisenseConnection();
  }
  add(chain) {
    this.chains.push(chain);
    return this;
  }
  static fromMonomers(monomers) {
    const chainsCollection = new ChainsCollection();
    const filteredMonomers = monomers.filter(monomer => !monomer.monomerItem.props.isMicromoleculeFragment || isMonomerSgroupWithAttachmentPoints(monomer));
    if (filteredMonomers.length === 0) {
      return chainsCollection;
    }
    const [firstMonomersInRegularChains, firstMonomersInCycledChains] = this.getFirstMonomersInChains(filteredMonomers);
    firstMonomersInRegularChains.forEach(monomer => {
      chainsCollection.add(new Chain(monomer));
    });
    firstMonomersInCycledChains.forEach(monomer => {
      chainsCollection.add(new Chain(monomer, !!IsChainCycled.CYCLED));
    });
    const firstMonomersInMiddleOfChains = this.getFirstMonomersInMiddleOfChains(filteredMonomers);
    if (firstMonomersInMiddleOfChains.length) {
      firstMonomersInMiddleOfChains.forEach(firstMonomerInMiddleOfChain => {
        chainsCollection.add(new Chain(firstMonomerInMiddleOfChain));
      });
    }
    return chainsCollection;
  }
  static getFirstMonomersInChains(monomers, MonomerTypes = [Peptide, Chem, Phosphate, Sugar, RNABase, UnresolvedMonomer, UnsplitNucleotide, AmbiguousMonomer]) {
    const monomersList = monomers.filter(monomer => MonomerTypes.some(MonomerType => monomer instanceof MonomerType));
    const firstMonomersInChains = [];
    const firstMonomersInRegularChains = this.getFirstMonomersInRegularChains(monomersList);
    const firstMonomersInCycledChains = this.getFirstMonomersInCycledChains(monomersList);
    firstMonomersInChains.push(firstMonomersInRegularChains, firstMonomersInCycledChains);
    return firstMonomersInChains;
  }
  static getFirstMonomersInMiddleOfChains(monomers) {
    const initialMonomersSet = new Set(monomers);
    const handledMonomers = new Set();
    const firstMonomersInMiddleOfChains = [];
    monomers.forEach(monomer => {
      if (handledMonomers.has(monomer)) {
        return;
      }
      handledMonomers.add(monomer);
      let previousMonomerInChain = getPreviousMonomerInChain(monomer);
      while (previousMonomerInChain && !handledMonomers.has(previousMonomerInChain) && !initialMonomersSet.has(previousMonomerInChain)) {
        const previousMonomer = getPreviousMonomerInChain(previousMonomerInChain);
        handledMonomers.add(previousMonomerInChain);
        if (!previousMonomer) {
          firstMonomersInMiddleOfChains.push(previousMonomerInChain);
        } else {
          previousMonomerInChain = previousMonomer;
        }
      }
    });
    return firstMonomersInMiddleOfChains;
  }
  get firstNode() {
    return this.chains[0]?.subChains[0]?.nodes[0];
  }
  static getFirstMonomersInRegularChains(monomersList) {
    const firstMonomersInRegularChains = monomersList.filter(monomer => {
      const R1PolymerBond = monomer.attachmentPointsToBonds.R1;
      if (R1PolymerBond instanceof MonomerToAtomBond) {
        return true;
      }
      const isFirstMonomerWithR2R1connection = !R1PolymerBond || R1PolymerBond.isSideChainConnection;
      const R1ConnectedMonomer = R1PolymerBond?.getAnotherMonomer(monomer);
      const isRnaBaseConnectedToSugar = isRnaBaseOrAmbiguousRnaBase(monomer) && R1ConnectedMonomer instanceof Sugar && getRnaBaseFromSugar(R1ConnectedMonomer) === monomer;
      const isStart = (isFirstMonomerWithR2R1connection || isMonomerConnectedToR2RnaBase(monomer)) && !isRnaBaseConnectedToSugar;
      if (isStart && !isMonomerConnectedToR2RnaBase(monomer)) {
        const previousMonomer = getPreviousMonomerInChain(monomer);
        if (previousMonomer && (isLinearChem(monomer) || isLinearChem(previousMonomer))) {
          return false;
        }
      }
      return isStart;
    });
    return firstMonomersInRegularChains;
  }
  static getFirstMonomersInCycledChains(monomersList) {
    const handledMonomers = new Set();
    const cyclicChains = [];
    monomersList.forEach(monomer => {
      if (handledMonomers.has(monomer)) {
        return;
      }
      const monomersInSameChain = new Set();
      monomersInSameChain.add(monomer);
      handledMonomers.add(monomer);
      let nextMonomerInChain = getNextMonomerInChain(monomer);
      while (nextMonomerInChain && !handledMonomers.has(nextMonomerInChain)) {
        monomersInSameChain.add(nextMonomerInChain);
        handledMonomers.add(nextMonomerInChain);
        nextMonomerInChain = getNextMonomerInChain(nextMonomerInChain);
      }
      if (monomer === nextMonomerInChain) {
        cyclicChains.push(Array.from(monomersInSameChain));
      }
    });
    const firstMonomersOfCycledChainsSet = cyclicChains.map(cyclicChain => this.getMonomerWithLowerCoordsFromMonomerList(cyclicChain));
    return firstMonomersOfCycledChainsSet;
  }
  static getMonomerWithLowerCoordsFromMonomerList(monomerList) {
    const monomerListShallowCopy = monomerList.slice();
    monomerListShallowCopy.sort((monomer1, monomer2) => {
      if (monomer2.position.x + monomer2.position.y > monomer1.position.x + monomer1.position.y) {
        return -1;
      } else {
        return 1;
      }
    });
    const monomerWithLowerCoords = monomerListShallowCopy[0];
    return monomerWithLowerCoords;
  }
  get lastNode() {
    return this.chains[0].lastSubChain.lastNode;
  }
  get length() {
    return this.chains.reduce((length, chain) => length + chain.length, 0);
  }
  forEachNode(forEachCallback) {
    let nodeIndexOverall = 0;
    this.chains.forEach((chain, chainIndex) => {
      chain.subChains.forEach((subChain, subChainIndex) => {
        subChain.nodes.forEach((node, nodeIndex) => {
          forEachCallback({
            chainIndex,
            subChainIndex,
            nodeIndex,
            nodeIndexOverall,
            node,
            subChain,
            chain
          });
          nodeIndexOverall++;
        });
      });
    });
  }
  getFirstComplimentaryMonomer(monomer) {
    const hydrogenBond = monomer.hydrogenBonds[0];
    if (hydrogenBond) {
      return {
        monomer,
        complimentaryMonomer: hydrogenBond.getAnotherMonomer(monomer)
      };
    }
    return undefined;
  }
  findCycledComplimentaryChains(chain, startChain, previousChain, visitedChains = new Set()) {
    if (visitedChains.has(chain)) {
      return [];
    }
    visitedChains.add(chain);
    const complimentaryChainsWithData = this.getComplimentaryChainsWithData(chain);
    if (complimentaryChainsWithData.length === 0) {
      return [];
    }
    const complimentaryChainGoesToStartChain = complimentaryChainsWithData.find(({
      complimentaryChain
    }) => complimentaryChain !== previousChain && complimentaryChain === startChain);
    if (complimentaryChainGoesToStartChain) {
      return [chain];
    } else {
      return complimentaryChainsWithData.reduce((acc, {
        complimentaryChain
      }) => {
        if (complimentaryChain === startChain || complimentaryChain === previousChain) {
          return acc;
        }
        return [...acc, ...this.findCycledComplimentaryChains(complimentaryChain, startChain, chain, visitedChains)];
      }, []);
    }
  }
  getComplimentaryChainIfNucleotide(node, monomerToChain, monomerToNode) {
    for (const monomerToCheck of node.monomers) {
      const {
        monomer,
        complimentaryMonomer
      } = this.getFirstComplimentaryMonomer(monomerToCheck) || {};
      const complimentaryNodeOrUndefined = complimentaryMonomer && monomerToNode.get(complimentaryMonomer);
      const complimentaryChainOrUndefined = complimentaryMonomer && monomerToChain.get(complimentaryMonomer);
      if (!complimentaryNodeOrUndefined || !complimentaryChainOrUndefined) {
        continue;
      }
      const isRnaMonomer = isRnaBaseApplicableForAntisense(monomer);
      const isRnaComplimentaryMonomer = isRnaBaseApplicableForAntisense(complimentaryMonomer);
      if (!isRnaMonomer || !isRnaComplimentaryMonomer) {
        continue;
      }
      return {
        complimentaryChain: complimentaryChainOrUndefined,
        complimentaryNode: complimentaryNodeOrUndefined
      };
    }
    return {
      complimentaryChain: undefined,
      complimentaryNode: undefined
    };
  }
  reorderChainsPutSenseChainOrderInAccordanceAntisenseConnection() {
    const handledChain = new Set();
    const monomerToChain = this.monomerToChain;
    const monomerToNode = this.monomerToNode;
    const reorderedSenseForSequentialAntisenseChains = new Array(this.chains.length);
    this.chains.forEach(chain => {
      if (!handledChain.has(chain)) {
        reorderedSenseForSequentialAntisenseChains[handledChain.size] = chain;
        handledChain.add(chain);
      }
      if (chain.isAntisense) {
        return;
      }
      chain.forEachNode(({
        node: sNode
      }) => {
        const {
          complimentaryChain: antisenseChain,
          complimentaryNode: antisenseNode
        } = this.getComplimentaryChainIfNucleotide(sNode, monomerToChain, monomerToNode) ?? {};
        if (!antisenseChain) {
          return;
        }
        let isFindCur = false;
        antisenseChain.forEachNode(({
          node: aNode
        }) => {
          if (aNode === antisenseNode) {
            isFindCur = true;
          }
          if (!isFindCur) {
            const {
              complimentaryChain: anotherSenseChain
            } = this.getComplimentaryChainIfNucleotide(aNode, monomerToChain, monomerToNode) ?? {};
            if (anotherSenseChain && !handledChain.has(anotherSenseChain)) {
              const curChainIdx = reorderedSenseForSequentialAntisenseChains.indexOf(chain);
              let last = anotherSenseChain;
              for (let i = curChainIdx; i < reorderedSenseForSequentialAntisenseChains.length; i++) {
                const tmp = reorderedSenseForSequentialAntisenseChains[i];
                reorderedSenseForSequentialAntisenseChains[i] = last;
                last = tmp;
              }
              handledChain.add(anotherSenseChain);
            }
          }
        });
      });
    });
    this.chains = [...reorderedSenseForSequentialAntisenseChains];
  }
  getAllChainsWithConnectionInBlock(c) {
    const chains = [{
      group: 0,
      chain: c
    }];
    const cycledComplimentaryChains = new Set(this.findCycledComplimentaryChains(c, c));
    const res = [{
      group: 0,
      chain: c
    }];
    const handledChains = new Set([c]);
    const monomerToChain = this.monomerToChain;
    const monomerToNode = this.monomerToNode;
    while (chains.length) {
      const {
        group,
        chain
      } = chains.pop();
      const chainNodes = chain.nodes;
      chain.forEachNode(({
        node,
        nodeIndex
      }) => {
        const {
          complimentaryChain,
          complimentaryNode
        } = this.getComplimentaryChainIfNucleotide(node, monomerToChain, monomerToNode) ?? {};
        if (!complimentaryChain || !complimentaryNode || handledChains.has(complimentaryChain) || cycledComplimentaryChains.has(complimentaryChain)) {
          return;
        }
        const complimentaryChainNodes = complimentaryChain.nodes;
        const firstComplimentaryNodeIndex = complimentaryChainNodes.indexOf(complimentaryNode);
        let hasIntersection = false;
        for (let i = firstComplimentaryNodeIndex; i < complimentaryChainNodes.length; i++) {
          const potentialNextComplimentaryNode = complimentaryChainNodes[i];
          const {
            complimentaryNode: nextComplimentaryNode,
            complimentaryChain: nextComplimentaryNodeChain
          } = this.getComplimentaryChainIfNucleotide(potentialNextComplimentaryNode, monomerToChain, monomerToNode) ?? {};
          if (nextComplimentaryNode && nextComplimentaryNodeChain === chain && chainNodes.indexOf(nextComplimentaryNode) > nodeIndex) {
            hasIntersection = true;
            break;
          }
        }
        handledChains.add(complimentaryChain);
        if (hasIntersection) {
          return;
        }
        const el = {
          chain: complimentaryChain,
          group: Number(!group)
        };
        chains.push(el);
        res.push(el);
      });
    }
    return res;
  }
  getComplimentaryChainsWithData(chain) {
    const complimentaryChainsWithData = [];
    const handledChains = new Set();
    const monomerToNode = this.monomerToNode;
    const monomerToChain = this.monomerToChain;
    chain.forEachNode(({
      node,
      nodeIndex
    }) => {
      node.monomers.forEach(monomer => {
        const {
          complimentaryMonomer
        } = this.getFirstComplimentaryMonomer(monomer) || {};
        const complimentaryNode = complimentaryMonomer && monomerToNode.get(complimentaryMonomer);
        const complimentaryChain = complimentaryMonomer && monomerToChain.get(complimentaryMonomer);
        if (!complimentaryNode || !complimentaryChain || handledChains.has(complimentaryChain)) {
          return;
        }
        handledChains.add(complimentaryChain);
        complimentaryChainsWithData.push({
          complimentaryChain,
          chain,
          firstConnectedNode: node,
          firstConnectedComplimentaryNode: complimentaryNode,
          chainIdxConnection: nodeIndex
        });
      });
    });
    return complimentaryChainsWithData;
  }
}

export { ChainsCollection };
//# sourceMappingURL=ChainsCollection.modern.js.map
