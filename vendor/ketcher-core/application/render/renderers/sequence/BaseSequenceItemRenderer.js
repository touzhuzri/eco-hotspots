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
var constants = require('../constants.js');
require('../../../../domain/entities/atom.js');
require('../../../../domain/constants/elements.js');
require('../../../../domain/constants/element.types.js');
require('../../../../domain/constants/generics.js');
require('../../../../domain/constants/chains.js');
var monomers = require('../../../../domain/constants/monomers.js');
require('../../../../domain/entities/bond.js');
require('../../../../domain/entities/fragment.js');
require('../../../../utilities/runAsyncAction.js');
require('../../../../utilities/KetcherLogger.js');
var SettingsManager = require('../../../../utilities/SettingsManager.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');
require('../../../../domain/helpers/attachmentPointCalculations.js');
require('../../../../domain/entities/sgroup.js');
var vec2 = require('../../../../domain/entities/vec2.js');
require('../../../../domain/entities/rxnArrow.js');
require('../../../../domain/entities/simpleObject.js');
var _ = require('lodash');
require('../../../../domain/entities/text.js');
require('../../../../domain/entities/Axis.js');
require('../../../formatters/types/ket.js');
require('../../../../domain/helpers/monomers.js');
require('../../../../domain/entities/multitailArrow.js');
require('../../../editor/tools/Zoom.js');
require('../../../../domain/types/monomers.js');
require('../../../../domain/types/entities.js');
var PolymerBond = require('../../../../domain/entities/PolymerBond.js');
var Phosphate = require('../../../../domain/entities/Phosphate.js');
require('../../../../domain/entities/AmbiguousMonomer.js');
require('../../../../domain/entities/monomer-chains/types.js');
var UnresolvedMonomer = require('../../../../domain/entities/UnresolvedMonomer.js');
var EmptySequenceNode = require('../../../../domain/entities/EmptySequenceNode.js');
var LinkerSequenceNode = require('../../../../domain/entities/LinkerSequenceNode.js');
var AmbiguousMonomerSequenceNode = require('../../../../domain/entities/AmbiguousMonomerSequenceNode.js');
var BackBoneSequenceNode = require('../../../../domain/entities/BackBoneSequenceNode.js');
require('../../../editor/tools/types.js');
require('../../../../domain/entities/CoreAtom.js');
var BaseSequenceRenderer = require('./BaseSequenceRenderer.js');
var SequenceRendererStore = require('./SequenceRendererStore.js');

