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

var editorSingleton = require('../../../../editor/editorSingleton.js');
require('../../../../../domain/entities/atom.js');
require('../../../../../domain/constants/elements.js');
require('../../../../../domain/constants/element.types.js');
require('../../../../../domain/constants/generics.js');
require('../../../../../domain/constants/chains.js');
require('../../../../../domain/constants/monomers.js');
require('../../../../../domain/entities/bond.js');
require('../../../../../domain/entities/fragment.js');
require('../../../../../utilities/runAsyncAction.js');
require('../../../../../utilities/KetcherLogger.js');
var SettingsManager = require('../../../../../utilities/SettingsManager.js');
require('../../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../../utilities/clipboardUtils.js');
require('../../../../../domain/helpers/attachmentPointCalculations.js');
require('../../../../../domain/entities/sgroup.js');
require('../../../../../domain/entities/vec2.js');
require('../../../../../domain/entities/rxnArrow.js');
require('../../../../../domain/entities/simpleObject.js');
var _ = require('lodash');
require('../../../../../domain/entities/text.js');
require('../../../../../domain/entities/Axis.js');
require('../../../../formatters/types/ket.js');
var monomers = require('../../../../../domain/helpers/monomers.js');
require('../../../../../domain/entities/multitailArrow.js');
require('../../../../editor/tools/Zoom.js');
require('../../../../../domain/types/monomers.js');
require('../../../../../domain/types/entities.js');
var RNABase = require('../../../../../domain/entities/RNABase.js');
require('../../../../../domain/entities/AmbiguousMonomer.js');
require('../../../../../domain/entities/monomer-chains/types.js');
var Chain = require('../../../../../domain/entities/monomer-chains/Chain.js');
var EmptySequenceNode = require('../../../../../domain/entities/EmptySequenceNode.js');
var BackBoneSequenceNode = require('../../../../../domain/entities/BackBoneSequenceNode.js');
require('../../../../editor/tools/types.js');
require('../../../../../domain/entities/CoreAtom.js');
var SequenceViewModelChain = require('./SequenceViewModelChain.js');
var chains = require('../../../../../domain/helpers/chains.js');

