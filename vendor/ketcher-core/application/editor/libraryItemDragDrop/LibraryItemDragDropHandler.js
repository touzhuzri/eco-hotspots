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

require('../../../domain/entities/atom.js');
require('../../../domain/constants/elements.js');
require('../../../domain/constants/element.types.js');
require('../../../domain/constants/generics.js');
require('../../../domain/constants/chains.js');
require('../../../domain/constants/monomers.js');
require('../../../domain/entities/bond.js');
require('../../../domain/entities/fragment.js');
require('../../../utilities/runAsyncAction.js');
var KetcherLogger = require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
var attachmentPointCalculations = require('../../../domain/helpers/attachmentPointCalculations.js');
require('../../../domain/entities/sgroup.js');
var vec2 = require('../../../domain/entities/vec2.js');
require('../../../domain/entities/rxnArrow.js');
require('../../../domain/entities/simpleObject.js');
require('lodash');
require('../../../domain/entities/text.js');
require('../../../domain/entities/Axis.js');
require('../../formatters/types/ket.js');
var monomers = require('../../../domain/helpers/monomers.js');
require('../../../domain/entities/multitailArrow.js');
var BaseMonomer = require('../../../domain/entities/BaseMonomer.js');
var monomers$1 = require('../../../domain/types/monomers.js');
require('../../../domain/types/entities.js');
var coordinates = require('../shared/coordinates.js');
var Command = require('../../../domain/entities/Command.js');
require('../../../domain/entities/AmbiguousMonomer.js');
require('../../../domain/entities/monomer-chains/types.js');
require('../tools/types.js');
require('../../../domain/entities/CoreAtom.js');
require('../../render/raphael-ext.js');
require('../../render/restruct/generalEnumTypes.js');
require('../../render/restruct/reatom.js');
require('../../render/restruct/showHydrogenLabels.js');
require('../../render/renderers/constants.js');
require('svgpath');
require('../../render/render.constants.js');
require('../../render/restruct/rergroup.js');
require('../shared/constants.js');
require('paper');
require('lodash/fp');
require('../../render/restruct/remultitailArrow.js');
require('../../render/notifyRenderComplete.js');
require('../tools/Zoom.js');
require('d3');
var BaseMonomerRenderer = require('../../render/renderers/BaseMonomerRenderer.js');
require('../editorEvents.js');
require('../../../domain/entities/CoreBond.js');
require('../../render/renderers/BondPathRenderer/constants.js');
require('../../render/renderers/ChemRenderer.js');
require('../../render/renderers/PeptideRenderer.js');
require('../../render/renderers/PhosphateRenderer.js');
require('../../render/renderers/SugarRenderer.js');
require('../../render/renderers/RNABaseRenderer.js');
require('../../render/renderers/UnsplitNucleotideRenderer.js');
var AttachmentPoint = require('../../../domain/AttachmentPoint.js');
require('../../render/renderers/SGroupRenderer.js');
require('../../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.js');
require('../../render/renderers/sequence/SequenceNodeRendererFactory.js');
require('../../render/render.types.js');
var EditorHistory = require('../EditorHistory.js');
var bondConnectionHelpers = require('../tools/bondConnectionHelpers.js');
var repositioning = require('./repositioning.js');
var replacementHelpers = require('./replacementHelpers.js');

