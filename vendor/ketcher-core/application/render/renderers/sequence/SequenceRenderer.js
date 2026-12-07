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

var editorSingleton = require('../../../editor/editorSingleton.js');
var ChainsCollection = require('../../../../domain/entities/monomer-chains/ChainsCollection.js');
var SequenceNodeRendererFactory = require('./SequenceNodeRendererFactory.js');
require('../../../../domain/entities/atom.js');
require('../../../../domain/constants/elements.js');
require('../../../../domain/constants/element.types.js');
require('../../../../domain/constants/generics.js');
require('../../../../domain/constants/chains.js');
require('../../../../domain/constants/monomers.js');
require('../../../../domain/entities/bond.js');
require('../../../../domain/entities/fragment.js');
require('../../../../utilities/runAsyncAction.js');
require('../../../../utilities/KetcherLogger.js');
var SettingsManager = require('../../../../utilities/SettingsManager.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');
var assert = require('../../../../utilities/assert.js');
require('../../../../domain/helpers/attachmentPointCalculations.js');
require('../../../../domain/entities/sgroup.js');
var vec2 = require('../../../../domain/entities/vec2.js');
require('../../../../domain/entities/rxnArrow.js');
require('../../../../domain/entities/simpleObject.js');
var _ = require('lodash');
require('../../../../domain/entities/text.js');
require('../../../../domain/entities/Axis.js');
require('../../../formatters/types/ket.js');
var monomers = require('../../../../domain/helpers/monomers.js');
require('../../../../domain/entities/multitailArrow.js');
var Zoom = require('../../../editor/tools/Zoom.js');
require('../../../../domain/types/monomers.js');
require('../../../../domain/types/entities.js');
var PolymerBond = require('../../../../domain/entities/PolymerBond.js');
var MonomerToAtomBond = require('../../../../domain/entities/MonomerToAtomBond.js');
var HydrogenBond = require('../../../../domain/entities/HydrogenBond.js');
var Sugar = require('../../../../domain/entities/Sugar.js');
var Phosphate = require('../../../../domain/entities/Phosphate.js');
var Nucleoside = require('../../../../domain/entities/Nucleoside.js');
var Nucleotide = require('../../../../domain/entities/Nucleotide.js');
require('../../../../domain/entities/monomer-chains/types.js');
var EmptySequenceNode = require('../../../../domain/entities/EmptySequenceNode.js');
require('../../../../domain/entities/AmbiguousMonomer.js');
var BackBoneSequenceNode = require('../../../../domain/entities/BackBoneSequenceNode.js');
var Command = require('../../../../domain/entities/Command.js');
require('../../../editor/tools/types.js');
require('../../../../domain/entities/CoreAtom.js');
var PolymerBondSequenceRenderer = require('./PolymerBondSequenceRenderer.js');
var BackBoneBondSequenceRenderer = require('./BackBoneBondSequenceRenderer.js');
var BaseSequenceItemRenderer = require('./BaseSequenceItemRenderer.js');
var index = require('../../../editor/operations/modes/index.js');
var NewSequenceButton = require('./ui-controls/NewSequenceButton.js');
var MonomerToAtomBondSequenceRenderer = require('./MonomerToAtomBondSequenceRenderer.js');
var SequenceViewModel = require('./SequenceViewModel/SequenceViewModel.js');
var SequenceRendererStore = require('./SequenceRendererStore.js');
var SequenceEventDelegationManager = require('./SequenceEventDelegationManager.js');
var d3 = require('d3');
var constants = require('../../../editor/constants.js');

