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
import { EditorHistory } from '../EditorHistory.modern.js';
import { provideEditorInstance } from '../editorSingleton.modern.js';
import { BaseMode } from './BaseMode.modern.js';
import { isTwoStrandedNodeRestrictedForHydrogenBondCreation } from './helpers.modern.js';
import { ZoomTool } from '../tools/Zoom.modern.js';
import { BaseSequenceItemRenderer } from '../../render/renderers/sequence/BaseSequenceItemRenderer.modern.js';
import { SequenceRenderer } from '../../render/renderers/sequence/SequenceRenderer.modern.js';
import { AttachmentPointName } from '../../../domain/types/monomers.modern.js';
import '../../../domain/types/entities.modern.js';
import { Command } from '../../../domain/entities/Command.modern.js';
import '../../../domain/entities/atom.modern.js';
import '../../../domain/constants/elements.modern.js';
import '../../../domain/constants/element.types.modern.js';
import '../../../domain/constants/generics.modern.js';
import { STRAND_TYPE } from '../../../domain/constants/chains.modern.js';
import { rnaDnaNaturalAnalogues, rnaDnaAmbiguousSymbols, peptideNaturalAnalogues, peptideAmbiguousSymbols, KetMonomerClass, RNA_DNA_NON_MODIFIED_PART } from '../../../domain/constants/monomers.modern.js';
import '../../../domain/entities/bond.modern.js';
import '../../../domain/entities/fragment.modern.js';
import '../../../utilities/runAsyncAction.modern.js';
import '../../../utilities/KetcherLogger.modern.js';
import '../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../utilities/clipboardUtils.modern.js';
import { assert } from '../../../utilities/assert.modern.js';
import '../../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../../domain/entities/sgroup.modern.js';
import { Vec2 } from '../../../domain/entities/vec2.modern.js';
import '../../../domain/entities/rxnArrow.modern.js';
import '../../../domain/entities/simpleObject.modern.js';
import { uniq, isNumber } from 'lodash';
import '../../../domain/entities/text.modern.js';
import '../../../domain/entities/Axis.modern.js';
import '../../formatters/types/ket.modern.js';
import '../../../domain/helpers/monomers.modern.js';
import '../../../domain/entities/multitailArrow.modern.js';
import { BaseMonomer } from '../../../domain/entities/BaseMonomer.modern.js';
import { Sugar } from '../../../domain/entities/Sugar.modern.js';
import { RNABase } from '../../../domain/entities/RNABase.modern.js';
import { Phosphate } from '../../../domain/entities/Phosphate.modern.js';
import { Nucleoside } from '../../../domain/entities/Nucleoside.modern.js';
import { Nucleotide } from '../../../domain/entities/Nucleotide.modern.js';
import { SequenceType } from '../../../domain/entities/monomer-chains/types.modern.js';
import { Chain } from '../../../domain/entities/monomer-chains/Chain.modern.js';
import { ChainsCollection } from '../../../domain/entities/monomer-chains/ChainsCollection.modern.js';
import { MonomerSequenceNode } from '../../../domain/entities/MonomerSequenceNode.modern.js';
import { EmptySequenceNode } from '../../../domain/entities/EmptySequenceNode.modern.js';
import { LinkerSequenceNode } from '../../../domain/entities/LinkerSequenceNode.modern.js';
import { PolymerBond } from '../../../domain/entities/PolymerBond.modern.js';
import { AmbiguousMonomer } from '../../../domain/entities/AmbiguousMonomer.modern.js';
import { MonomerToAtomBond } from '../../../domain/entities/MonomerToAtomBond.modern.js';
import { BackBoneSequenceNode } from '../../../domain/entities/BackBoneSequenceNode.modern.js';
import { replaceMonomer } from '../../../domain/entities/DrawingEntitiesManager.replaceMonomer.modern.js';
import '../../../domain/entities/CoreAtom.modern.js';
import { BaseRenderer } from '../../render/renderers/BaseRenderer.modern.js';
import { ReinitializeModeOperation, RestoreSequenceCaretPositionOperation } from '../operations/modes/index.modern.js';
import { getRnaPartLibraryItem, getPeptideLibraryItem, getSugarBySequenceType } from '../../../domain/helpers/rna.modern.js';
import { DrawingEntitiesManager } from '../../../domain/entities/DrawingEntitiesManager.modern.js';
import { resolveMirroredBaseTarget, getMonomerNaturalAnalogue, getHydrogenBondedPartner, isBaseEligibleForDuplexSync, createMirroredBaseCommand, itemCarriesBase, isSelectedAntisensePair, BASE_MODIFICATION_DISABLED_IN_SYNC_MODE } from '../../../domain/helpers/antisenseBaseSync.modern.js';
import { AmbiguousMonomerSequenceNode } from '../../../domain/entities/AmbiguousMonomerSequenceNode.modern.js';
import { NewSequenceButton } from '../../render/renderers/sequence/ui-controls/NewSequenceButton.modern.js';
import { getNodeFromTwoStrandedNode } from '../../../domain/helpers/chains.modern.js';
import { MACROMOLECULES_BOND_TYPES } from '../tools/types.modern.js';
import '../../formatters/formatProperties.modern.js';
import '../../formatters/structFormatter.types.modern.js';
import '../../../domain/serializers/ket/compiledSchema.modern.js';
import '../../render/restruct/reatom.modern.js';
import '../../render/restruct/generalEnumTypes.modern.js';
import '../../render/restruct/showHydrogenLabels.modern.js';
import '../../render/renderers/constants.modern.js';
import '../../render/raphael-ext.modern.js';
import 'svgpath';
import '../../render/render.constants.modern.js';
import '../../render/restruct/rergroup.modern.js';
import '../shared/constants.modern.js';
import 'paper';
import 'lodash/fp';
import '../../render/restruct/remultitailArrow.modern.js';
import '../editorEvents.modern.js';
import '../../../domain/AttachmentPoint.modern.js';
import '../../render/renderers/ChemRenderer.modern.js';
import '../../render/renderers/PeptideRenderer.modern.js';
import '../../render/renderers/PhosphateRenderer.modern.js';
import '../../render/renderers/RNABaseRenderer.modern.js';
import '../../render/renderers/SugarRenderer.modern.js';
import '../../render/renderers/UnsplitNucleotideRenderer.modern.js';
import '../../../domain/serializers/mol/common.modern.js';
import '../../../domain/serializers/mol/utils.modern.js';
import { registerMode } from './modesRegistry.modern.js';

