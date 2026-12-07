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
import '../../../domain/entities/atom.modern.js';
import '../../../domain/constants/elements.modern.js';
import '../../../domain/constants/element.types.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/constants/chains.modern.js';
import '../../../domain/constants/monomers.modern.js';
import '../../../domain/entities/bond.modern.js';
import '../../../domain/entities/fragment.modern.js';
import '../../../utilities/runAsyncAction.modern.js';
import { KetcherLogger } from '../../../utilities/KetcherLogger.modern.js';
import '../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../utilities/clipboardUtils.modern.js';
import { attachmentPointNumberToAngle } from '../../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../../domain/entities/sgroup.modern.js';
import { Vec2 } from '../../../domain/entities/vec2.modern.js';
import '../../../domain/entities/rxnArrow.modern.js';
import '../../../domain/entities/simpleObject.modern.js';
import 'lodash';
import '../../../domain/entities/text.modern.js';
import '../../../domain/entities/Axis.modern.js';
import '../../formatters/types/ket.modern.js';
import { isLibraryItemRnaPreset } from '../../../domain/helpers/monomers.modern.js';
import '../../../domain/entities/multitailArrow.modern.js';
import { BaseMonomer } from '../../../domain/entities/BaseMonomer.modern.js';
import { AttachmentPointName } from '../../../domain/types/monomers.modern.js';
import '../../../domain/types/entities.modern.js';
import { Coordinates } from '../shared/coordinates.modern.js';
import { Command } from '../../../domain/entities/Command.modern.js';
import '../../../domain/entities/AmbiguousMonomer.modern.js';
import '../../../domain/entities/monomer-chains/types.modern.js';
import '../tools/types.modern.js';
import '../../../domain/entities/CoreAtom.modern.js';
import '../../render/raphael-ext.modern.js';
import '../../render/restruct/generalEnumTypes.modern.js';
import '../../render/restruct/reatom.modern.js';
import '../../render/restruct/showHydrogenLabels.modern.js';
import '../../render/renderers/constants.modern.js';
import 'svgpath';
import '../../render/render.constants.modern.js';
import '../../render/restruct/rergroup.modern.js';
import '../shared/constants.modern.js';
import 'paper';
import 'lodash/fp';
import '../../render/restruct/remultitailArrow.modern.js';
import '../../render/notifyRenderComplete.modern.js';
import '../tools/Zoom.modern.js';
import 'd3';
import { BaseMonomerRenderer } from '../../render/renderers/BaseMonomerRenderer.modern.js';
import '../editorEvents.modern.js';
import '../../../domain/entities/CoreBond.modern.js';
import '../../render/renderers/BondPathRenderer/constants.modern.js';
import '../../render/renderers/ChemRenderer.modern.js';
import '../../render/renderers/PeptideRenderer.modern.js';
import '../../render/renderers/PhosphateRenderer.modern.js';
import '../../render/renderers/SugarRenderer.modern.js';
import '../../render/renderers/RNABaseRenderer.modern.js';
import '../../render/renderers/UnsplitNucleotideRenderer.modern.js';
import { AttachmentPoint } from '../../../domain/AttachmentPoint.modern.js';
import '../../render/renderers/SGroupRenderer.modern.js';
import '../../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.modern.js';
import '../../render/renderers/sequence/SequenceNodeRendererFactory.modern.js';
import '../../render/render.types.modern.js';
import { EditorHistory } from '../EditorHistory.modern.js';
import { findPresetMonomerForBonding } from '../tools/bondConnectionHelpers.modern.js';
import { computeAndApplyFlexDropRepositioning, applyPresetMirroringIfNeeded, shiftDownstreamChainMonomers } from './repositioning.modern.js';
import { getPresetSugarForMonomer, getMatchingPresetComponents, computeLostBondsForPresetReplacement, computeLostBondsForMonomerReplacement, getPresetPhosphateFromSugar } from './replacementHelpers.modern.js';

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
    const command = new Command();
    command.merge(drawingEntitiesManager.createPolymerBond(firstMonomer, secondMonomer, firstSelectedAttachmentPoint, secondSelectedAttachmentPoint));
    if (getModeName() === 'flex-layout-mode' && this.dragDropModalContext) {
      const {
        droppedMonomer,
        addedMonomers
      } = this.dragDropModalContext;
      command.merge(computeAndApplyFlexDropRepositioning(drawingEntitiesManager, droppedMonomer, addedMonomers, secondMonomer, secondSelectedAttachmentPoint));
    }
    if (getModeName() === 'snake-layout-mode') {
      command.merge(drawingEntitiesManager.applySnakeLayout(true));
    }
    if (firstSelectedAttachmentPoint === secondSelectedAttachmentPoint) {
      events.error.dispatch('You have connected monomers using attachment points with the same name (e.g., both R1 or both R2)');
    }
    const history = EditorHistory.getInstance(getEditor());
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
        const command = new Command();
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
    const command = new Command();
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
    const cursorCanvas = Coordinates.viewToCanvas(new Vec2(cursorSVGX, cursorSVGY));
    let nearest = null;
    let minDist = DRAG_REPLACE_PROXIMITY_THRESHOLD_PX;
    for (const [, monomer] of this.deps.drawingEntitiesManager.monomers) {
      const renderer = monomer.renderer;
      if (!renderer || !(renderer instanceof BaseMonomerRenderer)) continue;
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
    if (draggedItem && isLibraryItemRnaPreset(draggedItem)) {
      const presetSugar = getPresetSugarForMonomer(nearestMonomer, draggedItem);
      if (presetSugar) {
        const presetComponents = getMatchingPresetComponents(presetSugar, draggedItem);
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
    const monomersAddResult = placeItemOnCanvas(item, new Vec2(position.x, position.y));
    if (!monomersAddResult) {
      return;
    }
    const modelChanges = new Command();
    modelChanges.merge(monomersAddResult.modelChanges);
    if (this.dragCircleHoverTarget) {
      const {
        monomer: targetMonomer,
        attachmentPointName: targetAP
      } = this.dragCircleHoverTarget;
      const addedMonomers = monomersAddResult.drawingEntities.filter(e => e instanceof BaseMonomer);
      const droppedMonomer = isLibraryItemRnaPreset(item) ? this.findPresetMonomerForBonding(addedMonomers, targetAP) : monomersAddResult.firstMonomer;
      if (droppedMonomer?.hasFreeAttachmentPoint) {
        targetMonomer.setPotentialSecondAttachmentPoint(targetAP);
        const sourceAP = droppedMonomer.getValidSourcePoint(targetMonomer);
        targetMonomer.setPotentialSecondAttachmentPoint(null);
        if (sourceAP) {
          modelChanges.merge(drawingEntitiesManager.createPolymerBond(droppedMonomer, targetMonomer, sourceAP, targetAP));
          if (isLibraryItemRnaPreset(item) && addedMonomers.length > 1) {
            modelChanges.merge(applyPresetMirroringIfNeeded(drawingEntitiesManager, droppedMonomer, addedMonomers, targetMonomer));
          }
          if (getModeName() === 'flex-layout-mode') {
            modelChanges.merge(computeAndApplyFlexDropRepositioning(drawingEntitiesManager, droppedMonomer, addedMonomers, targetMonomer, targetAP));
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
    const history = EditorHistory.getInstance(getEditor());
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
        const history = EditorHistory.getInstance(getEditor());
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
    if (replaceTarget.kind === 'same-geometry-preset' && replaceTarget.presetComponents && isLibraryItemRnaPreset(item)) {
      const {
        freeAttachmentPointsByMonomer,
        rolePresent
      } = this.computeNewPresetFreeAPs(item);
      return computeLostBondsForPresetReplacement(replaceTarget.presetComponents, freeAttachmentPointsByMonomer, rolePresent).length;
    }
    if (!isLibraryItemRnaPreset(item)) {
      const newFreeAPs = this.getTemplateAttachmentPointNames(item);
      if (!newFreeAPs) return 0;
      return computeLostBondsForMonomerReplacement(replaceTarget.monomer, newFreeAPs).length;
    }
    if (isLibraryItemRnaPreset(item) && replaceTarget.kind === 'monomer') {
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
      return computeLostBondsForMonomerReplacement(replaceTarget.monomer, allFreeAPs).length;
    }
    return 0;
  }
  getTemplateAttachmentPointNames(item) {
    if (!item?.attachmentPoints || item.attachmentPoints.length === 0) {
      return null;
    }
    const {
      attachmentPointsList
    } = BaseMonomer.getAttachmentPointDictFromMonomerDefinition(item.attachmentPoints);
    return new Set(attachmentPointsList);
  }
  computeNewPresetFreeAPs(preset) {
    const position = preset.phosphatePosition ?? 'right';
    const hasBase = Boolean(preset.base);
    const hasPhosphate = Boolean(preset.phosphate);
    const getAttachmentPointNamesForMonomer = (item, fallback) => this.getTemplateAttachmentPointNames(item) ?? new Set(fallback);
    const sugarAPs = getAttachmentPointNamesForMonomer(preset.sugar, [AttachmentPointName.R1, AttachmentPointName.R2, AttachmentPointName.R3]);
    const baseAPs = getAttachmentPointNamesForMonomer(preset.base, [AttachmentPointName.R1]);
    const phosphateAPs = getAttachmentPointNamesForMonomer(preset.phosphate, [AttachmentPointName.R1, AttachmentPointName.R2]);
    const sugarInternal = new Set();
    if (hasBase) sugarInternal.add(AttachmentPointName.R3);
    if (hasPhosphate) {
      sugarInternal.add(position === 'left' ? AttachmentPointName.R1 : AttachmentPointName.R2);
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
        base: subtractAttachmentPointsFromSet(baseAPs, new Set([AttachmentPointName.R1])),
        phosphate: subtractAttachmentPointsFromSet(phosphateAPs, new Set([position === 'left' ? AttachmentPointName.R2 : AttachmentPointName.R1]))
      },
      rolePresent: {
        sugar: Boolean(preset.sugar),
        base: hasBase,
        phosphate: hasPhosphate
      }
    };
  }
  buildReplacementCommand(item, replaceTarget, getModeName, drawingEntitiesManager) {
    if (replaceTarget.kind === 'same-geometry-preset' && replaceTarget.presetSugar && isLibraryItemRnaPreset(item)) {
      const {
        command
      } = drawingEntitiesManager.replacePreset(replaceTarget.presetSugar, item, new Vec2(replaceTarget.presetSugar.position.x, replaceTarget.presetSugar.position.y), replaceTarget.presetComponents);
      return command;
    }
    if (!isLibraryItemRnaPreset(item)) {
      const {
        command
      } = drawingEntitiesManager.replaceMonomer(replaceTarget.monomer, item);
      return command;
    }
    if (isLibraryItemRnaPreset(item) && replaceTarget.kind === 'monomer') {
      const sugarPosition = new Vec2(replaceTarget.monomer.position.x, replaceTarget.monomer.position.y);
      const {
        command,
        newSugar
      } = drawingEntitiesManager.replacePreset(replaceTarget.monomer, item, sugarPosition);
      const finalCommand = new Command();
      finalCommand.merge(command);
      finalCommand.setUndoOperationsByPriority();
      if (getModeName() === 'snake-layout-mode') {
        finalCommand.merge(drawingEntitiesManager.applySnakeLayout(true));
      } else if (getModeName() === 'flex-layout-mode') {
        if (!newSugar) {
          KetcherLogger.error('Failed to create new sugar monomer');
          return finalCommand;
        }
        if (item.sugar && item.phosphate) {
          const phosphatePosition = item.phosphatePosition ?? 'right';
          const newPhosphate = getPresetPhosphateFromSugar(newSugar, phosphatePosition);
          const anchor = newPhosphate ?? newSugar;
          finalCommand.merge(shiftDownstreamChainMonomers(drawingEntitiesManager, anchor, 1));
          finalCommand.setUndoOperationsByPriority();
        }
      }
      return finalCommand;
    }
    return null;
  }
  setMonomerDragTargetAP(monomer, apName) {
    const renderer = monomer.renderer;
    if (renderer instanceof BaseMonomerRenderer) {
      renderer.setDragTargetAttachmentPoint(apName);
    }
  }
  setMonomerDragCircleHoverAP(monomer, apName) {
    const renderer = monomer.renderer;
    if (renderer instanceof BaseMonomerRenderer) {
      renderer.setDragCircleHoverAttachmentPoint(apName);
    }
  }
  getAttachmentPointApproxCanvasPosition(renderer, apName) {
    const center = renderer.center;
    const angleDeg = attachmentPointNumberToAngle[apName];
    const outwardAngleDeg = angleDeg - 180;
    const outwardAngleRad = outwardAngleDeg * Math.PI / 180;
    const {
      width,
      height
    } = renderer.monomerSize;
    const bodyRadius = (width + height) / 4;
    const apDistance = bodyRadius + AttachmentPoint.attachmentPointLength + AttachmentPoint.radius;
    return new Vec2(center.x + Math.cos(outwardAngleRad) * apDistance, center.y + Math.sin(outwardAngleRad) * apDistance);
  }
  findNearestFreeAttachmentPointForDrag(position, threshold = DRAG_BOND_PROXIMITY_THRESHOLD_PX) {
    const rootOffset = this.deps.getKetcherRootRect();
    if (!rootOffset) return null;
    const canvasOffset = this.deps.getCanvasOffset();
    const cursorSVGX = position.x - (canvasOffset.left - rootOffset.left);
    const cursorSVGY = position.y - (canvasOffset.top - rootOffset.top);
    const cursorCanvas = Coordinates.viewToCanvas(new Vec2(cursorSVGX, cursorSVGY));
    let nearest = null;
    let minDist = threshold;
    for (const [, monomer] of this.deps.drawingEntitiesManager.monomers) {
      const renderer = monomer.renderer;
      if (!renderer || !(renderer instanceof BaseMonomerRenderer)) continue;
      for (const apName of monomer.unUsedAttachmentPointsNamesList) {
        if (!(apName in attachmentPointNumberToAngle)) {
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
    return findPresetMonomerForBonding(addedMonomers, targetAP);
  }
}

export { LibraryItemDragDropHandler };
//# sourceMappingURL=LibraryItemDragDropHandler.modern.js.map