class SequenceRenderer {
  static caretPositionValue = -1;
  static lastUserDefinedCaretPositionValue = 0;
  static chainsCollectionValue;
  static lastChainStartPositionValue;
  static newSequenceButtons = [];
  static sequenceBondRenderers = new Set();
  static get caretPosition() {
    return this.caretPositionValue;
  }
  static set caretPosition(value) {
    this.caretPositionValue = value;
  }
  static get lastUserDefinedCaretPosition() {
    return this.lastUserDefinedCaretPositionValue;
  }
  static set lastUserDefinedCaretPosition(value) {
    this.lastUserDefinedCaretPositionValue = value;
  }
  static get chainsCollection() {
    return this.chainsCollectionValue;
  }
  static set chainsCollection(value) {
    this.chainsCollectionValue = value;
  }
  static get lastChainStartPosition() {
    return this.lastChainStartPositionValue;
  }
  static set lastChainStartPosition(value) {
    this.lastChainStartPositionValue = value;
  }
  static get sequenceViewModel() {
    return SequenceRendererStore.sequenceRendererStore.sequenceViewModel;
  }
  static set sequenceViewModel(value) {
    SequenceRendererStore.sequenceRendererStore.setSequenceViewModel(value);
  }
  static show(chainsCollection, chainBeforeNewEmptyChainIndex) {
    this.clear();
    SequenceRenderer.chainsCollection = chainsCollection;
    this.sequenceViewModel = new SequenceViewModel.SequenceViewModel(chainsCollection);
    const newEmptyChain = this.addNewEmptyChainIfNeeded(chainBeforeNewEmptyChainIndex);
    this.removeNewSequenceButtons();
    this.showNodes(SequenceRenderer.sequenceViewModel);
    this.showBonds(SequenceRenderer.chainsCollection);
    this.attachDelegatedEvents();
    if (newEmptyChain) {
      this.setCaretToLastNodeInChain(newEmptyChain);
    }
  }
  static setCaretToLastNodeInChain(chain) {
    const emptyChainNodeIndex = this.sequenceViewModel.getNodeIndex(chain.lastNode);
    SequenceRenderer.setCaretPosition(emptyChainNodeIndex);
  }
  static removeNewSequenceButtons() {
    this.newSequenceButtons.forEach(newSequenceButton => newSequenceButton.remove());
    this.newSequenceButtons = [];
  }
  static addNewEmptyChainIfNeeded(chainBeforeNewEmptyChainIndex) {
    if (this.sequenceViewModel.hasOnlyOneNewChain) {
      return;
    }
    const emptyChainIndex = _.isNumber(chainBeforeNewEmptyChainIndex) ? chainBeforeNewEmptyChainIndex + 1 : undefined;
    if (_.isNumber(emptyChainIndex)) {
      const emptyChain = this.sequenceViewModel.addEmptyChain(emptyChainIndex);
      return emptyChain;
    }
    return undefined;
  }
  static showNodes(sequenceViewModel) {
    let currentChainStartPosition = new vec2.Vec2(41.5, 41.5);
    let currentMonomerIndexInChain = 0;
    let currentMonomerIndexOverall = 0;
    let hasAntisenseInRow = false;
    let previousRowsWithAntisense = 0;
    const isEditInRnaBuilderMode = editorSingleton.provideEditorInstance().isSequenceEditInRNABuilderMode;
    const handledNodes = new Set();
    sequenceViewModel.chains.forEach((chain, chainIndex) => {
      currentMonomerIndexInChain = 0;
      chain.forEachRow(row => {
        hasAntisenseInRow = false;
        row.sequenceViewModelItems.forEach(chainItem => {
          const node = chainItem.senseNode;
          if (node && handledNodes.has(node)) {
            return;
          }
          let antisenseNodeRenderer;
          if (chainItem.antisenseNode && !handledNodes.has(chainItem.antisenseNode)) {
            antisenseNodeRenderer = SequenceNodeRendererFactory.SequenceNodeRendererFactory.fromNode(chainItem.antisenseNode, currentChainStartPosition.add(new vec2.Vec2(0, 30)), currentMonomerIndexInChain, chainItem.antisenseNode === chain.lastNode.senseNode, chainItem.antisenseChain ?? chainItem.chain, currentMonomerIndexOverall, SequenceRenderer.caretPosition, chainItem, chainItem.antisenseNode?.monomer?.renderer, previousRowsWithAntisense);
            antisenseNodeRenderer.show();
            chainItem.antisenseNode.monomers?.forEach(monomer => monomer.setRenderer(antisenseNodeRenderer));
            handledNodes.add(chainItem.antisenseNode);
            if (chainItem.antisenseNode instanceof EmptySequenceNode.EmptySequenceNode || chainItem.antisenseNode instanceof BackBoneSequenceNode.BackBoneSequenceNode) {
              chainItem.antisenseNode.setRenderer(antisenseNodeRenderer);
            }
            if (!hasAntisenseInRow) {
              hasAntisenseInRow = true;
            }
          }
          if (!node) {
            return;
          }
          const renderer = SequenceNodeRendererFactory.SequenceNodeRendererFactory.fromNode(node, currentChainStartPosition, currentMonomerIndexInChain, node === chainItem.chain.lastNode, chainItem.chain, currentMonomerIndexOverall, SequenceRenderer.caretPosition, chainItem, node.monomer.renderer, previousRowsWithAntisense);
          renderer.show();
          node.monomers?.forEach(monomer => monomer.setRenderer(renderer));
          currentMonomerIndexInChain++;
          currentMonomerIndexOverall++;
          handledNodes.add(node);
          if (antisenseNodeRenderer) {
            renderer.setAntisenseNodeRenderer(antisenseNodeRenderer);
          }
          if (node instanceof EmptySequenceNode.EmptySequenceNode || node instanceof BackBoneSequenceNode.BackBoneSequenceNode) {
            node.setRenderer(renderer);
          }
        });
        if (hasAntisenseInRow) {
          previousRowsWithAntisense++;
        }
      });
      currentChainStartPosition = SequenceRenderer.getNextChainPosition(currentChainStartPosition, chain.length);
      if (!isEditInRnaBuilderMode) {
        const nextChain = sequenceViewModel.chains[chainIndex + 1];
        const currentChain = chain.firstNode?.chain;
        const nextChainObj = nextChain?.firstNode?.chain;
        const hasSideChainConnection = currentChain && nextChainObj && this.hasSideChainConnectionBetweenChains(currentChain, nextChainObj);
        if (!hasSideChainConnection) {
          this.showNewSequenceButton(chainIndex, Math.max(chain.lastRow.sequenceViewModelItems.length, nextChain?.firstRow?.sequenceViewModelItems.length ?? 0));
        }
      }
    });
    if (this.caretPosition > currentMonomerIndexOverall) {
      this.setCaretPosition(currentMonomerIndexOverall);
    }
    this.lastChainStartPosition = currentChainStartPosition;
  }
  static getNextChainPosition(currentChainStartPosition = SequenceRenderer.lastChainStartPosition, previousChainLength = SequenceRenderer.lastChainLength) {
    const lineLength = SettingsManager.SettingsManager.editorLineLength['sequence-layout-mode'];
    return new vec2.Vec2(currentChainStartPosition.x, currentChainStartPosition.y + 80 + 47 * Math.floor((previousChainLength - 1) / lineLength));
  }
  static showBonds(chainsCollection) {
    const handledMonomersToAttachmentPoints = new Map();
    const handledHydrogenBonds = new Set();
    const monomerToChain = chainsCollection.monomerToChain;
    chainsCollection.chains.forEach(chain => {
      chain.subChains.forEach(subChain => {
        subChain.nodes.forEach(node => {
          if (node instanceof EmptySequenceNode.EmptySequenceNode) {
            return;
          }
          node.monomers.forEach(monomer => {
            if (!handledMonomersToAttachmentPoints.has(monomer)) {
              handledMonomersToAttachmentPoints.set(monomer, new Set());
            }
            monomer.forEachBond((polymerBond, attachmentPointName) => {
              if (polymerBond instanceof HydrogenBond.HydrogenBond) {
                const isBondInOneChain = polymerBond.secondMonomer && monomerToChain.get(polymerBond.firstMonomer) === monomerToChain.get(polymerBond.secondMonomer);
                if (handledHydrogenBonds.has(polymerBond) || isBondInOneChain) {
                  return;
                }
                const bondRenderer = new PolymerBondSequenceRenderer.PolymerBondSequenceRenderer(polymerBond);
                this.showBondRenderer(bondRenderer);
                polymerBond.setRenderer(bondRenderer);
                handledHydrogenBonds.add(polymerBond);
                return;
              }
              const handledAttachmentPoints = handledMonomersToAttachmentPoints.get(monomer);
              if (polymerBond instanceof MonomerToAtomBond.MonomerToAtomBond) {
                const bondRenderer = new MonomerToAtomBondSequenceRenderer.MonomerToAtomBondSequenceRenderer(polymerBond, node);
                this.showBondRenderer(bondRenderer);
                polymerBond.setRenderer(bondRenderer);
                handledAttachmentPoints.add(attachmentPointName);
                return;
              }
              if (!subChain.bonds.includes(polymerBond)) {
                subChain.addBond(polymerBond);
              }
              if (!polymerBond.isSideChainConnection) {
                polymerBond.setRenderer(new BackBoneBondSequenceRenderer.BackBoneBondSequenceRenderer(polymerBond));
                return;
              }
              if (handledAttachmentPoints.has(attachmentPointName)) {
                return;
              }
              const anotherMonomer = polymerBond.getAnotherEntity(monomer);
              if (monomer.renderer && monomer.renderer === anotherMonomer.renderer) {
                return;
              }
              if (monomer instanceof Sugar.Sugar && monomers.getRnaBaseFromSugar(monomer) === anotherMonomer || anotherMonomer instanceof Sugar.Sugar && monomers.getRnaBaseFromSugar(anotherMonomer) === monomer) {
                return;
              }
              let bondRenderer;
              const connectedSugarToBase = monomers.getSugarFromRnaBase(anotherMonomer);
              if (monomers.isRnaBaseOrAmbiguousRnaBase(anotherMonomer) && connectedSugarToBase) {
                bondRenderer = new PolymerBondSequenceRenderer.PolymerBondSequenceRenderer(new PolymerBond.PolymerBond(monomer, connectedSugarToBase));
              } else {
                bondRenderer = new PolymerBondSequenceRenderer.PolymerBondSequenceRenderer(polymerBond);
              }
              this.showBondRenderer(bondRenderer);
              polymerBond.setRenderer(bondRenderer);
              handledAttachmentPoints.add(attachmentPointName);
              if (!handledMonomersToAttachmentPoints.get(anotherMonomer)) {
                handledMonomersToAttachmentPoints.set(anotherMonomer, new Set());
              }
              const anotherMonomerHandledAttachmentPoints = handledMonomersToAttachmentPoints.get(anotherMonomer);
              anotherMonomerHandledAttachmentPoints.add(anotherMonomer?.getAttachmentPointByBond(polymerBond));
            });
          });
        });
      });
      if (chain.isCyclic) {
        const polymerBond = chain.firstMonomer?.attachmentPointsToBonds.R1;
        const bondRenderer = new PolymerBondSequenceRenderer.PolymerBondSequenceRenderer(polymerBond, chain.firstNode, chain.lastNonEmptyNode);
        this.showBondRenderer(bondRenderer);
        polymerBond.setRenderer(bondRenderer);
      }
    });
  }
  static showBondRenderer(bondRenderer) {
    bondRenderer.show();
    this.sequenceBondRenderers.add(bondRenderer);
  }
  static isCaretAfterRowEndValue = false;
  static get isCaretAfterRowEnd() {
    return this.isCaretAfterRowEndValue;
  }
  static set isCaretAfterRowEnd(value) {
    this.isCaretAfterRowEndValue = value;
  }
  static setCaretPosition(caretPosition, options) {
    this.isCaretAfterRowEnd = options?.afterRowEnd ?? false;
    const editor = editorSingleton.provideEditorInstance();
    const oldActiveTwoStrandedNode = SequenceRenderer.currentEdittingNode;
    if (oldActiveTwoStrandedNode) {
      const renderer = oldActiveTwoStrandedNode.senseNode?.renderer;
      assert.assert(renderer instanceof BaseSequenceItemRenderer.BaseSequenceItemRenderer);
      const afterRowEnd = this.isCaretAfterRowEnd && this.isCurrentCaretAtLastInFullRow;
      renderer?.redrawCaret(caretPosition, afterRowEnd);
      if (renderer.antisenseNodeRenderer) {
        renderer.antisenseNodeRenderer?.redrawCaret(caretPosition, afterRowEnd);
      }
    }
    SequenceRenderer.caretPosition = caretPosition;
    const newActiveTwoStrandedNode = SequenceRenderer.currentEdittingNode;
    const renderer = newActiveTwoStrandedNode?.senseNode?.renderer;
    if (!newActiveTwoStrandedNode) {
      return;
    }
    assert.assert(renderer instanceof BaseSequenceItemRenderer.BaseSequenceItemRenderer);
    if (editor.isSequenceEditMode) {
      const afterRowEnd = this.isCaretAfterRowEnd && this.isCurrentCaretAtLastInFullRow;
      renderer?.redrawCaret(caretPosition, afterRowEnd);
      renderer?.antisenseNodeRenderer?.redrawCaret(caretPosition, afterRowEnd);
    }
    this.sequenceViewModel.forEachNode(({
      twoStrandedNode
    }) => {
      const senseRenderer = twoStrandedNode.senseNode?.renderer;
      const antisenseRenderer = twoStrandedNode.antisenseNode?.renderer;
      if (senseRenderer instanceof BaseSequenceItemRenderer.BaseSequenceItemRenderer) {
        senseRenderer.redrawCounter(caretPosition);
      }
      if (antisenseRenderer instanceof BaseSequenceItemRenderer.BaseSequenceItemRenderer) {
        antisenseRenderer.redrawCounter(caretPosition);
      }
    });
  }
  static rerenderCaret() {
    this.setCaretPosition(this.caretPosition);
  }
  static forEachNode(forEachCallback) {
    this.sequenceViewModel?.forEachNode(forEachCallback);
  }
  static setCaretPositionBySequenceItemRenderer(sequenceItemRenderer) {
    let newCaretPosition = -1;
    SequenceRenderer.forEachNode(({
      twoStrandedNode,
      nodeIndexOverall
    }) => {
      if (twoStrandedNode.senseNode?.renderer === sequenceItemRenderer || twoStrandedNode.antisenseNode?.renderer === sequenceItemRenderer) {
        newCaretPosition = nodeIndexOverall;
      }
    });
    this.setCaretPosition(newCaretPosition);
  }
  static setCaretPositionByMonomer(monomer) {
    let newCaretPosition = -1;
    SequenceRenderer.forEachNode(({
      twoStrandedNode,
      nodeIndexOverall
    }) => {
      if (twoStrandedNode.senseNode?.monomers.includes(monomer) || twoStrandedNode.antisenseNode?.monomers.includes(monomer)) {
        newCaretPosition = nodeIndexOverall;
      }
    });
    this.setCaretPosition(newCaretPosition);
  }
  static setCaretPositionNextToMonomer(monomer) {
    let newCaretPosition = -1;
    SequenceRenderer.forEachNode(({
      twoStrandedNode,
      nodeIndexOverall
    }) => {
      if (twoStrandedNode.senseNode?.monomers.includes(monomer) || twoStrandedNode.antisenseNode?.monomers.includes(monomer)) {
        newCaretPosition = nodeIndexOverall;
      }
    });
    if (newCaretPosition === -1) {
      return;
    }
    this.setCaretPosition(newCaretPosition + 1);
  }
  static setCaretPositionByNode(nodeToCompare) {
    let newCaretPosition = -1;
    SequenceRenderer.forEachNode(({
      twoStrandedNode,
      nodeIndexOverall
    }) => {
      if (twoStrandedNode === nodeToCompare) {
        newCaretPosition = nodeIndexOverall;
      }
    });
    this.setCaretPosition(newCaretPosition);
  }
  static getMonomersByCaretPositionRange(startCaretPosition, endCaretPosition) {
    const monomers = [];
    SequenceRenderer.forEachNode(({
      twoStrandedNode,
      nodeIndexOverall
    }) => {
      if (startCaretPosition <= nodeIndexOverall && nodeIndexOverall < (endCaretPosition ?? this.caretPosition)) {
        if (twoStrandedNode.senseNode?.monomer) {
          monomers.push(twoStrandedNode.senseNode?.monomer);
        }
        if (twoStrandedNode.antisenseNode?.monomer) {
          monomers.push(twoStrandedNode.antisenseNode?.monomer);
        }
      }
    });
    return monomers;
  }
  static resetLastUserDefinedCaretPosition() {
    this.lastUserDefinedCaretPosition = this.caretPosition;
  }
  static get nodesGroupedByRows() {
    const lineLength = SettingsManager.SettingsManager.editorLineLength['sequence-layout-mode'];
    const finalArray = [];
    let chainNodes = [];
    SequenceRenderer.forEachNode(({
      twoStrandedNode
    }) => {
      chainNodes.push(twoStrandedNode);
      if (!(twoStrandedNode.senseNode instanceof EmptySequenceNode.EmptySequenceNode)) {
        return;
      }
      if (chainNodes.length > lineLength) {
        while (chainNodes.length > 0) {
          finalArray.push(chainNodes.splice(0, lineLength));
        }
      } else {
        finalArray.push([...chainNodes]);
      }
      chainNodes = [];
    });
    return finalArray;
  }
  static getNodeIndexInRowByGlobalIndex(nodeIndexOverall) {
    let restNodes = nodeIndexOverall;
    let nodeIndexInRow;
    this.nodesGroupedByRows.forEach(row => {
      if (nodeIndexInRow === undefined && restNodes - row.length < 0) {
        nodeIndexInRow = restNodes;
      }
      restNodes -= row.length;
    });
    return nodeIndexInRow;
  }
  static get currentChainRow() {
    const currentEdittingNode = this.currentEdittingNode;
    if (!currentEdittingNode) {
      return [];
    }
    return this.nodesGroupedByRows.find(idexRow => idexRow.includes(currentEdittingNode)) ?? [];
  }
  static get previousRowOfNodes() {
    const currentEdittingNode = this.currentEdittingNode;
    if (!currentEdittingNode) {
      return [];
    }
    const index = this.nodesGroupedByRows.findIndex(row => row.includes(currentEdittingNode));
    return index > 0 ? this.nodesGroupedByRows[index - 1] : [];
  }
  static get nextRowOfNodes() {
    const currentEdittingNode = this.currentEdittingNode;
    if (!currentEdittingNode) {
      return [];
    }
    const currentIndex = this.nodesGroupedByRows.findIndex(row => row.includes(currentEdittingNode));
    return currentIndex !== -1 && currentIndex + 1 < this.nodesGroupedByRows.length ? this.nodesGroupedByRows[currentIndex + 1] : [];
  }
  static moveCaretUp() {
    const currentEdittingNode = this.currentEdittingNode;
    if (!currentEdittingNode) {
      return;
    }
    const currentNodeIndexInRow = this.currentChainRow.indexOf(currentEdittingNode);
    let newCaretPosition = this.caretPosition;
    const symbolsBeforeCaretInCurrentRow = currentNodeIndexInRow;
    const lastUserDefinedCursorPositionInRow = this.getNodeIndexInRowByGlobalIndex(this.lastUserDefinedCaretPosition) ?? 0;
    newCaretPosition -= symbolsBeforeCaretInCurrentRow;
    newCaretPosition -= Math.max(this.previousRowOfNodes.length === 0 ? 0 : 1, this.previousRowOfNodes.length - lastUserDefinedCursorPositionInRow);
    SequenceRenderer.setCaretPosition(newCaretPosition);
  }
  static moveCaretDown() {
    const currentEdittingNode = this.currentEdittingNode;
    if (!currentEdittingNode) {
      return;
    }
    const currentNodeIndexInRow = this.currentChainRow.indexOf(currentEdittingNode);
    let newCaretPosition = this.caretPosition;
    const lastUserDefinedCursorPositionInRow = this.getNodeIndexInRowByGlobalIndex(this.lastUserDefinedCaretPosition) ?? 0;
    const symbolsAfterCaretInCurrentRow = this.currentChainRow.length - currentNodeIndexInRow;
    newCaretPosition += symbolsAfterCaretInCurrentRow;
    newCaretPosition += Math.min(lastUserDefinedCursorPositionInRow, this.nextRowOfNodes.length - 1);
    SequenceRenderer.setCaretPosition(newCaretPosition);
  }
  static moveCaretForward() {
    const operation = new index.RestoreSequenceCaretPositionOperation(this.caretPosition, this.nextCaretPosition ?? this.caretPosition, position => SequenceRenderer.setCaretPosition(position));
    SequenceRenderer.resetLastUserDefinedCaretPosition();
    return operation;
  }
  static moveCaretBack() {
    const operation = new index.RestoreSequenceCaretPositionOperation(this.caretPosition, this.previousCaretPosition ?? this.caretPosition, position => SequenceRenderer.setCaretPosition(position));
    SequenceRenderer.resetLastUserDefinedCaretPosition();
    return operation;
  }
  static redrawCaretOnRenderer(renderer, afterRowEnd) {
    renderer.removeCaret();
    if (afterRowEnd) {
      renderer.showCaretAfterNode();
    } else {
      renderer.showCaret();
    }
  }
  static redrawCaretOnBothStrands(node, afterRowEnd) {
    this.isCaretAfterRowEnd = afterRowEnd;
    const renderer = node.senseNode?.renderer;
    if (!(renderer instanceof BaseSequenceItemRenderer.BaseSequenceItemRenderer)) {
      return;
    }
    this.redrawCaretOnRenderer(renderer, afterRowEnd);
    if (renderer.antisenseNodeRenderer) {
      this.redrawCaretOnRenderer(renderer.antisenseNodeRenderer, afterRowEnd);
    }
  }
  static get isCurrentCaretAtLastInFullRow() {
    const currentNode = this.currentEdittingNode;
    const currentRow = this.currentChainRow;
    const lastNodeInRow = currentRow[currentRow.length - 1];
    return Boolean(currentNode) && currentNode === lastNodeInRow && !(lastNodeInRow?.senseNode instanceof EmptySequenceNode.EmptySequenceNode);
  }
  static moveCaretForwardOrToRowEnd() {
    if (this.isCaretAfterRowEnd) {
      this.isCaretAfterRowEnd = false;
      this.moveCaretForward();
      return;
    }
    if (this.isCurrentCaretAtLastInFullRow) {
      const lastNodeInRow = this.currentChainRow[this.currentChainRow.length - 1];
      if (!lastNodeInRow) {
        return;
      }
      this.redrawCaretOnBothStrands(lastNodeInRow, true);
    } else {
      this.moveCaretForward();
    }
  }
  static moveCaretBackOrFromRowEnd() {
    if (this.isCaretAfterRowEnd) {
      const currentNode = this.currentEdittingNode;
      if (currentNode) {
        this.redrawCaretOnBothStrands(currentNode, false);
      }
      return;
    }
    const currentNode = this.currentEdittingNode;
    if (!currentNode) {
      return;
    }
    const currentRow = this.currentChainRow;
    const currentNodeIndexInRow = currentRow.indexOf(currentNode);
    if (currentNodeIndexInRow === 0) {
      this.moveCaretBack();
      if (this.isCurrentCaretAtLastInFullRow) {
        const lastNodeInRow = this.currentChainRow[this.currentChainRow.length - 1];
        if (!lastNodeInRow) {
          return;
        }
        this.redrawCaretOnBothStrands(lastNodeInRow, true);
      }
      return;
    }
    this.moveCaretBack();
  }
  static moveCaretToRowStart() {
    const currentEdittingNode = this.currentEdittingNode;
    if (!currentEdittingNode) {
      return;
    }
    const currentNodeIndexInRow = this.currentChainRow.indexOf(currentEdittingNode);
    SequenceRenderer.setCaretPosition(this.caretPosition - currentNodeIndexInRow);
    SequenceRenderer.resetLastUserDefinedCaretPosition();
  }
  static moveCaretToRowEnd() {
    const currentEdittingNode = this.currentEdittingNode;
    if (!currentEdittingNode) {
      return;
    }
    const currentRow = this.currentChainRow;
    const currentNodeIndexInRow = currentRow.indexOf(currentEdittingNode);
    const lastNodeInRow = currentRow[currentRow.length - 1];
    if (!lastNodeInRow) {
      return;
    }
    const isPartialRow = lastNodeInRow.senseNode instanceof EmptySequenceNode.EmptySequenceNode;
    const offset = currentRow.length - 1 - currentNodeIndexInRow;
    SequenceRenderer.setCaretPosition(this.caretPosition + offset, {
      afterRowEnd: !isPartialRow
    });
    SequenceRenderer.resetLastUserDefinedCaretPosition();
  }
  static get currentChainIndex() {
    let currentChainIndex = -1;
    SequenceRenderer.forEachNode(({
      nodeIndexOverall,
      chainIndex
    }) => {
      if (nodeIndexOverall === this.caretPosition) {
        currentChainIndex = chainIndex;
      }
    });
    return currentChainIndex;
  }
  static get lastNodeCaretPosition() {
    if (SequenceRenderer.chainsCollection.chains.length === 0) {
      return undefined;
    }
    let lastNodeIndex = -1;
    SequenceRenderer.forEachNode(() => {
      lastNodeIndex++;
    });
    return lastNodeIndex === -1 ? undefined : lastNodeIndex;
  }
  static getNodeByPointer(sequencePointer) {
    if (sequencePointer === undefined) return undefined;
    let nodeToReturn;
    SequenceRenderer.forEachNode(({
      twoStrandedNode,
      nodeIndexOverall
    }) => {
      if (nodeIndexOverall === sequencePointer) {
        nodeToReturn = twoStrandedNode;
      }
    });
    return nodeToReturn;
  }
  static get currentEdittingNode() {
    return SequenceRenderer.getNodeByPointer(this.caretPosition);
  }
  static get currentChain() {
    return SequenceRenderer.chainsCollection.chains[SequenceRenderer.currentChainIndex];
  }
  static get previousChain() {
    return SequenceRenderer.sequenceViewModel.chains[SequenceRenderer.currentChainIndex - 1];
  }
  static get nextChain() {
    return SequenceRenderer.chainsCollection.chains[SequenceRenderer.currentChainIndex + 1];
  }
  static getLastNonEmptyNode(chain) {
    const subChainBeforeLast = chain.subChains[chain.subChains.length - 2];
    return subChainBeforeLast.nodes[subChainBeforeLast.nodes.length - 1];
  }
  static getLastNode(chain) {
    const lastSubChain = chain.subChains[chain.subChains.length - 1];
    return lastSubChain.nodes[lastSubChain.nodes.length - 1];
  }
  static get nextNode() {
    return SequenceRenderer.getNodeByPointer(SequenceRenderer.nextCaretPosition);
  }
  static get previousNode() {
    return SequenceRenderer.getNodeByPointer(SequenceRenderer.previousCaretPosition);
  }
  static get nextNodeInSameChain() {
    if (SequenceRenderer.nextCaretPosition === SequenceRenderer.caretPosition) {
      return undefined;
    }
    const currentNode = this.currentEdittingNode;
    const nextNodeInSameChain = SequenceRenderer.getNodeByPointer(SequenceRenderer.nextCaretPosition);
    return nextNodeInSameChain?.chain === currentNode?.chain ? nextNodeInSameChain : undefined;
  }
  static get previousNodeInSameChain() {
    const currentEdittingNode = this.currentEdittingNode;
    if (!currentEdittingNode) {
      return undefined;
    }
    return SequenceRenderer.getPreviousNodeInSameChain(currentEdittingNode);
  }
  static get nextCaretPosition() {
    const nodeOnNextPosition = SequenceRenderer.getNodeByPointer(this.caretPosition + 1);
    return nodeOnNextPosition ? this.caretPosition + 1 : undefined;
  }
  static get previousCaretPosition() {
    const nodeOnPreviousPosition = SequenceRenderer.getNodeByPointer(this.caretPosition - 1);
    return nodeOnPreviousPosition ? this.caretPosition - 1 : undefined;
  }
  static get lastChain() {
    return SequenceRenderer.chainsCollection.chains[SequenceRenderer.chainsCollection.chains.length - 1];
  }
  static get lastChainLength() {
    return SequenceRenderer.lastChain.length;
  }
  static startNewSequence(indexOfRowBefore) {
    const editor = editorSingleton.provideEditorInstance();
    const oldNewSequenceChainIndex = SequenceRenderer.sequenceViewModel.chains.findIndex(chain => {
      return chain.isNewSequenceChain;
    });
    const chainsCollection = ChainsCollection.ChainsCollection.fromMonomers([...editor.drawingEntitiesManager.monomers.values()]);
    chainsCollection.rearrange();
    SequenceRenderer.show(chainsCollection, oldNewSequenceChainIndex !== -1 && _.isNumber(indexOfRowBefore) && indexOfRowBefore > oldNewSequenceChainIndex ? indexOfRowBefore - 1 : indexOfRowBefore);
  }
  static getPreviousNodeInSameChain(nodeToCompare) {
    let previousNode;
    let previousNodeChainIndex = -1;
    let nodeToReturn;
    SequenceRenderer.forEachNode(({
      twoStrandedNode,
      chainIndex
    }) => {
      if (nodeToCompare === twoStrandedNode && chainIndex === previousNodeChainIndex) {
        nodeToReturn = previousNode;
      }
      previousNodeChainIndex = chainIndex;
      previousNode = twoStrandedNode;
    });
    return nodeToReturn;
  }
  static getNextNodeInSameChain(nodeToCompare) {
    let previousNode;
    let previousNodeChainIndex = -1;
    let nodeToReturn;
    SequenceRenderer.forEachNode(({
      twoStrandedNode,
      chainIndex
    }) => {
      if (nodeToCompare === previousNode && chainIndex === previousNodeChainIndex) {
        nodeToReturn = twoStrandedNode;
      }
      previousNodeChainIndex = chainIndex;
      previousNode = twoStrandedNode;
    });
    return nodeToReturn;
  }
  static getPreviousNode(nodeToCompare) {
    let previousNode;
    let nodeToReturn;
    SequenceRenderer.forEachNode(({
      twoStrandedNode
    }) => {
      if (nodeToCompare === twoStrandedNode) {
        nodeToReturn = previousNode;
      }
      previousNode = twoStrandedNode;
    });
    return nodeToReturn;
  }
  static getNextNode(nodeToCompare) {
    let previousNode;
    let nodeToReturn;
    SequenceRenderer.forEachNode(({
      twoStrandedNode
    }) => {
      if (previousNode === nodeToCompare) {
        nodeToReturn = twoStrandedNode;
      }
      previousNode = twoStrandedNode;
    });
    return nodeToReturn;
  }
  static shiftArrowSelectionInEditMode(event) {
    const editor = editorSingleton.provideEditorInstance();
    let modelChanges = new Command.Command();
    const arrowKey = event.code;
    if (arrowKey === 'ArrowRight') {
      const currentEdittingNode = this.currentEdittingNode;
      if (!currentEdittingNode?.senseNode) {
        return;
      }
      modelChanges = SequenceRenderer.getShiftArrowChanges(editor, currentEdittingNode);
      modelChanges.addOperation(this.moveCaretForward());
    } else if (arrowKey === 'ArrowLeft') {
      const previousNodeInSameChain = this.previousNodeInSameChain;
      if (previousNodeInSameChain?.senseNode) {
        modelChanges = SequenceRenderer.getShiftArrowChanges(editor, previousNodeInSameChain);
      } else if (SequenceRenderer.previousChain.lastNode) {
        const previousChainLastEmptyNode = SequenceRenderer.previousChain.lastNode;
        if (previousChainLastEmptyNode.senseNode) {
          const result = editor.drawingEntitiesManager.getAllSelectedEntitiesForSingleEntity(previousChainLastEmptyNode.senseNode.monomer);
          modelChanges.merge(result.command);
        }
        if (previousChainLastEmptyNode.antisenseNode) {
          const result = editor.drawingEntitiesManager.getAllSelectedEntitiesForSingleEntity(previousChainLastEmptyNode.antisenseNode.monomer);
          modelChanges.merge(result.command);
        }
      }
      modelChanges.addOperation(this.moveCaretBack());
    } else if (arrowKey === 'ArrowUp') {
      const previousCaretPosition = SequenceRenderer.caretPosition;
      SequenceRenderer.moveCaretUp();
      const newCaretPosition = SequenceRenderer.caretPosition;
      SequenceRenderer.forEachNode(({
        twoStrandedNode,
        nodeIndexOverall
      }) => {
        if (nodeIndexOverall < previousCaretPosition && nodeIndexOverall >= newCaretPosition && twoStrandedNode.senseNode) {
          modelChanges.merge(SequenceRenderer.getShiftArrowChanges(editor, twoStrandedNode));
        }
      });
    } else if (arrowKey === 'ArrowDown') {
      const previousCaretPosition = SequenceRenderer.caretPosition;
      SequenceRenderer.moveCaretDown();
      const newCaretPosition = SequenceRenderer.caretPosition;
      SequenceRenderer.forEachNode(({
        twoStrandedNode,
        nodeIndexOverall
      }) => {
        if (nodeIndexOverall >= previousCaretPosition && nodeIndexOverall < newCaretPosition && twoStrandedNode.senseNode) {
          modelChanges.merge(SequenceRenderer.getShiftArrowChanges(editor, twoStrandedNode));
        }
      });
    }
    editor.renderersContainer.update(modelChanges);
  }
  static getShiftArrowChanges(editor, twoStrandedNode) {
    const modelChanges = new Command.Command();
    const senseNodeMonomer = twoStrandedNode.senseNode?.monomer;
    const antiSenseNodeMonomer = twoStrandedNode.antisenseNode?.monomer;
    const needTurnOffSelection = senseNodeMonomer?.selected;
    if (senseNodeMonomer) {
      const result = editor.drawingEntitiesManager.getAllSelectedEntitiesForSingleEntity(senseNodeMonomer);
      if (needTurnOffSelection) {
        modelChanges.merge(editor.drawingEntitiesManager.addDrawingEntitiesToSelection(result.drawingEntities));
      } else {
        modelChanges.merge(result.command);
      }
    }
    if (antiSenseNodeMonomer) {
      const result = editor.drawingEntitiesManager.getAllSelectedEntitiesForSingleEntity(antiSenseNodeMonomer);
      if (needTurnOffSelection) {
        modelChanges.merge(editor.drawingEntitiesManager.addDrawingEntitiesToSelection(result.drawingEntities));
      } else {
        modelChanges.merge(result.command);
      }
    }
    return modelChanges;
  }
  static unselectEmptyAndBackboneSequenceNodes() {
    const command = new Command.Command();
    const editor = editorSingleton.provideEditorInstance();
    SequenceRenderer.forEachNode(({
      twoStrandedNode
    }) => {
      if (twoStrandedNode.senseNode instanceof EmptySequenceNode.EmptySequenceNode || twoStrandedNode.senseNode instanceof BackBoneSequenceNode.BackBoneSequenceNode) {
        command.merge(editor.drawingEntitiesManager.unselectDrawingEntity(twoStrandedNode.senseNode.monomer));
        twoStrandedNode.senseNode.renderer?.removeSelection();
      }
      if (twoStrandedNode.antisenseNode instanceof EmptySequenceNode.EmptySequenceNode || twoStrandedNode.antisenseNode instanceof BackBoneSequenceNode.BackBoneSequenceNode) {
        command.merge(editor.drawingEntitiesManager.unselectDrawingEntity(twoStrandedNode.antisenseNode.monomer));
        twoStrandedNode.antisenseNode.renderer?.removeSelection();
      }
    });
    return command;
  }
  static get selections() {
    const editor = editorSingleton.provideEditorInstance();
    const selections = [];
    let lastSelectionRangeIndex = -1;
    let previousNode;
    SequenceRenderer.forEachNode(({
      twoStrandedNode,
      nodeIndexOverall
    }) => {
      const nodeToCheck = twoStrandedNode.senseNode?.monomer.selected ? twoStrandedNode.senseNode : twoStrandedNode.antisenseNode;
      if (nodeToCheck?.monomer.selected) {
        const selection = {};
        if (nodeToCheck instanceof Nucleoside.Nucleoside) {
          const nextMonomer = monomers.getNextMonomerInChain(nodeToCheck.sugar);
          selection.isNucleosideConnectedAndSelectedWithPhosphate = nextMonomer instanceof Phosphate.Phosphate && nextMonomer.selected && editor.drawingEntitiesManager.isNucleosideAndPhosphateConnectedAsNucleotide(nodeToCheck, nextMonomer);
        }
        if (nodeToCheck instanceof Nucleotide.Nucleotide || nodeToCheck instanceof Nucleoside.Nucleoside) {
          selection.hasR1Connection = !!nodeToCheck.sugar.attachmentPointsToBonds.R1;
        }
        if (!previousNode?.monomer.selected) {
          lastSelectionRangeIndex = selections.push([]) - 1;
        }
        selections[lastSelectionRangeIndex].push({
          ...selection,
          node: twoStrandedNode,
          nodeIndexOverall
        });
      }
      previousNode = nodeToCheck;
    });
    return selections;
  }
  static getRenderedStructuresBbox() {
    let left;
    let right;
    let top;
    let bottom;
    SequenceRenderer.forEachNode(({
      twoStrandedNode
    }) => {
      assert.assert(twoStrandedNode.senseNode?.monomer.renderer instanceof BaseSequenceItemRenderer.BaseSequenceItemRenderer);
      const nodePosition = twoStrandedNode.senseNode.monomer.renderer?.scaledMonomerPositionForSequence;
      left = left ? Math.min(left, nodePosition.x) : nodePosition.x;
      right = right ? Math.max(right, nodePosition.x) : nodePosition.x;
      top = top ? Math.min(top, nodePosition.y) : nodePosition.y;
      bottom = bottom ? Math.max(bottom, nodePosition.y) : nodePosition.y;
    });
    assert.assert(left !== undefined && right !== undefined && top !== undefined && bottom !== undefined, 'Unable to calculate bounding box: no nodes found');
    return {
      left,
      right,
      top,
      bottom,
      width: right - left,
      height: bottom - top
    };
  }
  static getRendererByMonomer(monomer) {
    let rendererToReturn;
    SequenceRenderer.forEachNode(({
      twoStrandedNode
    }) => {
      if (twoStrandedNode.senseNode?.monomers.includes(monomer) || twoStrandedNode.antisenseNode?.monomers.includes(monomer)) {
        const renderer = twoStrandedNode.senseNode?.renderer ?? twoStrandedNode.antisenseNode?.renderer;
        if (renderer instanceof BaseSequenceItemRenderer.BaseSequenceItemRenderer) {
          rendererToReturn = renderer;
        }
      }
    });
    return rendererToReturn;
  }
  static hasSideChainConnectionBetweenChains(chain1, chain2) {
    if (!chain1?.monomers?.length || !chain2?.monomers?.length) {
      return false;
    }
    const chain2Monomers = new Set(chain2.monomers);
    for (const monomer of chain1.monomers) {
      const sideConnections = monomer.sideConnections;
      if (!sideConnections?.length) continue;
      for (const sideConnection of sideConnections) {
        const anotherMonomer = sideConnection.getAnotherMonomer(monomer);
        if (anotherMonomer && chain2Monomers.has(anotherMonomer)) {
          return true;
        }
      }
    }
    return false;
  }
  static showNewSequenceButton(indexOfRowBefore, width = 0) {
    const newSequenceButton = new NewSequenceButton.NewSequenceButton(indexOfRowBefore);
    newSequenceButton.show();
    newSequenceButton.setWidth(width);
    this.newSequenceButtons.push(newSequenceButton);
  }
  static isEmptyCanvas() {
    return SequenceRenderer.sequenceViewModel.hasOnlyOneNewChain;
  }
  static get isCaretAtChainEnd() {
    return SequenceRenderer.currentEdittingNode?.senseNode instanceof EmptySequenceNode.EmptySequenceNode;
  }
  static clearBondRenderers() {
    this.sequenceBondRenderers.forEach(bondRenderer => bondRenderer.remove());
    this.sequenceBondRenderers.clear();
  }
  static clear() {
    this.clearBondRenderers();
    this.sequenceViewModel?.forEachNode(({
      twoStrandedNode
    }) => {
      twoStrandedNode.senseNode?.renderer?.remove();
      twoStrandedNode.antisenseNode?.renderer?.remove();
    });
    if (this.chainsCollection) {
      const handledBonds = new Set();
      this.chainsCollection.chains.forEach(chain => {
        chain.monomers.forEach(monomer => {
          monomer.forEachBond(bond => {
            if (!handledBonds.has(bond)) {
              handledBonds.add(bond);
              bond.renderer?.remove();
            }
          });
        });
      });
    }
    this.removeNewSequenceButtons();
    this.removeDelegatedEvents();
  }
  static attachDelegatedEvents() {
    const canvas = Zoom.ZoomTool.instance?.canvas || d3.select(constants.drawnStructuresSelector);
    SequenceEventDelegationManager.SequenceEventDelegationManager.instance.attachDelegatedEvents(canvas);
  }
  static removeDelegatedEvents() {
    SequenceEventDelegationManager.SequenceEventDelegationManager.instance.removeDelegatedEvents();
  }
}

exports.SequenceRenderer = SequenceRenderer;
//# sourceMappingURL=SequenceRenderer.js.map