const naturalAnalogues = uniq([...rnaDnaNaturalAnalogues, ...rnaDnaAmbiguousSymbols, ...peptideNaturalAnalogues, ...peptideAmbiguousSymbols]);
var Direction;
(function (Direction) {
  Direction["Left"] = "left";
  Direction["Right"] = "right";
})(Direction || (Direction = {}));
function getNodeForStrand(twoStrandedNode, strandType) {
  return strandType === STRAND_TYPE.ANTISENSE ? twoStrandedNode?.antisenseNode : twoStrandedNode?.senseNode;
}
function splitSelectionsIntoStrandRuns(selections) {
  const runs = [];
  [STRAND_TYPE.SENSE, STRAND_TYPE.ANTISENSE].forEach(strandType => {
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
class SequenceMode extends BaseMode {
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
    const editor = provideEditorInstance();
    editor.drawingEntitiesManager.clearCanvas();
    const needRecalculateOldAntisense = !this.isEditMode || forceRecalculateAntisense;
    const modelChanges = needReArrangeChains ? editor.drawingEntitiesManager.applySnakeLayout(true, false, true, needRecalculateOldAntisense, false) : editor.drawingEntitiesManager.recalculateAntisenseChains(needRecalculateOldAntisense);
    const zoom = ZoomTool.instance;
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
    const editor = provideEditorInstance();
    if (sequenceItemRenderer) {
      SequenceRenderer.setCaretPositionNextToMonomer(sequenceItemRenderer.node.monomer);
    }
    this.isEditMode = true;
    this.initialize(false, needToRemoveSelection, false);
    editor.events.toggleSequenceEditMode.dispatch(true);
  }
  turnOffEditMode(needToRemoveSelection = true) {
    if (!this.isEditMode) return;
    const editor = provideEditorInstance();
    this.isEditMode = false;
    this.initialize(false, needToRemoveSelection, true);
    editor.events.toggleSequenceEditMode.dispatch(false);
  }
  turnOnSequenceEditInRNABuilderMode() {
    const editor = provideEditorInstance();
    this.isEditInRNABuilderMode = true;
    this.initialize(false, false, false);
    editor.events.toggleSequenceEditInRNABuilderMode.dispatch(true);
  }
  turnOffSequenceEditInRNABuilderMode(needToRemoveSelection = true) {
    const editor = provideEditorInstance();
    this.isEditInRNABuilderMode = false;
    this.initialize(false, needToRemoveSelection, false);
    editor.events.toggleSequenceEditInRNABuilderMode.dispatch(false);
  }
  startNewSequence(eventData) {
    if (provideEditorInstance()?.isSequenceEditInRNABuilderMode) {
      return;
    }
    const currentChainIndex = this.isEditMode ? SequenceRenderer.currentChainIndex : SequenceRenderer.sequenceViewModel.chains.length - 1;
    const indexOfRowBefore = isNumber(eventData?.indexOfRowBefore) ? eventData?.indexOfRowBefore : currentChainIndex;
    if (!this.isEditMode) {
      this.turnOnEditMode();
    }
    SequenceRenderer.startNewSequence(indexOfRowBefore);
    if (SequenceRenderer.caretPosition === -1) {
      SequenceRenderer.setCaretPositionByNode(SequenceRenderer.sequenceViewModel.lastTwoStrandedNode);
    }
  }
  resolveRnaBuilderEntry(editor, labeledNucleoelement, nodeIndexOverall) {
    const sugarMonomerItem = labeledNucleoelement.sugarLabel ? getRnaPartLibraryItem(editor, labeledNucleoelement.sugarLabel, KetMonomerClass.Sugar) : undefined;
    const baseMonomerItem = labeledNucleoelement.baseLabel ? labeledNucleoelement.rnaBaseMonomerItem ?? getRnaPartLibraryItem(editor, labeledNucleoelement.baseLabel, KetMonomerClass.Base) : undefined;
    const phosphateMonomerItem = labeledNucleoelement.phosphateLabel ? getRnaPartLibraryItem(editor, labeledNucleoelement.phosphateLabel, KetMonomerClass.Phosphate) : undefined;
    const nodeToModify = getNodeForStrand(SequenceRenderer.getNodeByPointer(nodeIndexOverall), labeledNucleoelement.strandType);
    return {
      nodeToModify,
      sugarMonomerItem,
      baseMonomerItem,
      phosphateMonomerItem
    };
  }
  countMirroredBaseChanges(updatedSelection) {
    const editor = provideEditorInstance();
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
      if (!baseMonomerItem || !(nodeToModify instanceof Nucleotide || nodeToModify instanceof Nucleoside) || !nodeToModify.rnaBase) {
        continue;
      }
      const target = resolveMirroredBaseTarget({
        editedBase: nodeToModify.rnaBase,
        previousNaturalAnalogue: getMonomerNaturalAnalogue(nodeToModify.rnaBase),
        newBaseMonomerItem: baseMonomerItem,
        isSyncEditMode: this.isSyncEditMode
      });
      if (target && getRnaPartLibraryItem(editor, target.targetLabel, KetMonomerClass.Base)) {
        rewrittenPartners.add(target.partner);
      }
    }
    return rewrittenPartners.size;
  }
  modifySequenceInRnaBuilder(updatedSelection) {
    const editor = provideEditorInstance();
    const history = EditorHistory.getInstance(editor);
    const modelChanges = new Command();
    for (const labeledNucleoelement of updatedSelection) {
      const nodeIndexOverall = labeledNucleoelement.nodeIndexOverall;
      if (nodeIndexOverall === undefined) return;
      const {
        nodeToModify,
        sugarMonomerItem,
        baseMonomerItem,
        phosphateMonomerItem
      } = this.resolveRnaBuilderEntry(editor, labeledNucleoelement, nodeIndexOverall);
      if (nodeToModify instanceof Nucleotide || nodeToModify instanceof Nucleoside) {
        if (nodeToModify && sugarMonomerItem) {
          modelChanges.merge(editor.drawingEntitiesManager.modifyMonomerItem(nodeToModify.sugar, sugarMonomerItem));
        }
        if (nodeToModify.rnaBase && baseMonomerItem) {
          const editedBase = nodeToModify.rnaBase;
          const previousNaturalAnalogue = getMonomerNaturalAnalogue(editedBase);
          const partnerBeforeEdit = getHydrogenBondedPartner(editedBase);
          const wasEditedBaseEligible = isBaseEligibleForDuplexSync(editedBase);
          if (editedBase.monomerItem.isAmbiguous || baseMonomerItem.isAmbiguous) {
            modelChanges.merge(replaceMonomer(editor.drawingEntitiesManager, editedBase, baseMonomerItem));
          } else {
            modelChanges.merge(editor.drawingEntitiesManager.modifyMonomerItem(editedBase, baseMonomerItem));
          }
          const mirroredBaseCommand = createMirroredBaseCommand({
            drawingEntitiesManager: editor.drawingEntitiesManager,
            editedBase,
            previousNaturalAnalogue,
            newBaseMonomerItem: baseMonomerItem,
            isSyncEditMode: this.isSyncEditMode,
            resolveBaseLibraryItem: label => getRnaPartLibraryItem(editor, label, KetMonomerClass.Base),
            partner: partnerBeforeEdit,
            wasEditedBaseEligible
          });
          if (mirroredBaseCommand) {
            modelChanges.merge(mirroredBaseCommand);
          }
        }
      }
      if (nodeToModify && phosphateMonomerItem) {
        if (nodeToModify instanceof Nucleotide) {
          modelChanges.merge(editor.drawingEntitiesManager.modifyMonomerItem(nodeToModify.phosphate, phosphateMonomerItem));
        } else if (nodeToModify instanceof Nucleoside) {
          const sugarR2 = nodeToModify.sugar.attachmentPointsToBonds.R2;
          if (sugarR2 instanceof MonomerToAtomBond) {
            return;
          }
          const nextMonomerInSameChain = sugarR2?.secondMonomer;
          if (sugarR2) {
            modelChanges.merge(editor.drawingEntitiesManager.deletePolymerBond(sugarR2));
          }
          modelChanges.merge(this.bondNodesThroughNewPhosphate(new Vec2(0, 0), nodeToModify.sugar, nextMonomerInSameChain, labeledNucleoelement.phosphateLabel));
        } else if (nodeToModify.monomer instanceof Phosphate) {
          modelChanges.merge(editor.drawingEntitiesManager.modifyMonomerItem(nodeToModify.monomer, phosphateMonomerItem));
        }
      }
    }
    modelChanges.addOperation(new ReinitializeModeOperation());
    editor.renderersContainer.update(modelChanges);
    history.update(modelChanges);
  }
  click(event) {
    if (this.isEditInRNABuilderMode) return;
    const eventData = event.target?.__data__;
    const isClickedOnSequenceItem = eventData instanceof BaseSequenceItemRenderer;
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
      provideEditorInstance().events.cancelSequenceEditInRNABuilderMode.dispatch();
      return;
    }
    const eventData = event.target?.__data__;
    const isClickedOnEmptyPlace = !(eventData instanceof NewSequenceButton || eventData instanceof BaseRenderer);
    const isEventOnSequenceItem = eventData instanceof BaseSequenceItemRenderer;
    if (isClickedOnEmptyPlace) {
      this.turnOffEditMode();
      return;
    }
    if (this.isEditMode && isEventOnSequenceItem && !event.shiftKey) {
      let sequenceItemBoundingBox = eventData.rootBoundingClientRect;
      if (!sequenceItemBoundingBox) {
        sequenceItemBoundingBox = SequenceRenderer.getRendererByMonomer(eventData.node.monomer)?.rootBoundingClientRect;
      }
      if (!sequenceItemBoundingBox) {
        return;
      }
      const isRightSideOfSequenceItemClicked = sequenceItemBoundingBox ? event.clientX > sequenceItemBoundingBox.x + sequenceItemBoundingBox.width / 2 : false;
      SequenceRenderer.setCaretPositionByMonomer(eventData.node.monomer);
      if (isRightSideOfSequenceItemClicked) {
        SequenceRenderer.moveCaretForwardOrToRowEnd();
      }
      SequenceRenderer.resetLastUserDefinedCaretPosition();
      this.unselectAllEntities();
      this.selectionStarted = true;
      this.selectionStartCaretPosition = SequenceRenderer.caretPosition;
      this.setAntisenseEditMode(Boolean(eventData.isAntisenseNode));
    }
  }
  mousemove(event) {
    if (this.isEditInRNABuilderMode) return;
    const eventData = event.target?.__data__;
    if (this.isEditMode && eventData instanceof BaseSequenceItemRenderer && this.selectionStarted && this.mousemoveCounter > 1) {
      const editor = provideEditorInstance();
      SequenceRenderer.setCaretPositionBySequenceItemRenderer(eventData);
      let startCaretPosition = this.selectionStartCaretPosition;
      let endCaretPosition = SequenceRenderer.caretPosition;
      if (this.selectionStartCaretPosition > SequenceRenderer.caretPosition) {
        startCaretPosition = SequenceRenderer.caretPosition;
        endCaretPosition = this.selectionStartCaretPosition;
      } else {
        SequenceRenderer.setCaretPosition(SequenceRenderer.caretPosition + 1);
        endCaretPosition++;
      }
      const monomers = SequenceRenderer.getMonomersByCaretPositionRange(startCaretPosition, endCaretPosition);
      this.unselectAllEntities();
      const {
        command: modelChanges
      } = editor.drawingEntitiesManager.getAllSelectedEntitiesForEntities(monomers);
      const moveCaretOperation = new RestoreSequenceCaretPositionOperation(this.selectionStartCaretPosition, SequenceRenderer.caretPosition, position => SequenceRenderer.setCaretPosition(position));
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
      SequenceRenderer.resetLastUserDefinedCaretPosition();
    }
    this.mousemoveCounter = 0;
  }
  bondNodesThroughNewPhosphate(position, previousMonomer, nextMonomer, phosphate) {
    const editor = provideEditorInstance();
    const phosphateLibraryItem = getRnaPartLibraryItem(editor, phosphate ?? RNA_DNA_NON_MODIFIED_PART.PHOSPHATE);
    assert(phosphateLibraryItem);
    const modelChanges = editor.drawingEntitiesManager.addMonomer(phosphateLibraryItem, position);
    const additionalPhosphate = modelChanges.operations[0].monomer;
    modelChanges.merge(this.tryToCreatePolymerBond(previousMonomer, additionalPhosphate));
    if (nextMonomer) {
      modelChanges.merge(this.tryToCreatePolymerBond(additionalPhosphate, nextMonomer));
    }
    return modelChanges;
  }
  handlePeptideNodeAddition(enteredSymbol, newNodePosition, nextNodeToConnect, previousNodeToConnect) {
    const modelChanges = new Command();
    const editor = provideEditorInstance();
    const newPeptideLibraryItem = getPeptideLibraryItem(editor, enteredSymbol);
    if (!newPeptideLibraryItem) {
      return undefined;
    }
    const peptideAddCommand = editor.drawingEntitiesManager.addMonomer(newPeptideLibraryItem, newNodePosition);
    const newPeptide = peptideAddCommand.operations[0].monomer;
    const newPeptideNode = newPeptide instanceof AmbiguousMonomer ? new AmbiguousMonomerSequenceNode(newPeptide) : new MonomerSequenceNode(newPeptide);
    modelChanges.merge(peptideAddCommand);
    modelChanges.merge(this.insertNewSequenceFragment(newPeptideNode, nextNodeToConnect instanceof BackBoneSequenceNode ? nextNodeToConnect.secondConnectedNode : nextNodeToConnect, previousNodeToConnect instanceof BackBoneSequenceNode ? previousNodeToConnect.firstConnectedNode : previousNodeToConnect));
    return {
      modelChanges,
      node: newPeptideNode
    };
  }
  handleRnaDnaNodeAddition(enteredSymbol, newNodePosition, nextNodeToConnect, previousNodeToConnect) {
    const editor = provideEditorInstance();
    const modelChanges = new Command();
    const creationResult = nextNodeToConnect instanceof Nucleotide || nextNodeToConnect instanceof Nucleoside || nextNodeToConnect instanceof BackBoneSequenceNode && (nextNodeToConnect.secondConnectedNode instanceof Nucleotide || nextNodeToConnect.secondConnectedNode instanceof Nucleoside) ? Nucleotide.createOnCanvas(enteredSymbol, newNodePosition, getSugarBySequenceType(editor.sequenceTypeEnterMode)) : Nucleoside.createOnCanvas(enteredSymbol, newNodePosition, getSugarBySequenceType(editor.sequenceTypeEnterMode));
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
    modelChanges.merge(this.insertNewSequenceFragment(nodeToAdd, nextNodeToConnect instanceof BackBoneSequenceNode ? nextNodeToConnect.secondConnectedNode : nextNodeToConnect, previousNodeToConnect instanceof BackBoneSequenceNode ? previousNodeToConnect.firstConnectedNode : previousNodeToConnect));
    return {
      modelChanges,
      node: nodeToAdd
    };
  }
  connectNodes(firstNodeToConnect, secondNodeToConnect, modelChanges, newNodePosition, addPhosphateIfNeeded = true) {
    if (!firstNodeToConnect || firstNodeToConnect instanceof EmptySequenceNode || !secondNodeToConnect || secondNodeToConnect instanceof EmptySequenceNode) {
      return;
    }
    const editor = provideEditorInstance();
    const nodeR2Bond = firstNodeToConnect.lastMonomerInNode.attachmentPointsToBonds?.R2;
    const nextNodeR1Bond = secondNodeToConnect?.firstMonomerInNode?.attachmentPointsToBonds.R1;
    if (nodeR2Bond || nextNodeR1Bond) {
      editor.events.error.dispatch('No available attachment points to establish bonds for merge.');
      return;
    }
    if (addPhosphateIfNeeded && firstNodeToConnect instanceof Nucleoside && (secondNodeToConnect instanceof Nucleotide && !secondNodeToConnect.isFiveEndPhosphate || secondNodeToConnect instanceof Nucleoside || secondNodeToConnect instanceof MonomerSequenceNode && secondNodeToConnect.monomer instanceof Phosphate && secondNodeToConnect.monomer.hydrogenBonds.length)) {
      modelChanges.merge(this.bondNodesThroughNewPhosphate(newNodePosition, firstNodeToConnect.lastMonomerInNode, secondNodeToConnect.firstMonomerInNode));
    } else {
      modelChanges.merge(this.tryToCreatePolymerBond(firstNodeToConnect.lastMonomerInNode, secondNodeToConnect.firstMonomerInNode));
    }
  }
  deleteBondToNextNodeInChain(node, modelChanges) {
    const editor = provideEditorInstance();
    const nodeR2Bond = node?.lastMonomerInNode.attachmentPointsToBonds.R2;
    if (!nodeR2Bond || nodeR2Bond instanceof MonomerToAtomBond) {
      return;
    }
    modelChanges.merge(editor.drawingEntitiesManager.deletePolymerBond(nodeR2Bond));
  }
  finishNodesDeletion(modelChanges, previousCaretPosition, newCaretPosition) {
    const editor = provideEditorInstance();
    const history = EditorHistory.getInstance(editor);
    const moveCaretOperation = new RestoreSequenceCaretPositionOperation(previousCaretPosition, isNumber(newCaretPosition) ? newCaretPosition : SequenceRenderer.caretPosition, position => SequenceRenderer.setCaretPosition(position));
    modelChanges.addOperation(new ReinitializeModeOperation());
    editor.renderersContainer.update(modelChanges);
    modelChanges.addOperation(moveCaretOperation);
    history.update(modelChanges);
    this.selectionStartCaretPosition = -1;
    SequenceRenderer.resetLastUserDefinedCaretPosition();
  }
  tryToCreatePolymerBond(firstMonomer, secondMonomer) {
    const editor = provideEditorInstance();
    const isConnectionPossible = this.areR1R2Free(secondMonomer, firstMonomer);
    if (!isConnectionPossible) {
      this.showMergeWarningModal();
      return new Command();
    }
    return editor.drawingEntitiesManager.createPolymerBond(firstMonomer, secondMonomer, AttachmentPointName.R2, AttachmentPointName.R1);
  }
  splitCurrentChain() {
    const modelChanges = new Command();
    const editor = provideEditorInstance();
    const editorHistory = EditorHistory.getInstance(editor);
    const previousTwoStrandedNodeInSameChain = SequenceRenderer.previousNodeInSameChain;
    const currentTwoStrandedNode = SequenceRenderer.currentEdittingNode;
    if (this.needToEditSense && previousTwoStrandedNodeInSameChain?.senseNode) {
      this.deleteBondToNextNodeInChain(previousTwoStrandedNodeInSameChain.senseNode instanceof BackBoneSequenceNode ? previousTwoStrandedNodeInSameChain?.senseNode.firstConnectedNode : previousTwoStrandedNodeInSameChain?.senseNode, modelChanges);
      if (previousTwoStrandedNodeInSameChain?.senseNode instanceof Nucleotide) {
        modelChanges.addOperation(SequenceRenderer.moveCaretForward());
        modelChanges.merge(editor.drawingEntitiesManager.deleteMonomer(previousTwoStrandedNodeInSameChain.senseNode.lastMonomerInNode));
      }
    }
    if (this.needToEditAntisense && currentTwoStrandedNode?.antisenseNode) {
      this.deleteBondToNextNodeInChain(currentTwoStrandedNode.antisenseNode instanceof BackBoneSequenceNode ? currentTwoStrandedNode.antisenseNode.firstConnectedNode : currentTwoStrandedNode.antisenseNode, modelChanges);
      if (currentTwoStrandedNode?.antisenseNode instanceof Nucleotide) {
        modelChanges.merge(editor.drawingEntitiesManager.deleteMonomer(currentTwoStrandedNode.antisenseNode.lastMonomerInNode));
      }
    }
    modelChanges.addOperation(new ReinitializeModeOperation(true));
    editor.renderersContainer.update(modelChanges);
    editorHistory.update(modelChanges);
  }
  handleNodesDeletion(selections, strandType, monomersBeingDeleted = new Set()) {
    const editor = provideEditorInstance();
    const modelChanges = new Command();
    selections.forEach(selectionRange => {
      const selectionStartTwoStrandedNode = selectionRange[0].node;
      const selectionEndTwoStrandedNode = selectionRange[selectionRange.length - 1].node;
      const selectionStartNode = getNodeFromTwoStrandedNode(selectionStartTwoStrandedNode, strandType);
      const selectionEndNode = getNodeFromTwoStrandedNode(selectionEndTwoStrandedNode, strandType);
      const twoStrandedNodeBeforeSelection = SequenceRenderer.getPreviousNode(selectionStartTwoStrandedNode);
      const twoStrandedNodeAfterSelection = SequenceRenderer.getNextNode(selectionEndTwoStrandedNode);
      const twoStrandedNodeInSameChainBeforeSelection = SequenceRenderer.getPreviousNodeInSameChain(selectionStartTwoStrandedNode);
      const twoStrandedNodeInSameChainAfterSelection = SequenceRenderer.getNextNodeInSameChain(selectionEndTwoStrandedNode);
      const potentialNodeBeforeSelection = (twoStrandedNodeBeforeSelection && getNodeFromTwoStrandedNode(twoStrandedNodeBeforeSelection, strandType)) ?? undefined;
      let rawNodeBeforeSelection = potentialNodeBeforeSelection;
      if (potentialNodeBeforeSelection instanceof BackBoneSequenceNode) {
        rawNodeBeforeSelection = strandType === STRAND_TYPE.SENSE ? potentialNodeBeforeSelection.firstConnectedNode : potentialNodeBeforeSelection.secondConnectedNode;
      }
      const nodeBeforeSelection = rawNodeBeforeSelection && monomersBeingDeleted.has(rawNodeBeforeSelection.lastMonomerInNode) ? undefined : rawNodeBeforeSelection;
      const potentialNodeAfterSelection = (twoStrandedNodeAfterSelection && getNodeFromTwoStrandedNode(twoStrandedNodeAfterSelection, strandType)) ?? undefined;
      let nodeAfterSelection = potentialNodeAfterSelection;
      if (potentialNodeAfterSelection instanceof BackBoneSequenceNode) {
        nodeAfterSelection = strandType === STRAND_TYPE.SENSE ? potentialNodeAfterSelection.secondConnectedNode : potentialNodeAfterSelection.firstConnectedNode;
      }
      if (nodeAfterSelection && !(nodeAfterSelection instanceof EmptySequenceNode) && !(nodeAfterSelection instanceof BackBoneSequenceNode) && monomersBeingDeleted.has(nodeAfterSelection.firstMonomerInNode)) {
        nodeAfterSelection = undefined;
      }
      const potentialNodeInSameChainBeforeSelection = (twoStrandedNodeInSameChainBeforeSelection && getNodeFromTwoStrandedNode(twoStrandedNodeInSameChainBeforeSelection, strandType)) ?? undefined;
      let nodeInSameChainBeforeSelection = potentialNodeInSameChainBeforeSelection;
      if (potentialNodeInSameChainBeforeSelection instanceof BackBoneSequenceNode) {
        nodeInSameChainBeforeSelection = strandType === STRAND_TYPE.SENSE ? potentialNodeInSameChainBeforeSelection.firstConnectedNode : potentialNodeInSameChainBeforeSelection.secondConnectedNode;
      }
      const potentialNodeInSameChainAfterSelection = (twoStrandedNodeInSameChainAfterSelection && getNodeFromTwoStrandedNode(twoStrandedNodeInSameChainAfterSelection, strandType)) ?? twoStrandedNodeInSameChainAfterSelection;
      let nodeInSameChainAfterSelection = potentialNodeInSameChainAfterSelection;
      if (potentialNodeInSameChainAfterSelection instanceof BackBoneSequenceNode) {
        nodeInSameChainAfterSelection = potentialNodeInSameChainAfterSelection.secondConnectedNode;
      }
      const previouseNodeInBackbone = strandType === STRAND_TYPE.SENSE ? nodeBeforeSelection : nodeAfterSelection;
      if (strandType === STRAND_TYPE.ANTISENSE && (selectionStartNode instanceof EmptySequenceNode && !(selectionStartTwoStrandedNode.senseNode instanceof BackBoneSequenceNode || selectionStartTwoStrandedNode.senseNode instanceof EmptySequenceNode) || selectionEndNode instanceof EmptySequenceNode && !(selectionEndTwoStrandedNode.senseNode instanceof BackBoneSequenceNode || selectionEndTwoStrandedNode.senseNode instanceof EmptySequenceNode))) {
        return;
      }
      if (selectionStartNode instanceof BackBoneSequenceNode || selectionEndNode instanceof BackBoneSequenceNode) {
        const backBoneSequenceNode = selectionStartNode instanceof BackBoneSequenceNode ? selectionStartNode : selectionEndNode;
        const polymerBondToDelete = backBoneSequenceNode.firstConnectedNode.lastMonomerInNode.attachmentPointsToBonds.R2;
        if (!(polymerBondToDelete instanceof PolymerBond)) {
          return;
        }
        modelChanges.merge(editor.drawingEntitiesManager.deletePolymerBond(polymerBondToDelete));
        if (previouseNodeInBackbone instanceof Nucleotide) {
          modelChanges.merge(editor.drawingEntitiesManager.deleteMonomer(previouseNodeInBackbone.lastMonomerInNode));
        }
        return;
      }
      if (!nodeInSameChainBeforeSelection && nodeAfterSelection && selectionStartNode && !(nodeAfterSelection instanceof EmptySequenceNode) && nodeAfterSelection === nodeInSameChainAfterSelection) {
        modelChanges.merge(editor.drawingEntitiesManager.moveMonomer(nodeAfterSelection.monomer, selectionStartNode.monomer.position));
      }
      if (strandType === STRAND_TYPE.SENSE) {
        if (!nodeBeforeSelection || nodeBeforeSelection instanceof EmptySequenceNode) {
          return;
        }
        const sensePhosphateAdditionallyDeleted = nodeBeforeSelection === nodeInSameChainBeforeSelection && nodeBeforeSelection instanceof Nucleotide && selectionStartNode instanceof Nucleoside && (!nodeAfterSelection || nodeAfterSelection instanceof EmptySequenceNode);
        if (sensePhosphateAdditionallyDeleted) {
          modelChanges.merge(editor.drawingEntitiesManager.deleteMonomer(nodeBeforeSelection.lastMonomerInNode));
        }
        if (!nodeAfterSelection || nodeAfterSelection instanceof EmptySequenceNode || !this.isEditMode && (nodeAfterSelection !== nodeInSameChainAfterSelection || nodeBeforeSelection !== nodeInSameChainBeforeSelection)) {
          return;
        }
        if (nodeBeforeSelection instanceof Nucleoside && (nodeAfterSelection instanceof Nucleotide || nodeAfterSelection instanceof Nucleoside)) {
          modelChanges.merge(this.bondNodesThroughNewPhosphate(this.getNewSequenceItemPosition(nodeBeforeSelection), nodeBeforeSelection.lastMonomerInNode, nodeAfterSelection.firstMonomerInNode));
        } else if (nodeBeforeSelection && nodeAfterSelection) {
          modelChanges.merge(this.tryToCreatePolymerBond(sensePhosphateAdditionallyDeleted ? nodeBeforeSelection.firstMonomerInNode : nodeBeforeSelection.lastMonomerInNode, nodeAfterSelection.firstMonomerInNode));
        }
      } else {
        if (!nodeAfterSelection || nodeAfterSelection instanceof EmptySequenceNode) {
          return;
        }
        const antisensePhosphateAdditionallyDeleted = nodeAfterSelection === nodeInSameChainAfterSelection && nodeAfterSelection instanceof Nucleotide && selectionEndNode instanceof Nucleoside && (!nodeBeforeSelection || nodeBeforeSelection instanceof EmptySequenceNode);
        if (antisensePhosphateAdditionallyDeleted) {
          modelChanges.merge(editor.drawingEntitiesManager.deleteMonomer(nodeAfterSelection.lastMonomerInNode));
        }
        if (!nodeBeforeSelection || nodeBeforeSelection instanceof EmptySequenceNode || !this.isEditMode && (nodeBeforeSelection !== nodeInSameChainBeforeSelection || nodeAfterSelection !== nodeInSameChainAfterSelection)) {
          return;
        }
        if (nodeAfterSelection instanceof Nucleoside && (nodeBeforeSelection instanceof Nucleotide || nodeBeforeSelection instanceof Nucleoside)) {
          modelChanges.merge(this.bondNodesThroughNewPhosphate(this.getNewSequenceItemPosition(nodeBeforeSelection), nodeAfterSelection.lastMonomerInNode, nodeBeforeSelection.firstMonomerInNode));
        } else if (nodeBeforeSelection && nodeAfterSelection) {
          modelChanges.merge(this.tryToCreatePolymerBond(antisensePhosphateAdditionallyDeleted ? nodeAfterSelection.firstMonomerInNode : nodeAfterSelection.lastMonomerInNode, nodeBeforeSelection.firstMonomerInNode));
        }
      }
    });
    return modelChanges;
  }
  isNodeExistAndNonEmpty(twoStrandedNode) {
    return twoStrandedNode && !((!twoStrandedNode.senseNode || twoStrandedNode.senseNode instanceof EmptySequenceNode) && (!twoStrandedNode.antisenseNode || twoStrandedNode.antisenseNode instanceof EmptySequenceNode));
  }
  get keyboardEventHandlers() {
    const deleteNode = direction => {
      if (this.isEditInRNABuilderMode) return;
      const editor = provideEditorInstance();
      const nodeToDelete = direction === Direction.Left ? SequenceRenderer.previousNode : SequenceRenderer.getNodeByPointer(SequenceRenderer.caretPosition);
      const caretPosition = direction === Direction.Left ? SequenceRenderer.previousCaretPosition : SequenceRenderer.caretPosition;
      const selections = SequenceRenderer.selections;
      const modelChanges = new Command();
      let nodesToDelete;
      if (selections.length) {
        nodesToDelete = selections;
        const senseNodesToDelete = nodesToDelete.filter(selectionRange => selectionRange.every(nodeSelection => nodeSelection.node.senseNode?.monomer.selected));
        const antisenseNodesToDelete = nodesToDelete.filter(selectionRange => selectionRange.every(nodeSelection => nodeSelection.node.antisenseNode?.monomer.selected));
        const monomersBeingDeleted = new Set(editor.drawingEntitiesManager.selectedMonomers);
        modelChanges.merge(this.deleteSelectedDrawingEntities());
        if (this.needToEditSense) {
          modelChanges.merge(this.handleNodesDeletion(senseNodesToDelete, STRAND_TYPE.SENSE, monomersBeingDeleted));
        }
        if (this.needToEditAntisense) {
          modelChanges.merge(this.handleNodesDeletion(antisenseNodesToDelete, STRAND_TYPE.ANTISENSE, monomersBeingDeleted));
        }
      } else if (nodeToDelete) {
        const previousNodeInSameChain = SequenceRenderer.previousNodeInSameChain;
        nodesToDelete = [[{
          node: nodeToDelete,
          nodeIndexOverall: caretPosition
        }]];
        if (this.needToEditSense && nodeToDelete.senseNode) {
          if (!(nodeToDelete.senseNode instanceof BackBoneSequenceNode)) {
            nodeToDelete.senseNode.monomers.forEach(monomer => {
              modelChanges.merge(editor.drawingEntitiesManager.deleteMonomer(monomer));
            });
          }
          modelChanges.merge(this.handleNodesDeletion(nodesToDelete, STRAND_TYPE.SENSE));
        }
        if (this.needToEditAntisense && nodeToDelete.antisenseNode && (
        !(nodeToDelete.antisenseNode instanceof EmptySequenceNode) || !previousNodeInSameChain)) {
          nodeToDelete.antisenseNode?.monomers.forEach(monomer => {
            modelChanges.merge(editor.drawingEntitiesManager.deleteMonomer(monomer));
          });
          modelChanges.merge(this.handleNodesDeletion(nodesToDelete, STRAND_TYPE.ANTISENSE));
        }
      } else {
        return;
      }
      this.finishNodesDeletion(modelChanges, nodesToDelete[0][0].nodeIndexOverall, nodesToDelete[0][0].nodeIndexOverall);
      if (SequenceRenderer.caretPosition === 0 && SequenceRenderer.chainsCollection.chains.length === 0) {
        this.startNewSequence();
      }
    };
    return {
      delete: {
        shortcut: ['Delete'],
        handler: () => {
          if (this.isEditInRNABuilderMode) return;
          if (!this.isEditMode && SequenceRenderer.selections.length > 0) {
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
          if (!this.isEditMode && SequenceRenderer.selections.length > 0) {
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
            const editor = provideEditorInstance();
            editor.events.selectSelectionTool.dispatch();
          }
        }
      },
      'start-new-sequence': {
        shortcut: ['Enter'],
        handler: () => {
          if (this.isEditInRNABuilderMode) return;
          this.unselectAllEntities();
          if (this.isNodeExistAndNonEmpty(SequenceRenderer.currentEdittingNode) && this.isNodeExistAndNonEmpty(SequenceRenderer.previousNodeInSameChain)) {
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
          const modelChanges = new Command();
          const editor = provideEditorInstance();
          const history = EditorHistory.getInstance(editor);
          const currentTwoStrandedNode = SequenceRenderer.currentEdittingNode;
          const previousTwoStrandedNodeInSameChain = SequenceRenderer.previousNodeInSameChain;
          if (this.isAntisenseEditMode) {
            this.deleteBondToNextNodeInChain(currentTwoStrandedNode?.antisenseNode, modelChanges);
          } else {
            this.deleteBondToNextNodeInChain(previousTwoStrandedNodeInSameChain?.senseNode, modelChanges);
          }
          modelChanges.addOperation(new ReinitializeModeOperation(true));
          editor.renderersContainer.update(modelChanges);
          history.update(modelChanges);
        }
      },
      'break-complimentary-chain': {
        shortcut: ['Minus', 'NumpadSubtract'],
        handler: () => {
          if (this.isEditInRNABuilderMode) return;
          const modelChanges = new Command();
          const editor = provideEditorInstance();
          const history = EditorHistory.getInstance(editor);
          const currentTwoStrandedNode = SequenceRenderer.currentEdittingNode;
          const previousTwoStrandedNodeInSameChain = SequenceRenderer.previousNodeInSameChain;
          const hasValidAntisense = node => node?.antisenseNode && !(node.antisenseNode instanceof EmptySequenceNode);
          const getNextNodeWithNucleotideSense = startNode => {
            let node = startNode;
            while (node) {
              if (node.senseNode instanceof Nucleotide || node.senseNode instanceof Nucleoside) {
                return node;
              }
              node = SequenceRenderer.getNextNodeInSameChain(node);
            }
            return undefined;
          };
          const nextNucleotideFromCurrent = getNextNodeWithNucleotideSense(currentTwoStrandedNode);
          if (hasValidAntisense(previousTwoStrandedNodeInSameChain) && !hasValidAntisense(currentTwoStrandedNode) && nextNucleotideFromCurrent !== undefined && !hasValidAntisense(nextNucleotideFromCurrent)) {
            let nextNodeWithAntisense = currentTwoStrandedNode ? SequenceRenderer.getNextNodeInSameChain(currentTwoStrandedNode) : undefined;
            while (nextNodeWithAntisense && !hasValidAntisense(nextNodeWithAntisense)) {
              nextNodeWithAntisense = SequenceRenderer.getNextNodeInSameChain(nextNodeWithAntisense);
            }
            if (!nextNodeWithAntisense) return;
            const newNodePosition = this.getNewNodePosition();
            this.connectNodes(nextNodeWithAntisense.antisenseNode, previousTwoStrandedNodeInSameChain?.antisenseNode, modelChanges, newNodePosition);
            modelChanges.addOperation(new ReinitializeModeOperation(true));
            editor.renderersContainer.update(modelChanges);
            history.update(modelChanges);
            return;
          }
          if (this.isAntisenseEditMode && previousTwoStrandedNodeInSameChain?.senseNode && !(previousTwoStrandedNodeInSameChain.senseNode instanceof EmptySequenceNode) && hasValidAntisense(previousTwoStrandedNodeInSameChain) && !(currentTwoStrandedNode?.senseNode instanceof BackBoneSequenceNode)) {
            this.deleteBondToNextNodeInChain(previousTwoStrandedNodeInSameChain.senseNode, modelChanges);
            modelChanges.addOperation(new ReinitializeModeOperation(true));
            editor.renderersContainer.update(modelChanges);
            history.update(modelChanges);
            return;
          }
          if (!currentTwoStrandedNode?.senseNode || !currentTwoStrandedNode?.antisenseNode || !previousTwoStrandedNodeInSameChain?.senseNode || !previousTwoStrandedNodeInSameChain?.antisenseNode || currentTwoStrandedNode?.senseNode instanceof EmptySequenceNode || currentTwoStrandedNode?.antisenseNode instanceof EmptySequenceNode || previousTwoStrandedNodeInSameChain?.senseNode instanceof EmptySequenceNode || previousTwoStrandedNodeInSameChain?.antisenseNode instanceof EmptySequenceNode) {
            return;
          }
          if (currentTwoStrandedNode?.antisenseNode) {
            this.deleteBondToNextNodeInChain(currentTwoStrandedNode.antisenseNode, modelChanges);
          }
          modelChanges.addOperation(new ReinitializeModeOperation(true));
          editor.renderersContainer.update(modelChanges);
          history.update(modelChanges);
        }
      },
      'move-caret-up': {
        shortcut: ['ArrowUp'],
        handler: () => {
          if (this.isEditInRNABuilderMode) return;
          const currentEdittingNode = SequenceRenderer.currentEdittingNode;
          if (this.isAntisenseEditMode && Boolean(currentEdittingNode?.antisenseNode)) {
            this.turnOffAntisenseEditMode();
            return;
          }
          SequenceRenderer.moveCaretUp();
          if (SequenceRenderer.currentEdittingNode?.antisenseNode) {
            this.turnOnAntisenseEditMode();
          }
          this.unselectAllEntities();
        }
      },
      'move-caret-down': {
        shortcut: ['ArrowDown'],
        handler: () => {
          if (this.isEditInRNABuilderMode) return;
          const currentEdittingNode = SequenceRenderer.currentEdittingNode;
          if (!this.isAntisenseEditMode && Boolean(currentEdittingNode?.antisenseNode)) {
            this.turnOnAntisenseEditMode();
            return;
          }
          SequenceRenderer.moveCaretDown();
          this.turnOffAntisenseEditMode();
          this.unselectAllEntities();
        }
      },
      'move-caret-forward': {
        shortcut: ['ArrowRight'],
        handler: () => {
          if (this.isEditInRNABuilderMode) return;
          if (!this.isEditMode) return;
          SequenceRenderer.moveCaretForwardOrToRowEnd();
          SequenceRenderer.resetLastUserDefinedCaretPosition();
          this.unselectAllEntities();
        }
      },
      'move-caret-back': {
        shortcut: ['ArrowLeft'],
        handler: () => {
          if (this.isEditInRNABuilderMode) return;
          if (!this.isEditMode) return;
          SequenceRenderer.moveCaretBackOrFromRowEnd();
          SequenceRenderer.resetLastUserDefinedCaretPosition();
          this.unselectAllEntities();
        }
      },
      'move-caret-to-row-start': {
        shortcut: ['Home'],
        handler: () => {
          if (this.isEditInRNABuilderMode) return;
          if (!this.isEditMode) return;
          SequenceRenderer.moveCaretToRowStart();
          this.unselectAllEntities();
        }
      },
      'move-caret-to-row-end': {
        shortcut: ['End'],
        handler: () => {
          if (this.isEditInRNABuilderMode) return;
          if (!this.isEditMode) return;
          SequenceRenderer.moveCaretToRowEnd();
          this.unselectAllEntities();
        }
      },
      'add-sequence-item': {
        shortcut: [...naturalAnalogues, ...naturalAnalogues.map(naturalAnalogue => naturalAnalogue.toLowerCase())],
        handler: event => {
          if (this.isEditInRNABuilderMode) return;
          if (SequenceRenderer.isEmptyCanvas() && !this.isEditMode) {
            this.turnOnEditMode();
            SequenceRenderer.setCaretPosition(0);
          }
          if (!this.isEditMode) {
            return;
          }
          const selectionsBeforeDeletion = SequenceRenderer.selections;
          const isWholeChainSelected = selectionsBeforeDeletion.length > 0 && selectionsBeforeDeletion.every(selectionRange => {
            const firstNode = selectionRange[0]?.node;
            const lastNode = selectionRange[selectionRange.length - 1]?.node;
            const prevInSameChain = firstNode ? SequenceRenderer.getPreviousNodeInSameChain(firstNode) : null;
            const nextInSameChain = lastNode ? SequenceRenderer.getNextNodeInSameChain(lastNode) : null;
            return !prevInSameChain && (!nextInSameChain || nextInSameChain.senseNode instanceof EmptySequenceNode);
          });
          if (!this.deleteSelection()) {
            return;
          }
          const enteredSymbol = event.code.replace('Key', '');
          const editor = provideEditorInstance();
          const history = EditorHistory.getInstance(editor);
          const modelChanges = new Command();
          const currentTwoStrandedNode = SequenceRenderer.currentEdittingNode;
          const previousTwoStrandedNodeInSameChain = (currentTwoStrandedNode && SequenceRenderer.getPreviousNodeInSameChain(currentTwoStrandedNode)) ?? undefined;
          const insertAsStandaloneChain = isWholeChainSelected && !previousTwoStrandedNodeInSameChain;
          let senseNodeToConnect = insertAsStandaloneChain ? null : currentTwoStrandedNode?.senseNode;
          const isDnaEnteringMode = editor.sequenceTypeEnterMode === SequenceType.DNA;
          const isRnaEnteringMode = editor.sequenceTypeEnterMode === SequenceType.RNA;
          const isEnteringSymbolP = enteredSymbol.toUpperCase() === 'P';
          if (this.needToEditSense) {
            const insertNewSequenceItemResult = this.insertNewSequenceItem(editor, this.isAntisenseEditMode && !isEnteringSymbolP ? DrawingEntitiesManager.getAntisenseBaseLabel(enteredSymbol, isDnaEnteringMode) : enteredSymbol, senseNodeToConnect, previousTwoStrandedNodeInSameChain?.senseNode);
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
          const prevHasRealSenseAndAntisense = !!prevSense && !(prevSense instanceof EmptySequenceNode) && !!prevAntisense;
          const currHasAntisenseWithNonEmptyContent = !!currAntisense && (!(currSense instanceof EmptySequenceNode) || !(currAntisense instanceof EmptySequenceNode));
          const shouldEditAntisenseInSyncMode = prevHasRealSenseAndAntisense || currHasAntisenseWithNonEmptyContent;
          const shouldEditAntisenseInAsyncMode = !(prevAntisense instanceof EmptySequenceNode) || !(currAntisense instanceof EmptySequenceNode);
          if (this.needToEditAntisense && (this.isSyncEditMode ? shouldEditAntisenseInSyncMode : shouldEditAntisenseInAsyncMode)) {
            const antisenseNodeCreationResult = this.insertNewSequenceItem(editor, this.isAntisenseEditMode || editor.sequenceTypeEnterMode !== SequenceType.DNA && editor.sequenceTypeEnterMode !== SequenceType.RNA || isEnteringSymbolP ? enteredSymbol : DrawingEntitiesManager.getAntisenseBaseLabel(enteredSymbol, isDnaEnteringMode), previousTwoStrandedNodeInSameChain?.antisenseNode ?? null, insertAsStandaloneChain ? undefined : currentTwoStrandedNode?.antisenseNode);
            if (antisenseNodeCreationResult) {
              modelChanges.merge(antisenseNodeCreationResult.modelChanges);
            }
            if (this.isSyncEditMode && antisenseNodeCreationResult && senseNodeToConnect && (senseNodeToConnect instanceof Nucleotide || senseNodeToConnect instanceof Nucleoside)) {
              modelChanges.merge(editor.drawingEntitiesManager.createPolymerBond(senseNodeToConnect?.rnaBase, antisenseNodeCreationResult.node instanceof Nucleotide || antisenseNodeCreationResult.node instanceof Nucleoside ? antisenseNodeCreationResult.node?.rnaBase : antisenseNodeCreationResult.node.monomer, AttachmentPointName.HYDROGEN, AttachmentPointName.HYDROGEN, MACROMOLECULES_BOND_TYPES.HYDROGEN));
            }
          }
          modelChanges.addOperation(new ReinitializeModeOperation());
          editor.renderersContainer.update(modelChanges);
          if (
          !(isDnaEnteringMode || isRnaEnteringMode) || !(isEnteringSymbolP && (this.needToEditSense ? LinkerSequenceNode.isPartOfLinker(previousTwoStrandedNodeInSameChain?.senseNode?.monomer) || LinkerSequenceNode.isPartOfLinker(currentTwoStrandedNode?.senseNode?.monomer) : LinkerSequenceNode.isPartOfLinker(previousTwoStrandedNodeInSameChain?.antisenseNode?.monomer) || LinkerSequenceNode.isPartOfLinker(currentTwoStrandedNode?.antisenseNode?.monomer)))) {
            modelChanges.addOperation(SequenceRenderer.moveCaretForward());
          }
          history.update(modelChanges, selectionsBeforeDeletion.length > 0);
        }
      },
      'sequence-edit-select': {
        shortcut: ['Shift+ArrowLeft', 'Shift+ArrowRight', 'Shift+ArrowUp', 'Shift+ArrowDown'],
        handler: event => {
          if (this.isEditInRNABuilderMode) return;
          const arrowKey = event.key;
          if (SequenceRenderer.caretPosition === 0 && arrowKey === 'ArrowLeft') {
            return;
          }
          this.selectionStartCaretPosition = this.selectionStartCaretPosition === -1 ? SequenceRenderer.caretPosition : this.selectionStartCaretPosition;
          SequenceRenderer.shiftArrowSelectionInEditMode(event);
          if (arrowKey === 'ArrowLeft' || arrowKey === 'ArrowRight') {
            SequenceRenderer.resetLastUserDefinedCaretPosition();
          }
        }
      }
    };
  }
  deleteSelection() {
    const editor = provideEditorInstance();
    const selections = SequenceRenderer.selections;
    if (selections.length > 0) {
      const monomersBeingDeleted = new Set(editor.drawingEntitiesManager.selectedMonomers);
      const deletionModelChanges = this.deleteSelectedDrawingEntities();
      deletionModelChanges.merge(this.handleNodesDeletion(selections, STRAND_TYPE.SENSE, monomersBeingDeleted));
      deletionModelChanges.merge(this.handleNodesDeletion(selections, STRAND_TYPE.ANTISENSE, monomersBeingDeleted));
      this.finishNodesDeletion(deletionModelChanges, SequenceRenderer.caretPosition, selections[0][0].nodeIndexOverall);
    }
    return true;
  }
  isPasteAllowedByMode(drawingEntitiesManager) {
    const editor = provideEditorInstance();
    const chainsCollection = ChainsCollection.fromMonomers([...drawingEntitiesManager.monomers.values()]);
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
    if (entity instanceof BaseMonomer) {
      return entity.attachmentPointsToBonds.R1 === null;
    }
    return entity?.firstMonomerInNode?.attachmentPointsToBonds?.R1 === null;
  }
  isR2Free(entity) {
    if (entity instanceof BaseMonomer) {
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
    const chainsCollection = ChainsCollection.fromMonomers([...drawingEntitiesManager.monomers.values()]);
    const currentNode = SequenceRenderer.currentEdittingNode;
    const previousNodeInSameChain = SequenceRenderer.previousNodeInSameChain;
    const lastNodeOfNewFragment = chainsCollection.lastNode;
    const firstNodeOfNewFragment = chainsCollection.firstNode;
    const isPasteInEnd = currentNode?.senseNode instanceof EmptySequenceNode || !currentNode;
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
      const command = new Command();
      command.addOperation(new ReinitializeModeOperation());
      return command;
    }
    const chainsCollection = ChainsCollection.fromMonomers([...drawingEntitiesManager.monomers.values()]);
    const currentSequence = SequenceRenderer.currentChain;
    const currentSequenceHasPhosphate = currentSequence?.lastNonEmptyNode?.monomer?.isPhosphate;
    let nextCaretPosition = SequenceRenderer.caretPosition + chainsCollection.length;
    if (currentSequenceHasPhosphate) {
      nextCaretPosition -= 1;
    }
    const hasPhosphateAtChainEnd = chainsCollection?.lastNode?.monomer?.isPhosphate;
    if (!SequenceRenderer.isCaretAtChainEnd && hasPhosphateAtChainEnd) {
      nextCaretPosition -= 1;
    }
    const modelChanges = this.insertNewSequenceFragment(chainsCollection);
    modelChanges.addOperation(new ReinitializeModeOperation());
    modelChanges.addOperation(new RestoreSequenceCaretPositionOperation(SequenceRenderer.caretPosition, nextCaretPosition, position => SequenceRenderer.setCaretPosition(position)));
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
        if (!bond || bond instanceof MonomerToAtomBond || !bond.isSideChainConnection) {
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
    const editor = provideEditorInstance();
    const isAntisense = strandType === STRAND_TYPE.ANTISENSE;
    const nextTwoStrandedNode = isAntisense ? SequenceRenderer.getPreviousNodeInSameChain(selectedTwoStrandedNode) : SequenceRenderer.getNextNodeInSameChain(selectedTwoStrandedNode);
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
    const newMonomerSequenceNode = new MonomerSequenceNode(newMonomer);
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
      modelChanges.merge(editor.drawingEntitiesManager.createPolymerBond(newMonomer, toMonomer, AttachmentPointName.HYDROGEN, AttachmentPointName.HYDROGEN, MACROMOLECULES_BOND_TYPES.HYDROGEN));
    });
    return newMonomerSequenceNode;
  }
  getPresetMonomerForPreservedSideChainConnection(newPresetNode, sourceMonomer) {
    const sourceMonomerClass = sourceMonomer.monomerItem.props.MonomerClass || (sourceMonomer instanceof AmbiguousMonomer ? sourceMonomer.monomerClass : undefined);
    if (newPresetNode instanceof Nucleotide) {
      if (sourceMonomer instanceof RNABase || sourceMonomerClass === KetMonomerClass.Base) {
        return newPresetNode.rnaBase;
      }
      if (sourceMonomer instanceof Sugar || sourceMonomerClass === KetMonomerClass.Sugar) {
        return newPresetNode.sugar;
      }
      if (sourceMonomer instanceof Phosphate || sourceMonomerClass === KetMonomerClass.Phosphate) {
        return newPresetNode.phosphate;
      }
    }
    if (newPresetNode instanceof Nucleoside) {
      if (sourceMonomer instanceof RNABase || sourceMonomerClass === KetMonomerClass.Base) {
        return newPresetNode.rnaBase;
      }
      if (sourceMonomer instanceof Sugar || sourceMonomerClass === KetMonomerClass.Sugar) {
        return newPresetNode.sugar;
      }
    }
    return sourceMonomer instanceof Sugar || sourceMonomerClass === KetMonomerClass.Sugar ? newPresetNode.monomer : undefined;
  }
  replaceSelectionsWithMonomer(selections, monomerItem) {
    const editor = provideEditorInstance();
    const history = EditorHistory.getInstance(editor);
    const modelChanges = new Command();
    splitSelectionsIntoStrandRuns(selections).forEach(({
      strandType,
      selectionRange
    }) => {
      const isAntisense = strandType === STRAND_TYPE.ANTISENSE;
      const orderedSelectionRange = isAntisense ? [...selectionRange].reverse() : selectionRange;
      const firstNodeInChainOrder = orderedSelectionRange[0];
      const previousTwoStrandedNode = isAntisense ? SequenceRenderer.getNextNodeInSameChain(firstNodeInChainOrder.node) : SequenceRenderer.getPreviousNodeInSameChain(firstNodeInChainOrder.node);
      let previousReplacedNode = getNodeForStrand(previousTwoStrandedNode, strandType);
      orderedSelectionRange.forEach(nodeSelection => {
        const nodeToReplace = getNodeForStrand(nodeSelection.node, strandType);
        if (!nodeToReplace || nodeToReplace instanceof EmptySequenceNode) {
          return;
        }
        const editedBase = nodeToReplace instanceof Nucleotide || nodeToReplace instanceof Nucleoside ? nodeToReplace.rnaBase : undefined;
        const previousNaturalAnalogue = getMonomerNaturalAnalogue(editedBase);
        const partnerBeforeEdit = getHydrogenBondedPartner(editedBase);
        const wasEditedBaseEligible = isBaseEligibleForDuplexSync(editedBase);
        previousReplacedNode = this.replaceSelectionWithMonomer(monomerItem, nodeToReplace, nodeSelection.node, modelChanges, previousReplacedNode, strandType);
        if (editedBase) {
          const mirroredBaseCommand = createMirroredBaseCommand({
            drawingEntitiesManager: editor.drawingEntitiesManager,
            editedBase,
            previousNaturalAnalogue,
            newBaseMonomerItem: monomerItem,
            isSyncEditMode: this.isSyncEditMode,
            resolveBaseLibraryItem: label => getRnaPartLibraryItem(editor, label, KetMonomerClass.Base),
            partner: partnerBeforeEdit,
            wasEditedBaseEligible
          });
          if (mirroredBaseCommand) {
            modelChanges.merge(mirroredBaseCommand);
          }
        }
      });
    });
    modelChanges.addOperation(new ReinitializeModeOperation());
    editor.renderersContainer.update(modelChanges);
    modelChanges.setUndoOperationReverse();
    modelChanges.setUndoOperationsByPriority();
    history.update(modelChanges);
  }
  checkIfNewMonomerCouldEstablishConnections(selectedNode, monomerItem, sideChainConnections) {
    if (!monomerItem?.attachmentPoints) {
      return false;
    }
    const newMonomerAttachmentPoints = BaseMonomer.getAttachmentPointDictFromMonomerDefinition(monomerItem.attachmentPoints);
    const oldMonomerBonds = sideChainConnections ? Object.entries(selectedNode.monomer.attachmentPointsToBonds) : [[AttachmentPointName.R1, selectedNode.firstMonomerInNode.attachmentPointsToBonds.R1], [AttachmentPointName.R2, selectedNode.lastMonomerInNode.attachmentPointsToBonds.R2]];
    return oldMonomerBonds.every(([key, bond]) => {
      if (!bond || !(bond instanceof MonomerToAtomBond) && (sideChainConnections ? !bond.isSideChainConnection : !bond.isBackBoneChainConnection)) {
        return true;
      }
      return newMonomerAttachmentPoints.attachmentPointsList.includes(key);
    });
  }
  selectionsContainLinkerNode(selections) {
    return splitSelectionsIntoStrandRuns(selections).some(({
      strandType,
      selectionRange
    }) => selectionRange.some(nodeSelection => getNodeForStrand(nodeSelection.node, strandType) instanceof LinkerSequenceNode));
  }
  getFirstMissingAttachmentPoint(selections, monomerItem, sideChainConnections) {
    const newMonomerAttachmentPoints = monomerItem.attachmentPoints ? BaseMonomer.getAttachmentPointDictFromMonomerDefinition(monomerItem.attachmentPoints) : null;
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
            return AttachmentPointName.R1;
          }
          const backboneBonds = [[AttachmentPointName.R1, selectedNode.firstMonomerInNode.attachmentPointsToBonds.R1], [AttachmentPointName.R2, selectedNode.lastMonomerInNode.attachmentPointsToBonds.R2]];
          for (const [attachmentPointName, bond] of backboneBonds) {
            const isBackboneBond = bond && (bond instanceof MonomerToAtomBond || bond.isBackBoneChainConnection);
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
    const sugarHasR1 = BaseMonomer.getAttachmentPointDictFromMonomerDefinition(preset.sugar.attachmentPoints).attachmentPointsList.includes(AttachmentPointName.R1);
    if (preset.phosphate) {
      const phosphateHasR2 = BaseMonomer.getAttachmentPointDictFromMonomerDefinition(preset.phosphate.attachmentPoints).attachmentPointsList.includes(AttachmentPointName.R2);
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
    const previousTwoStrandedNodeInSameChain = SequenceRenderer.previousNodeInSameChain;
    const currentTwoStrandedNode = SequenceRenderer.currentEdittingNode;
    const currentNodeIsNotEmpty = !(currentTwoStrandedNode?.senseNode instanceof EmptySequenceNode);
    let missingAttachmentPoint = null;
    const previousMonomerHasR2 = Boolean(previousTwoStrandedNodeInSameChain?.senseNode?.lastMonomerInNode.hasAttachmentPoint(AttachmentPointName.R2));
    const newMonomerHasR1 = newNode.firstMonomerInNode.hasAttachmentPoint(AttachmentPointName.R1);
    const rightSideInsertImpossible = Boolean(previousTwoStrandedNodeInSameChain) && (!previousMonomerHasR2 || !newMonomerHasR1);
    if (rightSideInsertImpossible && !newMonomerHasR1) {
      missingAttachmentPoint = AttachmentPointName.R1;
    }
    const nextMonomerHasR1 = Boolean(currentTwoStrandedNode?.senseNode?.firstMonomerInNode.hasAttachmentPoint(AttachmentPointName.R1));
    const newMonomerHasR2 = newNode.lastMonomerInNode.hasAttachmentPoint(AttachmentPointName.R2);
    const leftSideInsertImpossible = Boolean(currentTwoStrandedNode) && currentNodeIsNotEmpty && (!nextMonomerHasR1 || !newMonomerHasR2);
    if (leftSideInsertImpossible && !newMonomerHasR2) {
      missingAttachmentPoint = AttachmentPointName.R2;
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
    if (!itemCarriesBase(newBaseCarryingItem)) {
      return false;
    }
    const hasSelectedAntisensePair = splitSelectionsIntoStrandRuns(selections).some(({
      strandType,
      selectionRange
    }) => selectionRange.some(nodeSelection => {
      const nodeToReplace = getNodeForStrand(nodeSelection.node, strandType);
      const editedBase = nodeToReplace instanceof Nucleotide || nodeToReplace instanceof Nucleoside ? nodeToReplace.rnaBase : undefined;
      return isSelectedAntisensePair(editedBase);
    }));
    if (!hasSelectedAntisensePair) {
      return false;
    }
    provideEditorInstance().events.error.dispatch(BASE_MODIFICATION_DISABLED_IN_SYNC_MODE);
    return true;
  }
  insertMonomerFromLibrary(monomerItem) {
    const editor = provideEditorInstance();
    const history = EditorHistory.getInstance(editor);
    const modelChanges = new Command();
    const selections = SequenceRenderer.selections;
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
      const currentTwoStrandedNode = SequenceRenderer.currentEdittingNode;
      const previousTwoStrandedNodeInSameChain = SequenceRenderer.previousNodeInSameChain;
      const nextNodeToConnect = this.isAntisenseEditMode ? currentTwoStrandedNode?.antisenseNode ?? null : currentTwoStrandedNode?.senseNode ?? null;
      const previousNodeToConnect = this.isAntisenseEditMode ? previousTwoStrandedNodeInSameChain?.antisenseNode : previousTwoStrandedNodeInSameChain?.senseNode;
      const newMonomer = editor.drawingEntitiesManager.createMonomer(monomerItem, newNodePosition);
      const newMonomerSequenceNode = new MonomerSequenceNode(newMonomer);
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
      modelChanges.addOperation(new ReinitializeModeOperation());
      editor.renderersContainer.update(modelChanges);
      SequenceRenderer.setCaretPositionNextToMonomer(newMonomerSequenceNode.lastMonomerInNode);
      history.update(modelChanges);
    }
  }
  createRnaPresetNode(preset, position) {
    const editor = provideEditorInstance();
    const {
      base: rnaBase,
      sugar,
      phosphate
    } = preset;
    assert(sugar);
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
      newPresetNode = new Nucleotide(sugarMonomer, rnaBaseMonomer, phosphateMonomer);
    } else if (rnaBaseMonomer && sugarMonomer) {
      newPresetNode = new Nucleoside(sugarMonomer, rnaBaseMonomer);
    } else {
      newPresetNode = new LinkerSequenceNode(sugarMonomer);
    }
    return newPresetNode;
  }
  replaceSelectionWithPreset(preset, selectedNode, selectedTwoStrandedNode, modelChanges, previousSelectionNode, strandType) {
    const editor = provideEditorInstance();
    const isAntisense = strandType === STRAND_TYPE.ANTISENSE;
    const nextTwoStrandedNode = isAntisense ? SequenceRenderer.getPreviousNodeInSameChain(selectedTwoStrandedNode) : SequenceRenderer.getNextNodeInSameChain(selectedTwoStrandedNode);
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
    const presetToInsert = selectedNode instanceof Nucleoside && nextNodeInStrand instanceof MonomerSequenceNode && nextNodeInStrand.monomer instanceof Phosphate && preset.phosphate ? {
      ...preset,
      phosphate: undefined
    } : preset;
    const newPresetNode = this.createRnaPresetNode(presetToInsert, position);
    assert(newPresetNode);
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
      if (newPresetNode instanceof Nucleotide || newPresetNode instanceof Nucleoside) {
        if (fromMonomer instanceof RNABase) {
          monomerForHydrogenBond = newPresetNode.rnaBase;
        } else if (fromMonomer instanceof Sugar) {
          monomerForHydrogenBond = newPresetNode.sugar;
        } else if (newPresetNode instanceof Nucleotide && fromMonomer instanceof Phosphate) {
          monomerForHydrogenBond = newPresetNode.phosphate;
        }
      }
      if (!monomerForHydrogenBond) {
        return;
      }
      modelChanges.merge(editor.drawingEntitiesManager.createPolymerBond(monomerForHydrogenBond, toMonomer, AttachmentPointName.HYDROGEN, AttachmentPointName.HYDROGEN, MACROMOLECULES_BOND_TYPES.HYDROGEN));
    });
    return newPresetNode;
  }
  replaceSelectionsWithPreset(selections, preset) {
    const editor = provideEditorInstance();
    const history = EditorHistory.getInstance(editor);
    const modelChanges = new Command();
    splitSelectionsIntoStrandRuns(selections).forEach(({
      strandType,
      selectionRange
    }) => {
      const isAntisense = strandType === STRAND_TYPE.ANTISENSE;
      const orderedSelectionRange = isAntisense ? [...selectionRange].reverse() : selectionRange;
      const firstNodeInChainOrder = orderedSelectionRange[0];
      const previousTwoStrandedNode = isAntisense ? SequenceRenderer.getNextNodeInSameChain(firstNodeInChainOrder.node) : SequenceRenderer.getPreviousNodeInSameChain(firstNodeInChainOrder.node);
      let previousReplacedNode = getNodeForStrand(previousTwoStrandedNode, strandType);
      orderedSelectionRange.forEach(nodeSelection => {
        const nodeToReplace = getNodeForStrand(nodeSelection.node, strandType);
        if (!nodeToReplace || nodeToReplace instanceof EmptySequenceNode) {
          return;
        }
        const editedBase = nodeToReplace instanceof Nucleotide || nodeToReplace instanceof Nucleoside ? nodeToReplace.rnaBase : undefined;
        const previousNaturalAnalogue = getMonomerNaturalAnalogue(editedBase);
        const partnerBeforeEdit = getHydrogenBondedPartner(editedBase);
        const wasEditedBaseEligible = isBaseEligibleForDuplexSync(editedBase);
        previousReplacedNode = this.replaceSelectionWithPreset(preset, nodeToReplace, nodeSelection.node, modelChanges, previousReplacedNode, strandType);
        if (editedBase && preset.base) {
          const mirroredBaseCommand = createMirroredBaseCommand({
            drawingEntitiesManager: editor.drawingEntitiesManager,
            editedBase,
            previousNaturalAnalogue,
            newBaseMonomerItem: preset.base,
            isSyncEditMode: this.isSyncEditMode,
            resolveBaseLibraryItem: label => getRnaPartLibraryItem(editor, label, KetMonomerClass.Base),
            partner: partnerBeforeEdit,
            wasEditedBaseEligible
          });
          if (mirroredBaseCommand) {
            modelChanges.merge(mirroredBaseCommand);
          }
        }
      });
    });
    modelChanges.addOperation(new ReinitializeModeOperation());
    editor.renderersContainer.update(modelChanges);
    modelChanges.setUndoOperationReverse();
    modelChanges.setUndoOperationsByPriority();
    history.update(modelChanges);
  }
  insertPresetFromLibrary(preset) {
    const editor = provideEditorInstance();
    const history = EditorHistory.getInstance(editor);
    const modelChanges = new Command();
    const selections = SequenceRenderer.selections;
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
      const currentTwoStrandedNode = SequenceRenderer.currentEdittingNode;
      const previousTwoStrandedNodeInSameChain = SequenceRenderer.previousNodeInSameChain;
      const nextNodeToConnect = this.isAntisenseEditMode ? currentTwoStrandedNode?.antisenseNode ?? null : currentTwoStrandedNode?.senseNode ?? null;
      const previousNodeToConnect = this.isAntisenseEditMode ? previousTwoStrandedNodeInSameChain?.antisenseNode : previousTwoStrandedNodeInSameChain?.senseNode;
      const newPresetNode = this.createRnaPresetNode(preset, newNodePosition);
      assert(newPresetNode);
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
      modelChanges.addOperation(new ReinitializeModeOperation());
      editor.renderersContainer.update(modelChanges);
      SequenceRenderer.setCaretPositionNextToMonomer(newPresetNode.lastMonomerInNode);
      history.update(modelChanges);
    }
  }
  insertNewSequenceItem(editor, enteredSymbol, nextNodeToConnect, previousNodeToConnect) {
    const currentTwoStrandedNode = SequenceRenderer.currentEdittingNode;
    const newNodePosition = this.getNewNodePosition();
    const previousTwoStrandedNodeInSameChain = SequenceRenderer.previousNodeInSameChain;
    if (nextNodeToConnect instanceof EmptySequenceNode && previousNodeToConnect) {
      if (!previousTwoStrandedNodeInSameChain?.antisenseNode && !this.isR2Free(previousNodeToConnect)) {
        this.showMergeWarningModal();
        return;
      }
    }
    if (!previousNodeToConnect && nextNodeToConnect && !(nextNodeToConnect instanceof EmptySequenceNode)) {
      const isAttachmentPointFree = this.isAntisenseEditMode ? this.isR2Free(nextNodeToConnect) : this.isR1Free(nextNodeToConnect);
      if (!isAttachmentPointFree) {
        this.showMergeWarningModal();
        return;
      }
    }
    if (editor.sequenceTypeEnterMode !== SequenceType.PEPTIDE && enteredSymbol.toUpperCase() === 'P') {
      const phosphateLibraryItem = getRnaPartLibraryItem(editor, RNA_DNA_NON_MODIFIED_PART.PHOSPHATE, KetMonomerClass.Phosphate);
      const phosphateAddCommand = phosphateLibraryItem && editor.drawingEntitiesManager.addMonomer(phosphateLibraryItem, newNodePosition);
      const newPhosphate = phosphateAddCommand?.operations[0].monomer;
      if (!phosphateLibraryItem || !newPhosphate) {
        this.showMergeWarningModal('Phosphate library item not found.');
        return;
      }
      const newPhosphateNode = new MonomerSequenceNode(newPhosphate);
      const modelChanges = new Command();
      modelChanges.merge(phosphateAddCommand);
      modelChanges.merge(this.insertNewSequenceFragment(newPhosphateNode, currentTwoStrandedNode instanceof BackBoneSequenceNode ? currentTwoStrandedNode.secondConnectedNode : nextNodeToConnect, currentTwoStrandedNode instanceof BackBoneSequenceNode ? currentTwoStrandedNode.firstConnectedNode : previousNodeToConnect, true, true, false));
      return {
        modelChanges,
        node: newPhosphateNode
      };
    }
    if (editor.sequenceTypeEnterMode === SequenceType.PEPTIDE) {
      return this.handlePeptideNodeAddition(enteredSymbol, newNodePosition, nextNodeToConnect, previousNodeToConnect);
    } else {
      return this.handleRnaDnaNodeAddition(enteredSymbol, newNodePosition, nextNodeToConnect, previousNodeToConnect);
    }
  }
  showMergeWarningModal(message) {
    const editor = provideEditorInstance();
    editor.events.openErrorModal.dispatch({
      errorTitle: 'Error Message',
      errorMessage: message ?? 'It is impossible to merge fragments. Attachment point to establish bonds are not available.'
    });
  }
  insertNewSequenceFragment(chainsCollectionOrNode, nextNodeToConnect, previousNodeToConnect, needConnectWithPreviousNodeInChain = true, needConnectWithNextNodeInChain = true, addPhosphateIfNeeded = true) {
    const chainsCollection = chainsCollectionOrNode instanceof ChainsCollection ? chainsCollectionOrNode : new ChainsCollection().add(new Chain().addNode(chainsCollectionOrNode));
    const currentNode = nextNodeToConnect === null ? undefined : nextNodeToConnect ?? SequenceRenderer.currentEdittingNode?.senseNode;
    const previousNodeInSameChain = previousNodeToConnect ?? SequenceRenderer.previousNodeInSameChain?.senseNode;
    const modelChanges = new Command();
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
      const currentTwoStrandedNode = SequenceRenderer.currentEdittingNode;
      const currentNode = currentTwoStrandedNode?.senseNode;
      const previousTwoStrandedNode = SequenceRenderer.previousNode;
      const previousNode = previousTwoStrandedNode?.senseNode;
      const twoStrandedNodeBeforePreviousNode = previousNode ? SequenceRenderer.getPreviousNodeInSameChain(previousTwoStrandedNode) : undefined;
      const nodeBeforePreviousNode = twoStrandedNodeBeforePreviousNode?.senseNode;
      const newNodePosition = this.getNewSequenceItemPosition(previousNode, nodeBeforePreviousNode, currentNode);
      return newNodePosition;
    } else {
      return SequenceRenderer.chainsCollection.chains.length > 0 ? SequenceRenderer.getNextChainPosition() : new Vec2(0, 0);
    }
  }
  deleteSelectedDrawingEntities() {
    const editor = provideEditorInstance();
    const modelChanges = new Command();
    editor.drawingEntitiesManager.selectedEntities.forEach(([, entity]) => {
      modelChanges.merge(editor.drawingEntitiesManager.deleteDrawingEntity(entity));
    });
    return modelChanges;
  }
  getNewSequenceItemPosition(previousNode, nodeBeforePreviousNode, currentNode) {
    const offsetFromPrevious = new Vec2(1, 1);
    if (previousNode && !(previousNode instanceof EmptySequenceNode)) {
      return previousNode.lastMonomerInNode.position.add(offsetFromPrevious);
    } else if (nodeBeforePreviousNode) {
      return nodeBeforePreviousNode.lastMonomerInNode.position.add(offsetFromPrevious);
    } else if (currentNode && !(currentNode instanceof EmptySequenceNode)) {
      return currentNode.firstMonomerInNode.position.sub(offsetFromPrevious);
    } else {
      return new Vec2(0, 0);
    }
  }
  scrollForView() {
    if (this.isEditMode) {
      return;
    }
    const zoom = ZoomTool.instance;
    const drawnEntitiesBoundingBox = SequenceRenderer.getRenderedStructuresBbox();
    if (zoom.isFitToCanvasHeight(drawnEntitiesBoundingBox.height)) {
      zoom.scrollTo(new Vec2(drawnEntitiesBoundingBox.left, drawnEntitiesBoundingBox.top));
    } else {
      zoom.scrollTo(new Vec2(drawnEntitiesBoundingBox.left, drawnEntitiesBoundingBox.bottom), true);
    }
  }
  unselectAllEntities() {
    const editor = provideEditorInstance();
    const modelChanges = editor.drawingEntitiesManager.unselectAllDrawingEntities();
    modelChanges.merge(SequenceRenderer.unselectEmptyAndBackboneSequenceNodes());
    editor.renderersContainer.update(modelChanges);
  }
  createHydrogenBondForTwoStrandedNode(twoStrandedNode) {
    const command = new Command();
    const editor = provideEditorInstance();
    const senseNode = twoStrandedNode.senseNode;
    const antisenseNode = twoStrandedNode.antisenseNode;
    if (!senseNode || !antisenseNode || isTwoStrandedNodeRestrictedForHydrogenBondCreation(twoStrandedNode)) {
      return command;
    }
    command.merge(editor.drawingEntitiesManager.createPolymerBond(senseNode instanceof Nucleoside || senseNode instanceof Nucleotide ? senseNode.rnaBase : senseNode.monomer, antisenseNode instanceof Nucleoside || antisenseNode instanceof Nucleotide ? antisenseNode.rnaBase : antisenseNode.monomer, AttachmentPointName.HYDROGEN, AttachmentPointName.HYDROGEN, MACROMOLECULES_BOND_TYPES.HYDROGEN));
    return command;
  }
  deleteHydrogenBondsForNode(node) {
    const command = new Command();
    const editor = provideEditorInstance();
    node?.monomers.forEach(monomer => {
      monomer.hydrogenBonds.forEach(hydrogenBond => {
        command.merge(editor.drawingEntitiesManager.deletePolymerBond(hydrogenBond));
      });
    });
    return command;
  }
  establishHydrogenBond(sequenceItemRenderer) {
    const modelChanges = new Command();
    const editor = provideEditorInstance();
    const history = EditorHistory.getInstance(editor);
    const selections = SequenceRenderer.selections;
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
    modelChanges.addOperation(new ReinitializeModeOperation());
    editor.renderersContainer.update(modelChanges);
    history.update(modelChanges);
  }
  deleteHydrogenBond(sequenceItemRenderer) {
    const modelChanges = new Command();
    const editor = provideEditorInstance();
    const history = EditorHistory.getInstance(editor);
    const selections = SequenceRenderer.selections;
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
    modelChanges.addOperation(new ReinitializeModeOperation());
    editor.renderersContainer.update(modelChanges);
    history.update(modelChanges);
  }
  destroy() {
    this.turnOffEditMode();
    SequenceRenderer.clear();
  }
}
registerMode('sequence-layout-mode', SequenceMode);

export { SequenceMode };
//# sourceMappingURL=SequenceMode.modern.js.map
