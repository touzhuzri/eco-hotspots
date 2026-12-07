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

var editorSingleton = require('../../../application/editor/editorSingleton.js');
require('../atom.js');
require('../../constants/elements.js');
require('../../constants/element.types.js');
require('../../constants/generics.js');
require('../../constants/chains.js');
require('../../constants/monomers.js');
var layout = require('../../constants/layout.js');
require('../bond.js');
require('../fragment.js');
require('../../../utilities/runAsyncAction.js');
require('../../../utilities/KetcherLogger.js');
var SettingsManager = require('../../../utilities/SettingsManager.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
require('../../helpers/attachmentPointCalculations.js');
require('../sgroup.js');
require('../vec2.js');
require('../rxnArrow.js');
require('../simpleObject.js');
var _ = require('lodash');
require('../text.js');
require('../Axis.js');
require('../../../application/formatters/types/ket.js');
var monomers = require('../../helpers/monomers.js');
require('../multitailArrow.js');
var editorSettings = require('../../../application/editor/editorSettings.js');
require('../../../application/editor/tools/Zoom.js');
require('../../types/monomers.js');
require('../../types/entities.js');
var RNABase = require('../RNABase.js');
var Nucleoside = require('../Nucleoside.js');
var Nucleotide = require('../Nucleotide.js');
require('../monomer-chains/types.js');
var LinkerSequenceNode = require('../LinkerSequenceNode.js');
require('../AmbiguousMonomer.js');
require('../../../application/editor/tools/types.js');
var CoreAtom = require('../CoreAtom.js');
var SingleMonomerSnakeLayoutNode = require('./SingleMonomerSnakeLayoutNode.js');
var SugarWithBaseSnakeLayoutNode = require('./SugarWithBaseSnakeLayoutNode.js');
var structureBbox = require('../structureBbox.js');
var types = require('./types.js');
var SnakeLayoutModelChain = require('./SnakeLayoutModelChain.js');
var EmptySnakeLayoutNode = require('./EmptySnakeLayoutNode.js');
var MoleculeSnakeLayoutNode = require('./MoleculeSnakeLayoutNode.js');

class SnakeLayoutModel {
  nodes = [];
  chains = [];
  monomerToTwoStrandedSnakeLayoutNode = new Map();
  constructor(chainsCollection, drawingEntitiesManager, needFillMolecules = true) {
    this.fillNodes(chainsCollection);
    this.fillChains();
    if (needFillMolecules) {
      this.fillMolecules(drawingEntitiesManager);
    }
  }
  addNode(snakeLayoutNode, chain) {
    const twoStrandedSnakeLayoutNode = {
      senseNode: snakeLayoutNode,
      chain
    };
    this.nodes.push(twoStrandedSnakeLayoutNode);
    snakeLayoutNode.monomers.forEach(monomer => {
      this.monomerToTwoStrandedSnakeLayoutNode.set(monomer, twoStrandedSnakeLayoutNode);
    });
  }
  getSnakeLayoutNodesFromChainNode(node, isAntisense = false) {
    const nodes = [];
    if (node instanceof Nucleotide.Nucleotide) {
      if (isAntisense) {
        nodes.push(new SingleMonomerSnakeLayoutNode.SingleMonomerSnakeLayoutNode(node.phosphate));
        nodes.push(new SugarWithBaseSnakeLayoutNode.SugarWithBaseSnakeLayoutNode(node.sugar, node.rnaBase));
      } else {
        nodes.push(new SugarWithBaseSnakeLayoutNode.SugarWithBaseSnakeLayoutNode(node.sugar, node.rnaBase));
        nodes.push(new SingleMonomerSnakeLayoutNode.SingleMonomerSnakeLayoutNode(node.phosphate));
      }
    } else if (node instanceof Nucleoside.Nucleoside) {
      nodes.push(new SugarWithBaseSnakeLayoutNode.SugarWithBaseSnakeLayoutNode(node.sugar, node.rnaBase));
    } else if (node instanceof LinkerSequenceNode.LinkerSequenceNode) {
      if (isAntisense) {
        node.monomers.reverse().forEach(monomer => {
          nodes.push(new SingleMonomerSnakeLayoutNode.SingleMonomerSnakeLayoutNode(monomer));
        });
      } else {
        node.monomers.forEach(monomer => {
          nodes.push(new SingleMonomerSnakeLayoutNode.SingleMonomerSnakeLayoutNode(monomer));
        });
      }
    } else {
      nodes.push(new SingleMonomerSnakeLayoutNode.SingleMonomerSnakeLayoutNode(node.monomer));
    }
    return nodes;
  }
  fillSenseNodes(chainsCollection) {
    chainsCollection.chains.forEach(chain => {
      if (chain.isAntisense) {
        return;
      }
      chain.forEachNode(({
        node
      }) => {
        const snakeLayoutNodes = this.getSnakeLayoutNodesFromChainNode(node);
        snakeLayoutNodes.forEach(snakeLayoutNode => {
          this.addNode(snakeLayoutNode, chain);
        });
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
      chain.forEachNodeReversed(({
        node
      }) => {
        if (handledChainNodes.has(node)) {
          return;
        }
        const snakeLayoutNodes = this.getSnakeLayoutNodesFromChainNode(node, true);
        snakeLayoutNodes.forEach(snakeLayoutNode => {
          const senseMonomersConnectedByHydrogenBond = snakeLayoutNode.monomers.reduce((foundMonomersInNode, monomer) => {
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
            nodesBeforeHydrogenConnectionToBase.push(snakeLayoutNode);
            lastTwoStrandedNodeWithHydrogenBond = this.nodes[twoStrandedSnakeLayoutNodeIndex];
            for (let i = 0; i < nodesBeforeHydrogenConnectionToBase.length; i++) {
              twoStrandedSnakeLayoutNodeIndex = twoStrandedSnakeLayoutNode ? this.nodes.indexOf(twoStrandedSnakeLayoutNode) : -1;
              const currentTwoStrandedSnakeLayoutNodeIndex = twoStrandedSnakeLayoutNodeIndex - i;
              const currentTwoStrandedSnakeLayoutNode = this.nodes[currentTwoStrandedSnakeLayoutNodeIndex];
              const currentNodeBeforeHydrogenConnectionToBase = nodesBeforeHydrogenConnectionToBase[nodesBeforeHydrogenConnectionToBase.length - 1 - i];
              const firstMonomerInLastTwoStrandedNodeWithHydrogenBond = lastTwoStrandedNodeWithHydrogenBond?.senseNode?.monomers[0];
              const firstMonomerInCurrentTwoStrandedSnakeLayoutNode = currentTwoStrandedSnakeLayoutNode?.senseNode?.monomers[0];
              const isNodeInSameChain = firstMonomerInLastTwoStrandedNodeWithHydrogenBond && firstMonomerInCurrentTwoStrandedSnakeLayoutNode && monomerToChain.get(firstMonomerInLastTwoStrandedNodeWithHydrogenBond) === monomerToChain.get(firstMonomerInCurrentTwoStrandedSnakeLayoutNode);
              if (currentTwoStrandedSnakeLayoutNode && !currentTwoStrandedSnakeLayoutNode.antisenseNode && isNodeInSameChain) {
                currentTwoStrandedSnakeLayoutNode.antisenseNode = currentNodeBeforeHydrogenConnectionToBase;
              } else if (currentTwoStrandedSnakeLayoutNodeIndex < 0) {
                this.nodes.unshift({
                  antisenseNode: currentNodeBeforeHydrogenConnectionToBase,
                  chain: lastTwoStrandedNodeWithHydrogenBond.chain
                });
              } else {
                this.nodes.splice(currentTwoStrandedSnakeLayoutNodeIndex + 1, 0, {
                  antisenseNode: currentNodeBeforeHydrogenConnectionToBase,
                  chain: lastTwoStrandedNodeWithHydrogenBond.chain
                });
              }
            }
            nodesBeforeHydrogenConnectionToBase = [];
          } else {
            nodesBeforeHydrogenConnectionToBase.push(snakeLayoutNode);
          }
        });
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
          } else if (currentTwoStrandedSnakeLayoutNode && (!isNodeInSameChain || hasAnotherAntisenseConnection)) {
            this.nodes.splice(currentTwoStrandedSnakeLayoutNodeIndex, 0, {
              antisenseNode: currentAntisenseSnakeLayoutNode,
              chain: lastTwoStrandedNodeWithHydrogenBond.chain
            });
          } else {
            this.nodes.push({
              antisenseNode: currentAntisenseSnakeLayoutNode,
              chain: lastTwoStrandedNodeWithHydrogenBond.chain
            });
          }
        }
        lastTwoStrandedNodeWithHydrogenBond = undefined;
      }
    });
  }
  fillNodes(chainsCollection) {
    this.fillSenseNodes(chainsCollection);
    this.fillAntisenseNodes(chainsCollection);
  }
  forEachNode(callback) {
    this.nodes.forEach(callback);
  }
  forEachChain(callback) {
    this.chains.forEach(callback);
  }
  fillChains() {
    const lineLength = SettingsManager.SettingsManager.editorLineLength['snake-layout-mode'];
    let currentIndexInSequenceModelChain = 0;
    let currentSequenceModelChain = new SnakeLayoutModelChain.SnakeLayoutModelChain();
    let currentSequenceModelRow = {
      snakeLayoutModelItems: []
    };
    let previousSenseNodeChain;
    this.nodes.forEach(sequenceModelItem => {
      const currentSenseChain = sequenceModelItem.chain;
      if (previousSenseNodeChain !== currentSenseChain) {
        currentSequenceModelChain = new SnakeLayoutModelChain.SnakeLayoutModelChain();
        this.chains.push(currentSequenceModelChain);
        currentIndexInSequenceModelChain = 0;
      }
      if (currentIndexInSequenceModelChain % lineLength === 0) {
        currentSequenceModelRow = {
          snakeLayoutModelItems: []
        };
        currentSequenceModelChain.addRow(currentSequenceModelRow);
      }
      currentSequenceModelRow.snakeLayoutModelItems.push(sequenceModelItem);
      previousSenseNodeChain = currentSenseChain;
      currentIndexInSequenceModelChain++;
    });
  }
  fillMolecules(drawingEntitiesManager) {
    const lineLength = SettingsManager.SettingsManager.editorLineLength['snake-layout-mode'];
    const handledMonomerConnectedToMolecules = new Set();
    const handledMolecules = [];
    this.chains.forEach((chain, chainIndex) => {
      const newChain = new SnakeLayoutModelChain.SnakeLayoutModelChain();
      chain.forEachRow((row, rowIndex) => {
        newChain.addRow(row);
        const nodeIndexToMolecules = new Map();
        const isLastRowOfLastChain = chainIndex === this.chains.length - 1 && rowIndex === chain.rowsLength - 1;
        row.snakeLayoutModelItems.forEach((node, nodeIndex) => {
          if (!types.isTwoStrandedSnakeLayoutNode(node)) {
            return;
          }
          const monomers = [...(node.senseNode?.monomers ?? []), ...(node.antisenseNode?.monomers ?? [])];
          monomers.forEach(monomer => {
            monomer.monomerToAtomBonds.forEach(monomerToAtomBond => {
              const molecule = drawingEntitiesManager.getConnectedMolecule(monomerToAtomBond.atom, [CoreAtom.Atom]);
              if (!handledMonomerConnectedToMolecules.has(monomerToAtomBond.atom.monomer)) {
                handledMonomerConnectedToMolecules.add(monomerToAtomBond.atom.monomer);
              }
              if (!nodeIndexToMolecules.has(nodeIndex)) {
                nodeIndexToMolecules.set(nodeIndex, []);
              }
              const isHandledMolecule = molecule.find(atom => handledMolecules.find(atomConnectedToMonomer => atomConnectedToMonomer.id === atom.id));
              if (!isHandledMolecule) {
                handledMolecules.push(molecule[0]);
                nodeIndexToMolecules.get(nodeIndex)?.push(molecule);
              }
            });
          });
        });
        if (isLastRowOfLastChain) {
          drawingEntitiesManager.atoms.forEach(atom => {
            if (handledMonomerConnectedToMolecules.has(atom.monomer)) {
              return;
            }
            const molecule = drawingEntitiesManager.getConnectedMolecule(atom, [CoreAtom.Atom]);
            handledMonomerConnectedToMolecules.add(atom.monomer);
            if (!nodeIndexToMolecules.has(row.snakeLayoutModelItems.length)) {
              nodeIndexToMolecules.set(row.snakeLayoutModelItems.length, []);
            }
            nodeIndexToMolecules.get(row.snakeLayoutModelItems.length)?.push(molecule);
          });
        }
        const editorSettings$1 = editorSettings.provideEditorSettings();
        const cellSizeInAngstroms = layout.SnakeLayoutCellWidth / editorSettings$1.macroModeScale;
        let currentRowToHandle = {
          snakeLayoutModelItems: []
        };
        let nextCellIndexToFill = 0;
        let emptyRowsToAdd = 0;
        nodeIndexToMolecules.forEach(molecules => {
          molecules.forEach(molecule => {
            const moleculeBbox = structureBbox.getStructureBbox(molecule);
            const cellsNeededHorizontally = Math.ceil((moleculeBbox.width + cellSizeInAngstroms / 2) / cellSizeInAngstroms);
            const cellsNeededVertically = Math.ceil((moleculeBbox.height + cellSizeInAngstroms / 2) / cellSizeInAngstroms);
            const isThereEnoughSpaceInCurrentRow = nextCellIndexToFill + cellsNeededHorizontally <= lineLength;
            const freeCellsInCurrentRow = lineLength - nextCellIndexToFill;
            if (!isThereEnoughSpaceInCurrentRow) {
              for (let i = 0; i < freeCellsInCurrentRow; i++) {
                currentRowToHandle.snakeLayoutModelItems.push(new EmptySnakeLayoutNode.EmptySnakeLayoutNode());
              }
              newChain.addRow(currentRowToHandle);
              currentRowToHandle = {
                snakeLayoutModelItems: []
              };
              nextCellIndexToFill = 0;
              for (let i = 0; i < emptyRowsToAdd; i++) {
                newChain.addRow({
                  snakeLayoutModelItems: row.snakeLayoutModelItems.map(_ => new EmptySnakeLayoutNode.EmptySnakeLayoutNode())
                });
              }
              emptyRowsToAdd = 0;
            }
            currentRowToHandle.snakeLayoutModelItems.push(new MoleculeSnakeLayoutNode.MoleculeSnakeLayoutNode(molecule));
            for (let i = 1; i < cellsNeededHorizontally; i++) {
              currentRowToHandle.snakeLayoutModelItems.push(new EmptySnakeLayoutNode.EmptySnakeLayoutNode());
            }
            nextCellIndexToFill += cellsNeededHorizontally;
            emptyRowsToAdd = Math.max(emptyRowsToAdd, cellsNeededVertically - 1);
          });
        });
        if (currentRowToHandle.snakeLayoutModelItems.length) {
          for (let i = currentRowToHandle.snakeLayoutModelItems.length; i < lineLength; i++) {
            currentRowToHandle.snakeLayoutModelItems.push(new EmptySnakeLayoutNode.EmptySnakeLayoutNode());
          }
          newChain.addRow(currentRowToHandle);
        }
        if (emptyRowsToAdd > 0) {
          for (let i = 0; i < emptyRowsToAdd; i++) {
            newChain.addRow({
              snakeLayoutModelItems: row.snakeLayoutModelItems.map(_ => new EmptySnakeLayoutNode.EmptySnakeLayoutNode())
            });
          }
        }
      });
      this.chains.splice(chainIndex, 1, newChain);
    });
  }
}

exports.SnakeLayoutModel = SnakeLayoutModel;
//# sourceMappingURL=SnakeLayoutModel.js.map