class SequenceViewModel {
  chainsCollection;
  nodes = [];
  chains = [];
  monomerToTwoStrandedSnakeLayoutNode = new Map();
  chainToHasAntisense = new Map();
  constructor(chainsCollection) {
    this.chainsCollection = chainsCollection;
    this.fillNodes(chainsCollection);
    this.fillChains();
    this.postProcessNodes(chainsCollection);
    if (this.chains.length === 0) {
      this.addEmptyChain(0);
    }
  }
  addNode(senseNode, senseNodeIndex, chain) {
    const twoStrandedNode = {
      senseNode,
      senseNodeIndex,
      chain
    };
    this.nodes.push(twoStrandedNode);
    senseNode.monomers.forEach(monomer => {
      this.monomerToTwoStrandedSnakeLayoutNode.set(monomer, twoStrandedNode);
    });
  }
  fillSenseNodes(chainsCollection) {
    chainsCollection.chains.forEach(chain => {
      if (chain.isAntisense) {
        return;
      }
      chain.forEachNode(({
        node,
        nodeIndex
      }) => {
        this.addNode(node, nodeIndex, chain);
      });
    });
  }
  fillAntisenseNodes(chainsCollection) {
    const handledChainNodes = new Set();
    const monomerToChain = chainsCollection.monomerToChain;
    const editor = editorSingleton.provideEditorInstance();
    chainsCollection.chains.forEach(chain => {
      if (!chain.isAntisense) {
        return;
      }
      let nodesBeforeHydrogenConnectionToBase = [];
      let lastTwoStrandedNodeWithHydrogenBond;
      let lastSenseChain = this.nodes[this.nodes.length - 1].chain;
      let lastSenseNodeIndex = this.nodes.length - 1;
      chain.forEachNodeReversed(({
        node
      }) => {
        if (handledChainNodes.has(node)) {
          return;
        }
        const senseMonomersConnectedByHydrogenBond = node.monomers.reduce((foundMonomersInNode, monomer) => {
          return [...foundMonomersInNode, ...monomer.hydrogenBonds.reduce((foundMonomersConnectedHydrogenBonds, hydrogenBond) => {
            const monomerConnectedByHydrogenBond = hydrogenBond.getAnotherMonomer(monomer);
            return monomerConnectedByHydrogenBond && (monomers.isRnaBaseApplicableForAntisense(monomerConnectedByHydrogenBond) && monomers.isRnaBaseApplicableForAntisense(monomer) || editor.drawingEntitiesManager.antisenseMonomerToSenseChain.get(monomer)?.firstMonomer === monomerToChain.get(monomerConnectedByHydrogenBond)?.firstMonomer) ? [...foundMonomersConnectedHydrogenBonds, monomerConnectedByHydrogenBond] : foundMonomersConnectedHydrogenBonds;
          }, [])];
        }, []);
        const firstSenseMonomerConnectedByHydrogenBond = senseMonomersConnectedByHydrogenBond[0];
        const twoStrandedSnakeLayoutNode = firstSenseMonomerConnectedByHydrogenBond ? this.monomerToTwoStrandedSnakeLayoutNode.get(firstSenseMonomerConnectedByHydrogenBond) : undefined;
        let twoStrandedSnakeLayoutNodeIndex = twoStrandedSnakeLayoutNode ? this.nodes.indexOf(twoStrandedSnakeLayoutNode) : -1;
        const lastTwoStrandedNodeWithHydrogenBondIndex = lastTwoStrandedNodeWithHydrogenBond ? this.nodes.indexOf(lastTwoStrandedNodeWithHydrogenBond) : -1;
        if (firstSenseMonomerConnectedByHydrogenBond && (!_.isNumber(lastTwoStrandedNodeWithHydrogenBondIndex) || twoStrandedSnakeLayoutNodeIndex > lastTwoStrandedNodeWithHydrogenBondIndex)) {
          nodesBeforeHydrogenConnectionToBase.push(node);
          lastTwoStrandedNodeWithHydrogenBond = this.nodes[twoStrandedSnakeLayoutNodeIndex];
          for (let i = 0; i < nodesBeforeHydrogenConnectionToBase.length; i++) {
            twoStrandedSnakeLayoutNodeIndex = twoStrandedSnakeLayoutNode ? this.nodes.indexOf(twoStrandedSnakeLayoutNode) : -1;
            const currentTwoStrandedSnakeLayoutNodeIndex = twoStrandedSnakeLayoutNodeIndex - i;
            const currentTwoStrandedSnakeLayoutNode = this.nodes[currentTwoStrandedSnakeLayoutNodeIndex];
            const currentNodeBeforeHydrogenConnectionToBase = nodesBeforeHydrogenConnectionToBase[nodesBeforeHydrogenConnectionToBase.length - 1 - i];
            const firstMonomerInLastTwoStrandedNodeWithHydrogenBond = lastTwoStrandedNodeWithHydrogenBond?.senseNode?.monomers[0];
            const firstMonomerInCurrentTwoStrandedSnakeLayoutNode = currentTwoStrandedSnakeLayoutNode?.senseNode?.monomers[0];
            const isNodeInSameChain = firstMonomerInLastTwoStrandedNodeWithHydrogenBond && firstMonomerInCurrentTwoStrandedSnakeLayoutNode && monomerToChain.get(firstMonomerInLastTwoStrandedNodeWithHydrogenBond) === monomerToChain.get(firstMonomerInCurrentTwoStrandedSnakeLayoutNode);
            lastSenseNodeIndex = currentTwoStrandedSnakeLayoutNodeIndex > 0 ? currentTwoStrandedSnakeLayoutNodeIndex : lastTwoStrandedNodeWithHydrogenBondIndex;
            lastSenseChain = currentTwoStrandedSnakeLayoutNode?.chain || lastSenseChain;
            if (currentTwoStrandedSnakeLayoutNode && !currentTwoStrandedSnakeLayoutNode.antisenseNode && isNodeInSameChain) {
              currentTwoStrandedSnakeLayoutNode.antisenseNode = currentNodeBeforeHydrogenConnectionToBase;
              currentTwoStrandedSnakeLayoutNode.antisenseChain = chain;
            } else if (currentTwoStrandedSnakeLayoutNodeIndex < 0) {
              this.nodes.unshift({
                antisenseNode: currentNodeBeforeHydrogenConnectionToBase,
                antisenseChain: chain,
                senseNodeIndex: lastSenseNodeIndex,
                chain: lastTwoStrandedNodeWithHydrogenBond.chain
              });
            } else {
              this.nodes.splice(currentTwoStrandedSnakeLayoutNodeIndex + 1, 0, {
                antisenseNode: currentNodeBeforeHydrogenConnectionToBase,
                antisenseChain: chain,
                senseNodeIndex: lastSenseNodeIndex,
                chain: lastTwoStrandedNodeWithHydrogenBond.chain
              });
            }
          }
          nodesBeforeHydrogenConnectionToBase = [];
        } else {
          nodesBeforeHydrogenConnectionToBase.push(node);
        }
        handledChainNodes.add(node);
      });
      if (nodesBeforeHydrogenConnectionToBase.length && lastTwoStrandedNodeWithHydrogenBond) {
        for (let i = 0; i < nodesBeforeHydrogenConnectionToBase.length; i++) {
          const lastTwoStrandedNodeWithHydrogenBondIndex = lastTwoStrandedNodeWithHydrogenBond ? this.nodes.indexOf(lastTwoStrandedNodeWithHydrogenBond) : -1;
          const currentTwoStrandedSnakeLayoutNodeIndex = lastTwoStrandedNodeWithHydrogenBondIndex + 1 + i;
          const currentTwoStrandedSnakeLayoutNode = this.nodes[currentTwoStrandedSnakeLayoutNodeIndex];
          const currentAntisenseSnakeLayoutNode = nodesBeforeHydrogenConnectionToBase[i];
          const firstMonomerInLastTwoStrandedNodeWithHydrogenBond = lastTwoStrandedNodeWithHydrogenBond?.senseNode?.monomers[0];
          const firstMonomerInCurrentTwoStrandedSnakeLayoutNode = currentTwoStrandedSnakeLayoutNode?.senseNode?.monomers[0];
          const isNodeInSameChain = firstMonomerInLastTwoStrandedNodeWithHydrogenBond && firstMonomerInCurrentTwoStrandedSnakeLayoutNode && monomerToChain.get(firstMonomerInLastTwoStrandedNodeWithHydrogenBond) === monomerToChain.get(firstMonomerInCurrentTwoStrandedSnakeLayoutNode);
          const hasAnotherAntisenseConnection = currentTwoStrandedSnakeLayoutNode?.senseNode?.monomers.some(monomer => {
            return monomer instanceof RNABase.RNABase && monomer.hydrogenBonds.length !== 0;
          });
          if (currentTwoStrandedSnakeLayoutNode && isNodeInSameChain && !hasAnotherAntisenseConnection) {
            currentTwoStrandedSnakeLayoutNode.antisenseNode = currentAntisenseSnakeLayoutNode;
            currentTwoStrandedSnakeLayoutNode.antisenseChain = chain;
          } else if (currentTwoStrandedSnakeLayoutNode && (!isNodeInSameChain || hasAnotherAntisenseConnection)) {
            this.nodes.splice(currentTwoStrandedSnakeLayoutNodeIndex, 0, {
              antisenseNode: currentAntisenseSnakeLayoutNode,
              antisenseChain: chain,
              senseNodeIndex: lastSenseNodeIndex,
              chain: lastTwoStrandedNodeWithHydrogenBond.chain
            });
          } else {
            this.nodes.push({
              antisenseNode: currentAntisenseSnakeLayoutNode,
              antisenseChain: chain,
              senseNodeIndex: lastSenseNodeIndex,
              chain: lastTwoStrandedNodeWithHydrogenBond.chain
            });
          }
        }
        lastTwoStrandedNodeWithHydrogenBond = undefined;
      }
    });
  }
  postProcessNodes(chainsCollection) {
    const monomerToNode = chainsCollection.monomerToNode;
    let lastHandledSenseNode;
    let lastHandledAntisenseNode;
    let antisenseNodeIndex = 0;
    let lastHandledAntisenseChain;
    for (let i = this.nodes.length - 1; i >= 0; i--) {
      const node = this.nodes[i];
      const senseNode = node.senseNode;
      const antisenseNode = node.antisenseNode;
      if (!senseNode) {
        const previousConnectedSenseNode = lastHandledSenseNode ? chains.getPreviousConnectedNode(lastHandledSenseNode, monomerToNode) : undefined;
        if (!lastHandledSenseNode || !previousConnectedSenseNode) {
          node.senseNode = new EmptySequenceNode.EmptySequenceNode();
        } else {
          node.senseNode = new BackBoneSequenceNode.BackBoneSequenceNode(previousConnectedSenseNode, lastHandledSenseNode);
        }
      }
      if (!antisenseNode && this.chainToHasAntisense.get(node.chain)) {
        const nextConnectedAntisenseNode = lastHandledAntisenseNode ? chains.getNextConnectedNode(lastHandledAntisenseNode, monomerToNode) : undefined;
        if (!lastHandledAntisenseNode || !nextConnectedAntisenseNode) {
          node.antisenseNode = new EmptySequenceNode.EmptySequenceNode();
        } else {
          node.antisenseNode = new BackBoneSequenceNode.BackBoneSequenceNode(lastHandledAntisenseNode, nextConnectedAntisenseNode);
        }
      } else if (!lastHandledAntisenseChain || node.antisenseChain && node.antisenseChain !== lastHandledAntisenseChain) {
        antisenseNodeIndex = 0;
        node.antisenseNodeIndex = antisenseNodeIndex;
        antisenseNodeIndex++;
      } else {
        node.antisenseNodeIndex = antisenseNodeIndex;
        antisenseNodeIndex++;
      }
      const isRealSenseNode = senseNode && !(senseNode instanceof BackBoneSequenceNode.BackBoneSequenceNode) && !(senseNode instanceof EmptySequenceNode.EmptySequenceNode);
      lastHandledSenseNode = isRealSenseNode ? senseNode : lastHandledSenseNode;
      lastHandledAntisenseNode = antisenseNode || lastHandledAntisenseNode;
      lastHandledAntisenseChain = node.antisenseChain || lastHandledAntisenseChain;
    }
  }
  fillAdditionalSpacesInAntisense(chainsCollection) {
    const monomerToNode = chainsCollection.monomerToNode;
    let previousTwoStrandedNode;
    let previousHandledSenseNode;
    const nodesToInsert = [];
    this.nodes.forEach((node, nodeIndex) => {
      if (previousTwoStrandedNode?.antisenseNode && node.antisenseNode && previousTwoStrandedNode?.chain === node.chain && previousTwoStrandedNode?.antisenseChain !== node.antisenseChain) {
        const nextConnectedSenseNode = chains.getNextConnectedNode(previousHandledSenseNode, monomerToNode);
        if (nextConnectedSenseNode) {
          nodesToInsert.push({
            index: nodeIndex,
            node: {
              senseNode: new BackBoneSequenceNode.BackBoneSequenceNode(previousHandledSenseNode, nextConnectedSenseNode),
              senseNodeIndex: previousTwoStrandedNode.senseNodeIndex,
              antisenseNode: new EmptySequenceNode.EmptySequenceNode(),
              chain: node.chain
            }
          });
        }
      }
      previousTwoStrandedNode = node;
      previousHandledSenseNode = node.senseNode || previousHandledSenseNode;
    });
    for (let i = nodesToInsert.length - 1; i >= 0; i--) {
      this.nodes.splice(nodesToInsert[i].index, 0, nodesToInsert[i].node);
    }
  }
  fillNodes(chainsCollection) {
    this.fillSenseNodes(chainsCollection);
    this.fillAntisenseNodes(chainsCollection);
    this.fillAdditionalSpacesInAntisense(chainsCollection);
  }
  fillChains() {
    const lineLength = SettingsManager.SettingsManager.editorLineLength['sequence-layout-mode'];
    let currentIndexInSequenceModelChain = 0;
    let currentSequenceModelChain = new SequenceViewModelChain.SequenceViewModelChain();
    let currentSequenceModelRow = {
      sequenceViewModelItems: []
    };
    let previousSenseNodeChain;
    this.nodes.forEach(sequenceModelItem => {
      const currentSenseChain = sequenceModelItem.chain;
      if (previousSenseNodeChain !== currentSenseChain) {
        currentSequenceModelChain = new SequenceViewModelChain.SequenceViewModelChain();
        this.chains.push(currentSequenceModelChain);
        currentIndexInSequenceModelChain = 0;
      }
      if (currentIndexInSequenceModelChain % lineLength === 0) {
        currentSequenceModelRow = {
          sequenceViewModelItems: []
        };
        currentSequenceModelChain.addRow(currentSequenceModelRow);
      }
      currentSequenceModelRow.sequenceViewModelItems.push(sequenceModelItem);
      previousSenseNodeChain = currentSenseChain;
      currentIndexInSequenceModelChain++;
    });
    this.chains.forEach(sequenceViewModelChain => {
      const hasAntisense = sequenceViewModelChain.hasAntisense;
      if (hasAntisense) {
        this.chainToHasAntisense.set(sequenceViewModelChain.lastNode.chain, true);
      }
      const lastNode = sequenceViewModelChain.lastNode;
      const length = sequenceViewModelChain.length;
      let rowToAddEmptyNode = sequenceViewModelChain.lastRow;
      if (rowToAddEmptyNode.sequenceViewModelItems.length === lineLength) {
        rowToAddEmptyNode = {
          sequenceViewModelItems: []
        };
        sequenceViewModelChain.addRow(rowToAddEmptyNode);
      }
      rowToAddEmptyNode.sequenceViewModelItems.push({
        senseNode: new EmptySequenceNode.EmptySequenceNode(),
        antisenseNode: sequenceViewModelChain.hasAntisense ? new EmptySequenceNode.EmptySequenceNode() : undefined,
        senseNodeIndex: length,
        chain: lastNode?.chain
      });
    });
  }
  get firstTwoStrandedNode() {
    return this.chains[0]?.firstNode;
  }
  get lastTwoStrandedNode() {
    const lastChain = this.chains[this.chains.length - 1];
    return lastChain?.lastNode;
  }
  get length() {
    return this.chains.reduce((acc, chain) => acc + chain.length, 0);
  }
  get hasOnlyOneNewChain() {
    return this.length === 1 && this.chains[0].isNewSequenceChain;
  }
  addEmptyChain(emptyChainIndex) {
    const {
      emptyChain,
      emptySequenceNode
    } = Chain.Chain.createChainWithEmptyNode();
    const chainWithEmptyNode = new SequenceViewModelChain.SequenceViewModelChain();
    chainWithEmptyNode.addRow({
      sequenceViewModelItems: [{
        senseNode: emptySequenceNode,
        senseNodeIndex: 0,
        chain: emptyChain
      }]
    });
    this.chains.splice(emptyChainIndex, 0, chainWithEmptyNode);
    return chainWithEmptyNode;
  }
  forEachNode(callback) {
    let nodeIndexOverall = 0;
    this.chains.forEach((chain, chainIndex) => {
      chain.forEachNode((twoStrandedNode, nodeIndex) => {
        callback({
          twoStrandedNode,
          nodeIndex,
          nodeIndexOverall,
          chain,
          chainIndex
        });
        nodeIndexOverall++;
      });
    });
  }
  getNodeIndex(node) {
    let nodeIndex = -1;
    this.forEachNode(({
      twoStrandedNode,
      nodeIndexOverall
    }) => {
      if (twoStrandedNode === node) {
        nodeIndex = nodeIndexOverall;
      }
    });
    return nodeIndex;
  }
}

exports.SequenceViewModel = SequenceViewModel;
//# sourceMappingURL=SequenceViewModel.js.map