const CHAIN_START_ARROW_SYMBOL_ID = 'sequence-start-arrow';
const CARET_X_OFFSET_BEFORE_NODE = -17;
const CARET_X_OFFSET_AFTER_NODE = 3;
class BaseSequenceItemRenderer extends BaseSequenceRenderer.BaseSequenceRenderer {
  node;
  firstNodeInChainPosition;
  monomerIndexInChain;
  isLastMonomerInChain;
  chain;
  nodeIndexOverall;
  editingNodeIndexOverall;
  monomerSize;
  scaledMonomerPosition;
  twoStrandedNode;
  previousRowsWithAntisense;
  textElement;
  counterElement;
  selectionRectangle;
  spacerElement;
  backgroundElement;
  caretElement;
  antisenseNodeRenderer;
  constructor(node, firstNodeInChainPosition, monomerIndexInChain, isLastMonomerInChain, chain, nodeIndexOverall, editingNodeIndexOverall, monomerSize, scaledMonomerPosition, twoStrandedNode, previousRowsWithAntisense = 0) {
    super(node.monomer);
    this.node = node;
    this.firstNodeInChainPosition = firstNodeInChainPosition;
    this.monomerIndexInChain = monomerIndexInChain;
    this.isLastMonomerInChain = isLastMonomerInChain;
    this.chain = chain;
    this.nodeIndexOverall = nodeIndexOverall;
    this.editingNodeIndexOverall = editingNodeIndexOverall;
    this.monomerSize = monomerSize;
    this.scaledMonomerPosition = scaledMonomerPosition;
    this.twoStrandedNode = twoStrandedNode;
    this.previousRowsWithAntisense = previousRowsWithAntisense;
  }
  isEditingSymbol(editingNodeIndexOverall) {
    return this.nodeIndexOverall === (_.isNumber(editingNodeIndexOverall) ? editingNodeIndexOverall : this.editingNodeIndexOverall);
  }
  isNextSymbolEditing(editingNodeIndexOverall) {
    return this.nodeIndexOverall + 1 === (_.isNumber(editingNodeIndexOverall) ? editingNodeIndexOverall : this.editingNodeIndexOverall);
  }
  get isSingleEmptyNode() {
    return SequenceRendererStore.sequenceRendererStore.sequenceViewModel.length === 1 && this.node instanceof EmptySequenceNode.EmptySequenceNode;
  }
  appendHover() {
    return undefined;
  }
  appendHoverAreaElement() {
  }
  moveSelection() {
  }
  get currentChain() {
    return this.chain;
  }
  get currentChainNodesWithoutEmptyNodes() {
    return this.chain.nodes.filter(node => !(node instanceof EmptySequenceNode.EmptySequenceNode));
  }
  get scaledPosition() {
    return this.scaledMonomerPosition;
  }
  get scaledMonomerPositionForSequence() {
    const lineLength = SettingsManager.SettingsManager.editorLineLength['sequence-layout-mode'];
    const indexInRow = this.monomerIndexInChain % lineLength;
    const rowIndex = Math.floor(this.monomerIndexInChain / lineLength);
    return new vec2.Vec2(this.firstNodeInChainPosition.x + indexInRow * 20 + Math.floor(indexInRow / this.nthSeparationInRow) * 10, this.firstNodeInChainPosition.y + 47 * rowIndex + 53 * this.previousRowsWithAntisense);
  }
  get center() {
    return this.scaledMonomerPositionForSequence.add(new vec2.Vec2(4.5, 0, 0));
  }
  get isSequenceEditModeTurnedOn() {
    return editorSingleton.provideEditorInstance().isSequenceEditMode;
  }
  get isSequenceEditInRnaBuilderModeTurnedOn() {
    return editorSingleton.provideEditorInstance().isSequenceEditInRNABuilderMode;
  }
  get isAntisenseEditMode() {
    return editorSingleton.provideEditorInstance().mode.isAntisenseEditMode;
  }
  get isSyncEditMode() {
    return editorSingleton.provideEditorInstance().mode.isSyncEditMode;
  }
  appendRootElement() {
    const rootElement = this.canvas.append('g').data([this]).attr('class', 'sequence-item').attr('data-testid', 'sequence-item').attr('data-symbol-id', this.node.monomer.id).attr('data-chain-id', this.chain.id).attr('data-symbol-alias', this.symbolToDisplay).attr('data-side-connection-number', this.node.monomers.reduce((acc, monomer) => acc + monomer.covalentBonds.filter(bond => bond instanceof PolymerBond.PolymerBond && bond.isSideChainConnection).length, 0)).attr('data-has-left-connection', Boolean(this.node.firstMonomerInNode.attachmentPointsToBonds.R1)).attr('data-has-right-connection', Boolean(this.node.lastMonomerInNode.attachmentPointsToBonds.R2)).attr('data-hydrogen-connection-number', this.node.monomers.reduce((acc, monomer) => acc + monomer.hydrogenBonds.length, 0)).attr('data-isAntisense', this.isAntisenseNode).attr('data-nodeIndexOverall', this.nodeIndexOverall).attr('transition', 'transform 0.2s').attr('transform', `translate(${this.scaledMonomerPositionForSequence.x}, ${this.scaledMonomerPositionForSequence.y})`);
    if (this.isSequenceEditModeTurnedOn || this.isSingleEmptyNode) {
      rootElement.attr('pointer-events', 'all').attr('cursor', 'text');
    }
    return rootElement;
  }
  appendBackgroundElement() {
    const backgroundElement = this.rootElement?.append('rect').attr('width', 16).attr('height', 20).attr('y', -16).attr('x', -2).attr('rx', 2).attr('data-element-type', 'background').attr('cursor', this.isSequenceEditModeTurnedOn || this.isSingleEmptyNode ? 'text' : 'default');
    backgroundElement?.attr('fill', 'transparent');
    return backgroundElement;
  }
  appendSpacerElement() {
    const spacerGroupElement = this.rootElement?.append('g').attr('transform', 'translate(14, -16)').attr('data-element-type', 'spacer');
    spacerGroupElement?.append('rect').attr('width', 4).attr('height', 20).attr('cursor', this.isSequenceEditInRnaBuilderModeTurnedOn ? 'default' : 'text').attr('fill', 'transparent');
    return spacerGroupElement;
  }
  get nthSeparationInRow() {
    return 10;
  }
  get isAntisenseNode() {
    return this.node === this.twoStrandedNode?.antisenseNode;
  }
  get hasAntisenseInChain() {
    return Boolean(this.twoStrandedNode.antisenseNode);
  }
  getNodeIndexInSubgroup() {
    let nodeIndex = 0;
    this.chain.subChains.some(subChain => {
      if (!this.isSubChainNode(this.node)) return false;
      const nodeIndexInSubChain = subChain.nodes.indexOf(this.node);
      if (nodeIndexInSubChain === -1) return false;
      const nonLinkerNodeGroups = subChain.nodes.reduce((groups, node) => {
        if (node instanceof LinkerSequenceNode.LinkerSequenceNode || node.monomer instanceof Phosphate.Phosphate || this.checkIfNodeIsAmbiguousMonomerNotPeptide(node)) {
          if (groups[groups.length - 1].length > 0) {
            groups.push([]);
          }
        } else {
          groups[groups.length - 1].push(node);
        }
        return groups;
      }, [[]]);
      const currentGroup = nonLinkerNodeGroups.find(group => group.includes(this.node));
      if (!currentGroup) return false;
      nodeIndex = currentGroup.indexOf(this.node) + 1;
      return true;
    });
    return nodeIndex;
  }
  get counterNumber() {
    const antisenseNodeIndex = this.twoStrandedNode?.antisenseNodeIndex;
    const senseNodeIndex = this.twoStrandedNode?.senseNodeIndex;
    let numberToDisplay;
    const calculateNumberToDisplay = subChain => {
      if (!this.isSubChainNode(this.node)) return false;
      const nodeIndex = subChain.nodes.indexOf(this.node);
      if (nodeIndex === -1) return false;
      if (this.node.monomer instanceof Phosphate.Phosphate) return false;
      const linkerNodeIndex = subChain.nodes.findIndex(node => node instanceof LinkerSequenceNode.LinkerSequenceNode);
      const phosphateNodeIndex = subChain.nodes.findIndex(({
        monomer
      }) => monomer instanceof Phosphate.Phosphate);
      const ambiguousMonomerNonPeptideNodeIndex = subChain.nodes.findIndex(this.checkIfNodeIsAmbiguousMonomerNotPeptide);
      if (linkerNodeIndex !== -1 || phosphateNodeIndex !== -1 || ambiguousMonomerNonPeptideNodeIndex !== -1) {
        if (linkerNodeIndex < nodeIndex || phosphateNodeIndex < nodeIndex || ambiguousMonomerNonPeptideNodeIndex < nodeIndex) {
          numberToDisplay = this.getNodeIndexInSubgroup();
        } else {
          numberToDisplay = nodeIndex + 1;
        }
      } else if (nodeIndex === 0 || nodeIndex === subChain.nodes.length - 1 || nodeIndex === subChain.nodes.length - 2 && subChain.nodes[subChain.nodes.length - 1].monomer instanceof Phosphate.Phosphate || this.isNthNodeInChain) {
        numberToDisplay = nodeIndex + 1;
      }
      return numberToDisplay !== undefined;
    };
    this.chain.subChains.some(calculateNumberToDisplay);
    if (_.isNumber(numberToDisplay)) {
      return numberToDisplay;
    }
    if (this.isAntisenseNode && _.isNumber(antisenseNodeIndex)) {
      return antisenseNodeIndex + 1;
    }
    return senseNodeIndex + 1;
  }
  appendCounterElement(rootElement) {
    return rootElement.append('text').attr('x', '2').attr('y', this.node.monomer.monomerItem.isAntisense ? '24' : '-24').text(this.counterNumber).attr('font-family', 'Courier New').attr('font-size', '12px').attr('font-weight', '700').attr('style', 'user-select: none').attr('fill', '#7C7C7F');
  }
  redrawCounter(editingNodeIndexOverall) {
    if (!this.rootElement) {
      return;
    }
    this.counterElement?.remove();
    this.counterElement = undefined;
    if (this.needDisplayCounter(editingNodeIndexOverall)) {
      this.counterElement = this.appendCounterElement(this.rootElement);
    }
  }
  needDisplayCounter(editingNodeIndexOverall) {
    return !this.inIgnoreList(this.node) &&
    !this.isSubChainNodeBeginningOfChain && (
    this.isBeginningOfSubChain || this.isLastInSubChain || this.currentNodeNearBreakingNode || (!this.isSyncEditMode || !this.hasAntisenseInChain || !(this.counterNumber > 9 && (this.isNextSymbolEditing(editingNodeIndexOverall) || this.isEditingSymbol(editingNodeIndexOverall)))) && (this.isNthNodeInChain || this.isLastMonomerInChain));
  }
  checkIfNodeIsAmbiguousMonomerPeptide(node) {
    return node instanceof AmbiguousMonomerSequenceNode.AmbiguousMonomerSequenceNode && node.monomer.monomerClass === monomers.MONOMER_CONST.AMINO_ACID;
  }
  checkIfNodeIsAmbiguousMonomerNotPeptide(node) {
    return node instanceof AmbiguousMonomerSequenceNode.AmbiguousMonomerSequenceNode && node.monomer.monomerClass !== monomers.MONOMER_CONST.AMINO_ACID;
  }
  get currentNodeNearBreakingNode() {
    return this.chain.subChains.some(subChain => {
      if (!this.isSubChainNode(this.node) || this.checkIfNodeIsAmbiguousMonomerPeptide(this.node)) return false;
      const nodeIndex = subChain.nodes.indexOf(this.node);
      if (nodeIndex === -1) return false;
      return nodeIndex > 0 && subChain.nodes[nodeIndex - 1] instanceof LinkerSequenceNode.LinkerSequenceNode || nodeIndex < subChain.nodes.length - 1 && subChain.nodes[nodeIndex + 1] instanceof LinkerSequenceNode.LinkerSequenceNode || nodeIndex > 0 && this.checkIfNodeIsAmbiguousMonomerNotPeptide(subChain.nodes[nodeIndex - 1]) || nodeIndex < subChain.nodes.length - 1 && this.checkIfNodeIsAmbiguousMonomerNotPeptide(subChain.nodes[nodeIndex + 1]);
    });
  }
  inIgnoreList(node) {
    return (
      node instanceof LinkerSequenceNode.LinkerSequenceNode ||
      node instanceof EmptySequenceNode.EmptySequenceNode || node instanceof BackBoneSequenceNode.BackBoneSequenceNode ||
      this.checkIfNodeIsAmbiguousMonomerNotPeptide(this.node) ||
      node.monomer instanceof Phosphate.Phosphate ||
      node.monomer instanceof UnresolvedMonomer.UnresolvedMonomer
    );
  }
  get subChainWithNode() {
    if (!this.isSubChainNode(this.node)) return null;
    const subChain = this.chain.subChains.find(subChain => {
      if (!this.isSubChainNode(this.node)) return false;
      return subChain.nodes.includes(this.node);
    });
    if (!subChain) return null;
    return subChain;
  }
  get ignoredNodesBeforeFirstNodeInSubChain() {
    if (!this.isSubChainNode(this.node)) return [];
    if (!this.subChainWithNode) return [];
    const nodeIndex = this.subChainWithNode.nodes.indexOf(this.node);
    if (nodeIndex === -1) return [];
    const nodesBefore = this.subChainWithNode.nodes.slice(0, nodeIndex);
    if (nodesBefore.some(node => !this.inIgnoreList(node))) {
      return [];
    }
    return nodesBefore;
  }
  get hasOnlyIgnoredNodesBeforeNodeInSubChain() {
    return !!this.ignoredNodesBeforeFirstNodeInSubChain.length;
  }
  get ignoredNodesAfterLastNodeInSubChain() {
    if (!this.isSubChainNode(this.node)) return [];
    if (!this.subChainWithNode) return [];
    const nodeIndex = this.subChainWithNode.nodes.indexOf(this.node);
    if (nodeIndex === -1) return [];
    const nodesAfter = this.subChainWithNode.nodes.slice(nodeIndex + 1);
    if (nodesAfter.some(node => !this.inIgnoreList(node))) {
      return [];
    }
    return nodesAfter;
  }
  get hasOnlyIgnoredNodesAfterNodeInChain() {
    return !!this.ignoredNodesAfterLastNodeInSubChain.length;
  }
  get isSubChainNodeBeginningOfChain() {
    return this.isSubChainNode(this.node) && !this.inIgnoreList(this.node) && this.isNodeInFirstSubChain && this.isBeginningOfSubChain;
  }
  get isBeginningOfChain() {
    return this.monomerIndexInChain === 0;
  }
  get isNodeInFirstSubChain() {
    if (!this.isSubChainNode(this.node)) return false;
    return this.chain.subChains[0].nodes.indexOf(this.node) !== -1;
  }
  get isBeginningOfSubChain() {
    return this.chain.subChains.some(subChain => {
      const firstNode = subChain.nodes[0];
      return !this.inIgnoreList(this.node) && (firstNode === this.node || this.hasOnlyIgnoredNodesBeforeNodeInSubChain);
    });
  }
  get isLastInSubChain() {
    return this.chain.subChains.some(subChain => {
      const lastNode = subChain.nodes[subChain.nodes.length - 1];
      return !this.inIgnoreList(this.node) && (this.node === lastNode || this.hasOnlyIgnoredNodesAfterNodeInChain);
    });
  }
  get isNthNodeInChain() {
    return this.isAntisenseNode ? (this.monomerIndexInChain + 1) % this.nthSeparationInRow === 1 : (this.monomerIndexInChain + 1) % this.nthSeparationInRow === 0;
  }
  showCaret(xOffset = CARET_X_OFFSET_BEFORE_NODE) {
    this.caretElement = this.spacerElement?.append('g');
    if (this.isSyncEditMode && this.isAntisenseNode) {
      this.caretElement?.append('path').attr('d', 'M4.80005 1L8.43402 7.29423L1.16607 7.29423L4.80005 1Z').attr('fill', '#fff').attr('transform', `translate(
          ${-21},
          ${20}
          )`).attr('stroke', '#7C7C7F');
      this.caretElement?.append('path').attr('d', 'M4.80005 1L8.43402 7.29423L1.16607 7.29423L4.80005 1Z').attr('fill', '#fff').attr('transform', 'translate(-12 -34) rotate(180)').attr('stroke', '#7C7C7F');
    }
    if (this.isAntisenseEditMode ? this.isAntisenseNode : !this.isAntisenseNode) {
      this.caretElement?.append('line').attr('x1', xOffset).attr('y1', -1).attr('x2', xOffset).attr('y2', 21).attr('stroke', '#333').attr('class', 'blinking');
    }
  }
  showCaretAfterNode() {
    this.showCaret(CARET_X_OFFSET_AFTER_NODE);
  }
  removeCaret() {
    this.caretElement?.remove();
    this.caretElement = undefined;
  }
  redrawCaret(editingNodeIndexOverall, afterRowEnd = false) {
    this.removeCaret();
    if (this.isSequenceEditModeTurnedOn && this.isEditingSymbol(editingNodeIndexOverall) || this.isSingleEmptyNode) {
      if (afterRowEnd) {
        this.showCaretAfterNode();
      } else {
        this.showCaret();
      }
    }
  }
  redrawBackgroundElementColor() {
    this.backgroundElement?.attr('fill', this.isSequenceEditModeTurnedOn || this.isSingleEmptyNode ? '#FF7A001A' : 'transparent');
  }
  appendChainStartArrow() {
    const arrowElement = this.rootElement?.append('use').attr('x', -17).attr('y', -27).attr('data-testid', 'sequence-start-arrow').attr('href', `#${CHAIN_START_ARROW_SYMBOL_ID}`);
    if (this.isAntisenseNode) {
      arrowElement?.attr('transform', 'rotate(180, -11, -6)');
    }
  }
  drawGreyOverlay() {
    this.rootElement?.attr('opacity', '0.2');
  }
  show() {
    this.rootElement = this.appendRootElement();
    if (this.isBeginningOfChain && this.isSequenceEditModeTurnedOn || this.isSingleEmptyNode) {
      this.appendChainStartArrow();
    }
    this.spacerElement = this.appendSpacerElement();
    this.backgroundElement = this.appendBackgroundElement();
    this.redrawCaret();
    this.textElement = this.rootElement.append('text').text(this.symbolToDisplay).attr('font-family', 'Courier New').attr('font-size', '20px').attr('font-weight', '700').attr('fill', this.isSequenceEditInRnaBuilderModeTurnedOn ? '24545A' : '#333333').attr('style', 'user-select: none;').attr('data-element-type', 'text').attr('cursor', this.isSequenceEditModeTurnedOn || this.isSingleEmptyNode ? 'text' : 'default');
    this.redrawCounter();
    this.drawSelection();
    if (this.isSequenceEditInRnaBuilderModeTurnedOn && !this.node.monomer.selected || !this.isSyncEditMode && this.isSequenceEditModeTurnedOn && this.hasAntisenseInChain && (this.isAntisenseNode && !this.isAntisenseEditMode || !this.isAntisenseNode && this.isAntisenseEditMode)) {
      this.drawGreyOverlay();
    }
  }
  drawSelection() {
    if (!this.rootElement) {
      return;
    }
    if (this.node.monomer.selected && !this.isSingleEmptyNode) {
      this.appendSelection();
      this.raiseElement();
    } else {
      this.removeSelection();
    }
    if (this.node.modified) {
      this.drawModification();
    }
  }
  appendSelection() {
    this.selectionRectangle = this.selectionRectangle || this.rootElement?.insert('rect', ':first-child');
    if (this.isSequenceEditInRnaBuilderModeTurnedOn) {
      this.selectionRectangle?.attr('fill', '#99D6DC').attr('x', -3).attr('y', -21).attr('width', 18).attr('height', 30).attr('rx', 3).attr('class', 'dynamic-element');
    } else {
      this.selectionRectangle?.attr('fill', constants.SELECTION_COLOR).attr('x', -4).attr('y', -16).attr('width', 20).attr('height', 20).attr('class', 'dynamic-element');
    }
    this.backgroundElement?.attr('fill', 'none');
  }
  removeSelection() {
    this.selectionRectangle?.remove();
    this.selectionRectangle = undefined;
  }
  raiseElement() {
    this.selectionRectangle?.lower();
  }
  remove() {
    this.rootElement?.remove();
    this.rootElement = undefined;
    this.removeSelection();
  }
  setEnumeration() {
  }
  redrawEnumeration() {
  }
  redrawAttachmentPoints() {
  }
  redrawAttachmentPointsCoordinates() {
  }
  get enumeration() {
    return null;
  }
  redrawChainBeginning() {
  }
  hoverAttachmentPoint() {
  }
  updateAttachmentPoints() {
  }
  drawBackgroundElementHover() {
    if (this.isSequenceEditModeTurnedOn || this.isSingleEmptyNode) {
      return;
    }
    if (this.node.monomer.selected) {
      this.selectionRectangle?.attr('fill', '#35f073');
    } else {
      this.backgroundElement?.attr('fill', '#E1E8E9');
    }
    if (this.node.modified) {
      this.drawModification();
    }
  }
  removeBackgroundElementHover() {
    if (this.node.monomer.selected) {
      this.selectionRectangle?.attr('fill', this.isSequenceEditInRnaBuilderModeTurnedOn ? '#99D6DC' : constants.SELECTION_COLOR);
    } else {
      this.backgroundElement?.attr('fill', 'none');
    }
    if (this.node.modified) {
      this.drawModification();
    }
  }
  isSubChainNode(node) {
    return node?.monomers !== undefined;
  }
  setAntisenseNodeRenderer(antisenseNodeRenderer) {
    this.antisenseNodeRenderer = antisenseNodeRenderer;
  }
}

exports.BaseSequenceItemRenderer = BaseSequenceItemRenderer;
//# sourceMappingURL=BaseSequenceItemRenderer.js.map
