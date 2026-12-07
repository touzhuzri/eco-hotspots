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
import { provideEditorInstance } from '../../editorSingleton.modern.js';
import '../../../../domain/entities/atom.modern.js';
import '../../../../domain/constants/elements.modern.js';
import '../../../../domain/constants/element.types.modern.js';
import '../../../../domain/constants/generics.modern.js';
import '../../../../domain/constants/chains.modern.js';
import { HalfMonomerSize, StandardBondLength, MonomerSize } from '../../../../domain/constants/monomers.modern.js';
import '../../../../domain/entities/bond.modern.js';
import '../../../../domain/entities/fragment.modern.js';
import '../../../../utilities/runAsyncAction.modern.js';
import '../../../../utilities/KetcherLogger.modern.js';
import '../../../../utilities/keynorm.modern.js';
import { isMacOs } from 'react-device-detect';
import '../../../../utilities/clipboardUtils.modern.js';
import '../../../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../../../domain/entities/sgroup.modern.js';
import { Vec2 } from '../../../../domain/entities/vec2.modern.js';
import '../../../../domain/entities/rxnArrow.modern.js';
import '../../../../domain/entities/simpleObject.modern.js';
import 'lodash';
import '../../../../domain/entities/text.modern.js';
import '../../../../domain/entities/Axis.modern.js';
import '../../../formatters/types/ket.modern.js';
import { getAllConnectedMonomersRecursively } from '../../../../domain/helpers/monomers.modern.js';
import '../../../../domain/entities/multitailArrow.modern.js';
import { BaseMonomer } from '../../../../domain/entities/BaseMonomer.modern.js';
import '../../../../domain/types/monomers.modern.js';
import '../../../../domain/types/entities.modern.js';
import { PolymerBond } from '../../../../domain/entities/PolymerBond.modern.js';
import { Coordinates } from '../../shared/coordinates.modern.js';
import { Nucleoside } from '../../../../domain/entities/Nucleoside.modern.js';
import { Nucleotide } from '../../../../domain/entities/Nucleotide.modern.js';
import '../../../../domain/entities/monomer-chains/types.modern.js';
import '../../../../domain/entities/AmbiguousMonomer.modern.js';
import { HydrogenBond } from '../../../../domain/entities/HydrogenBond.modern.js';
import { Command } from '../../../../domain/entities/Command.modern.js';
import '../types.modern.js';
import { Atom } from '../../../../domain/entities/CoreAtom.modern.js';
import { EditorHistory } from '../../EditorHistory.modern.js';
import { BaseRenderer } from '../../../render/renderers/BaseRenderer.modern.js';
import { BaseSequenceItemRenderer } from '../../../render/renderers/sequence/BaseSequenceItemRenderer.modern.js';
import '../../../render/raphael-ext.modern.js';
import '../../../render/restruct/generalEnumTypes.modern.js';
import '../../../render/restruct/reatom.modern.js';
import '../../../render/restruct/showHydrogenLabels.modern.js';
import '../../../render/renderers/constants.modern.js';
import 'svgpath';
import '../../../render/render.constants.modern.js';
import '../../../render/restruct/rergroup.modern.js';
import '../../shared/constants.modern.js';
import 'paper';
import 'lodash/fp';
import '../../../render/restruct/remultitailArrow.modern.js';
import '../../../render/notifyRenderComplete.modern.js';
import '../../editorEvents.modern.js';
import '../../../../domain/AttachmentPoint.modern.js';
import '../../../../domain/entities/CoreBond.modern.js';
import '../../../render/renderers/BondPathRenderer/constants.modern.js';
import '../../../render/renderers/ChemRenderer.modern.js';
import '../../../render/renderers/PeptideRenderer.modern.js';
import '../../../render/renderers/PhosphateRenderer.modern.js';
import '../../../render/renderers/SugarRenderer.modern.js';
import '../../../render/renderers/RNABaseRenderer.modern.js';
import '../../../render/renderers/UnsplitNucleotideRenderer.modern.js';
import '../../../render/renderers/SGroupRenderer.modern.js';
import '../../../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.modern.js';
import { SequenceRenderer } from '../../../render/renderers/sequence/SequenceRenderer.modern.js';
import '../Zoom.modern.js';
import '../../../render/renderers/sequence/SequenceNodeRendererFactory.modern.js';
import '../../../render/render.types.modern.js';
import { vectorUtils } from '../../shared/vectorUtils.modern.js';
import { getStructureBbox } from '../../../../domain/entities/structureBbox.modern.js';
import { RotationView } from '../../../render/renderers/TransientView/RotationView.modern.js';

