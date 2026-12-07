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

var EditorHistory = require('../EditorHistory.js');
var editorSingleton = require('../editorSingleton.js');
var BaseMode = require('./BaseMode.js');
var helpers = require('./helpers.js');
var Zoom = require('../tools/Zoom.js');
var BaseSequenceItemRenderer = require('../../render/renderers/sequence/BaseSequenceItemRenderer.js');
var SequenceRenderer = require('../../render/renderers/sequence/SequenceRenderer.js');
var monomers$1 = require('../../../domain/types/monomers.js');
require('../../../domain/types/entities.js');
var Command = require('../../../domain/entities/Command.js');
require('../../../domain/entities/atom.js');
require('../../../domain/constants/elements.js');
require('../../../domain/constants/element.types.js');
require('../../../domain/constants/generics.js');
var chains$1 = require('../../../domain/constants/chains.js');
var monomers = require('../../../domain/constants/monomers.js');
require('../../../domain/entities/bond.js');
require('../../../domain/entities/fragment.js');
require('../../../utilities/runAsyncAction.js');
require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
var assert = require('../../../utilities/assert.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
require('../../../domain/entities/sgroup.js');
var vec2 = require('../../../domain/entities/vec2.js');
require('../../../domain/entities/rxnArrow.js');
require('../../../domain/entities/simpleObject.js');
var _ = require('lodash');
require('../../../domain/entities/text.js');
require('../../../domain/entities/Axis.js');
require('../../formatters/types/ket.js');
require('../../../domain/helpers/monomers.js');
require('../../../domain/entities/multitailArrow.js');
var BaseMonomer = require('../../../domain/entities/BaseMonomer.js');
var Sugar = require('../../../domain/entities/Sugar.js');
var RNABase = require('../../../domain/entities/RNABase.js');
var Phosphate = require('../../../domain/entities/Phosphate.js');
var Nucleoside = require('../../../domain/entities/Nucleoside.js');
var Nucleotide = require('../../../domain/entities/Nucleotide.js');
var types = require('../../../domain/entities/monomer-chains/types.js');
var Chain = require('../../../domain/entities/monomer-chains/Chain.js');
var ChainsCollection = require('../../../domain/entities/monomer-chains/ChainsCollection.js');
var MonomerSequenceNode = require('../../../domain/entities/MonomerSequenceNode.js');
var EmptySequenceNode = require('../../../domain/entities/EmptySequenceNode.js');
var LinkerSequenceNode = require('../../../domain/entities/LinkerSequenceNode.js');
var PolymerBond = require('../../../domain/entities/PolymerBond.js');
var AmbiguousMonomer = require('../../../domain/entities/AmbiguousMonomer.js');
var MonomerToAtomBond = require('../../../domain/entities/MonomerToAtomBond.js');
var BackBoneSequenceNode = require('../../../domain/entities/BackBoneSequenceNode.js');
var DrawingEntitiesManager_replaceMonomer = require('../../../domain/entities/DrawingEntitiesManager.replaceMonomer.js');
require('../../../domain/entities/CoreAtom.js');
var BaseRenderer = require('../../render/renderers/BaseRenderer.js');
var index = require('../operations/modes/index.js');
var rna = require('../../../domain/helpers/rna.js');
var DrawingEntitiesManager = require('../../../domain/entities/DrawingEntitiesManager.js');
var antisenseBaseSync = require('../../../domain/helpers/antisenseBaseSync.js');
var AmbiguousMonomerSequenceNode = require('../../../domain/entities/AmbiguousMonomerSequenceNode.js');
var NewSequenceButton = require('../../render/renderers/sequence/ui-controls/NewSequenceButton.js');
var chains = require('../../../domain/helpers/chains.js');
var types$1 = require('../tools/types.js');
require('../../formatters/formatProperties.js');
require('../../formatters/structFormatter.types.js');
require('../../../domain/serializers/ket/compiledSchema.js');
require('../../render/restruct/reatom.js');
require('../../render/restruct/generalEnumTypes.js');
require('../../render/restruct/showHydrogenLabels.js');
require('../../render/renderers/constants.js');
require('../../render/raphael-ext.js');
require('svgpath');
require('../../render/render.constants.js');
require('../../render/restruct/rergroup.js');
require('../shared/constants.js');
require('paper');
require('lodash/fp');
require('../../render/restruct/remultitailArrow.js');
require('../editorEvents.js');
require('../../../domain/AttachmentPoint.js');
require('../../render/renderers/ChemRenderer.js');
require('../../render/renderers/PeptideRenderer.js');
require('../../render/renderers/PhosphateRenderer.js');
require('../../render/renderers/RNABaseRenderer.js');
require('../../render/renderers/SugarRenderer.js');
require('../../render/renderers/UnsplitNucleotideRenderer.js');
require('../../../domain/serializers/mol/common.js');
require('../../../domain/serializers/mol/utils.js');
var modesRegistry = require('./modesRegistry.js');

const naturalAnalogues = _.uniq([...monomers.rnaDnaNaturalAnalogues, ...monomers.rnaDnaAmbiguousSymbols, ...monomers.peptideNaturalAnalogues, ...monomers.peptideAmbiguousSymbols]);
var Direction;
(function (Direction) {
  Direction["Left"] = "left";
  Direction["Right"] = "right";
})(Direction || (Direction = {}));
function getNodeForStrand(twoStrandedNode, strandType) {
  return strandType === chains$1.STRAND_TYPE.ANTISENSE ? twoStrandedNode?.antisenseNode : twoStrandedNode?.senseNode;
}
function splitSelectionsIntoStrandRuns(selections) {
  const runs = [];
  [chains$1.STRAND_TYPE.SENSE, chains$1.STRAND_TYPE.ANTISENSE].forEach(strandType => {
    selections.forEach(selectionRange => {
      let currentRun;
      selectionRange.forEach(nodeSelection => {
        if (!getNodeForStrand(nodeSelection.node, strandType)?.monomer.selected) {
          currentRun = undefined;
          return;
        }
        if (!currentRun) {
          currentRun = [];
          runs.push({
            strandType,
            selectionRange: currentRun
          });
        }
        currentRun.push(nodeSelection);
      });
    });
  });
  return runs;
}
class SequenceMode extends BaseMode.BaseMode {
  _isEditMode = false;
  _isEditInRNABuilderMode = false;
  _isAntisenseEditMode = false;
  _isSyncEditMode = true;
  isFirstInit = true;
  selectionStarted = false;
  selectionStartCaretPosition = -1;
  mousemoveCounter = 0;
  constructor(previousMode) {
    super('sequence-layout-mode', previousMode);
  }
  get isEditMode() {
    return this._isEditMode;
  }
  set isEditMode(isEditMode) {
    this._isEditMode = isEditMode;
  }
  get isEditInRNABuilderMode() {
    return this._isEditInRNABuilderMode;
  }
  set isEditInRNABuilderMode(isEditInRNABuilderMode) {
    this._isEditInRNABuilderMode = isEditInRNABuilderMode;
  }
  get isAntisenseEditMode() {
    return this._isAntisenseEditMode;
  }
  get isSyncEditMode() {
    return this._isSyncEditMode;
  }
  get needToEditSense() {
    return this.isSyncEditMode || !this.isAntisenseEditMode;
  }
  get needToEditAntisense() {
    return this.isSyncEditMode || this.isAntisenseEditMode;
  }
  turnOnAntisenseEditMode() {
    this._isAntisenseEditMode = true;
    this.initialize(false, false, false);
  }
  turnOffAntisenseEditMode() {
    this._isAntisenseEditMode = false;
    this.initialize(false, false, false);
  }
  setAntisenseEditMode(isAntisenseEditMode) {
    this._isAntisenseEditMode = isAntisenseEditMode;
    this.initialize(false, false, false);
  }
  turnOnSyncEditMode() {
    this._isSyncEditMode = true;
    this.initialize(false, false, false);
  }
  turnOffSyncEditMode() {
    this._isSyncEditMode = false;
    this.initialize(false, false, false);
  }
  resetEditMode() {
    if (this.isEditMode) this.turnOffEditMode();
    this.turnOffAntisenseEditMode();
    this.turnOffSyncEditMode();
  }
  initialize(needScroll = true, needRemoveSelection = true, needReArrangeChains = true, forceRecalculateAntisense = false) {
    const command = super.initialize(needRemoveSelection);
    const editor = editorSingleton.provideEditorInstance();
    editor.drawingEntitiesManager.clearCanvas();
    const needRecalculateOldAntisense = !this.isEditMode || forceRecalculateAntisense;
    const modelChanges = needReArrangeChains ? editor.drawingEntitiesManager.applySnakeLayout(true, false, true, needRecalculateOldAntisense, false) : editor.drawingEntitiesManager.recalculateAntisenseChains(needRecalculateOldAntisense);
    const zoom = Zoom.ZoomTool.instance;
    editor.renderersContainer.update(modelChanges);
    const chainsCollection = editor.drawingEntitiesManager.applyMonomersSequenceLayout();
    const firstMonomerPosition = chainsCollection.firstNode?.monomer.renderer?.scaledMonomerPositionForSequence;
    if (firstMonomerPosition && needScroll && !this.isFirstInit) {
      zoom.scrollTo(firstMonomerPosition);
    }
    this.isFirstInit = false;
    if (this.isEditMode) {
      const drawnStructuresElement = document.querySelector('.drawn-structures');
      const isScrollToTheBottomNeeded = drawnStructuresElement && drawnStructuresElement.getBoundingClientRect().bottom > window.innerHeight;
      if (isScrollToTheBottomNeeded) {
        zoom.scrollToVerticalBottom();
      }
    }
    modelChanges.merge(command);
    return modelChanges;
  }
  turnOnEditMode(sequenceItemRenderer, needToRemoveSelection = true) {
    const editor = editorSingleton.provideEditorInstance();
    if (sequenceItemRenderer) {
      SequenceRenderer.SequenceRenderer.setCaretPositionNextToMonomer(sequenceItemRenderer.node.monomer);
    }
    this.isEditMode = true;
    this.initialize(false, needToRemoveSelection, false);
    editor.events.toggleSequenceEditMode.dispatch(true);
  }
  turnOffEditMode(needToRemoveSelection = true) {
    if (!this.isEditMode) return;
    const editor = editorSingleton.provideEditorInstance();
    this.isEditMode = false;
    this.initialize(false, needToRemoveSelection, true);
    editor.events.toggleSequenceEditMode.dispatch(false);
  }
  turnOnSequenceEditInRNABuilderMode() {
    const editor = editorSingleton.provideEditorInstance();
    this.isEditInRNABuilderMode = true;
    this.initialize(false, false, false);
    editor.events.toggleSequenceEditInRNABuilderMode.dispatch(true);
  }
  turnOffSequenceEditInRNABuilderMode(needToRemoveSelection = true) {
    const editor = editorSingleton.provideEditorInstance();
    this.isEditInRNABuilderMode = false;
    this.initialize(false, needToRemoveSelection, false);
    editor.events.toggleSequenceEditInRNABuilderMode.dispatch(false);
  }
  startNewSequence(eventData) {
    if (editorSingleton.provideEditorInstance()?.isSequenceEditInRNABuilderMode) {
      return;
    }
    const currentChainIndex = this.isEditMode ? SequenceRenderer.SequenceRenderer.currentChainIndex : SequenceRenderer.SequenceRenderer.sequenceViewModel.chains.length - 1;
    const indexOfRowBefore = _.isNumber(eventData?.indexOfRowBefore) ? eventData?.indexOfRowBefore : currentChainIndex;
    if (!this.isEditMode) {
      this.turnOnEditMode();
    }
    SequenceRenderer.SequenceRenderer.startNewSequence(indexOfRowBefore);
    if (SequenceRenderer.SequenceRenderer.caretPosition === -1) {
      SequenceRenderer.SequenceRenderer.setCaretPositionByNode(SequenceRenderer.SequenceRenderer.sequenceViewModel.lastTwoStrandedNode);
    }
  }
  resolveRnaBuilderEntry(editor, labeledNucleoelement, nodeIndexOverall) {
    const sugarMonomerItem = labeledNucleoelement.sugarLabel ? rna.getRnaPartLibraryItem(editor, labeledNucleoelement.sugarLabel, monomers.KetMonomerClass.Sugar) : undefined;
    const baseMonomerItem = labeledNucleoelement.baseLabel ? labeledNucleoelement.rnaBaseMonomerItem ?? rna.getRnaPartLibraryItem(editor, labeledNucleoelement.baseLabel, monomers.KetMonomerClass.Base) : undefined;
    const phosphateMonomerItem = labeledNucleoelement.phosphateLabel ? rna.getRnaPartLibraryItem(editor, labeledNucleoelement.phosphateLabel, monomers.KetMonomerClass.Phosphate) : undefined;
    const nodeToModify = getNodeForStrand(SequenceRenderer.SequenceRenderer.getNodeByPointer(nodeIndexOverall), labeledNucleoelement.strandType);
    return {
      nodeToModify,
      sugarMonomerItem,
      baseMonomerItem,
      phosphateMonomerItem
    };
  }
  countMirroredBaseChanges(updatedSelection) {
    const editor = editorSingleton.provideEditorInstance();
    const rewrittenPartners = new Set();
    for (const labeledNucleoelement of updatedSelection) {
      const {
        nodeIndexOverall
      } = labeledNucleoelement;
      if (nodeIndexOverall === undefined) {
        return 0;
      }
      const {
        nodeToModify,
        baseMonomerItem
      } = this.resolveRnaBuilderEntry(editor, labeledNucleoelement, nodeIndexOverall);
      if (!baseMonomerItem || !(nodeToModify instanceof Nucleotide.Nucleotide || nodeToModify instanceof Nucleoside.Nucleoside) || !nodeToModify.rnaBase) {
        continue;
      }
      const target = antisenseBaseSync.resolveMirroredBaseTarget({
        editedBase: nodeToModify.rnaBase,
        previousNaturalAnalogue: antisenseBaseSync.getMonomerNaturalAnalogue(nodeToModify.rnaBase),
        newBaseMonomerItem: baseMonomerItem,
        isSyncEditMode: this.isSyncEditMode
      });
      if (target && rna.getRnaPartLibraryItem(editor, target.targetLabel, monomers.KetMonomerClass.Base)) {
        rewrittenPartners.add(target.partner);
      }
    }
    return rewrittenPartners.size;
  }
  modifySequenceInRnaBuilder(updatedSelection) {
    const editor = editorSingleton.provideEditorInstance();
    const history = EditorHistory.EditorHistory.getInstance(editor);
    const modelChanges = new Command.Command();
    for (const labeledNucleoelement of updatedSelection) {
      const nodeIndexOverall = labeledNucleoelement.nodeIndexOverall;
      if (nodeIndexOverall === undefined) return;
      const {
        nodeToModify,
        sugarMonomerItem,
        baseMonomerItem,
        phosphateMonomerItem
      } = this.resolveRnaBuilderEntry(editor, labeledNucleoelement, nodeIndexOverall);
      if (nodeToModify instanceof Nucleotide.Nucleotide || nodeToModify instanceof Nucleoside.Nucleoside) {
        if (nodeToModify && sugarMonomerItem) {
          modelChanges.merge(editor.drawingEntitiesManager.modifyMonomerItem(nodeToModify.sugar, sugarMonomerItem));
        }
        if (nodeToModify.rnaBase && baseMonomerItem) {
          const editedBase = nodeToModify.rnaBase;
          const previousNaturalAnalogue = antisenseBaseSync.getMonomerNaturalAnalogue(editedBase);
          const partnerBeforeEdit = antisenseBaseSync.getHydrogenBondedPartner(editedBase);
          const wasEditedBaseEligible = antisenseBaseSync.isBaseEligibleForDuplexSync(editedBase);
          if (editedBase.monomerItem.isAmbiguous || baseMonomerItem.isAmbiguous) {
            modelChanges.merge(DrawingEntitiesManager_replaceMonomer.replaceMonomer(editor.drawingEntitiesManager, editedBase, baseMonomerItem));
          } else {
            modelChanges.merge(editor.drawingEntitiesManager.modifyMonomerItem(editedBase, baseMonomerItem));
          }
          const mirroredBaseCommand = antisenseBaseSync.createMirroredBaseCommand({
            drawingEntitiesManager: editor.drawingEntitiesManager,
            editedBase,
            previousNaturalAnalogue,
            newBaseMonomerItem: baseMonomerItem,
            isSyncEditMode: this.isSyncEditMode,
            resolveBaseLibraryItem: label => rna.getRnaPartLibraryItem(editor, label, monomers.KetMonomerClass.Base),
            partner: partnerBeforeEdit,
            wasEditedBaseEligible
          });
          if (mirroredBaseCommand) {
            modelChanges.merge(mirroredBaseCommand);
          }
        }
      }
      if (nodeToModify && phosphateMonomerItem) {
        if (nodeToModify instanceof Nucleotide.Nucleotide) {
          modelChanges.merge(editor.drawingEntitiesManager.modifyMonomerItem(nodeToModify.phosphate, phosphateMonomerItem));
        } else if (nodeToModify instanceof Nucleoside.Nucleoside) {
          const sugarR2 = nodeToModify.sugar.attachmentPointsToBonds.R2;
          if (sugarR2 instanceof MonomerToAtomBond.MonomerToAtomBond) {
            return;
          }
          const nextMonomerInSameChain = sugarR2?.secondMonomer;
          if (sugarR2) {
            modelChanges.merge(editor.drawingEntitiesManager.deletePolymerBond(sugarR2));
          }
          modelChanges.merge(this.bondNodesThroughNewPhosphate(new vec2.Vec2(0, 0), nodeToModify.sugar, nextMonomerInSameChain, labeledNucleoelement.phosphateLabel));
        } else if (nodeToModify.monomer instanceof Phosphate.Phosphate) {
          modelChanges.merge(editor.drawingEntitiesManager.modifyMonomerItem(nodeToModify.monomer, phosphateMonomerItem));
        }
      }
    }
    modelChanges.addOperation(new index.ReinitializeModeOperation());
    editor.renderersContainer.update(modelChanges);
    history.update(modelChanges);
  }
  click(event) {
    if (this.isEditInRNABuilderMode) return;
    const eventData = event.target?.__data__;
    const isClickedOnSequenceItem = eventData instanceof BaseSequenceItemRenderer.BaseSequenceItemRenderer;
    if (this.isEditMode && isClickedOnSequenceItem) {
      this.unselectAllEntities();
    }
  }
  doubleClickOnSequenceItem(event) {
    if (this.isEditInRNABuilderMode) {
      return;
    }
    const eventData = event.target?.__data__;
    this.turnOnEditMode(eventData, false);
  }
  mousedownBetweenSequenceItems(event) {
    if (this.isEditInRNABuilderMode) {
      return;
    }
    const eventData = event.target?.__data__;
    this.turnOnEditMode(eventData);
    this.setAntisenseEditMode(Boolean(eventData.isAntisenseNode));
  }
  mousedown(event) {
    if (this.isEditInRNABuilderMode) {
      editorSingleton.provideEditorInstance().events.cancelSequenceEditInRNABuilderMode.dispatch();
      return;
    }
    const eventData = event.target?.__data__;
    const isClickedOnEmptyPlace = !(eventData instanceof NewSequenceButton.NewSequenceButton || eventData instanceof BaseRenderer.BaseRenderer);
    const isEventOnSequenceItem = eventData instanceof BaseSequenceItemRenderer.BaseSequenceItemRenderer;
    if (isClickedOnEmptyPlace) {
      this.turnOffEditMode();
      return;
    }
    if (this.isEditMode && isEventOnSequenceItem && !event.shiftKey) {
      let sequenceItemBoundingBox = eventData.rootBoundingClientRect;
      if (!sequenceItemBoundingBox) {
        sequenceItemBoundingBox = SequenceRenderer.SequenceRenderer.getRendererByMonomer(eventData.node.monomer)?.rootBoundingClientRect;
      }
      if (!sequenceItemBoundingBox) {
        return;
      }
      const isRightSideOfSequenceItemClicked = sequenceItemBoundingBox ? event.clientX > sequenceItemBoundingBox.x + sequenceItemBoundingBox.width / 2 : false;
      SequenceRenderer.SequenceRenderer.setCaretPositionByMonomer(eventData.node.monomer);
      if (isRightSideOfSequenceItemClicked) {
        SequenceRenderer.SequenceRenderer.moveCaretForwardOrToRowEnd();
      }
      SequenceRenderer.SequenceRenderer.resetLastUserDefinedCaretPosition();
      this.unselectAllEntities();
      this.selectionStarted = true;
      this.selectionStartCaretPosition = SequenceRenderer.SequenceRenderer.caretPosition;
      this.setAntisenseEditMode(Boolean(eventData.isAntisenseNode));
    }
  }
  mousemove(event) {
    if (this.isEditInRNABuilderMode) return;
    const eventData = event.target?.__data__;
    if (this.isEditMode && eventData instanceof BaseSequenceItemRenderer.BaseSequenceItemRenderer && this.selectionStarted && this.mousemoveCounter > 1) {
      const editor = editorSingleton.provideEditorInstance();
      SequenceRenderer.SequenceRenderer.setCaretPositionBySequenceItemRenderer(eventData);
      let startCaretPosition = this.selectionStartCaretPosition;
      let endCaretPosition = SequenceRenderer.SequenceRenderer.caretPosition;
      if (this.selectionStartCaretPosition > SequenceRenderer.SequenceRenderer.caretPosition) {
        startCaretPosition = SequenceRenderer.SequenceRenderer.caretPosition;
        endCaretPosition = this.selectionStartCaretPosition;
      } else {
        SequenceRenderer.SequenceRenderer.setCaretPosition(SequenceRenderer.SequenceRenderer.caretPosition + 1);
        endCaretPosition++;
      }
      const monomers = SequenceRenderer.SequenceRenderer.getMonomersByCaretPositionRange(startCaretPosition, endCaretPosition);
      this.unselectAllEntities();
      const {
        command: modelChanges
      } = editor.drawingEntitiesManager.getAllSelectedEntitiesForEntities(monomers);
      const moveCaretOperation = new index.RestoreSequenceCaretPositionOperation(this.selectionStartCaretPosition, SequenceRenderer.SequenceRenderer.caretPosition, position => SequenceRenderer.SequenceRenderer.setCaretPosition(position));
      modelChanges.addOperation(moveCaretOperation);
      editor.renderersContainer.update(modelChanges);
    }
    if (this.selectionStarted) {
      this.mousemoveCounter++;
    }
  }
  mouseup() {
    if (this.isEditInRNABuilderMode) return;
    if (this.selectionStarted) {
      this.selectionStarted = false;
    }
    if (this.isEditMode) {
      SequenceRenderer.SequenceRenderer.resetLastUserDefinedCaretPosition();
    }
    this.mousemoveCounter = 0;
  }
  bondNodesThroughNewPhosphate(position, previousMonomer, nextMonomer, phosphate) {
    const editor = editorSingleton.provideEditorInstance();
    const phosphateLibraryItem = rna.getRnaPartLibraryItem(editor, phosphate ?? monomers.RNA_DNA_NON_MODIFIED_PART.PHOSPHATE);
    assert.assert(phosphateLibraryItem);
    const modelChanges = editor.drawingEntitiesManager.addMonomer(phosphateLibraryItem, position);
    const additionalPhosphate = modelChanges.operations[0].monomer;
    modelChanges.merge(this.tryToCreatePolymerBond(previousMonomer, additionalPhosphate));
    if (nextMonomer) {
      modelChanges.merge(this.tryToCreatePolymerBond(additionalPhosphate, nextMonomer));
    }
    return modelChanges;
  }
  handlePeptideNodeAddition(enteredSymbol, newNodePosition, nextNodeToConnect, previousNodeToConnect) {
    const modelChanges = new Command.Command();
    const editor = editorSingleton.provideEditorInstance();
    const newPeptideLibraryItem = rna.getPeptideLibraryItem(editor, enteredSymbol);
    if (!newPeptideLibraryItem) {
      return undefined;
    }
    const peptideAddCommand = editor.drawingEntitiesManager.addMonomer(newPeptideLibraryItem, newNodePosition);
    const newPeptide = peptideAddCommand.operations[0].monomer;
    const newPeptideNode = newPeptide instanceof AmbiguousMonomer.AmbiguousMonomer ? new AmbiguousMonomerSequenceNode.AmbiguousMonomerSequenceNode(newPeptide) : new MonomerSequenceNode.MonomerSequenceNode(newPeptide);
    modelChanges.merge(peptideAddCommand);
    modelChanges.merge(this.insertNewSequenceFragment(newPeptideNode, nextNodeToConnect instanceof BackBoneSequenceNode.BackBoneSequenceNode ? nextNodeToConnect.secondConnectedNode : nextNodeToConnect, previousNodeToConnect instanceof BackBoneSequenceNode.BackBoneSequenceNode ? previousNodeToConnect.firstConnectedNode : previousNodeToConnect));
    return {
      modelChanges,
      node: newPeptideNode
    };
  }
  handleRnaDnaNodeAddition(enteredSymbol, newNodePosition, nextNodeToConnect, previousNodeToConnect) {
    const editor = editorSingleton.provideEditorInstance();
    const modelChanges = new Command.Command();
    const creationResult = nextNodeToConnect instanceof Nucleotide.Nucleotide || nextNodeToConnect instanceof Nucleoside.Nucleoside || nextNodeToConnect instanceof BackBoneSequenceNode.BackBoneSequenceNode && (nextNodeToConnect.secondConnectedNode instanceof Nucleotide.Nucleotide || nextNodeToConnect.secondConnectedNode instanceof Nucleoside.Nucleoside) ? Nucleotide.Nucleotide.createOnCanvas(enteredSymbol, newNodePosition, rna.getSugarBySequenceType(editor.sequenceTypeEnterMode)) : Nucleoside.Nucleoside.createOnCanvas(enteredSymbol, newNodePosition, rna.getSugarBySequenceType(editor.sequenceTypeEnterMode));
    if (!creationResult) {
      return;
    }
    const {
      modelChanges: addedNodeModelChanges,
      node: nodeToAdd
    } = creationResult;
    if (!addedNodeModelChanges || !nodeToAdd) {
      return undefined;
    }
    modelChanges.merge(addedNodeModelChanges);
    modelChanges.merge(this.insertNewSequenceFragment(nodeToAdd, nextNodeToConnect instanceof BackBoneSequenceNode.BackBoneSequenceNode ? nextNodeToConnect.secondConnectedNode : nextNodeToConnect, previousNodeToConnect instanceof BackBoneSequenceNode.BackBoneSequenceNode ? previousNodeToConnect.firstConnectedNode : previousNodeToConnect));
    return {
      modelChanges,
      node: nodeToAdd
    };
  }
  connectNodes(firstNodeToConnect, secondNodeToConnect, modelChanges, newNodePosition, addPhosphateIfNeeded = true) {
    if (!firstNodeToConnect || firstNodeToConnect instanceof EmptySequenceNode.EmptySequenceNode || !secondNodeToConnect || secondNodeToConnect instanceof EmptySequenceNode.EmptySequenceNode) {
      return;
    }
    const editor = editorSingleton.provideEditorInstance();
    const nodeR2Bond = firstNodeToConnect.lastMonomerInNode.attachmentPointsToBonds?.R2;
    const nextNodeR1Bond = secondNodeToConnect?.firstMonomerInNode?.attachmentPointsToBonds.R1;
    if (nodeR2Bond || nextNodeR1Bond) {
      editor.events.error.dispatch('No available attachment points to establish bonds for merge.');
      return;
    }
    if (addPhosphateIfNeeded && firstNodeToConnect instanceof Nucleoside.Nucleoside && (secondNodeToConnect instanceof Nucleotide.Nucleotide && !secondNodeToConnect.isFiveEndPhosphate || secondNodeToConnect instanceof Nucleoside.Nucleoside || secondNodeToConnect instanceof MonomerSequenceNode.MonomerSequenceNode && secondNodeToConnect.monomer instanceof Phosphate.Phosphate && secondNodeToConnect.monomer.hydrogenBonds.length)) {
      modelChanges.merge(this.bondNodesThroughNewPhosphate(newNodePosition, firstNodeToConnect.lastMonomerInNode, secondNodeToConnect.firstMonomerInNode));
    } else {
      modelChanges.merge(this.tryToCreatePolymerBond(firstNodeToConnect.lastMonomerInNode, secondNodeToConnect.firstMonomerInNode));
    }
  }
  deleteBondToNextNodeInChain(node, modelChanges) {
    const editor = editorSingleton.provideEditorInstance();
    const nodeR2Bond = node?.lastMonomerInNode.attachmentPointsToBonds.R2;
    if (!nodeR2Bond || nodeR2Bond instanceof MonomerToAtomBond.MonomerToAtomBond) {
      return;
    }
    modelChanges.merge(editor.drawingEntitiesManager.deletePolymerBond(nodeR2Bond));
  }
  finishNodesDeletion(modelChanges, previousCaretPosition, newCaretPosition) {
    const editor = editorSingleton.provideEditorInstance();
    const history = EditorHistory.EditorHistory.getInstance(editor);
    const moveCaretOperation = new index.RestoreSequenceCaretPositionOperation(previousCaretPosition, _.isNumber(newCaretPosition) ? newCaretPosition : SequenceRenderer.SequenceRenderer.caretPosition, position => SequenceRenderer.SequenceRenderer.setCaretPosition(position));
    modelChanges.addOperation(new index.ReinitializeModeOperation());
    editor.renderersContainer.update(modelChanges);
    modelChanges.addOperation(moveCaretOperation);
    history.update(modelChanges);
    this.selectionStartCaretPosition = -1;
    SequenceRenderer.SequenceRenderer.resetLastUserDefinedCaretPosition();
  }
  tryToCreatePolymerBond(firstMonomer, secondMonomer) {
    const editor = editorSingleton.provideEditorInstance();
    const isConnectionPossible = this.areR1R2Free(secondMonomer, firstMonomer);
    if (!isConnectionPossible) {
      this.showMergeWarningModal();
      return new Command.Command();
    }
    return editor.drawingEntitiesManager.createPolymerBond(firstMonomer, secondMonomer, monomers$1.AttachmentPointName.R2, monomers$1.AttachmentPointName.R1);
  }
  splitCurrentChain() {
    const modelChanges = new Command.Command();
    const editor = editorSingleton.provideEditorInstance();
    const editorHistory = EditorHistory.EditorHistory.getInstance(editor);
    const previousTwoStrandedNodeInSameChain = SequenceRenderer.SequenceRenderer.previousNodeInSameChain;
    const currentTwoStrandedNode = SequenceRenderer.SequenceRenderer.currentEdittingNode;
    if (this.needToEditSense && previousTwoStrandedNodeInSameChain?.senseNode) {
      this.deleteBondToNextNodeInChain(previousTwoStrandedNodeInSameChain.senseNode instanceof BackBoneSequenceNode.BackBoneSequenceNode ? previousTwoStrandedNodeInSameChain?.senseNode.firstConnectedNode : previousTwoStrandedNodeInSameChain?.senseNode, modelChanges);
      if (previousTwoStrandedNodeInSameChain?.senseNode instanceof Nucleotide.Nucleotide) {
        modelChanges.addOperation(SequenceRenderer.SequenceRenderer.moveCaretForward());
        modelChanges.merge(editor.drawingEntitiesManager.deleteMonomer(previousTwoStrandedNodeInSameChain.senseNode.lastMonomerInNode));
      }
    }
    if (this.needToEditAntisense && currentTwoStrandedNode?.antisenseNode) {
      this.deleteBondToNextNodeInChain(currentTwoStrandedNode.antisenseNode instanceof BackBoneSequenceNode.BackBoneSequenceNode ? currentTwoStrandedNode.antisenseNode.firstConnectedNode : currentTwoStrandedNode.antisenseNode, modelChanges);
      if (currentTwoStrandedNode?.antisenseNode instanceof Nucleotide.Nucleotide) {
        modelChanges.merge(editor.drawingEntitiesManager.deleteMonomer(currentTwoStrandedNode.antisenseNode.lastMonomerInNode));
      }
    }
    modelChanges.addOperation(new index.ReinitializeModeOperation(true));
    editor.renderersContainer.update(modelChanges);
    editorHistory.update(modelChanges);
  }
  handleNodesDeletion(selections, strandType, monomersBeingDeleted = new Set()) {
    const editor = editorSingleton.provideEditorInstance();
    const modelChanges = new Command.Command();
    selections.forEach(selectionRange => {
      const selectionStartTwoStrandedNode = selectionRange[0].node;
      const selectionEndTwoStrandedNode = selectionRange[selectionRange.length - 1].node;
      const selectionStartNode = chains.getNodeFromTwoStrandedNode(selectionStartTwoStrandedNode, strandType);
      const selectionEndNode = chains.getNodeFromTwoStrandedNode(selectionEndTwoStrandedNode, strandType);
      const twoStrandedNodeBeforeSelection = SequenceRenderer.SequenceRenderer.getPreviousNode(selectionStartTwoStrandedNode);
      const twoStrandedNodeAfterSelection = SequenceRenderer.SequenceRenderer.getNextNode(selectionEndTwoStrandedNode);
      const twoStrandedNodeInSameChainBeforeSelection = SequenceRenderer.SequenceRenderer.getPreviousNodeInSameChain(selectionStartTwoStrandedNode);
      const twoStrandedNodeInSameChainAfterSelection = SequenceRenderer.SequenceRenderer.getNextNodeInSameChain(selectionEndTwoStrandedNode);
      const potentialNodeBeforeSelection = (twoStrandedNodeBeforeSelection && chains.getNodeFromTwoStrandedNode(twoStrandedNodeBeforeSelection, strandType)) ?? undefined;
      let rawNodeBeforeSelection = potentialNodeBeforeSelection;
      if (potentialNodeBeforeSelection instanceof BackBoneSequenceNode.BackBoneSequenceNode) {
        rawNodeBeforeSelection = strandType === chains$1.STRAND_TYPE.SENSE ? potentialNodeBeforeSelection.firstConnectedNode : potentialNodeBeforeSelection.secondConnectedNode;
      }
      const nodeBeforeSelection = rawNodeBeforeSelection && monomersBeingDeleted.has(rawNodeBeforeSelection.lastMonomerInNode) ? undefined : rawNodeBeforeSelection;
      const potentialNodeAfterSelection = (twoStrandedNodeAfterSelection && chains.getNodeFromTwoStrandedNode(twoStrandedNodeAfterSelection, strandType)) ?? undefined;
      let nodeAfterSelection = potentialNodeAfterSelection;
      if (potentialNodeAfterSelection instanceof BackBoneSequenceNode.BackBoneSequenceNode) {
        nodeAfterSelection = strandType === chains$1.STRAND_TYPE.SENSE ? potentialNodeAfterSelection.secondConnectedNode : potentialNodeAfterSelection.firstConnectedNode;
      }
      if (nodeAfterSelection && !(nodeAfterSelection instanceof EmptySequenceNode.EmptySequenceNode) && !(nodeAfterSelection instanceof BackBoneSequenceNode.BackBoneSequenceNode) && monomersBeingDeleted.has(nodeAfterSelection.firstMonomerInNode)) {
        nodeAfterSelection = undefined;
      }
      const potentialNodeInSameChainBeforeSelection = (twoStrandedNodeInSameChainBeforeSelection && chains.getNodeFromTwoStrandedNode(twoStrandedNodeInSameChainBeforeSelection, strandType)) ?? undefined;
      let nodeInSameChainBeforeSelection = potentialNodeInSameChainBeforeSelection;
      if (potentialNodeInSameChainBeforeSelection instanceof BackBoneSequenceNode.BackBoneSequenceNode) {
        nodeInSameChainBeforeSelection = strandType === chains$1.STRAND_TYPE.SENSE ? potentialNodeInSameChainBeforeSelection.firstConnectedNode : potentialNodeInSameChainBeforeSelection.secondConnectedNode;
      }
      const potentialNodeInSameChainAfterSelection = (twoStrandedNodeInSameChainAfterSelection && chains.getNodeFromTwoStrandedNode(twoStrandedNodeInSameChainAfterSelection, strandType)) ?? twoStrandedNodeInSameChainAfterSelection;
      let nodeInSameChainAfterSelection = potentialNodeInSameChainAfterSelection;
      if (potentialNodeInSameChainAfterSelection instanceof BackBoneSequenceNode.BackBoneSequenceNode) {
        nodeInSameChainAfterSelection = potentialNodeInSameChainAfterSelection.secondConnectedNode;
      }
      const previouseNodeInBackbone = strandType === chains$1.STRAND_TYPE.SENSE ? nodeBeforeSelection : nodeAfterSelection;
      if (strandType === chains$1.STRAND_TYPE.ANTISENSE && (selectionStartNode instanceof EmptySequenceNode.EmptySequenceNode && !(selectionStartTwoStrandedNode.senseNode instanceof BackBoneSequenceNode.BackBoneSequenceNode || selectionStartTwoStrandedNode.senseNode instanceof EmptySequenceNode.EmptySequenceNode) || selectionEndNode instanceof EmptySequenceNode.EmptySequenceNode && !(selectionEndTwoStrandedNode.senseNode instanceof BackBoneSequenceNode.BackBoneSequenceNode || selectionEndTwoStrandedNode.senseNode instanceof EmptySequenceNode.EmptySequenceNode))) {
        return;
      }
      if (selectionStartNode instanceof BackBoneSequenceNode.BackBoneSequenceNode || selectionEndNode instanceof BackBoneSequenceNode.BackBoneSequenceNode) {
        const backBoneSequenceNode = selectionStartNode instanceof BackBoneSequenceNode.BackBoneSequenceNode ? selectionStartNode : selectionEndNode;
        const polymerBondToDelete = backBoneSequenceNode.firstConnectedNode.lastMonomerInNode.attachmentPointsToBonds.R2;
        if (!(polymerBondToDelete instanceof PolymerBond.PolymerBond)) {
          return;
        }
        modelChanges.merge(editor.drawingEntitiesManager.deletePolymerBond(polymerBondToDelete));
        if (previouseNodeInBackbone instanceof Nucleotide.Nucleotide) {
          modelChanges.merge(editor.drawingEntitiesManager.deleteMonomer(previouseNodeInBackbone.lastMonomerInNode));
        }
        return;
      }
      if (!nodeInSameChainBeforeSelection && nodeAfterSelection && selectionStartNode && !(nodeAfterSelection instanceof EmptySequenceNode.EmptySequenceNode) && nodeAfterSelection === nodeInSameChainAfterSelection) {
        modelChanges.merge(editor.drawingEntitiesManager.moveMonomer(nodeAfterSelection.monomer, selectionStartNode.monomer.position));
      }
      if (strandType === chains$1.STRAND_TYPE.SENSE) {
        if (!nodeBeforeSelection || nodeBeforeSelection instanceof EmptySequenceNode.EmptySequenceNode) {
          return;
        }
        const sensePhosphateAdditionallyDeleted = nodeBeforeSelection === nodeInSameChainBeforeSelection && nodeBeforeSelection instanceof Nucleotide.Nucleotide && selectionStartNode instanceof Nucleoside.Nucleoside && (!nodeAfterSelection || nodeAfterSelection instanceof EmptySequenceNode.EmptySequenceNode);
        if (sensePhosphateAdditionallyDeleted) {
          modelChanges.merge(editor.drawingEntitiesManager.deleteMonomer(nodeBeforeSelection.lastMonomerInNode));
        }
        if (!nodeAfterSelection || nodeAfterSelection instanceof EmptySequenceNode.EmptySequenceNode || !this.isEditMode && (nodeAfterSelection !== nodeInSameChainAfterSelection || nodeBeforeSelection !== nodeInSameChainBeforeSelection)) {
          return;
        }
        if (nodeBeforeSelection instanceof Nucleoside.Nucleoside && (nodeAfterSelection instanceof Nucleotide.Nucleotide || nodeAfterSelection instanceof Nucleoside.Nucleoside)) {
          modelChanges.merge(this.bondNodesThroughNewPhosphate(this.getNewSequenceItemPosition(nodeBeforeSelection), nodeBeforeSelection.lastMonomerInNode, nodeAfterSelection.firstMonomerInNode));
        } else if (nodeBeforeSelection && nodeAfterSelection) {
          modelChanges.merge(this.tryToCreatePolymerBond(sensePhosphateAdditionallyDeleted ? nodeBeforeSelection.firstMonomerInNode : nodeBeforeSelection.lastMonomerInNode, nodeAfterSelection.firstMonomerInNode));
        }
      } else {
        if (!nodeAfterSelection || nodeAfterSelection instanceof EmptySequenceNode.EmptySequenceNode) {
          return;
        }
        const antisensePhosphateAdditionallyDeleted = nodeAfterSelection === nodeInSameChainAfterSelection && nodeAfterSelection instanceof Nucleotide.Nucleotide && selectionEndNode instanceof Nucleoside.Nucleoside && (!nodeBeforeSelection || nodeBeforeSelection instanceof EmptySequenceNode.EmptySequenceNode);
        if (antisensePhosphateAdditionallyDeleted) {
          modelChanges.merge(editor.drawingEntitiesManager.deleteMonomer(nodeAfterSelection.lastMonomerInNode));
        }
        if (!nodeBeforeSelection || nodeBeforeSelection instanceof EmptySequenceNode.EmptySequenceNode || !this.isEditMode && (nodeBeforeSelection !== nodeInSameChainBeforeSelection || nodeAfterSelection !== nodeInSameChainAfterSelection)) {
          return;
        }
        if (nodeAfterSelection instanceof Nucleoside.Nucleoside && (nodeBeforeSelection instanceof Nucleotide.Nucleotide || nodeBeforeSelection instanceof Nucleoside.Nucleoside)) {
          modelChanges.merge(this.bondNodesThroughNewPhosphate(this.getNewSequenceItemPosition(nodeBeforeSelection), nodeAfterSelection.lastMonomerInNode, nodeBeforeSelection.firstMonomerInNode));
        } else if (nodeBeforeSelection && nodeAfterSelection) {
          modelChanges.merge(this.tryToCreatePolymerBond(antisensePhosphateAdditionallyDeleted ? nodeAfterSelection.firstMonomerInNode : nodeAfterSelection.lastMonomerInNode, nodeBeforeSelection.firstMonomerInNode));
        }
      }
    });
    return modelChanges;
  }
  isNodeExistAndNonEmpty(twoStrandedNode) {
    return twoStrandedNode && !((!twoStrandedNode.senseNode || twoStrandedNode.senseNode instanceof EmptySequenceNode.EmptySequenceNode) && (!twoStrandedNode.antisenseNode || twoStrandedNode.antisenseNode instanceof EmptySequenceNode.EmptySequenceNode));
  }
  get keyboardEventHandlers() {
    const deleteNode = direction => {
      if (this.isEditInRNABuilderMode) return;
      const editor = editorSingleton.provideEditorInstance();
      const nodeToDelete = direction === Direction.Left ? SequenceRenderer.SequenceRenderer.previousNode : SequenceRenderer.SequenceRenderer.getNodeByPointer(SequenceRenderer.SequenceRenderer.caretPosition);
      const caretPosition = direction === Direction.Left ? SequenceRenderer.SequenceRenderer.previousCaretPosition : SequenceRenderer.SequenceRenderer.caretPosition;
      const selections = SequenceRenderer.SequenceRenderer.selections;
      const modelChanges = new Command.Command();
      let nodesToDelete;
      if (selections.length) {
        nodesToDelete = selections;
        const senseNodesToDelete = nodesToDelete.filter(selectionRange => selectionRange.every(nodeSelection => nodeSelection.node.senseNode?.monomer.selected));
        const antisenseNodesToDelete = nodesToDelete.filter(selectionRange => selectionRange.every(nodeSelection => nodeSelection.node.antisenseNode?.monomer.selected));
        const monomersBeingDeleted = new Set(editor.drawingEntitiesManager.selectedMonomers);
        modelChanges.merge(this.deleteSelectedDrawingEntities());
        if (this.needToEditSense) {
          modelChanges.merge(this.handleNodesDeletion(senseNodesToDelete, chains$1.STRAND_TYPE.SENSE, monomersBeingDeleted));
        }
        if (this.needToEditAntisense) {
          modelChanges.merge(this.handleNodesDeletion(antisenseNodesToDelete, chains$1.STRAND_TYPE.ANTISENSE, monomersBeingDeleted));
        }
      } else if (nodeToDelete) {
        const previousNodeInSameChain = SequenceRenderer.SequenceRenderer.previousNodeInSameChain;
        nodesToDelete = [[{
          node: nodeToDelete,
          nodeIndexOverall: caretPosition
        }]];
        if (this.needToEditSense && nodeToDelete.senseNode) {
          if (!(nodeToDelete.senseNode instanceof BackBoneSequenceNode.BackBoneSequenceNode)) {
            nodeToDelete.senseNode.monomers.forEach(monomer => {
              modelChanges.merge(editor.drawingEntitiesManager.deleteMonomer(monomer));
            });
          }
          modelChanges.merge(this.handleNodesDeletion(nodesToDelete, chains$1.STRAND_TYPE.SENSE));
        }
        if (this.needToEditAntisense && nodeToDelete.antisenseNode && (
        !(nodeToDelete.antisenseNode instanceof EmptySequenceNode.EmptySequenceNode) || !previousNodeInSameChain)) {
          nodeToDelete.antisenseNode?.monomers.forEach(monomer => {
            modelChanges.merge(editor.drawingEntitiesManager.deleteMonomer(monomer));
          });
          modelChanges.merge(this.handleNodesDeletion(nodesToDelete, chains$1.STRAND_TYPE.ANTISENSE));
        }
      } else {
        return;
      }
      this.finishNodesDeletion(modelChanges, nodesToDelete[0][0].nodeIndexOverall, nodesToDelete[0][0].nodeIndexOverall);
      if (SequenceRenderer.SequenceRenderer.caretPosition === 0 && SequenceRenderer.SequenceRenderer.chainsCollection.chains.length === 0) {
        this.startNewSequence();
      }
    };
    return {
      delete: {
        shortcut: ['Delete'],
        handler: () => {
          if (this.isEditInRNABuilderMode) return;
          if (!this.isEditMode && SequenceRenderer.SequenceRenderer.selections.length > 0) {
            this.deleteSelection();
          } else {
            deleteNode(Direction.Right);
          }
        }
      },
      backspace: {
        shortcut: ['Backspace'],
        handler: () => {
          if (this.isEditInRNABuilderMode) return;
          if (!this.isEditMode && SequenceRenderer.SequenceRenderer.selections.length > 0) {
            this.deleteSelection();
          } else {
            deleteNode(Direction.Left);
          }
        }
      },
      'turn-off-edit-mode': {
        shortcut: ['Escape'],
        handler: () => {
          if (this.isEditInRNABuilderMode) return;
          if (this.isEditMode) {
            this.turnOffEditMode();
          } else {
            const editor = editorSingleton.provideEditorInstance();
            editor.events.selectSelectionTool.dispatch();
          }
        }
      },
      'start-new-sequence': {
        shortcut: ['Enter'],
        handler: () => {
          if (this.isEditInRNABuilderMode) return;
          this.unselectAllEntities();
          if (this.isNodeExistAndNonEmpty(SequenceRenderer.SequenceRenderer.currentEdittingNode) && this.isNodeExistAndNonEmpty(SequenceRenderer.SequenceRenderer.previousNodeInSameChain)) {
            this.splitCurrentChain();
          } else {
            if (this.isSyncEditMode) {
              this.turnOffAntisenseEditMode();
            }
            this.startNewSequence();
          }
        }
      },
      'break-editting-chain': {
        shortcut: ['Space'],
        handler: () => {
          if (this.isEditInRNABuilderMode) return;
          if (this.isSyncEditMode) return;
          const modelChanges = new Command.Command();
          const editor = editorSingleton.provideEditorInstance();
          const history = EditorHistory.EditorHistory.getInstance(editor);
          const currentTwoStrandedNode = SequenceRenderer.SequenceRenderer.currentEdittingNode;
          const previousTwoStrandedNodeInSameChain = SequenceRenderer.SequenceRenderer.previousNodeInSameChain;
          if (this.isAntisenseEditMode) {
            this.deleteBondToNextNodeInChain(currentTwoStrandedNode?.antisenseNode, modelChanges);
          } else {
            this.deleteBondToNextNodeInChain(previousTwoStrandedNodeInSameChain?.senseNode, modelChanges);
          }
          modelChanges.addOperation(new index.ReinitializeModeOperation(true));
          editor.renderersContainer.update(modelChanges);
          history.update(modelChanges);
        }
      },
      'break-complimentary-chain': {
        shortcut: ['Minus', 'NumpadSubtract'],
        handler: () => {
          if (this.isEditInRNABuilderMode) return;
          const modelChanges = new Command.Command();
          const editor = editorSingleton.provideEditorInstance();
          const history = EditorHistory.EditorHistory.getInstance(editor);
          const currentTwoStrandedNode = SequenceRenderer.SequenceRenderer.currentEdittingNode;
          const previousTwoStrandedNodeInSameChain = SequenceRenderer.SequenceRenderer.previousNodeInSameChain;
          const hasValidAntisense = node => node?.antisenseNode && !(node.antisenseNode instanceof EmptySequenceNode.EmptySequenceNode);
          const getNextNodeWithNucleotideSense = startNode => {
            let node = startNode;
            while (node) {
              if (node.senseNode instanceof Nucleotide.Nucleotide || node.senseNode instanceof Nucleoside.Nucleoside) {
                return node;
              }
              node = SequenceRenderer.SequenceRenderer.getNextNodeInSameChain(node);
            }
            return undefined;
          };
          const nextNucleotideFromCurrent = getNextNodeWithNucleotideSense(currentTwoStrandedNode);
          if (hasValidAntisense(previousTwoStrandedNodeInSameChain) && !hasValidAntisense(currentTwoStrandedNode) && nextNucleotideFromCurrent !== undefined && !hasValidAntisense(nextNucleotideFromCurrent)) {
            let nextNodeWithAntisense = currentTwoStrandedNode ? SequenceRenderer.SequenceRenderer.getNextNodeInSameChain(currentTwoStrandedNode) : undefined;
            while (nextNodeWithAntisense && !hasValidAntisense(nextNodeWithAntisense)) {
              nextNodeWithAntisense = SequenceRenderer.SequenceRenderer.getNextNodeInSameChain(nextNodeWithAntisense);
            }
            if (!nextNodeWithAntisense) return;
            const newNodePosition = this.getNewNodePosition();
            this.connectNodes(nextNodeWithAntisense.antisenseNode, previousTwoStrandedNodeInSameChain?.antisenseNode, modelChanges, newNodePosition);
            modelChanges.addOperation(new index.ReinitializeModeOperation(true));
            editor.renderersContainer.update(modelChanges);
            history.update(modelChanges);
            return;
          }
          if (this.isAntisenseEditMode && previousTwoStrandedNodeInSameChain?.senseNode && !(previousTwoStrandedNodeInSameChain.senseNode instanceof EmptySequenceNode.EmptySequenceNode) && hasValidAntisense(previousTwoStrandedNodeInSameChain) && !(currentTwoStrandedNode?.senseNode instanceof BackBoneSequenceNode.BackBoneSequenceNode)) {
            this.deleteBondToNextNodeInChain(previousTwoStrandedNodeInSameChain.senseNode, modelChanges);
            modelChanges.addOperation(new index.ReinitializeModeOperation(true));
            editor.renderersContainer.update(modelChanges);
            history.update(modelChanges);
            return;
          }
          if (!currentTwoStrandedNode?.senseNode || !currentTwoStrandedNode?.antisenseNode || !previousTwoStrandedNodeInSameChain?.senseNode || !previousTwoStrandedNodeInSameChain?.antisenseNode || currentTwoStrandedNode?.senseNode instanceof EmptySequenceNode.EmptySequenceNode || currentTwoStrandedNode?.antisenseNode instanceof EmptySequenceNode.EmptySequenceNode || previousTwoStrandedNodeInSameChain?.senseNode instanceof EmptySequenceNode.EmptySequenceNode || previousTwoStrandedNodeInSameChain?.antisenseNode instanceof EmptySequenceNode.EmptySequenceNode) {
            return;
          }
          if (currentTwoStrandedNode?.antisenseNode) {
            this.deleteBondToNextNodeInChain(currentTwoStrandedNode.antisenseNode, modelChanges);
          }
          modelChanges.addOperation(new index.ReinitializeModeOperation(true));
          editor.renderersContainer.update(modelChanges);
          history.update(modelChanges);
        }
      },
      'move-caret-up': {
        shortcut: ['ArrowUp'],
        handler: () => {
          if (this.isEditInRNABuilderMode) return;
          const currentEdittingNode = SequenceRenderer.SequenceRenderer.currentEdittingNode;
          if (this.isAntisenseEditMode && Boolean(currentEdittingNode?.antisenseNode)) {
            this.turnOffAntisenseEditMode();
            return;
          }
          SequenceRenderer.SequenceRenderer.moveCaretUp();
          if (SequenceRenderer.SequenceRenderer.currentEdittingNode?.antisenseNode) {
            this.turnOnAntisenseEditMode();
          }
          this.unselectAllEntities();
        }
      },
      'move-caret-down': {
        shortcut: ['ArrowDown'],
        handler: () => {
          if (this.isEditInRNABuilderMode) return;
          const currentEdittingNode = SequenceRenderer.SequenceRenderer.currentEdittingNode;
          if (!this.isAntisenseEditMode && Boolean(currentEdittingNode?.antisenseNode)) {
            this.turnOnAntisenseEditMode();
            return;
          }
          SequenceRenderer.SequenceRenderer.moveCaretDown();
          this.turnOffAntisenseEditMode();
          this.unselectAllEntities();
        }
      },
      'move-caret-forward': {
        shortcut: ['ArrowRight'],
        handler: () => {
          if (this.isEditInRNABuilderMode) return;
          if (!this.isEditMode) return;
          SequenceRenderer.SequenceRenderer.moveCaretForwardOrToRowEnd();
          SequenceRenderer.SequenceRenderer.resetLastUserDefinedCaretPosition();
          this.unselectAllEntities();
        }
      },
      'move-caret-back': {
        shortcut: ['ArrowLeft'],
        handler: () => {
          if (this.isEditInRNABuilderMode) return;
          if (!this.isEditMode) return;
          SequenceRenderer.SequenceRenderer.moveCaretBackOrFromRowEnd();
          SequenceRenderer.SequenceRenderer.resetLastUserDefinedCaretPosition();
          this.unselectAllEntities();
        }
      },
      'move-caret-to-row-start': {
        shortcut: ['Home'],
        handler: () => {
          if (this.isEditInRNABuilderMode) return;
          if (!this.isEditMode) return;
          SequenceRenderer.SequenceRenderer.moveCaretToRowStart();
          this.unselectAllEntities();
        }
      },
      'move-caret-to-row-end': {
        shortcut: ['End'],
        handler: () => {
          if (this.isEditInRNABuilderMode) return;
          if (!this.isEditMode) return;
          SequenceRenderer.SequenceRenderer.moveCaretToRowEnd();
          this.unselectAllEntities();
        }
      },
      'add-sequence-item': {
        shortcut: [...naturalAnalogues, ...naturalAnalogues.map(naturalAnalogue => naturalAnalogue.toLowerCase())],
        handler: event => {
          if (this.isEditInRNABuilderMode) return;
          if (SequenceRenderer.SequenceRenderer.isEmptyCanvas() && !this.isEditMode) {
            this.turnOnEditMode();
            SequenceRenderer.SequenceRenderer.setCaretPosition(0);
          }
          if (!this.isEditMode) {
            return;
          }
          const selectionsBeforeDeletion = SequenceRenderer.SequenceRenderer.selections;
          const isWholeChainSelected = selectionsBeforeDeletion.length > 0 && selectionsBeforeDeletion.every(selectionRange => {
            const firstNode = selectionRange[0]?.node;
            const lastNode = selectionRange[selectionRange.length - 1]?.node;
            const prevInSameChain = firstNode ? SequenceRenderer.SequenceRenderer.getPreviousNodeInSameChain(firstNode) : null;
            const nextInSameChain = lastNode ? SequenceRenderer.SequenceRenderer.getNextNodeInSameChain(lastNode) : null;
            return !prevInSameChain && (!nextInSameChain || nextInSameChain.senseNode instanceof EmptySequenceNode.EmptySequenceNode);
          });
          if (!this.deleteSelection()) {
            return;
          }
          const enteredSymbol = event.code.replace('Key', '');
          const editor = editorSingleton.provideEditorInstance();
          const history = EditorHistory.EditorHistory.getInstance(editor);
          const modelChanges = new Command.Command();
          const currentTwoStrandedNode = SequenceRenderer.SequenceRenderer.currentEdittingNode;
          const previousTwoStrandedNodeInSameChain = (currentTwoStrandedNode && SequenceRenderer.SequenceRenderer.getPreviousNodeInSameChain(currentTwoStrandedNode)) ?? undefined;
          const insertAsStandaloneChain = isWholeChainSelected && !previousTwoStrandedNodeInSameChain;
          let senseNodeToConnect = insertAsStandaloneChain ? null : currentTwoStrandedNode?.senseNode;
          const isDnaEnteringMode = editor.sequenceTypeEnterMode === types.SequenceType.DNA;
          const isRnaEnteringMode = editor.sequenceTypeEnterMode === types.SequenceType.RNA;
          const isEnteringSymbolP = enteredSymbol.toUpperCase() === 'P';
          if (this.needToEditSense) {
            const insertNewSequenceItemResult = this.insertNewSequenceItem(editor, this.isAntisenseEditMode && !isEnteringSymbolP ? DrawingEntitiesManager.DrawingEntitiesManager.getAntisenseBaseLabel(enteredSymbol, isDnaEnteringMode) : enteredSymbol, senseNodeToConnect, previousTwoStrandedNodeInSameChain?.senseNode);
            if (!insertNewSequenceItemResult) {
              return;
            }
            modelChanges.merge(insertNewSequenceItemResult.modelChanges);
            senseNodeToConnect = insertNewSequenceItemResult.node;
          }
          const prevSense = previousTwoStrandedNodeInSameChain?.senseNode;
          const prevAntisense = previousTwoStrandedNodeInSameChain?.antisenseNode;
          const currSense = currentTwoStrandedNode?.senseNode;
          const currAntisense = currentTwoStrandedNode?.antisenseNode;
          const prevHasRealSenseAndAntisense = !!prevSense && !(prevSense instanceof EmptySequenceNode.EmptySequenceNode) && !!prevAntisense;
          const currHasAntisenseWithNonEmptyContent = !!currAntisense && (!(currSense instanceof EmptySequenceNode.EmptySequenceNode) || !(currAntisense instanceof EmptySequenceNode.EmptySequenceNode));
          const shouldEditAntisenseInSyncMode = prevHasRealSenseAndAntisense || currHasAntisenseWithNonEmptyContent;
          const shouldEditAntisenseInAsyncMode = !(prevAntisense instanceof EmptySequenceNode.EmptySequenceNode) || !(currAntisense instanceof EmptySequenceNode.EmptySequenceNode);
          if (this.needToEditAntisense && (this.isSyncEditMode ? shouldEditAntisenseInSyncMode : shouldEditAntisenseInAsyncMode)) {
            const antisenseNodeCreationResult = this.insertNewSequenceItem(editor, this.isAntisenseEditMode || editor.sequenceTypeEnterMode !== types.SequenceType.DNA && editor.sequenceTypeEnterMode !== types.SequenceType.RNA || isEnteringSymbolP ? enteredSymbol : DrawingEntitiesManager.DrawingEntitiesManager.getAntisenseBaseLabel(enteredSymbol, isDnaEnteringMode), previousTwoStrandedNodeInSameChain?.antisenseNode ?? null, insertAsStandaloneChain ? undefined : currentTwoStrandedNode?.antisenseNode);
            if (antisenseNodeCreationResult) {
              modelChanges.merge(antisenseNodeCreationResult.modelChanges);
            }
            if (this.isSyncEditMode && antisenseNodeCreationResult && senseNodeToConnect && (senseNodeToConnect instanceof Nucleotide.Nucleotide || senseNodeToConnect instanceof Nucleoside.Nucleoside)) {
              modelChanges.merge(editor.drawingEntitiesManager.createPolymerBond(senseNodeToConnect?.rnaBase, antisenseNodeCreationResult.node instanceof Nucleotide.Nucleotide || antisenseNodeCreationResult.node instanceof Nucleoside.Nucleoside ? antisenseNodeCreationResult.node?.rnaBase : antisenseNodeCreationResult.node.monomer, monomers$1.AttachmentPointName.HYDROGEN, monomers$1.AttachmentPointName.HYDROGEN, types$1.MACROMOLECULES_BOND_TYPES.HYDROGEN));
            }
          }
          modelChanges.addOperation(new index.ReinitializeModeOperation());
          editor.renderersContainer.update(modelChanges);
          if (
          !(isDnaEnteringMode || isRnaEnteringMode) || !(isEnteringSymbolP && (this.needToEditSense ? LinkerSequenceNode.LinkerSequenceNode.isPartOfLinker(previousTwoStrandedNodeInSameChain?.senseNode?.monomer) || LinkerSequenceNode.LinkerSequenceNode.isPartOfLinker(currentTwoStrandedNode?.senseNode?.monomer) : LinkerSequenceNode.LinkerSequenceNode.isPartOfLinker(previousTwoStrandedNodeInSameChain?.antisenseNode?.monomer) || LinkerSequenceNode.LinkerSequenceNode.isPartOfLinker(currentTwoStrandedNode?.antisenseNode?.monomer)))) {
            modelChanges.addOperation(SequenceRenderer.SequenceRenderer.moveCaretForward());
          }
          history.update(modelChanges, selectionsBeforeDeletion.length > 0);
        }
      },
      'sequence-edit-select': {
        shortcut: ['Shift+ArrowLeft', 'Shift+ArrowRight', 'Shift+ArrowUp', 'Shift+ArrowDown'],
        handler: event => {
          if (this.isEditInRNABuilderMode) return;
          const arrowKey = event.key;
          if (SequenceRenderer.SequenceRenderer.caretPosition === 0 && arrowKey === 'ArrowLeft') {
            return;
          }
          this.selectionStartCaretPosition = this.selectionStartCaretPosition === -1 ? SequenceRenderer.SequenceRenderer.caretPosition : this.selectionStartCaretPosition;
          SequenceRenderer.SequenceRenderer.shiftArrowSelectionInEditMode(event);
          if (arrowKey === 'ArrowLeft' || arrowKey === 'ArrowRight') {
            SequenceRenderer.SequenceRenderer.resetLastUserDefinedCaretPosition();
          }
        }
      }
    };
  }
  deleteSelection() {
    const editor = editorSingleton.provideEditorInstance();
    const selections = SequenceRenderer.SequenceRenderer.selections;
    if (selections.length > 0) {
      const monomersBeingDeleted = new Set(editor.drawingEntitiesManager.selectedMonomers);
      const deletionModelChanges = this.deleteSelectedDrawingEntities();
      deletionModelChanges.merge(this.handleNodesDeletion(selections, chains$1.STRAND_TYPE.SENSE, monomersBeingDeleted));
      deletionModelChanges.merge(this.handleNodesDeletion(selections, chains$1.STRAND_TYPE.ANTISENSE, monomersBeingDeleted));
      this.finishNodesDeletion(deletionModelChanges, SequenceRenderer.SequenceRenderer.caretPosition, selections[0][0].nodeIndexOverall);
    }
    return true;
  }
  isPasteAllowedByMode(drawingEntitiesManager) {
    const editor = editorSingleton.provideEditorInstance();
    const chainsCollection = ChainsCollection.ChainsCollection.fromMonomers([...drawingEntitiesManager.monomers.values()]);
    if (!this.isEditMode) {
      return true;
    }
    if (chainsCollection.chains.length > 1) {
      editor.events.error.dispatch('Paste of several fragments is prohibited in text-editing mode.');
      return false;
    }
    if (chainsCollection.chains.length === 0) {
      editor.events.error.dispatch('No copied fragments.');
      return false;
    }
    return this.deleteSelection();
  }
  isR1Free(entity) {
    if (entity instanceof BaseMonomer.BaseMonomer) {
      return entity.attachmentPointsToBonds.R1 === null;
    }
    return entity?.firstMonomerInNode?.attachmentPointsToBonds?.R1 === null;
  }
  isR2Free(entity) {
    if (entity instanceof BaseMonomer.BaseMonomer) {
      return entity.attachmentPointsToBonds.R2 === null;
    }
    return entity?.lastMonomerInNode?.attachmentPointsToBonds?.R2 === null;
  }
  areR1R2Free(firstEntity, lastEntity) {
    return this.isR1Free(firstEntity) && this.isR2Free(lastEntity);
  }
  isConnectionPossible(firstMonomer, firstMonomerAttachmentPoint, secondMonomer, secondMonomerAttachmentPoint) {
    return firstMonomer.attachmentPointsToBonds[firstMonomerAttachmentPoint] === null && secondMonomer.attachmentPointsToBonds[secondMonomerAttachmentPoint] === null;
  }
  isPasteAvailable(drawingEntitiesManager) {
    if (!this.isEditMode) {
      return true;
    }
    const chainsCollection = ChainsCollection.ChainsCollection.fromMonomers([...drawingEntitiesManager.monomers.values()]);
    const currentNode = SequenceRenderer.SequenceRenderer.currentEdittingNode;
    const previousNodeInSameChain = SequenceRenderer.SequenceRenderer.previousNodeInSameChain;
    const lastNodeOfNewFragment = chainsCollection.lastNode;
    const firstNodeOfNewFragment = chainsCollection.firstNode;
    const isPasteInEnd = currentNode?.senseNode instanceof EmptySequenceNode.EmptySequenceNode || !currentNode;
    const isPasteInStart = !previousNodeInSameChain;
    if (isPasteInEnd && !previousNodeInSameChain) return true;
    if (isPasteInEnd) {
      return this.isR1Free(firstNodeOfNewFragment) && this.isR2Free(previousNodeInSameChain?.senseNode);
    }
    if (isPasteInStart) {
      return this.isR2Free(lastNodeOfNewFragment) && this.isR1Free(currentNode?.senseNode);
    }
    return this.areR1R2Free(firstNodeOfNewFragment, lastNodeOfNewFragment);
  }
  applyAdditionalPasteOperations(drawingEntitiesManager) {
    if (!this.isEditMode) {
      const command = new Command.Command();
      command.addOperation(new index.ReinitializeModeOperation());
      return command;
    }
    const chainsCollection = ChainsCollection.ChainsCollection.fromMonomers([...drawingEntitiesManager.monomers.values()]);
    const currentSequence = SequenceRenderer.SequenceRenderer.currentChain;
    const currentSequenceHasPhosphate = currentSequence?.lastNonEmptyNode?.monomer?.isPhosphate;
    let nextCaretPosition = SequenceRenderer.SequenceRenderer.caretPosition + chainsCollection.length;
    if (currentSequenceHasPhosphate) {
      nextCaretPosition -= 1;
    }
    const hasPhosphateAtChainEnd = chainsCollection?.lastNode?.monomer?.isPhosphate;
    if (!SequenceRenderer.SequenceRenderer.isCaretAtChainEnd && hasPhosphateAtChainEnd) {
      nextCaretPosition -= 1;
    }
    const modelChanges = this.insertNewSequenceFragment(chainsCollection);
    modelChanges.addOperation(new index.ReinitializeModeOperation());
    modelChanges.addOperation(new index.RestoreSequenceCaretPositionOperation(SequenceRenderer.SequenceRenderer.caretPosition, nextCaretPosition, position => SequenceRenderer.SequenceRenderer.setCaretPosition(position)));
    return modelChanges;
  }
  preserveSideChainConnections(selectedNode) {
    const allMonomers = selectedNode.monomers;
    const hasAnySideConnection = allMonomers.some(monomer => monomer.sideConnections.length > 0);
    if (!hasAnySideConnection) {
      return null;
    }
    const sideConnectionsData = [];
    allMonomers.forEach(monomer => {
      Object.entries(monomer.attachmentPointsToBonds).forEach(([key, bond]) => {
        if (!bond || bond instanceof MonomerToAtomBond.MonomerToAtomBond || !bond.isSideChainConnection) {
          return;
        }
        const secondMonomer = bond.getAnotherMonomer(monomer);
        if (!secondMonomer?.attachmentPointsToBonds) {
          return;
        }
        const secondMonomerBondData = Object.entries(secondMonomer.attachmentPointsToBonds).find(([, value]) => value === bond);
        if (!secondMonomerBondData) {
          return;
        }
        const [secondMonomerAttachmentPointName] = secondMonomerBondData;
        sideConnectionsData.push({
          sourceMonomer: monomer,
          firstMonomerAttachmentPointName: key,
          secondMonomer,
          secondMonomerAttachmentPointName: secondMonomerAttachmentPointName
        });
      });
    });
    return sideConnectionsData;
  }
  replaceSelectionWithMonomer(monomerItem, selectedNode, selectedTwoStrandedNode, modelChanges, previousSelectionNode, strandType) {
    const editor = editorSingleton.provideEditorInstance();
    const isAntisense = strandType === chains$1.STRAND_TYPE.ANTISENSE;
    const nextTwoStrandedNode = isAntisense ? SequenceRenderer.SequenceRenderer.getPreviousNodeInSameChain(selectedTwoStrandedNode) : SequenceRenderer.SequenceRenderer.getNextNodeInSameChain(selectedTwoStrandedNode);
    const nextNodeInStrand = getNodeForStrand(nextTwoStrandedNode, strandType);
    const position = selectedNode.monomer.position;
    const sideChainConnections = this.preserveSideChainConnections(selectedNode);
    const preservedHydrodenBonds = selectedNode.monomers.reduce((acc, monomer) => {
      return acc.concat(monomer.hydrogenBonds.map(hydrodenBond => {
        return {
          toMonomer: hydrodenBond.getAnotherMonomer(monomer),
          fromMonomer: monomer
        };
      }));
    }, []);
    const hasPreviousNodeInChain = selectedNode.firstMonomerInNode.attachmentPointsToBonds.R1;
    const hasNextNodeInChain = selectedNode.lastMonomerInNode.attachmentPointsToBonds.R2;
    selectedNode.monomers.forEach(monomer => {
      modelChanges.merge(editor.drawingEntitiesManager.deleteMonomer(monomer));
      monomer.forEachBond(polymerBond => {
        modelChanges.merge(editor.drawingEntitiesManager.deleteDrawingEntity(polymerBond));
      });
    });
    const monomerAddCommand = editor.drawingEntitiesManager.addMonomer(monomerItem, position);
    const newMonomer = monomerAddCommand.operations[0].monomer;
    const newMonomerSequenceNode = new MonomerSequenceNode.MonomerSequenceNode(newMonomer);
    modelChanges.merge(monomerAddCommand);
    modelChanges.merge(this.insertNewSequenceFragment(newMonomerSequenceNode, nextNodeInStrand ?? null, previousSelectionNode, Boolean(hasPreviousNodeInChain), Boolean(hasNextNodeInChain)));
    sideChainConnections?.forEach(sideConnectionData => {
      const {
        firstMonomerAttachmentPointName,
        secondMonomer,
        secondMonomerAttachmentPointName
      } = sideConnectionData;
      if (!this.isConnectionPossible(newMonomer, firstMonomerAttachmentPointName, secondMonomer, secondMonomerAttachmentPointName)) {
        return;
      }
      modelChanges.merge(editor.drawingEntitiesManager.createPolymerBond(newMonomer, secondMonomer, firstMonomerAttachmentPointName, secondMonomerAttachmentPointName));
    });
    preservedHydrodenBonds.forEach(({
      toMonomer
    }) => {
      modelChanges.merge(editor.drawingEntitiesManager.createPolymerBond(newMonomer, toMonomer, monomers$1.AttachmentPointName.HYDROGEN, monomers$1.AttachmentPointName.HYDROGEN, types$1.MACROMOLECULES_BOND_TYPES.HYDROGEN));
    });
    return newMonomerSequenceNode;
  }
  getPresetMonomerForPreservedSideChainConnection(newPresetNode, sourceMonomer) {
    const sourceMonomerClass = sourceMonomer.monomerItem.props.MonomerClass || (sourceMonomer instanceof AmbiguousMonomer.AmbiguousMonomer ? sourceMonomer.monomerClass : undefined);
    if (newPresetNode instanceof Nucleotide.Nucleotide) {
      if (sourceMonomer instanceof RNABase.RNABase || sourceMonomerClass === monomers.KetMonomerClass.Base) {
        return newPresetNode.rnaBase;
      }
      if (sourceMonomer instanceof Sugar.Sugar || sourceMonomerClass === monomers.KetMonomerClass.Sugar) {
        return newPresetNode.sugar;
      }
      if (sourceMonomer instanceof Phosphate.Phosphate || sourceMonomerClass === monomers.KetMonomerClass.Phosphate) {
        return newPresetNode.phosphate;
      }
    }
    if (newPresetNode instanceof Nucleoside.Nucleoside) {
      if (sourceMonomer instanceof RNABase.RNABase || sourceMonomerClass === monomers.KetMonomerClass.Base) {
        return newPresetNode.rnaBase;
      }
      if (sourceMonomer instanceof Sugar.Sugar || sourceMonomerClass === monomers.KetMonomerClass.Sugar) {
        return newPresetNode.sugar;
      }
    }
    return sourceMonomer instanceof Sugar.Sugar || sourceMonomerClass === monomers.KetMonomerClass.Sugar ? newPresetNode.monomer : undefined;
  }
  replaceSelectionsWithMonomer(selections, monomerItem) {
    const editor = editorSingleton.provideEditorInstance();
    const history = EditorHistory.EditorHistory.getInstance(editor);
    const modelChanges = new Command.Command();
    splitSelectionsIntoStrandRuns(selections).forEach(({
      strandType,
      selectionRange
    }) => {
      const isAntisense = strandType === chains$1.STRAND_TYPE.ANTISENSE;
      const orderedSelectionRange = isAntisense ? [...selectionRange].reverse() : selectionRange;
      const firstNodeInChainOrder = orderedSelectionRange[0];
      const previousTwoStrandedNode = isAntisense ? SequenceRenderer.SequenceRenderer.getNextNodeInSameChain(firstNodeInChainOrder.node) : SequenceRenderer.SequenceRenderer.getPreviousNodeInSameChain(firstNodeInChainOrder.node);
      let previousReplacedNode = getNodeForStrand(previousTwoStrandedNode, strandType);
      orderedSelectionRange.forEach(nodeSelection => {
        const nodeToReplace = getNodeForStrand(nodeSelection.node, strandType);
        if (!nodeToReplace || nodeToReplace instanceof EmptySequenceNode.EmptySequenceNode) {
          return;
        }
        const editedBase = nodeToReplace instanceof Nucleotide.Nucleotide || nodeToReplace instanceof Nucleoside.Nucleoside ? nodeToReplace.rnaBase : undefined;
        const previousNaturalAnalogue = antisenseBaseSync.getMonomerNaturalAnalogue(editedBase);
        const partnerBeforeEdit = antisenseBaseSync.getHydrogenBondedPartner(editedBase);
        const wasEditedBaseEligible = antisenseBaseSync.isBaseEligibleForDuplexSync(editedBase);
        previousReplacedNode = this.replaceSelectionWithMonomer(monomerItem, nodeToReplace, nodeSelection.node, modelChanges, previousReplacedNode, strandType);
        if (editedBase) {
          const mirroredBaseCommand = antisenseBaseSync.createMirroredBaseCommand({
            drawingEntitiesManager: editor.drawingEntitiesManager,
            editedBase,
            previousNaturalAnalogue,
            newBaseMonomerItem: monomerItem,
            isSyncEditMode: this.isSyncEditMode,
            resolveBaseLibraryItem: label => rna.getRnaPartLibraryItem(editor, label, monomers.KetMonomerClass.Base),
            partner: partnerBeforeEdit,
            wasEditedBaseEligible
          });
          if (mirroredBaseCommand) {
            modelChanges.merge(mirroredBaseCommand);
          }
        }
      });
    });
    modelChanges.addOperation(new index.ReinitializeModeOperation());
    editor.renderersContainer.update(modelChanges);
    modelChanges.setUndoOperationReverse();
    modelChanges.setUndoOperationsByPriority();
    history.update(modelChanges);
  }
  checkIfNewMonomerCouldEstablishConnections(selectedNode, monomerItem, sideChainConnections) {
    if (!monomerItem?.attachmentPoints) {
      return false;
    }
    const newMonomerAttachmentPoints = BaseMonomer.BaseMonomer.getAttachmentPointDictFromMonomerDefinition(monomerItem.attachmentPoints);
    const oldMonomerBonds = sideChainConnections ? Object.entries(selectedNode.monomer.attachmentPointsToBonds) : [[monomers$1.AttachmentPointName.R1, selectedNode.firstMonomerInNode.attachmentPointsToBonds.R1], [monomers$1.AttachmentPointName.R2, selectedNode.lastMonomerInNode.attachmentPointsToBonds.R2]];
    return oldMonomerBonds.every(([key, bond]) => {
      if (!bond || !(bond instanceof MonomerToAtomBond.MonomerToAtomBond) && (sideChainConnections ? !bond.isSideChainConnection : !bond.isBackBoneChainConnection)) {
        return true;
      }
      return newMonomerAttachmentPoints.attachmentPointsList.includes(key);
    });
  }
  selectionsContainLinkerNode(selections) {
    return splitSelectionsIntoStrandRuns(selections).some(({
      strandType,
      selectionRange
    }) => selectionRange.some(nodeSelection => getNodeForStrand(nodeSelection.node, strandType) instanceof LinkerSequenceNode.LinkerSequenceNode));
  }
  getFirstMissingAttachmentPoint(selections, monomerItem, sideChainConnections) {
    const newMonomerAttachmentPoints = monomerItem.attachmentPoints ? BaseMonomer.BaseMonomer.getAttachmentPointDictFromMonomerDefinition(monomerItem.attachmentPoints) : null;
    for (const {
      strandType,
      selectionRange
    } of splitSelectionsIntoStrandRuns(selections)) {
      for (const nodeSelection of selectionRange) {
        const selectedNode = getNodeForStrand(nodeSelection.node, strandType);
        if (!selectedNode) {
          continue;
        }
        if (!this.checkIfNewMonomerCouldEstablishConnections(selectedNode, monomerItem, sideChainConnections)) {
          if (sideChainConnections || !newMonomerAttachmentPoints) {
            return monomers$1.AttachmentPointName.R1;
          }
          const backboneBonds = [[monomers$1.AttachmentPointName.R1, selectedNode.firstMonomerInNode.attachmentPointsToBonds.R1], [monomers$1.AttachmentPointName.R2, selectedNode.lastMonomerInNode.attachmentPointsToBonds.R2]];
          for (const [attachmentPointName, bond] of backboneBonds) {
            const isBackboneBond = bond && (bond instanceof MonomerToAtomBond.MonomerToAtomBond || bond.isBackBoneChainConnection);
            if (isBackboneBond && !newMonomerAttachmentPoints.attachmentPointsList.includes(attachmentPointName)) {
              return attachmentPointName;
            }
          }
        }
      }
    }
    return null;
  }
  presetHasNeededAttachmentPoints(preset) {
    if (!preset.sugar) {
      return false;
    }
    const sugarHasR1 = BaseMonomer.BaseMonomer.getAttachmentPointDictFromMonomerDefinition(preset.sugar.attachmentPoints).attachmentPointsList.includes(monomers$1.AttachmentPointName.R1);
    if (preset.phosphate) {
      const phosphateHasR2 = BaseMonomer.BaseMonomer.getAttachmentPointDictFromMonomerDefinition(preset.phosphate.attachmentPoints).attachmentPointsList.includes(monomers$1.AttachmentPointName.R2);
      return sugarHasR1 && phosphateHasR2;
    }
    return sugarHasR1;
  }
  selectionsCantPreserveConnectionsWithPreset(selections, preset, sideChainConnections) {
    return splitSelectionsIntoStrandRuns(selections).some(({
      strandType,
      selectionRange
    }) => selectionRange.some(nodeSelection => {
      const selectedNode = getNodeForStrand(nodeSelection.node, strandType);
      return [preset.sugar, preset.base, preset.phosphate].some(monomer => monomer && selectedNode && !this.checkIfNewMonomerCouldEstablishConnections(selectedNode, monomer, sideChainConnections));
    }));
  }
  checkNodeInsertionPossibility(newNode) {
    const previousTwoStrandedNodeInSameChain = SequenceRenderer.SequenceRenderer.previousNodeInSameChain;
    const currentTwoStrandedNode = SequenceRenderer.SequenceRenderer.currentEdittingNode;
    const currentNodeIsNotEmpty = !(currentTwoStrandedNode?.senseNode instanceof EmptySequenceNode.EmptySequenceNode);
    let missingAttachmentPoint = null;
    const previousMonomerHasR2 = Boolean(previousTwoStrandedNodeInSameChain?.senseNode?.lastMonomerInNode.hasAttachmentPoint(monomers$1.AttachmentPointName.R2));
    const newMonomerHasR1 = newNode.firstMonomerInNode.hasAttachmentPoint(monomers$1.AttachmentPointName.R1);
    const rightSideInsertImpossible = Boolean(previousTwoStrandedNodeInSameChain) && (!previousMonomerHasR2 || !newMonomerHasR1);
    if (rightSideInsertImpossible && !newMonomerHasR1) {
      missingAttachmentPoint = monomers$1.AttachmentPointName.R1;
    }
    const nextMonomerHasR1 = Boolean(currentTwoStrandedNode?.senseNode?.firstMonomerInNode.hasAttachmentPoint(monomers$1.AttachmentPointName.R1));
    const newMonomerHasR2 = newNode.lastMonomerInNode.hasAttachmentPoint(monomers$1.AttachmentPointName.R2);
    const leftSideInsertImpossible = Boolean(currentTwoStrandedNode) && currentNodeIsNotEmpty && (!nextMonomerHasR1 || !newMonomerHasR2);
    if (leftSideInsertImpossible && !newMonomerHasR2) {
      missingAttachmentPoint = monomers$1.AttachmentPointName.R2;
    }
    const nodeCanBeInserted = !rightSideInsertImpossible && !leftSideInsertImpossible;
    return {
      nodeCanBeInserted,
      missingAttachmentPoint
    };
  }
  refuseIfBaseModificationBlocked(selections, newBaseCarryingItem) {
    if (!this.isSyncEditMode || !newBaseCarryingItem) {
      return false;
    }
    if (!antisenseBaseSync.itemCarriesBase(newBaseCarryingItem)) {
      return false;
    }
    const hasSelectedAntisensePair = splitSelectionsIntoStrandRuns(selections).some(({
      strandType,
      selectionRange
    }) => selectionRange.some(nodeSelection => {
      const nodeToReplace = getNodeForStrand(nodeSelection.node, strandType);
      const editedBase = nodeToReplace instanceof Nucleotide.Nucleotide || nodeToReplace instanceof Nucleoside.Nucleoside ? nodeToReplace.rnaBase : undefined;
      return antisenseBaseSync.isSelectedAntisensePair(editedBase);
    }));
    if (!hasSelectedAntisensePair) {
      return false;
    }
    editorSingleton.provideEditorInstance().events.error.dispatch(antisenseBaseSync.BASE_MODIFICATION_DISABLED_IN_SYNC_MODE);
    return true;
  }
  insertMonomerFromLibrary(monomerItem) {
    const editor = editorSingleton.provideEditorInstance();
    const history = EditorHistory.EditorHistory.getInstance(editor);
    const modelChanges = new Command.Command();
    const selections = SequenceRenderer.SequenceRenderer.selections;
    if (selections.length > 0) {
      if (this.refuseIfBaseModificationBlocked(selections, monomerItem)) {
        return;
      }
      const missingAttachmentPoint = this.getFirstMissingAttachmentPoint(selections, monomerItem);
      if (missingAttachmentPoint) {
        const message = `The monomer lacks ${missingAttachmentPoint} attachment point and cannot be inserted at current position`;
        this.showMergeWarningModal(message);
        return;
      }
      if (this.selectionsContainLinkerNode(selections)) {
        editor.events.openConfirmationDialog.dispatch({
          confirmationText: 'Symbol @ can represent multiple monomers, all of them are going to be deleted. Do you want to proceed?',
          onConfirm: () => {
            this.replaceSelectionsWithMonomer(selections, monomerItem);
          }
        });
      } else if (this.getFirstMissingAttachmentPoint(selections, monomerItem, true)) {
        editor.events.openConfirmationDialog.dispatch({
          confirmationText: 'Side chain connections will be deleted during replacement. Do you want to proceed?',
          onConfirm: () => {
            this.replaceSelectionsWithMonomer(selections, monomerItem);
          }
        });
      } else {
        this.replaceSelectionsWithMonomer(selections, monomerItem);
      }
    } else if (editor.isSequenceEditMode) {
      const newNodePosition = this.getNewNodePosition();
      const currentTwoStrandedNode = SequenceRenderer.SequenceRenderer.currentEdittingNode;
      const previousTwoStrandedNodeInSameChain = SequenceRenderer.SequenceRenderer.previousNodeInSameChain;
      const nextNodeToConnect = this.isAntisenseEditMode ? currentTwoStrandedNode?.antisenseNode ?? null : currentTwoStrandedNode?.senseNode ?? null;
      const previousNodeToConnect = this.isAntisenseEditMode ? previousTwoStrandedNodeInSameChain?.antisenseNode : previousTwoStrandedNodeInSameChain?.senseNode;
      const newMonomer = editor.drawingEntitiesManager.createMonomer(monomerItem, newNodePosition);
      const newMonomerSequenceNode = new MonomerSequenceNode.MonomerSequenceNode(newMonomer);
      const {
        nodeCanBeInserted,
        missingAttachmentPoint
      } = this.checkNodeInsertionPossibility(newMonomerSequenceNode);
      if (!nodeCanBeInserted) {
        const message = missingAttachmentPoint && `The monomer lacks ${missingAttachmentPoint} attachment point and cannot be inserted at current position`;
        this.showMergeWarningModal(message);
        return;
      }
      const monomerAddCommand = editor.drawingEntitiesManager.addMonomer(monomerItem, newNodePosition, newMonomer);
      modelChanges.merge(monomerAddCommand);
      modelChanges.merge(this.insertNewSequenceFragment(newMonomerSequenceNode, nextNodeToConnect, previousNodeToConnect));
      modelChanges.addOperation(new index.ReinitializeModeOperation());
      editor.renderersContainer.update(modelChanges);
      SequenceRenderer.SequenceRenderer.setCaretPositionNextToMonomer(newMonomerSequenceNode.lastMonomerInNode);
      history.update(modelChanges);
    }
  }
  createRnaPresetNode(preset, position) {
    const editor = editorSingleton.provideEditorInstance();
    const {
      base: rnaBase,
      sugar,
      phosphate
    } = preset;
    assert.assert(sugar);
    const sugarMonomer = editor.drawingEntitiesManager.createMonomer(sugar, position);
    let rnaBaseMonomer = null;
    if (rnaBase) {
      rnaBaseMonomer = editor.drawingEntitiesManager.createMonomer(rnaBase, position);
    }
    let phosphateMonomer = null;
    if (phosphate) {
      phosphateMonomer = editor.drawingEntitiesManager.createMonomer(phosphate, position);
    }
    let newPresetNode;
    if (rnaBaseMonomer && sugarMonomer && phosphateMonomer) {
      newPresetNode = new Nucleotide.Nucleotide(sugarMonomer, rnaBaseMonomer, phosphateMonomer);
    } else if (rnaBaseMonomer && sugarMonomer) {
      newPresetNode = new Nucleoside.Nucleoside(sugarMonomer, rnaBaseMonomer);
    } else {
      newPresetNode = new LinkerSequenceNode.LinkerSequenceNode(sugarMonomer);
    }
    return newPresetNode;
  }
  replaceSelectionWithPreset(preset, selectedNode, selectedTwoStrandedNode, modelChanges, previousSelectionNode, strandType) {
    const editor = editorSingleton.provideEditorInstance();
    const isAntisense = strandType === chains$1.STRAND_TYPE.ANTISENSE;
    const nextTwoStrandedNode = isAntisense ? SequenceRenderer.SequenceRenderer.getPreviousNodeInSameChain(selectedTwoStrandedNode) : SequenceRenderer.SequenceRenderer.getNextNodeInSameChain(selectedTwoStrandedNode);
    const nextNodeInStrand = getNodeForStrand(nextTwoStrandedNode, strandType);
    const position = selectedNode.monomer.position;
    const hasPreviousNodeInChain = selectedNode.firstMonomerInNode.attachmentPointsToBonds.R1;
    const hasNextNodeInChain = selectedNode.lastMonomerInNode.attachmentPointsToBonds.R2;
    const sideChainConnections = this.preserveSideChainConnections(selectedNode);
    const preservedHydrodenBonds = selectedNode.monomers.reduce((acc, monomer) => {
      return acc.concat(monomer.hydrogenBonds.map(hydrodenBond => {
        return {
          toMonomer: hydrodenBond.getAnotherMonomer(monomer),
          fromMonomer: monomer
        };
      }));
    }, []);
    selectedNode.monomers.forEach(monomer => {
      modelChanges.merge(editor.drawingEntitiesManager.deleteMonomer(monomer));
      monomer.forEachBond(polymerBond => {
        modelChanges.merge(editor.drawingEntitiesManager.deleteDrawingEntity(polymerBond));
      });
    });
    const presetToInsert = selectedNode instanceof Nucleoside.Nucleoside && nextNodeInStrand instanceof MonomerSequenceNode.MonomerSequenceNode && nextNodeInStrand.monomer instanceof Phosphate.Phosphate && preset.phosphate ? {
      ...preset,
      phosphate: undefined
    } : preset;
    const newPresetNode = this.createRnaPresetNode(presetToInsert, position);
    assert.assert(newPresetNode);
    const rnaPresetAddModelChanges = editor.drawingEntitiesManager.addRnaPresetFromNode(newPresetNode);
    modelChanges.merge(rnaPresetAddModelChanges);
    modelChanges.merge(this.insertNewSequenceFragment(newPresetNode, nextNodeInStrand ?? null, previousSelectionNode, Boolean(hasPreviousNodeInChain), Boolean(hasNextNodeInChain), false));
    sideChainConnections?.forEach(sideConnectionData => {
      const {
        sourceMonomer,
        firstMonomerAttachmentPointName,
        secondMonomer,
        secondMonomerAttachmentPointName
      } = sideConnectionData;
      const monomerForSideConnections = this.getPresetMonomerForPreservedSideChainConnection(newPresetNode, sourceMonomer);
      if (!monomerForSideConnections || !this.isConnectionPossible(monomerForSideConnections, firstMonomerAttachmentPointName, secondMonomer, secondMonomerAttachmentPointName)) {
        return;
      }
      modelChanges.merge(editor.drawingEntitiesManager.createPolymerBond(monomerForSideConnections, secondMonomer, firstMonomerAttachmentPointName, secondMonomerAttachmentPointName));
    });
    preservedHydrodenBonds.forEach(({
      toMonomer,
      fromMonomer
    }) => {
      let monomerForHydrogenBond;
      if (newPresetNode instanceof Nucleotide.Nucleotide || newPresetNode instanceof Nucleoside.Nucleoside) {
        if (fromMonomer instanceof RNABase.RNABase) {
          monomerForHydrogenBond = newPresetNode.rnaBase;
        } else if (fromMonomer instanceof Sugar.Sugar) {
          monomerForHydrogenBond = newPresetNode.sugar;
        } else if (newPresetNode instanceof Nucleotide.Nucleotide && fromMonomer instanceof Phosphate.Phosphate) {
          monomerForHydrogenBond = newPresetNode.phosphate;
        }
      }
      if (!monomerForHydrogenBond) {
        return;
      }
      modelChanges.merge(editor.drawingEntitiesManager.createPolymerBond(monomerForHydrogenBond, toMonomer, monomers$1.AttachmentPointName.HYDROGEN, monomers$1.AttachmentPointName.HYDROGEN, types$1.MACROMOLECULES_BOND_TYPES.HYDROGEN));
    });
    return newPresetNode;
  }
  replaceSelectionsWithPreset(selections, preset) {
    const editor = editorSingleton.provideEditorInstance();
    const history = EditorHistory.EditorHistory.getInstance(editor);
    const modelChanges = new Command.Command();
    splitSelectionsIntoStrandRuns(selections).forEach(({
      strandType,
      selectionRange
    }) => {
      const isAntisense = strandType === chains$1.STRAND_TYPE.ANTISENSE;
      const orderedSelectionRange = isAntisense ? [...selectionRange].reverse() : selectionRange;
      const firstNodeInChainOrder = orderedSelectionRange[0];
      const previousTwoStrandedNode = isAntisense ? SequenceRenderer.SequenceRenderer.getNextNodeInSameChain(firstNodeInChainOrder.node) : SequenceRenderer.SequenceRenderer.getPreviousNodeInSameChain(firstNodeInChainOrder.node);
      let previousReplacedNode = getNodeForStrand(previousTwoStrandedNode, strandType);
      orderedSelectionRange.forEach(nodeSelection => {
        const nodeToReplace = getNodeForStrand(nodeSelection.node, strandType);
        if (!nodeToReplace || nodeToReplace instanceof EmptySequenceNode.EmptySequenceNode) {
          return;
        }
        const editedBase = nodeToReplace instanceof Nucleotide.Nucleotide || nodeToReplace instanceof Nucleoside.Nucleoside ? nodeToReplace.rnaBase : undefined;
        const previousNaturalAnalogue = antisenseBaseSync.getMonomerNaturalAnalogue(editedBase);
        const partnerBeforeEdit = antisenseBaseSync.getHydrogenBondedPartner(editedBase);
        const wasEditedBaseEligible = antisenseBaseSync.isBaseEligibleForDuplexSync(editedBase);
        previousReplacedNode = this.replaceSelectionWithPreset(preset, nodeToReplace, nodeSelection.node, modelChanges, previousReplacedNode, strandType);
        if (editedBase && preset.base) {
          const mirroredBaseCommand = antisenseBaseSync.createMirroredBaseCommand({
            drawingEntitiesManager: editor.drawingEntitiesManager,
            editedBase,
            previousNaturalAnalogue,
            newBaseMonomerItem: preset.base,
            isSyncEditMode: this.isSyncEditMode,
            resolveBaseLibraryItem: label => rna.getRnaPartLibraryItem(editor, label, monomers.KetMonomerClass.Base),
            partner: partnerBeforeEdit,
            wasEditedBaseEligible
          });
          if (mirroredBaseCommand) {
            modelChanges.merge(mirroredBaseCommand);
          }
        }
      });
    });
    modelChanges.addOperation(new index.ReinitializeModeOperation());
    editor.renderersContainer.update(modelChanges);
    modelChanges.setUndoOperationReverse();
    modelChanges.setUndoOperationsByPriority();
    history.update(modelChanges);
  }
  insertPresetFromLibrary(preset) {
    const editor = editorSingleton.provideEditorInstance();
    const history = EditorHistory.EditorHistory.getInstance(editor);
    const modelChanges = new Command.Command();
    const selections = SequenceRenderer.SequenceRenderer.selections;
    if (selections.length > 0) {
      if (this.refuseIfBaseModificationBlocked(selections, preset.base)) {
        return;
      }
      if (!this.presetHasNeededAttachmentPoints(preset)) {
        this.showMergeWarningModal();
        return;
      }
      if (this.selectionsContainLinkerNode(selections)) {
        editor.events.openConfirmationDialog.dispatch({
          confirmationText: 'Symbol @ can represent multiple monomers, all of them are going to be deleted. Do you want to proceed?',
          onConfirm: () => {
            this.replaceSelectionsWithPreset(selections, preset);
          }
        });
      } else if (this.selectionsCantPreserveConnectionsWithPreset(selections, preset, true)) {
        editor.events.openConfirmationDialog.dispatch({
          confirmationText: 'Side chain connections will be deleted during replacement. Do you want to proceed?',
          onConfirm: () => {
            this.replaceSelectionsWithPreset(selections, preset);
          }
        });
      } else {
        this.replaceSelectionsWithPreset(selections, preset);
      }
    } else if (editor.isSequenceEditMode) {
      const newNodePosition = this.getNewNodePosition();
      const currentTwoStrandedNode = SequenceRenderer.SequenceRenderer.currentEdittingNode;
      const previousTwoStrandedNodeInSameChain = SequenceRenderer.SequenceRenderer.previousNodeInSameChain;
      const nextNodeToConnect = this.isAntisenseEditMode ? currentTwoStrandedNode?.antisenseNode ?? null : currentTwoStrandedNode?.senseNode ?? null;
      const previousNodeToConnect = this.isAntisenseEditMode ? previousTwoStrandedNodeInSameChain?.antisenseNode : previousTwoStrandedNodeInSameChain?.senseNode;
      const newPresetNode = this.createRnaPresetNode(preset, newNodePosition);
      assert.assert(newPresetNode);
      const {
        nodeCanBeInserted,
        missingAttachmentPoint
      } = this.checkNodeInsertionPossibility(newPresetNode);
      if (!nodeCanBeInserted) {
        const message = missingAttachmentPoint && `The monomer lacks ${missingAttachmentPoint} attachment point and cannot be inserted at current position`;
        this.showMergeWarningModal(message);
        return;
      }
      const rnaPresetAddModelChanges = editor.drawingEntitiesManager.addRnaPresetFromNode(newPresetNode, preset.connections);
      modelChanges.merge(rnaPresetAddModelChanges);
      modelChanges.merge(this.insertNewSequenceFragment(newPresetNode, nextNodeToConnect, previousNodeToConnect));
      modelChanges.addOperation(new index.ReinitializeModeOperation());
      editor.renderersContainer.update(modelChanges);
      SequenceRenderer.SequenceRenderer.setCaretPositionNextToMonomer(newPresetNode.lastMonomerInNode);
      history.update(modelChanges);
    }
  }
  insertNewSequenceItem(editor, enteredSymbol, nextNodeToConnect, previousNodeToConnect) {
    const currentTwoStrandedNode = SequenceRenderer.SequenceRenderer.currentEdittingNode;
    const newNodePosition = this.getNewNodePosition();
    const previousTwoStrandedNodeInSameChain = SequenceRenderer.SequenceRenderer.previousNodeInSameChain;
    if (nextNodeToConnect instanceof EmptySequenceNode.EmptySequenceNode && previousNodeToConnect) {
      if (!previousTwoStrandedNodeInSameChain?.antisenseNode && !this.isR2Free(previousNodeToConnect)) {
        this.showMergeWarningModal();
        return;
      }
    }
    if (!previousNodeToConnect && nextNodeToConnect && !(nextNodeToConnect instanceof EmptySequenceNode.EmptySequenceNode)) {
      const isAttachmentPointFree = this.isAntisenseEditMode ? this.isR2Free(nextNodeToConnect) : this.isR1Free(nextNodeToConnect);
      if (!isAttachmentPointFree) {
        this.showMergeWarningModal();
        return;
      }
    }
    if (editor.sequenceTypeEnterMode !== types.SequenceType.PEPTIDE && enteredSymbol.toUpperCase() === 'P') {
      const phosphateLibraryItem = rna.getRnaPartLibraryItem(editor, monomers.RNA_DNA_NON_MODIFIED_PART.PHOSPHATE, monomers.KetMonomerClass.Phosphate);
      const phosphateAddCommand = phosphateLibraryItem && editor.drawingEntitiesManager.addMonomer(phosphateLibraryItem, newNodePosition);
      const newPhosphate = phosphateAddCommand?.operations[0].monomer;
      if (!phosphateLibraryItem || !newPhosphate) {
        this.showMergeWarningModal('Phosphate library item not found.');
        return;
      }
      const newPhosphateNode = new MonomerSequenceNode.MonomerSequenceNode(newPhosphate);
      const modelChanges = new Command.Command();
      modelChanges.merge(phosphateAddCommand);
      modelChanges.merge(this.insertNewSequenceFragment(newPhosphateNode, currentTwoStrandedNode instanceof BackBoneSequenceNode.BackBoneSequenceNode ? currentTwoStrandedNode.secondConnectedNode : nextNodeToConnect, currentTwoStrandedNode instanceof BackBoneSequenceNode.BackBoneSequenceNode ? currentTwoStrandedNode.firstConnectedNode : previousNodeToConnect, true, true, false));
      return {
        modelChanges,
        node: newPhosphateNode
      };
    }
    if (editor.sequenceTypeEnterMode === types.SequenceType.PEPTIDE) {
      return this.handlePeptideNodeAddition(enteredSymbol, newNodePosition, nextNodeToConnect, previousNodeToConnect);
    } else {
      return this.handleRnaDnaNodeAddition(enteredSymbol, newNodePosition, nextNodeToConnect, previousNodeToConnect);
    }
  }
  showMergeWarningModal(message) {
    const editor = editorSingleton.provideEditorInstance();
    editor.events.openErrorModal.dispatch({
      errorTitle: 'Error Message',
      errorMessage: message ?? 'It is impossible to merge fragments. Attachment point to establish bonds are not available.'
    });
  }
  insertNewSequenceFragment(chainsCollectionOrNode, nextNodeToConnect, previousNodeToConnect, needConnectWithPreviousNodeInChain = true, needConnectWithNextNodeInChain = true, addPhosphateIfNeeded = true) {
    const chainsCollection = chainsCollectionOrNode instanceof ChainsCollection.ChainsCollection ? chainsCollectionOrNode : new ChainsCollection.ChainsCollection().add(new Chain.Chain().addNode(chainsCollectionOrNode));
    const currentNode = nextNodeToConnect === null ? undefined : nextNodeToConnect ?? SequenceRenderer.SequenceRenderer.currentEdittingNode?.senseNode;
    const previousNodeInSameChain = previousNodeToConnect ?? SequenceRenderer.SequenceRenderer.previousNodeInSameChain?.senseNode;
    const modelChanges = new Command.Command();
    const lastNodeOfNewFragment = chainsCollection.lastNode;
    const firstNodeOfNewFragment = chainsCollection.firstNode;
    const newNodePosition = this.getNewNodePosition();
    if (needConnectWithPreviousNodeInChain) {
      this.deleteBondToNextNodeInChain(previousNodeInSameChain, modelChanges);
      this.connectNodes(previousNodeInSameChain, firstNodeOfNewFragment, modelChanges, newNodePosition, addPhosphateIfNeeded);
    }
    if (needConnectWithNextNodeInChain) {
      const isAntisenseEndCase = this.isAntisenseEditMode && !previousNodeInSameChain && currentNode;
      if (isAntisenseEndCase) {
        this.connectNodes(currentNode, firstNodeOfNewFragment, modelChanges, newNodePosition, addPhosphateIfNeeded);
      } else {
        this.connectNodes(lastNodeOfNewFragment, currentNode, modelChanges, newNodePosition, addPhosphateIfNeeded);
      }
    }
    return modelChanges;
  }
  getNewNodePosition() {
    if (this.isEditMode) {
      const currentTwoStrandedNode = SequenceRenderer.SequenceRenderer.currentEdittingNode;
      const currentNode = currentTwoStrandedNode?.senseNode;
      const previousTwoStrandedNode = SequenceRenderer.SequenceRenderer.previousNode;
      const previousNode = previousTwoStrandedNode?.senseNode;
      const twoStrandedNodeBeforePreviousNode = previousNode ? SequenceRenderer.SequenceRenderer.getPreviousNodeInSameChain(previousTwoStrandedNode) : undefined;
      const nodeBeforePreviousNode = twoStrandedNodeBeforePreviousNode?.senseNode;
      const newNodePosition = this.getNewSequenceItemPosition(previousNode, nodeBeforePreviousNode, currentNode);
      return newNodePosition;
    } else {
      return SequenceRenderer.SequenceRenderer.chainsCollection.chains.length > 0 ? SequenceRenderer.SequenceRenderer.getNextChainPosition() : new vec2.Vec2(0, 0);
    }
  }
  deleteSelectedDrawingEntities() {
    const editor = editorSingleton.provideEditorInstance();
    const modelChanges = new Command.Command();
    editor.drawingEntitiesManager.selectedEntities.forEach(([, entity]) => {
      modelChanges.merge(editor.drawingEntitiesManager.deleteDrawingEntity(entity));
    });
    return modelChanges;
  }
  getNewSequenceItemPosition(previousNode, nodeBeforePreviousNode, currentNode) {
    const offsetFromPrevious = new vec2.Vec2(1, 1);
    if (previousNode && !(previousNode instanceof EmptySequenceNode.EmptySequenceNode)) {
      return previousNode.lastMonomerInNode.position.add(offsetFromPrevious);
    } else if (nodeBeforePreviousNode) {
      return nodeBeforePreviousNode.lastMonomerInNode.position.add(offsetFromPrevious);
    } else if (currentNode && !(currentNode instanceof EmptySequenceNode.EmptySequenceNode)) {
      return currentNode.firstMonomerInNode.position.sub(offsetFromPrevious);
    } else {
      return new vec2.Vec2(0, 0);
    }
  }
  scrollForView() {
    if (this.isEditMode) {
      return;
    }
    const zoom = Zoom.ZoomTool.instance;
    const drawnEntitiesBoundingBox = SequenceRenderer.SequenceRenderer.getRenderedStructuresBbox();
    if (zoom.isFitToCanvasHeight(drawnEntitiesBoundingBox.height)) {
      zoom.scrollTo(new vec2.Vec2(drawnEntitiesBoundingBox.left, drawnEntitiesBoundingBox.top));
    } else {
      zoom.scrollTo(new vec2.Vec2(drawnEntitiesBoundingBox.left, drawnEntitiesBoundingBox.bottom), true);
    }
  }
  unselectAllEntities() {
    const editor = editorSingleton.provideEditorInstance();
    const modelChanges = editor.drawingEntitiesManager.unselectAllDrawingEntities();
    modelChanges.merge(SequenceRenderer.SequenceRenderer.unselectEmptyAndBackboneSequenceNodes());
    editor.renderersContainer.update(modelChanges);
  }
  createHydrogenBondForTwoStrandedNode(twoStrandedNode) {
    const command = new Command.Command();
    const editor = editorSingleton.provideEditorInstance();
    const senseNode = twoStrandedNode.senseNode;
    const antisenseNode = twoStrandedNode.antisenseNode;
    if (!senseNode || !antisenseNode || helpers.isTwoStrandedNodeRestrictedForHydrogenBondCreation(twoStrandedNode)) {
      return command;
    }
    command.merge(editor.drawingEntitiesManager.createPolymerBond(senseNode instanceof Nucleoside.Nucleoside || senseNode instanceof Nucleotide.Nucleotide ? senseNode.rnaBase : senseNode.monomer, antisenseNode instanceof Nucleoside.Nucleoside || antisenseNode instanceof Nucleotide.Nucleotide ? antisenseNode.rnaBase : antisenseNode.monomer, monomers$1.AttachmentPointName.HYDROGEN, monomers$1.AttachmentPointName.HYDROGEN, types$1.MACROMOLECULES_BOND_TYPES.HYDROGEN));
    return command;
  }
  deleteHydrogenBondsForNode(node) {
    const command = new Command.Command();
    const editor = editorSingleton.provideEditorInstance();
    node?.monomers.forEach(monomer => {
      monomer.hydrogenBonds.forEach(hydrogenBond => {
        command.merge(editor.drawingEntitiesManager.deletePolymerBond(hydrogenBond));
      });
    });
    return command;
  }
  establishHydrogenBond(sequenceItemRenderer) {
    const modelChanges = new Command.Command();
    const editor = editorSingleton.provideEditorInstance();
    const history = EditorHistory.EditorHistory.getInstance(editor);
    const selections = SequenceRenderer.SequenceRenderer.selections;
    if (selections.length) {
      selections.forEach(selectionRange => {
        selectionRange.forEach(nodeSelection => {
          modelChanges.merge(this.createHydrogenBondForTwoStrandedNode(nodeSelection.node));
        });
      });
    } else {
      const twoStrandedNode = sequenceItemRenderer.twoStrandedNode;
      if (!twoStrandedNode) {
        return;
      }
      modelChanges.merge(this.createHydrogenBondForTwoStrandedNode(twoStrandedNode));
    }
    modelChanges.addOperation(new index.ReinitializeModeOperation());
    editor.renderersContainer.update(modelChanges);
    history.update(modelChanges);
  }
  deleteHydrogenBond(sequenceItemRenderer) {
    const modelChanges = new Command.Command();
    const editor = editorSingleton.provideEditorInstance();
    const history = EditorHistory.EditorHistory.getInstance(editor);
    const selections = SequenceRenderer.SequenceRenderer.selections;
    if (selections.length) {
      selections.forEach(selectionRange => {
        selectionRange.forEach(nodeSelection => {
          modelChanges.merge(this.deleteHydrogenBondsForNode(nodeSelection.node.senseNode));
          modelChanges.merge(this.deleteHydrogenBondsForNode(nodeSelection.node.antisenseNode));
        });
      });
    } else {
      const node = sequenceItemRenderer.node;
      modelChanges.merge(this.deleteHydrogenBondsForNode(node));
    }
    modelChanges.addOperation(new index.ReinitializeModeOperation());
    editor.renderersContainer.update(modelChanges);
    history.update(modelChanges);
  }
  destroy() {
    this.turnOffEditMode();
    SequenceRenderer.SequenceRenderer.clear();
  }
}
modesRegistry.registerMode('sequence-layout-mode', SequenceMode);

exports.SequenceMode = SequenceMode;
//# sourceMappingURL=SequenceMode.js.map