const DRAG_BOND_PROXIMITY_THRESHOLD_PX = 25;
const DRAG_CIRCLE_HOVER_THRESHOLD_PX = 20;
const DRAG_REPLACE_PROXIMITY_THRESHOLD_PX = 20;
class LibraryItemDragDropHandler {
  deps;
  dragDropBondTarget = null;
  dragCircleHoverTarget = null;
  isDragDropBondModalOpen = false;
  dragDropModalContext = null;
  currentDragState = null;
  dragReplaceTarget = null;
  constructor(deps) {
    this.deps = deps;
  }
  subscribe() {
    const {
      events
    } = this.deps;
    events.setLibraryItemDragState.add(this.onDragStateChanged.bind(this));
    events.placeLibraryItemOnCanvas.add((item, position) => this.onPlaceOnCanvas(item, position));
  }
  handleMonomerConnection(payload) {
    const {
      firstMonomer,
      secondMonomer,
      firstSelectedAttachmentPoint,
      secondSelectedAttachmentPoint
    } = payload;
    const {
      drawingEntitiesManager,
      renderersContainer,
      getEditor,
      getModeName,
      events
    } = this.deps;
    const command = new Command.Command();
    command.merge(drawingEntitiesManager.createPolymerBond(firstMonomer, secondMonomer, firstSelectedAttachmentPoint, secondSelectedAttachmentPoint));
    if (getModeName() === 'flex-layout-mode' && this.dragDropModalContext) {
      const {
        droppedMonomer,
        addedMonomers
      } = this.dragDropModalContext;
      command.merge(repositioning.computeAndApplyFlexDropRepositioning(drawingEntitiesManager, droppedMonomer, addedMonomers, secondMonomer, secondSelectedAttachmentPoint));
    }
    if (getModeName() === 'snake-layout-mode') {
      command.merge(drawingEntitiesManager.applySnakeLayout(true));
    }
    if (firstSelectedAttachmentPoint === secondSelectedAttachmentPoint) {
      events.error.dispatch('You have connected monomers using attachment points with the same name (e.g., both R1 or both R2)');
    }
    const history = EditorHistory.EditorHistory.getInstance(getEditor());
    history.update(command);
    renderersContainer.update(command);
    this.isDragDropBondModalOpen = false;
    this.dragDropModalContext = null;
  }
  handleMonomerConnectionCancel() {
    this.isDragDropBondModalOpen = false;
    this.dragDropModalContext = null;
  }
  get isModalOpen() {
    return this.isDragDropBondModalOpen;
  }
  get isDragging() {
    return this.currentDragState !== null;
  }
  onDragStateChanged(state) {
    this.currentDragState = state;
    if (state) {
      this.onLibraryItemDragOver(state);
    } else {
      this.clearDragDropBondTarget();
      this.clearReplacementTarget();
    }
  }
  onLibraryItemDragOver(state) {
    if (this.deps.getModeName() === 'sequence-layout-mode') return;
    const replacementTarget = this.findReplacementTarget(state.position);
    if (replacementTarget) {
      const classified = this.classifyReplaceTarget(replacementTarget, state.item);
      const prevTarget = this.dragReplaceTarget;
      const hasTargetChanged = classified.monomer !== prevTarget?.monomer || classified.kind !== prevTarget?.kind;
      if (hasTargetChanged) {
        if (prevTarget) this.clearReplacementVisualState();
        this.applyReplacementVisualState(classified);
        this.dragReplaceTarget = classified;
        const {
          updatedTarget: clearedBondTarget
        } = this.updateAttachmentPointTarget(this.dragDropBondTarget, null, this.setMonomerDragTargetAP.bind(this));
        this.dragDropBondTarget = clearedBondTarget;
        const {
          updatedTarget: clearedCircleHover
        } = this.updateAttachmentPointTarget(this.dragCircleHoverTarget, null, this.setMonomerDragCircleHoverAP.bind(this));
        this.dragCircleHoverTarget = clearedCircleHover;
        const command = new Command.Command();
        command.merge(this.deps.drawingEntitiesManager.removeHoverForAllMonomers());
        this.deps.renderersContainer.update(command);
      }
      return;
    }
    if (this.dragReplaceTarget) {
      this.clearReplacementTarget();
    }
    const nearestAP = this.findNearestFreeAttachmentPointForDrag(state.position);
    const circleHoverAP = this.findNearestFreeAttachmentPointForDrag(state.position, DRAG_CIRCLE_HOVER_THRESHOLD_PX);
    const {
      updatedTarget: updatedCircleHoverTarget,
      hasTargetChanged: hasCircleHoverTargetChanged
    } = this.updateAttachmentPointTarget(this.dragCircleHoverTarget, circleHoverAP, this.setMonomerDragCircleHoverAP.bind(this));
    this.dragCircleHoverTarget = updatedCircleHoverTarget;
    const {
      updatedTarget: updatedBondTarget,
      hasTargetChanged: hasBondTargetChanged
    } = this.updateAttachmentPointTarget(this.dragDropBondTarget, nearestAP, this.setMonomerDragTargetAP.bind(this));
    if (!hasBondTargetChanged && !hasCircleHoverTargetChanged) {
      return;
    }
    this.dragDropBondTarget = updatedBondTarget;
    const {
      drawingEntitiesManager,
      renderersContainer
    } = this.deps;
    const command = new Command.Command();
    command.merge(drawingEntitiesManager.removeHoverForAllMonomers());
    if (nearestAP) {
      command.merge(drawingEntitiesManager.intendToStartBondCreation(nearestAP.monomer));
    }
    renderersContainer.update(command);
  }
  clearDragDropBondTarget() {
    const {
      updatedTarget: clearedCircleHoverTarget
    } = this.updateAttachmentPointTarget(this.dragCircleHoverTarget, null, this.setMonomerDragCircleHoverAP.bind(this));
    this.dragCircleHoverTarget = clearedCircleHoverTarget;
    const {
      updatedTarget: clearedBondTarget,
      hasTargetChanged: hasBondTargetChanged
    } = this.updateAttachmentPointTarget(this.dragDropBondTarget, null, this.setMonomerDragTargetAP.bind(this));
    this.dragDropBondTarget = clearedBondTarget;
    if (!hasBondTargetChanged) return;
    const clearCommand = this.deps.drawingEntitiesManager.removeHoverForAllMonomers();
    this.deps.renderersContainer.update(clearCommand);
  }
  findReplacementTarget(position) {
    const rootOffset = this.deps.getKetcherRootRect();
    if (!rootOffset) return null;
    const canvasOffset = this.deps.getCanvasOffset();
    const cursorSVGX = position.x - (canvasOffset.left - rootOffset.left);
    const cursorSVGY = position.y - (canvasOffset.top - rootOffset.top);
    const cursorCanvas = coordinates.Coordinates.viewToCanvas(new vec2.Vec2(cursorSVGX, cursorSVGY));
    let nearest = null;
    let minDist = DRAG_REPLACE_PROXIMITY_THRESHOLD_PX;
    for (const [, monomer] of this.deps.drawingEntitiesManager.monomers) {
      const renderer = monomer.renderer;
      if (!renderer || !(renderer instanceof BaseMonomerRenderer.BaseMonomerRenderer)) continue;
      const center = renderer.center;
      const dist = Math.hypot(cursorCanvas.x - center.x, cursorCanvas.y - center.y);
      if (dist < minDist) {
        minDist = dist;
        nearest = monomer;
      }
    }
    return nearest;
  }
  classifyReplaceTarget(nearestMonomer, draggedItem) {
    if (draggedItem && monomers.isLibraryItemRnaPreset(draggedItem)) {
      const presetSugar = replacementHelpers.getPresetSugarForMonomer(nearestMonomer, draggedItem);
      if (presetSugar) {
        const presetComponents = replacementHelpers.getMatchingPresetComponents(presetSugar, draggedItem);
        if (presetComponents?.includes(nearestMonomer)) {
          return {
            monomer: nearestMonomer,
            kind: 'same-geometry-preset',
            presetSugar,
            presetComponents
          };
        }
      }
    }
    return {
      monomer: nearestMonomer,
      kind: 'monomer'
    };
  }
  applyReplacementVisualState(target) {
    const monomersToHighlight = this.getHighlightMonomers(target);
    const transientDrawingView = this.deps.getTransientDrawingView();
    transientDrawingView.showReplacementHighlight({
      monomers: monomersToHighlight
    });
    transientDrawingView.update();
  }
  clearReplacementVisualState() {
    const transientDrawingView = this.deps.getTransientDrawingView();
    transientDrawingView.hideReplacementHighlight();
    transientDrawingView.update();
  }
  getHighlightMonomers(target) {
    return target.kind === 'same-geometry-preset' && target.presetComponents ? target.presetComponents : [target.monomer];
  }
  clearReplacementTarget() {
    if (this.dragReplaceTarget) {
      this.clearReplacementVisualState();
      this.dragReplaceTarget = null;
    }
  }
  onPlaceOnCanvas(item, position) {
    const {
      drawingEntitiesManager,
      renderersContainer,
      events,
      getModeName,
      getEditor,
      placeItemOnCanvas,
      calculateAndStoreNextAutochainPosition
    } = this.deps;
    if (this.dragReplaceTarget) {
      const replaceTarget = this.dragReplaceTarget;
      this.executeReplacement(item, replaceTarget, getModeName, events, drawingEntitiesManager, renderersContainer, getEditor);
      return;
    }
    const monomersAddResult = placeItemOnCanvas(item, new vec2.Vec2(position.x, position.y));
    if (!monomersAddResult) {
      return;
    }
    const modelChanges = new Command.Command();
    modelChanges.merge(monomersAddResult.modelChanges);
    if (this.dragCircleHoverTarget) {
      const {
        monomer: targetMonomer,
        attachmentPointName: targetAP
      } = this.dragCircleHoverTarget;
      const addedMonomers = monomersAddResult.drawingEntities.filter(e => e instanceof BaseMonomer.BaseMonomer);
      const droppedMonomer = monomers.isLibraryItemRnaPreset(item) ? this.findPresetMonomerForBonding(addedMonomers, targetAP) : monomersAddResult.firstMonomer;
      if (droppedMonomer?.hasFreeAttachmentPoint) {
        targetMonomer.setPotentialSecondAttachmentPoint(targetAP);
        const sourceAP = droppedMonomer.getValidSourcePoint(targetMonomer);
        targetMonomer.setPotentialSecondAttachmentPoint(null);
        if (sourceAP) {
          modelChanges.merge(drawingEntitiesManager.createPolymerBond(droppedMonomer, targetMonomer, sourceAP, targetAP));
          if (monomers.isLibraryItemRnaPreset(item) && addedMonomers.length > 1) {
            modelChanges.merge(repositioning.applyPresetMirroringIfNeeded(drawingEntitiesManager, droppedMonomer, addedMonomers, targetMonomer));
          }
          if (getModeName() === 'flex-layout-mode') {
            modelChanges.merge(repositioning.computeAndApplyFlexDropRepositioning(drawingEntitiesManager, droppedMonomer, addedMonomers, targetMonomer, targetAP));
          }
          if (sourceAP === targetAP) {
            events.error.dispatch('You have connected monomers with attachment points of the same group');
          }
          if (getModeName() === 'snake-layout-mode') {
            modelChanges.merge(drawingEntitiesManager.applySnakeLayout(true));
          }
        } else if (droppedMonomer.unUsedAttachmentPointsNamesList.length > 0) {
          this.isDragDropBondModalOpen = true;
          this.dragDropModalContext = {
            droppedMonomer,
            addedMonomers,
            targetMonomer,
            targetAP
          };
          events.openMonomerConnectionModal.dispatch({
            firstMonomer: droppedMonomer,
            secondMonomer: targetMonomer
          });
        }
      }
      this.setMonomerDragCircleHoverAP(this.dragCircleHoverTarget.monomer, null);
      this.dragCircleHoverTarget = null;
    }
    modelChanges.merge(drawingEntitiesManager.selectDrawingEntities(monomersAddResult.drawingEntities));
    const history = EditorHistory.EditorHistory.getInstance(getEditor());
    history.update(modelChanges);
    renderersContainer.update(modelChanges);
    calculateAndStoreNextAutochainPosition(monomersAddResult.lastMonomer);
  }
  executeReplacement(item, replaceTarget, getModeName, events, drawingEntitiesManager, renderersContainer, getEditor) {
    this.clearReplacementTarget();
    const lostBonds = this.computeLostBondsForReplacement(item, replaceTarget);
    const doReplace = () => {
      const command = this.buildReplacementCommand(item, replaceTarget, getModeName, drawingEntitiesManager);
      if (command) {
        const history = EditorHistory.EditorHistory.getInstance(getEditor());
        history.update(command);
        renderersContainer.update(command);
      }
    };
    if (lostBonds > 0) {
      events.openConfirmationDialog.dispatch({
        title: 'Deletion of bonds',
        confirmationText: 'Some bonds will get deleted during replacement. Do you wish to proceed.',
        onConfirm: doReplace
      });
    } else {
      doReplace();
    }
  }
  computeLostBondsForReplacement(item, replaceTarget) {
    if (replaceTarget.kind === 'same-geometry-preset' && replaceTarget.presetComponents && monomers.isLibraryItemRnaPreset(item)) {
      const {
        freeAttachmentPointsByMonomer,
        rolePresent
      } = this.computeNewPresetFreeAPs(item);
      return replacementHelpers.computeLostBondsForPresetReplacement(replaceTarget.presetComponents, freeAttachmentPointsByMonomer, rolePresent).length;
    }
    if (!monomers.isLibraryItemRnaPreset(item)) {
      const newFreeAPs = this.getTemplateAttachmentPointNames(item);
      if (!newFreeAPs) return 0;
      return replacementHelpers.computeLostBondsForMonomerReplacement(replaceTarget.monomer, newFreeAPs).length;
    }
    if (monomers.isLibraryItemRnaPreset(item) && replaceTarget.kind === 'monomer') {
      const {
        freeAttachmentPointsByMonomer,
        rolePresent
      } = this.computeNewPresetFreeAPs(item);
      const allFreeAPs = new Set();
      ['sugar', 'phosphate', 'base'].forEach(role => {
        if (rolePresent[role]) {
          freeAttachmentPointsByMonomer[role].forEach(ap => allFreeAPs.add(ap));
        }
      });
      return replacementHelpers.computeLostBondsForMonomerReplacement(replaceTarget.monomer, allFreeAPs).length;
    }
    return 0;
  }
  getTemplateAttachmentPointNames(item) {
    if (!item?.attachmentPoints || item.attachmentPoints.length === 0) {
      return null;
    }
    const {
      attachmentPointsList
    } = BaseMonomer.BaseMonomer.getAttachmentPointDictFromMonomerDefinition(item.attachmentPoints);
    return new Set(attachmentPointsList);
  }
  computeNewPresetFreeAPs(preset) {
    const position = preset.phosphatePosition ?? 'right';
    const hasBase = Boolean(preset.base);
    const hasPhosphate = Boolean(preset.phosphate);
    const getAttachmentPointNamesForMonomer = (item, fallback) => this.getTemplateAttachmentPointNames(item) ?? new Set(fallback);
    const sugarAPs = getAttachmentPointNamesForMonomer(preset.sugar, [monomers$1.AttachmentPointName.R1, monomers$1.AttachmentPointName.R2, monomers$1.AttachmentPointName.R3]);
    const baseAPs = getAttachmentPointNamesForMonomer(preset.base, [monomers$1.AttachmentPointName.R1]);
    const phosphateAPs = getAttachmentPointNamesForMonomer(preset.phosphate, [monomers$1.AttachmentPointName.R1, monomers$1.AttachmentPointName.R2]);
    const sugarInternal = new Set();
    if (hasBase) sugarInternal.add(monomers$1.AttachmentPointName.R3);
    if (hasPhosphate) {
      sugarInternal.add(position === 'left' ? monomers$1.AttachmentPointName.R1 : monomers$1.AttachmentPointName.R2);
    }
    const subtractAttachmentPointsFromSet = (all, used) => {
      const result = new Set();
      all.forEach(ap => {
        if (!used.has(ap)) result.add(ap);
      });
      return result;
    };
    return {
      freeAttachmentPointsByMonomer: {
        sugar: subtractAttachmentPointsFromSet(sugarAPs, sugarInternal),
        base: subtractAttachmentPointsFromSet(baseAPs, new Set([monomers$1.AttachmentPointName.R1])),
        phosphate: subtractAttachmentPointsFromSet(phosphateAPs, new Set([position === 'left' ? monomers$1.AttachmentPointName.R2 : monomers$1.AttachmentPointName.R1]))
      },
      rolePresent: {
        sugar: Boolean(preset.sugar),
        base: hasBase,
        phosphate: hasPhosphate
      }
    };
  }
  buildReplacementCommand(item, replaceTarget, getModeName, drawingEntitiesManager) {
    if (replaceTarget.kind === 'same-geometry-preset' && replaceTarget.presetSugar && monomers.isLibraryItemRnaPreset(item)) {
      const {
        command
      } = drawingEntitiesManager.replacePreset(replaceTarget.presetSugar, item, new vec2.Vec2(replaceTarget.presetSugar.position.x, replaceTarget.presetSugar.position.y), replaceTarget.presetComponents);
      return command;
    }
    if (!monomers.isLibraryItemRnaPreset(item)) {
      const {
        command
      } = drawingEntitiesManager.replaceMonomer(replaceTarget.monomer, item);
      return command;
    }
    if (monomers.isLibraryItemRnaPreset(item) && replaceTarget.kind === 'monomer') {
      const sugarPosition = new vec2.Vec2(replaceTarget.monomer.position.x, replaceTarget.monomer.position.y);
      const {
        command,
        newSugar
      } = drawingEntitiesManager.replacePreset(replaceTarget.monomer, item, sugarPosition);
      const finalCommand = new Command.Command();
      finalCommand.merge(command);
      finalCommand.setUndoOperationsByPriority();
      if (getModeName() === 'snake-layout-mode') {
        finalCommand.merge(drawingEntitiesManager.applySnakeLayout(true));
      } else if (getModeName() === 'flex-layout-mode') {
        if (!newSugar) {
          KetcherLogger.KetcherLogger.error('Failed to create new sugar monomer');
          return finalCommand;
        }
        if (item.sugar && item.phosphate) {
          const phosphatePosition = item.phosphatePosition ?? 'right';
          const newPhosphate = replacementHelpers.getPresetPhosphateFromSugar(newSugar, phosphatePosition);
          const anchor = newPhosphate ?? newSugar;
          finalCommand.merge(repositioning.shiftDownstreamChainMonomers(drawingEntitiesManager, anchor, 1));
          finalCommand.setUndoOperationsByPriority();
        }
      }
      return finalCommand;
    }
    return null;
  }
  setMonomerDragTargetAP(monomer, apName) {
    const renderer = monomer.renderer;
    if (renderer instanceof BaseMonomerRenderer.BaseMonomerRenderer) {
      renderer.setDragTargetAttachmentPoint(apName);
    }
  }
  setMonomerDragCircleHoverAP(monomer, apName) {
    const renderer = monomer.renderer;
    if (renderer instanceof BaseMonomerRenderer.BaseMonomerRenderer) {
      renderer.setDragCircleHoverAttachmentPoint(apName);
    }
  }
  getAttachmentPointApproxCanvasPosition(renderer, apName) {
    const center = renderer.center;
    const angleDeg = attachmentPointCalculations.attachmentPointNumberToAngle[apName];
    const outwardAngleDeg = angleDeg - 180;
    const outwardAngleRad = outwardAngleDeg * Math.PI / 180;
    const {
      width,
      height
    } = renderer.monomerSize;
    const bodyRadius = (width + height) / 4;
    const apDistance = bodyRadius + AttachmentPoint.AttachmentPoint.attachmentPointLength + AttachmentPoint.AttachmentPoint.radius;
    return new vec2.Vec2(center.x + Math.cos(outwardAngleRad) * apDistance, center.y + Math.sin(outwardAngleRad) * apDistance);
  }
  findNearestFreeAttachmentPointForDrag(position, threshold = DRAG_BOND_PROXIMITY_THRESHOLD_PX) {
    const rootOffset = this.deps.getKetcherRootRect();
    if (!rootOffset) return null;
    const canvasOffset = this.deps.getCanvasOffset();
    const cursorSVGX = position.x - (canvasOffset.left - rootOffset.left);
    const cursorSVGY = position.y - (canvasOffset.top - rootOffset.top);
    const cursorCanvas = coordinates.Coordinates.viewToCanvas(new vec2.Vec2(cursorSVGX, cursorSVGY));
    let nearest = null;
    let minDist = threshold;
    for (const [, monomer] of this.deps.drawingEntitiesManager.monomers) {
      const renderer = monomer.renderer;
      if (!renderer || !(renderer instanceof BaseMonomerRenderer.BaseMonomerRenderer)) continue;
      for (const apName of monomer.unUsedAttachmentPointsNamesList) {
        if (!(apName in attachmentPointCalculations.attachmentPointNumberToAngle)) {
          continue;
        }
        const apCanvasPos = this.getAttachmentPointApproxCanvasPosition(renderer, apName);
        const dist = Math.hypot(cursorCanvas.x - apCanvasPos.x, cursorCanvas.y - apCanvasPos.y);
        if (dist < minDist) {
          minDist = dist;
          nearest = {
            monomer,
            attachmentPointName: apName
          };
        }
      }
    }
    return nearest;
  }
  updateAttachmentPointTarget(previousTarget, nextTarget, applyRendererFlag) {
    const hasTargetChanged = nextTarget?.monomer !== previousTarget?.monomer || nextTarget?.attachmentPointName !== previousTarget?.attachmentPointName;
    if (!hasTargetChanged) {
      return {
        updatedTarget: previousTarget,
        hasTargetChanged: false
      };
    }
    if (previousTarget) {
      applyRendererFlag(previousTarget.monomer, null);
    }
    if (nextTarget) {
      applyRendererFlag(nextTarget.monomer, nextTarget.attachmentPointName);
    }
    return {
      updatedTarget: nextTarget,
      hasTargetChanged: true
    };
  }
  findPresetMonomerForBonding(addedMonomers, targetAP) {
    return bondConnectionHelpers.findPresetMonomerForBonding(addedMonomers, targetAP);
  }
}

exports.LibraryItemDragDropHandler = LibraryItemDragDropHandler;
//# sourceMappingURL=LibraryItemDragDropHandler.js.map