function isGroupCenterSnapResult(result) {
  return result.showGroupCenterSnapping;
}
class SelectBase {
  editor;
  name = 'select-tool';
  mousePositionAfterMove = new Vec2(0, 0, 0);
  mousePositionBeforeMove = new Vec2(0, 0, 0);
  selectionStartCanvasPosition = new Vec2(0, 0, 0);
  previousSelectedEntities = [];
  canvasResizeObserver;
  firstMonomerPositionBeforeMove;
  mode = 'standby';
  rotationStartAngle = 0;
  rotationCenter = null;
  currentRotationAngle = 0;
  static ROTATION_SNAP_ANGLE = 15;
  static ROTATION_ANGLE_EPSILON = 0.001;
  rotationStartPositions = new Map();
  userRotationCenter = null;
  rotationHandleUnsubscribe;
  rotationCenterUnsubscribe;
  selectEntitiesHandler = () => {
    this.updateRotationView();
  };
  static getRendererFromEvent(event) {
    return event.target?.__data__;
  }
  constructor(editor) {
    this.editor = editor;
    this.destroy();
    this.rotationHandleUnsubscribe = RotationView.subscribeRotationHandle(payload => {
      if (provideEditorInstance().isSequenceAnyEditMode) return;
      if (this.mode === 'rotating') return;
      this.startRotation(payload.event);
    });
    this.rotationCenterUnsubscribe = RotationView.subscribeRotationCenter(payload => {
      if (provideEditorInstance().isSequenceAnyEditMode) return;
      this.startRotationCenterDrag(payload.event);
    });
    this.editor.events.selectEntities.add(this.selectEntitiesHandler);
  }
  startMoveIfNeeded(renderer) {
    let shouldStartMove;
    if (this.editor.mode.modeName === 'sequence-layout-mode') {
      shouldStartMove = !(renderer instanceof BaseSequenceItemRenderer);
    } else {
      shouldStartMove = true;
    }
    if (shouldStartMove) this.mode = 'moving';
  }
  mousedown(event) {
    if (provideEditorInstance().isSequenceAnyEditMode) return;
    this.mousePositionAfterMove = this.editor.lastCursorPositionOfCanvas;
    this.mousePositionBeforeMove = this.editor.lastCursorPositionOfCanvas;
    this.selectionStartCanvasPosition = Coordinates.viewToCanvas(this.editor.lastCursorPosition);
    if (event.target === this.editor.canvas) {
      if (!event.shiftKey) {
        const modelChanges = new Command();
        modelChanges.merge(this.editor.drawingEntitiesManager.unselectAllDrawingEntities());
        SequenceRenderer.unselectEmptyAndBackboneSequenceNodes();
        this.editor.renderersContainer.update(modelChanges);
      }
      this.onSelectionStart();
    } else {
      const renderer = event.target?.__data__;
      if (!renderer || !(renderer instanceof BaseRenderer)) {
        const modelChanges = new Command();
        modelChanges.merge(this.editor.drawingEntitiesManager.unselectAllDrawingEntities());
        SequenceRenderer.unselectEmptyAndBackboneSequenceNodes();
        this.editor.renderersContainer.update(modelChanges);
        return;
      }
      const modKey = isMacOs ? event.metaKey : event.ctrlKey;
      this.mousedownEntity(renderer, event.shiftKey, modKey, event.altKey);
    }
  }
  getCanvasBbox(bbox) {
    const topLeft = Coordinates.modelToCanvas(new Vec2(bbox.left, bbox.top));
    const bottomRight = Coordinates.modelToCanvas(new Vec2(bbox.left + bbox.width, bbox.top + bbox.height));
    return {
      left: topLeft.x,
      top: topLeft.y,
      width: bottomRight.x - topLeft.x,
      height: bottomRight.y - topLeft.y
    };
  }
  buildRotationViewParams(center, bbox, startAngle) {
    return {
      center: Coordinates.modelToCanvas(center),
      boundingBox: this.getCanvasBbox(bbox),
      cursor: this.editor.lastCursorPosition,
      startAngle
    };
  }
  startRotation(event) {
    event.stopPropagation();
    event.preventDefault();
    this.mode = 'rotating';
    this.rotationCenter = this.userRotationCenter ?? this.editor.drawingEntitiesManager.getSelectedEntitiesCenter();
    if (!this.rotationCenter) {
      this.mode = 'standby';
      this.rotationStartPositions.clear();
      return;
    }
    this.rotationStartPositions = new Map(this.editor.drawingEntitiesManager.selectedEntitiesArr.map(entity => [entity.id, new Vec2(entity.position)]));
    const canvasCenter = Coordinates.modelToCanvas(this.rotationCenter);
    const cursorPos = this.editor.lastCursorPositionOfCanvas;
    this.rotationStartAngle = Math.atan2(cursorPos.y - canvasCenter.y, cursorPos.x - canvasCenter.x);
    this.currentRotationAngle = 0;
    const bbox = this.editor.drawingEntitiesManager.getSelectedEntitiesBoundingBox();
    if (bbox) {
      const viewParams = this.buildRotationViewParams(this.rotationCenter, bbox, this.rotationStartAngle);
      this.editor.transientDrawingView.showRotation({
        ...viewParams,
        rotationAngle: 0,
        isRotating: true
      });
      this.editor.transientDrawingView.update();
    }
  }
  startRotationCenterDrag(event) {
    event.stopPropagation();
    event.preventDefault();
    if (this.editor.drawingEntitiesManager.externalConnectionsToSelection.length) {
      return;
    }
    this.mode = 'rotating-center';
    const cursorCanvas = Coordinates.viewToCanvas(this.editor.lastCursorPosition);
    this.userRotationCenter = Coordinates.canvasToModel(cursorCanvas);
    this.updateRotationView();
  }
  mousedownEntity(renderer, shiftKey = false, modKey = false, altKey = false) {
    const modelChanges = new Command();
    const drawingEntitiesToSelect = [];
    if (renderer instanceof BaseSequenceItemRenderer) {
      const twoStrandedNode = renderer.twoStrandedNode;
      if (twoStrandedNode.senseNode) {
        drawingEntitiesToSelect.push(twoStrandedNode.senseNode.monomer);
      }
      if (twoStrandedNode.antisenseNode) {
        drawingEntitiesToSelect.push(twoStrandedNode.antisenseNode.monomer);
      }
    } else {
      drawingEntitiesToSelect.push(renderer.drawingEntity);
    }
    if (!shiftKey && !modKey && !altKey) {
      this.startMoveIfNeeded(renderer);
      const isSequenceItem = renderer instanceof BaseSequenceItemRenderer;
      if (renderer.drawingEntity.selected && !isSequenceItem) {
        return;
      }
      modelChanges.merge(this.editor.drawingEntitiesManager.unselectAllDrawingEntities());
      SequenceRenderer.unselectEmptyAndBackboneSequenceNodes();
      const {
        command: selectModelChanges
      } = this.editor.drawingEntitiesManager.getAllSelectedEntitiesForEntities(drawingEntitiesToSelect);
      modelChanges.merge(selectModelChanges);
    } else if (shiftKey) {
      if (renderer.drawingEntity.selected) {
        return;
      }
      const drawingEntities = [...this.editor.drawingEntitiesManager.selectedEntitiesArr, ...drawingEntitiesToSelect];
      const {
        command: selectModelChanges
      } = this.editor.drawingEntitiesManager.getAllSelectedEntitiesForEntities(drawingEntities);
      modelChanges.merge(selectModelChanges);
    } else if (renderer instanceof BaseSequenceItemRenderer && modKey) {
      let drawingEntities = renderer.currentChain.nodes.map(node => {
        if (node instanceof Nucleoside || node instanceof Nucleotide) {
          return node.monomers;
        } else {
          return node.monomer;
        }
      }).flat();
      drawingEntities.forEach(entity => entity.turnOnSelection());
      const bondsInsideCurrentChain = renderer.currentChain.bonds.filter(bond => bond.firstMonomer.selected && bond.secondMonomer?.selected);
      drawingEntities = drawingEntities.concat(bondsInsideCurrentChain);
      modelChanges.merge(this.editor.drawingEntitiesManager.selectDrawingEntities(drawingEntities));
    } else if (altKey && this.editor.mode.modeName !== 'sequence-layout-mode' && renderer.drawingEntity instanceof BaseMonomer) {
      this.startMoveIfNeeded(renderer);
      const connectedMonomers = getAllConnectedMonomersRecursively(renderer.drawingEntity);
      connectedMonomers.forEach(connectedMonomer => connectedMonomer.turnOnSelection());
      const bondsInsideChain = connectedMonomers.flatMap(connectedMonomer => connectedMonomer.bonds.filter(bond => (bond instanceof PolymerBond || bond instanceof HydrogenBond) && bond.firstMonomer === connectedMonomer && Boolean(bond.secondMonomer?.selected)));
      modelChanges.merge(this.editor.drawingEntitiesManager.selectDrawingEntities([...connectedMonomers, ...bondsInsideChain]));
    }
    modelChanges.merge(this.editor.drawingEntitiesManager.hideAllMonomersHoverAndAttachmentPoints());
    this.editor.renderersContainer.update(modelChanges);
  }
  onSelectionStart() {
    this.mode = 'selecting';
    this.createSelectionView();
  }
  isSelectionRunning() {
    return this.mode === 'selecting';
  }
  static calculateAngleSnap(monomerPositionPlusCursorDelta, connectedPosition, snapAngle, snappedDistance) {
    const angle = vectorUtils.calcAngle(monomerPositionPlusCursorDelta, connectedPosition);
    const angleInDegrees = (angle * 180 / Math.PI + 360) % 360;
    const snapRest = Math.abs(angleInDegrees % snapAngle);
    const leftBorder = snapAngle / 3;
    const rightBorder = 2 * snapAngle / 3;
    let snappedAngle = null;
    if (snapRest < leftBorder) {
      snappedAngle = angleInDegrees - snapRest;
    } else if (snapRest > rightBorder) {
      snappedAngle = angleInDegrees + snapAngle - snapRest;
    }
    if (snappedAngle === null) {
      return {
        angleSnapPosition: null
      };
    }
    const snappedAngleRad = snappedAngle * Math.PI / 180;
    const distance = snappedDistance ?? Vec2.diff(monomerPositionPlusCursorDelta, connectedPosition).length();
    const angleSnapPosition = new Vec2(connectedPosition.x - distance * Math.cos(snappedAngleRad), connectedPosition.y - distance * Math.sin(snappedAngleRad));
    const isAngleSnapped = Vec2.diff(monomerPositionPlusCursorDelta, angleSnapPosition).length() < HalfMonomerSize;
    if (!isAngleSnapped) {
      return {
        angleSnapPosition: null
      };
    }
    return {
      angleSnapPosition,
      snappedAngleRad
    };
  }
  static calculateBondLengthSnap(cursorPosition, connectedPosition, snappedAngle) {
    const currentDistance = Vec2.diff(cursorPosition, connectedPosition).length();
    const isBondLengthSnapped = Math.abs(currentDistance - StandardBondLength) < HalfMonomerSize;
    if (!isBondLengthSnapped) {
      return {
        bondLengthSnapPosition: null
      };
    }
    const editor = provideEditorInstance();
    let angle;
    if (editor.mode.modeName === 'snake-layout-mode') {
      let rawAngle = vectorUtils.calcAngle(cursorPosition, connectedPosition);
      rawAngle = (rawAngle % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
      const step = Math.PI / 2;
      angle = Math.round(rawAngle / step) * step;
    } else {
      angle = snappedAngle ?? vectorUtils.calcAngle(cursorPosition, connectedPosition);
    }
    const bondLengthSnapPosition = new Vec2(connectedPosition.x + StandardBondLength * -Math.cos(angle), connectedPosition.y + StandardBondLength * -Math.sin(angle));
    return {
      bondLengthSnapPosition
    };
  }
  static needApplyGroupCenterSnapForOneAxis(pointToCheck, snappingPoint, threshold, pointToCheckOnAnotherAxis, snappingPointOnAnotherAxis, thresholdOnAnotherAxis) {
    return pointToCheck < snappingPoint + threshold && pointToCheck > snappingPoint - threshold && pointToCheckOnAnotherAxis < snappingPointOnAnotherAxis + thresholdOnAnotherAxis && pointToCheckOnAnotherAxis > snappingPointOnAnotherAxis - thresholdOnAnotherAxis;
  }
  static calculateGroupCenterSnapPosition(selectedEntities, connectedMonomers, movementDelta) {
    const results = [];
    const selectedEntitiesBbox = getStructureBbox(selectedEntities);
    const selectedEntitiesCenter = new Vec2(selectedEntitiesBbox.left + selectedEntitiesBbox.width / 2, selectedEntitiesBbox.top + selectedEntitiesBbox.height / 2);
    const selectedEntitiesCenterWithMovementDelta = selectedEntitiesCenter.add(movementDelta);
    for (let i = 0; i < connectedMonomers.length; i++) {
      for (let j = i + 1; j < connectedMonomers.length; j++) {
        const monomerA = connectedMonomers[i];
        const monomerB = connectedMonomers[j];
        const pairBbox = getStructureBbox([monomerA, monomerB]);
        const pairCenter = new Vec2(pairBbox.left + pairBbox.width / 2, pairBbox.top + pairBbox.height / 2);
        if (SelectBase.needApplyGroupCenterSnapForOneAxis(selectedEntitiesCenterWithMovementDelta.x, pairCenter.x, HalfMonomerSize, selectedEntitiesCenterWithMovementDelta.y, pairCenter.y, HalfMonomerSize * 2)) {
          results.push({
            snapPosition: Vec2.diff(pairCenter, selectedEntitiesCenter),
            isVertical: false,
            absoluteSnapPosition: pairCenter,
            monomerPair: [monomerA, monomerB],
            connectionLength: 0,
            showGroupCenterSnapping: true
          });
        } else if (SelectBase.needApplyGroupCenterSnapForOneAxis(selectedEntitiesCenterWithMovementDelta.y, pairCenter.y, HalfMonomerSize, selectedEntitiesCenterWithMovementDelta.x, pairCenter.x, HalfMonomerSize * 2)) {
          results.push({
            snapPosition: Vec2.diff(pairCenter, selectedEntitiesCenter),
            isVertical: true,
            absoluteSnapPosition: pairCenter,
            monomerPair: [monomerA, monomerB],
            connectionLength: 0,
            showGroupCenterSnapping: true
          });
        }
      }
    }
    return results;
  }
  static determineAlignment(firstPosition, secondPosition) {
    const verticalDiff = Math.abs(firstPosition.y - secondPosition.y);
    const horizontalDiff = Math.abs(firstPosition.x - secondPosition.x);
    if (verticalDiff < MonomerSize && horizontalDiff >= MonomerSize) {
      return 'horizontal';
    } else if (horizontalDiff < MonomerSize && verticalDiff >= MonomerSize) {
      return 'vertical';
    }
    return null;
  }
  static checkMonomersAlignment(firstMonomer, secondMonomer, snapAlignment, distance) {
    const alignment = SelectBase.determineAlignment(firstMonomer.center, secondMonomer.center);
    if (alignment !== snapAlignment) {
      return false;
    }
    const distanceBetweenMonomers = alignment === 'horizontal' ? Math.abs(firstMonomer.center.x - secondMonomer.center.x) : Math.abs(firstMonomer.center.y - secondMonomer.center.y);
    return Math.abs(distanceBetweenMonomers - distance) < 0.0001;
  }
  static getNextMonomers(currentMonomer, visitedMonomers) {
    return currentMonomer.polymerBondsSortedByLength.map(bond => bond.getAnotherMonomer(currentMonomer)).filter(monomer => monomer && !visitedMonomers.has(monomer.id));
  }
  static findRemainingAlignedMonomers(startingMonomer, initialState, alignment, distance) {
    const visitedMonomers = new Set(initialState.map(monomer => monomer.id));
    const remainingAlignedMonomers = [];
    const traverse = currentMonomer => {
      const nextMonomers = SelectBase.getNextMonomers(currentMonomer, visitedMonomers);
      for (const nextMonomer of nextMonomers) {
        if (!nextMonomer) {
          continue;
        }
        if (SelectBase.checkMonomersAlignment(currentMonomer, nextMonomer, alignment, distance)) {
          visitedMonomers.add(nextMonomer.id);
          remainingAlignedMonomers.push(nextMonomer);
          traverse(nextMonomer);
        }
      }
    };
    traverse(startingMonomer);
    return remainingAlignedMonomers;
  }
  static calculateSideDistanceSnap(cursorPosition, initialMonomer, connectedMonomer) {
    const bondToMonomerForAlignment = connectedMonomer.polymerBondsSortedByLength.find(bond => bond.getAnotherMonomer(connectedMonomer) !== initialMonomer);
    if (!bondToMonomerForAlignment) {
      return {
        distanceSnapPosition: null
      };
    }
    const monomerForAlignment = bondToMonomerForAlignment.getAnotherMonomer(connectedMonomer);
    if (!monomerForAlignment) {
      return {
        distanceSnapPosition: null
      };
    }
    const alignment = SelectBase.determineAlignment(connectedMonomer.center, monomerForAlignment.center);
    if (!alignment) {
      return {
        distanceSnapPosition: null
      };
    }
    const isHorizontal = alignment === 'horizontal';
    const primaryAxis = isHorizontal ? 'x' : 'y';
    const secondaryAxis = isHorizontal ? 'y' : 'x';
    if (Math.abs(cursorPosition[secondaryAxis] - connectedMonomer.center[secondaryAxis]) >= MonomerSize) {
      return {
        distanceSnapPosition: null
      };
    }
    const snapDistance = Math.abs(connectedMonomer.center[primaryAxis] - monomerForAlignment.center[primaryAxis]);
    const distanceToMonomerForSnapping = Math.abs(cursorPosition[primaryAxis] - connectedMonomer.center[primaryAxis]);
    if (Math.abs(distanceToMonomerForSnapping - snapDistance) >= HalfMonomerSize) {
      return {
        distanceSnapPosition: null
      };
    }
    const sign = Math.sign(connectedMonomer.center[primaryAxis] - cursorPosition[primaryAxis]);
    const newPrimaryCoord = connectedMonomer.center[primaryAxis] - sign * snapDistance;
    const distanceSnapPosition = isHorizontal ? new Vec2(newPrimaryCoord, cursorPosition.y) : new Vec2(cursorPosition.x, newPrimaryCoord);
    const alignedMonomers = [initialMonomer, connectedMonomer, monomerForAlignment];
    const additionalAlignedMonomers = SelectBase.findRemainingAlignedMonomers(monomerForAlignment, alignedMonomers, alignment, snapDistance);
    return {
      snapDistance,
      distanceSnapPosition,
      alignment,
      alignedMonomers: [...alignedMonomers, ...additionalAlignedMonomers]
    };
  }
  static calculateInBetweenDistanceSnap(cursorPosition, initialMonomer, firstConnectedMonomer, secondConnectedMonomer, alignment) {
    const isHorizontal = alignment === 'horizontal';
    const primaryAxis = isHorizontal ? 'x' : 'y';
    const secondaryAxis = isHorizontal ? 'y' : 'x';
    const firstDelta = Math.abs(cursorPosition[secondaryAxis] - firstConnectedMonomer.center[secondaryAxis]);
    const secondDelta = Math.abs(cursorPosition[secondaryAxis] - secondConnectedMonomer.center[secondaryAxis]);
    if (firstDelta >= MonomerSize || secondDelta >= MonomerSize) {
      return {
        distanceSnapPosition: null
      };
    }
    const distanceToMonomerForSnapping = Math.abs(cursorPosition[primaryAxis] - firstConnectedMonomer.center[primaryAxis]);
    const snapDistance = Math.abs(firstConnectedMonomer.center[primaryAxis] - secondConnectedMonomer.center[primaryAxis]) / 2;
    if (Math.abs(distanceToMonomerForSnapping - snapDistance) >= HalfMonomerSize) {
      return {
        distanceSnapPosition: null
      };
    }
    const midPoint = (firstConnectedMonomer.center[primaryAxis] + secondConnectedMonomer.center[primaryAxis]) / 2;
    const distanceSnapPosition = isHorizontal ? new Vec2(midPoint, cursorPosition.y) : new Vec2(cursorPosition.x, midPoint);
    const alignedMonomers = [initialMonomer, firstConnectedMonomer, secondConnectedMonomer];
    const additionalAlignedMonomersFromOneSide = SelectBase.findRemainingAlignedMonomers(firstConnectedMonomer, alignedMonomers, alignment, snapDistance);
    const additionalAlignedMonomersFromOtherSide = SelectBase.findRemainingAlignedMonomers(secondConnectedMonomer, alignedMonomers, alignment, snapDistance);
    return {
      snapDistance,
      distanceSnapPosition,
      alignment,
      alignedMonomers: [...alignedMonomers, ...additionalAlignedMonomersFromOneSide, ...additionalAlignedMonomersFromOtherSide]
    };
  }
  static calculateDistanceSnap(cursorPosition, initialMonomer, connectedMonomer) {
    const secondShortestBond = initialMonomer.polymerBondsSortedByLength[1];
    if (!secondShortestBond) {
      return SelectBase.calculateSideDistanceSnap(cursorPosition, initialMonomer, connectedMonomer);
    }
    const secondConnectedMonomer = secondShortestBond.getAnotherMonomer(initialMonomer);
    if (!secondConnectedMonomer) {
      return SelectBase.calculateSideDistanceSnap(cursorPosition, initialMonomer, connectedMonomer);
    }
    const alignment = SelectBase.determineAlignment(connectedMonomer.center, secondConnectedMonomer.center);
    if (!alignment) {
      return SelectBase.calculateSideDistanceSnap(cursorPosition, initialMonomer, connectedMonomer);
    }
    return SelectBase.calculateInBetweenDistanceSnap(cursorPosition, initialMonomer, connectedMonomer, secondConnectedMonomer, alignment);
  }
  tryToSnap(event, movementDelta) {
    let snapPosition;
    const emptyResult = {
      snapPosition: null,
      connectionLength: Infinity
    };
    if (this.editor.mode.modeName === 'sequence-layout-mode') {
      return emptyResult;
    }
    const modKeyPressed = isMacOs ? event.metaKey : event.ctrlKey;
    const externalConnectionsToSelection = this.editor.drawingEntitiesManager.externalConnectionsToSelection;
    if (modKeyPressed || externalConnectionsToSelection.length === 0) {
      return emptyResult;
    }
    const snappingOptions = externalConnectionsToSelection.map(({
      monomerFromSelection,
      monomerConnectedToSelection,
      bond
    }) => {
      const selectedMonomer = monomerFromSelection;
      const connectedMonomer = monomerConnectedToSelection;
      const connectionLength = Vec2.diff(monomerFromSelection.position, monomerConnectedToSelection.position).length();
      if (!connectedMonomer) {
        return emptyResult;
      }
      const {
        distanceSnapPosition,
        snapDistance,
        alignment,
        alignedMonomers
      } = SelectBase.calculateDistanceSnap(selectedMonomer.position, selectedMonomer, connectedMonomer);
      const {
        angleSnapPosition,
        snappedAngleRad
      } = SelectBase.calculateAngleSnap(selectedMonomer.position.add(movementDelta), connectedMonomer.position, this.editor.mode.modeName === 'snake-layout-mode' ? 90 : 30, snapDistance);
      const {
        bondLengthSnapPosition
      } = SelectBase.calculateBondLengthSnap(selectedMonomer.position, connectedMonomer.position, snappedAngleRad);
      if (bondLengthSnapPosition) {
        snapPosition = bondLengthSnapPosition;
      } else if (angleSnapPosition) {
        snapPosition = angleSnapPosition;
      } else if (distanceSnapPosition) {
        snapPosition = distanceSnapPosition;
      }
      if (!snapPosition) {
        return emptyResult;
      }
      const movementDeltaLength = movementDelta.length();
      const thresholdValue = Boolean(distanceSnapPosition) && Boolean(angleSnapPosition) ? HalfMonomerSize + 0.1 : HalfMonomerSize;
      if (movementDeltaLength >= thresholdValue) {
        return emptyResult;
      }
      const showAngleSnapping = Boolean(angleSnapPosition);
      const showBondLengthSnapping = Boolean(bondLengthSnapPosition);
      const showDistanceSnapping = !showBondLengthSnapping && Boolean(distanceSnapPosition);
      if (!showAngleSnapping && !showBondLengthSnapping && !showDistanceSnapping) {
        return emptyResult;
      }
      return {
        snapPosition: snapPosition.sub(selectedMonomer.position),
        showAngleSnapping,
        bond,
        connectedMonomer,
        showBondLengthSnapping,
        showDistanceSnapping,
        showGroupCenterSnapping: false,
        alignment,
        alignedMonomers,
        connectionLength
      };
    });
    const selectedMonomers = this.editor.drawingEntitiesManager.selectedMonomers;
    if (externalConnectionsToSelection.length >= 2 && selectedMonomers.length >= 2) {
      const connectedMonomers = externalConnectionsToSelection.map(({
        monomerConnectedToSelection
      }) => monomerConnectedToSelection);
      const groupCenterSnapResult = SelectBase.calculateGroupCenterSnapPosition(selectedMonomers, connectedMonomers, movementDelta);
      const firstGroupCenterSnapResult = groupCenterSnapResult[0];
      if (firstGroupCenterSnapResult) {
        snappingOptions.push(firstGroupCenterSnapResult);
      }
    }
    snappingOptions.sort((a, b) => {
      return a.connectionLength - b.connectionLength;
    });
    return snappingOptions[0] ?? emptyResult;
  }
  mousemove(event) {
    if (this.mode === 'standby') {
      return;
    }
    if (this.mode === 'selecting') {
      this.updateSelectionViewParams();
      this.onSelectionMove(event.shiftKey);
      return;
    }
    if (this.mode === 'rotating') {
      this.handleRotationMove(event);
      return;
    }
    if (this.mode === 'rotating-center') {
      const cursorCanvas = Coordinates.viewToCanvas(this.editor.lastCursorPosition);
      this.userRotationCenter = Coordinates.canvasToModel(cursorCanvas);
      this.updateRotationView();
      return;
    }
    if (!this.firstMonomerPositionBeforeMove) {
      this.firstMonomerPositionBeforeMove = this.editor.drawingEntitiesManager.selectedMonomers[0]?.position ? new Vec2(this.editor.drawingEntitiesManager.selectedMonomers[0]?.position) : undefined;
    }
    const firstMonomerPosition = this.editor.drawingEntitiesManager.selectedMonomers[0]?.position;
    const distanceBetweenFirstMonomerAndCursorBeforeMove = this.firstMonomerPositionBeforeMove && Vec2.diff(Coordinates.modelToCanvas(this.firstMonomerPositionBeforeMove), this.mousePositionBeforeMove);
    const distanceBetweenFirstMonomerAndCursor = firstMonomerPosition && Vec2.diff(Coordinates.modelToCanvas(firstMonomerPosition), this.editor.lastCursorPositionOfCanvas);
    const firstMonomerPositionDelta = distanceBetweenFirstMonomerAndCursorBeforeMove && distanceBetweenFirstMonomerAndCursor && Vec2.diff(distanceBetweenFirstMonomerAndCursorBeforeMove, distanceBetweenFirstMonomerAndCursor);
    const movementDelta = Coordinates.canvasToModel(firstMonomerPositionDelta || new Vec2(this.editor.lastCursorPositionOfCanvas.x - this.mousePositionAfterMove.x, this.editor.lastCursorPositionOfCanvas.y - this.mousePositionAfterMove.y));
    const modelChanges = new Command();
    const snapResult = this.tryToSnap(event, movementDelta);
    const {
      snapPosition
    } = snapResult;
    this.editor.transientDrawingView.clear();
    if (snapPosition) {
      modelChanges.merge(this.editor.drawingEntitiesManager.moveSelectedDrawingEntities(snapPosition));
      if (isGroupCenterSnapResult(snapResult)) {
        this.editor.transientDrawingView.showGroupCenterSnap({
          isVertical: snapResult.isVertical,
          absoluteSnapPosition: snapResult.absoluteSnapPosition,
          monomerPair: snapResult.monomerPair
        });
      } else {
        const {
          showAngleSnapping,
          connectedMonomer,
          bond,
          showBondLengthSnapping,
          showDistanceSnapping,
          alignment,
          alignedMonomers
        } = snapResult;
        if (showAngleSnapping) {
          this.editor.transientDrawingView.showAngleSnap({
            connectedMonomer,
            polymerBond: bond,
            isBondLengthSnapped: showBondLengthSnapping
          });
        }
        if (showBondLengthSnapping) {
          this.editor.transientDrawingView.showBondSnap(bond);
        }
        if (showDistanceSnapping) {
          this.editor.transientDrawingView.showDistanceSnap({
            alignment,
            alignedMonomers
          });
        }
      }
    } else {
      modelChanges.merge(this.editor.drawingEntitiesManager.moveSelectedDrawingEntities(movementDelta));
    }
    this.mousePositionAfterMove = this.editor.lastCursorPositionOfCanvas;
    requestAnimationFrame(() => {
      this.editor.renderersContainer.update(modelChanges);
      this.editor.drawingEntitiesManager.rerenderBondsOverlappedByMonomers();
      this.editor.transientDrawingView.update();
    });
  }
  mouseup(event) {
    const renderer = event.target?.__data__;
    const history = EditorHistory.getInstance(this.editor);
    try {
      if (this.mode === 'rotating') {
        this.finishRotation();
        return;
      }
      if (this.mode === 'rotating-center') {
        this.mode = 'standby';
        this.updateRotationView();
        return;
      }
      if (this.mode === 'moving' && (renderer?.drawingEntity?.selected || this.editor.drawingEntitiesManager.selectedEntitiesArr.length > 0)) {
        const selectedMonomers = this.editor.drawingEntitiesManager.selectedMonomers;
        const hasMonomerSelection = selectedMonomers.length > 0;
        if (hasMonomerSelection) {
          const firstMonomerCurrentPosition = selectedMonomers[0]?.position;
          const actualMovementDelta = this.firstMonomerPositionBeforeMove && firstMonomerCurrentPosition ? Vec2.diff(firstMonomerCurrentPosition, this.firstMonomerPositionBeforeMove) : undefined;
          const epsilon = 0.001;
          if (!actualMovementDelta || actualMovementDelta.length() < epsilon) {
            return;
          }
          const modelChanges = this.editor.drawingEntitiesManager.moveSelectedDrawingEntities(new Vec2(0, 0), actualMovementDelta);
          history.update(modelChanges);
        } else {
          const canvasDelta = Vec2.diff(this.mousePositionAfterMove, this.mousePositionBeforeMove);
          if (canvasDelta.length() === 0) {
            return;
          }
          const fullMovementOffset = Coordinates.canvasToModel(canvasDelta);
          const modelChanges = this.editor.drawingEntitiesManager.moveSelectedDrawingEntities(new Vec2(0, 0), fullMovementOffset);
          history.update(modelChanges);
        }
      }
    } finally {
      this.firstMonomerPositionBeforeMove = undefined;
      this.stopMovement();
      this.setSelectedEntities();
    }
  }
  mouseOverDrawingEntity(event) {
    const renderer = SelectBase.getRendererFromEvent(event);
    if (!renderer) {
      return;
    }
    const modelChanges = this.editor.drawingEntitiesManager.intendToSelectDrawingEntity(renderer.drawingEntity);
    this.editor.renderersContainer.update(modelChanges);
  }
  mouseLeaveDrawingEntity(event) {
    const renderer = SelectBase.getRendererFromEvent(event);
    if (!renderer) {
      return;
    }
    const modelChanges = this.editor.drawingEntitiesManager.cancelIntentionToSelectDrawingEntity(renderer.drawingEntity);
    this.editor.renderersContainer.update(modelChanges);
  }
  mouseOverPolymerBond(event) {
    if (event.buttons === 1) {
      return;
    }
    const renderer = SelectBase.getRendererFromEvent(event);
    if (!renderer) {
      return;
    }
    const modelChanges = this.editor.drawingEntitiesManager.showPolymerBondInformation(renderer.polymerBond);
    this.editor.renderersContainer.update(modelChanges);
  }
  mouseLeavePolymerBond(event) {
    const renderer = SelectBase.getRendererFromEvent(event);
    if (!renderer?.polymerBond) {
      return;
    }
    const modelChanges = this.editor.drawingEntitiesManager.hidePolymerBondInformation(renderer.polymerBond);
    this.editor.renderersContainer.update(modelChanges);
  }
  setSelectedEntities() {
    this.previousSelectedEntities = this.editor.drawingEntitiesManager.selectedEntities;
    this.editor.events.selectEntities.dispatch(this.previousSelectedEntities.map(entity => entity[1]));
    this.updateRotationView();
  }
  updateRotationView() {
    const selectedEntities = this.editor.drawingEntitiesManager.selectedEntitiesArr;
    const selectedMonomersAndAtoms = selectedEntities.filter(entity => entity instanceof BaseMonomer || entity instanceof Atom);
    if (selectedMonomersAndAtoms.length < 2 || this.editor.mode.modeName === 'sequence-layout-mode' || this.mode !== 'standby' && this.mode !== 'rotating-center') {
      this.editor.transientDrawingView.hideRotation();
      this.editor.transientDrawingView.update();
      return;
    }
    const bbox = this.editor.drawingEntitiesManager.getSelectedEntitiesBoundingBox();
    const center = this.userRotationCenter ?? this.editor.drawingEntitiesManager.getSelectedEntitiesCenter();
    if (!bbox || !center) {
      this.editor.transientDrawingView.hideRotation();
      this.editor.transientDrawingView.update();
      return;
    }
    const viewParams = this.buildRotationViewParams(center, bbox);
    this.editor.transientDrawingView.showRotation(viewParams);
    this.editor.transientDrawingView.update();
  }
  handleRotationMove(event) {
    if (!this.rotationCenter) return;
    const canvasCenter = Coordinates.modelToCanvas(this.rotationCenter);
    const cursorPos = this.editor.lastCursorPositionOfCanvas;
    const currentAngle = Math.atan2(cursorPos.y - canvasCenter.y, cursorPos.x - canvasCenter.x);
    let angleDelta = currentAngle - this.rotationStartAngle;
    let angleDeltaDegrees = angleDelta * 180 / Math.PI;
    if (!event.ctrlKey) {
      const snapAngle = SelectBase.ROTATION_SNAP_ANGLE;
      angleDeltaDegrees = Math.round(angleDeltaDegrees / snapAngle) * snapAngle;
      angleDelta = angleDeltaDegrees * Math.PI / 180;
    }
    const incrementalDegrees = angleDeltaDegrees - this.currentRotationAngle;
    this.currentRotationAngle = angleDeltaDegrees;
    const modelChanges = this.editor.drawingEntitiesManager.rotateSelectedDrawingEntities(this.rotationCenter, incrementalDegrees, true);
    requestAnimationFrame(() => {
      this.editor.renderersContainer.update(modelChanges);
      this.editor.drawingEntitiesManager.rerenderBondsOverlappedByMonomers();
      const bbox = this.editor.drawingEntitiesManager.getSelectedEntitiesBoundingBox();
      if (bbox && this.rotationCenter) {
        const viewParams = this.buildRotationViewParams(this.rotationCenter, bbox, this.rotationStartAngle);
        this.editor.transientDrawingView.showRotation({
          ...viewParams,
          rotationAngle: angleDelta,
          isRotating: true
        });
        this.editor.transientDrawingView.update();
      }
    });
  }
  finishRotation() {
    const history = EditorHistory.getInstance(this.editor);
    if (!this.rotationCenter || Math.abs(this.currentRotationAngle) < SelectBase.ROTATION_ANGLE_EPSILON) {
      this.mode = 'standby';
      this.rotationCenter = null;
      this.userRotationCenter = null;
      this.currentRotationAngle = 0;
      this.rotationStartPositions.clear();
      this.updateRotationView();
      return;
    }
    const modelChanges = this.editor.drawingEntitiesManager.createRotationHistoryCommand(this.rotationStartPositions);
    history.update(modelChanges);
    this.mode = 'standby';
    this.rotationCenter = null;
    this.userRotationCenter = null;
    this.currentRotationAngle = 0;
    this.rotationStartPositions.clear();
    this.updateRotationView();
  }
  destroy() {
    this.canvasResizeObserver?.disconnect();
    this.rotationHandleUnsubscribe?.();
    this.rotationCenterUnsubscribe?.();
    this.editor.events.selectEntities.remove(this.selectEntitiesHandler);
    if (this.editor.selectedTool?.name !== 'eraser-tool') {
      const modelChanges = this.editor.drawingEntitiesManager.unselectAllDrawingEntities();
      SequenceRenderer.unselectEmptyAndBackboneSequenceNodes();
      this.editor.renderersContainer.update(modelChanges);
    }
  }
  stopMovement() {
    this.mode = 'standby';
    this.editor.transientDrawingView.clear();
  }
}

export { SelectBase };
//# sourceMappingURL=SelectBase.modern.js.map
