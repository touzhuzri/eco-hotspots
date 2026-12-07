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

var editorSingleton = require('../../application/editor/editorSingleton.js');
var monomers$3 = require('../types/monomers.js');
require('../types/entities.js');
var vec2 = require('./vec2.js');
var Command = require('./Command.js');
var structureBbox = require('./structureBbox.js');
var PolymerBond = require('./PolymerBond.js');
require('./atom.js');
require('../constants/elements.js');
require('../constants/element.types.js');
require('../constants/generics.js');
require('../constants/chains.js');
var monomers = require('../constants/monomers.js');
var layout = require('../constants/layout.js');
require('./bond.js');
require('./fragment.js');
require('../../utilities/runAsyncAction.js');
var KetcherLogger = require('../../utilities/KetcherLogger.js');
var SettingsManager = require('../../utilities/SettingsManager.js');
require('../../utilities/keynorm.js');
require('react-device-detect');
require('../../utilities/clipboardUtils.js');
var monomers$1 = require('../../utilities/monomers.js');
var assert = require('../../utilities/assert.js');
require('../helpers/attachmentPointCalculations.js');
var sgroup = require('./sgroup.js');
require('./rxnArrow.js');
var sgroupForest = require('./sgroupForest.js');
require('./simpleObject.js');
var struct = require('./struct.js');
require('./text.js');
var pool = require('./pool.js');
var helpers = require('../serializers/ket/helpers.js');
require('./multitailArrow.js');
var BaseMonomer = require('./BaseMonomer.js');
var Chem = require('./Chem.js');
var Sugar = require('./Sugar.js');
var monomers$2 = require('../helpers/monomers.js');
var MonomerToAtomBond = require('./MonomerToAtomBond.js');
var Phosphate = require('./Phosphate.js');
require('./Axis.js');
var Nucleoside = require('./Nucleoside.js');
var Nucleotide = require('./Nucleotide.js');
require('./monomer-chains/types.js');
var UnsplitNucleotide = require('./UnsplitNucleotide.js');
var MonomerSequenceNode = require('./MonomerSequenceNode.js');
var EmptyMonomer = require('./EmptyMonomer.js');
var AmbiguousMonomer = require('./AmbiguousMonomer.js');
var ChainsCollection = require('./monomer-chains/ChainsCollection.js');
var HydrogenBond = require('./HydrogenBond.js');
var SGroupDrawingEntity = require('./SGroupDrawingEntity.js');
var types = require('../../application/editor/tools/types.js');
var CoreAtom = require('./CoreAtom.js');
var CoreStereoFlag = require('./CoreStereoFlag.js');
var AttachmentPointHoverOperation = require('../../application/editor/operations/monomer/AttachmentPointHoverOperation.js');
require('../../application/render/restruct/generalEnumTypes.js');
require('../../application/editor/operations/OperationType.js');
var MonomerAddOperation = require('../../application/editor/operations/monomer/MonomerAddOperation.js');
var MonomerDeleteOperation = require('../../application/editor/operations/monomer/MonomerDeleteOperation.js');
require('../../application/editor/editorEvents.js');
var coordinates = require('../../application/editor/shared/coordinates.js');
require('../../application/render/renderers/constants.js');
require('../AttachmentPoint.js');
var editorSettings = require('../../application/editor/editorSettings.js');
require('../../application/editor/tools/Zoom.js');
require('d3');
var monomerEntityFactory = require('../helpers/monomerEntityFactory.js');
require('../../application/render/renderers/ChemRenderer.js');
require('../../application/render/renderers/PeptideRenderer.js');
require('../../application/render/renderers/PhosphateRenderer.js');
require('../../application/render/renderers/RNABaseRenderer.js');
require('../../application/render/renderers/SugarRenderer.js');
require('../../application/render/renderers/UnsplitNucleotideRenderer.js');
require('../../application/render/render.constants.js');
var MonomerHoverOperation = require('../../application/editor/operations/monomer/MonomerHoverOperation.js');
var MonomerItemModifyOperation = require('../../application/editor/operations/monomer/MonomerItemModifyOperation.js');
var MonomerMoveOperation = require('../../application/editor/operations/monomer/MonomerMoveOperation.js');
var index = require('../../application/editor/operations/drawingEntity/index.js');
var index$1 = require('../../application/editor/operations/polymerBond/index.js');
var SequenceRenderer = require('../../application/render/renderers/sequence/SequenceRenderer.js');
var CanvasMatrix = require('./canvas-matrix/CanvasMatrix.js');
var snake = require('../../application/editor/operations/modes/snake.js');
var Matrix = require('./canvas-matrix/Matrix.js');
var Cell = require('./canvas-matrix/Cell.js');
var CoreBond = require('./CoreBond.js');
var atom = require('../../application/editor/operations/coreAtom/atom.js');
var bond = require('../../application/editor/operations/coreBond/bond.js');
var monomerToAtomBond = require('../../application/editor/operations/monomerToAtomBond/monomerToAtomBond.js');
var index$2 = require('../../application/editor/operations/modes/index.js');
var SnakeLayoutModel = require('./snake-layout-model/SnakeLayoutModel.js');
var types$1 = require('./snake-layout-model/types.js');
var SugarWithBaseSnakeLayoutNode = require('./snake-layout-model/SugarWithBaseSnakeLayoutNode.js');
var SingleMonomerSnakeLayoutNode = require('./snake-layout-model/SingleMonomerSnakeLayoutNode.js');
var rna = require('../helpers/rna.js');
var rxnArrow = require('../../application/editor/operations/coreRxn/rxnArrow.js');
var CoreRxnArrow = require('./CoreRxnArrow.js');
var CoreMultitailArrow = require('./CoreMultitailArrow.js');
var multitailArrow = require('../../application/editor/operations/coreRxn/multitailArrow.js');
var CoreRxnPlus = require('./CoreRxnPlus.js');
var rxnPlus = require('../../application/editor/operations/coreRxn/rxnPlus.js');
var MoleculeSnakeLayoutNode = require('./snake-layout-model/MoleculeSnakeLayoutNode.js');
var index$3 = require('../../application/editor/operations/stereoFlag/index.js');
var sgroup$1 = require('../../application/editor/operations/coreSGroup/sgroup.js');
var replacementHelpers = require('../../application/editor/libraryItemDragDrop/replacementHelpers.js');
var rnaPresetConnections = require('../../application/editor/tools/rnaPresetConnections.js');

const VERTICAL_DISTANCE_FROM_ROW_WITHOUT_RNA = layout.SnakeLayoutCellWidth;
const VERTICAL_OFFSET_FROM_ROW_WITH_RNA = 142;
const UNSPLIT_NUCLEOTIDE_MONOMERS_AMOUNT = 3;
const SENSE_NATURAL_ANALOGUES = [monomers.RnaDnaNaturalAnaloguesEnum.ADENINE, monomers.RnaDnaNaturalAnaloguesEnum.CYTOSINE, monomers.RnaDnaNaturalAnaloguesEnum.GUANINE, monomers.RnaDnaNaturalAnaloguesEnum.THYMINE, monomers.RnaDnaNaturalAnaloguesEnum.URACIL];
function isUnsplitNucleotideNode(node) {
  return node instanceof MonomerSequenceNode.MonomerSequenceNode && node.monomer instanceof UnsplitNucleotide.UnsplitNucleotide;
}
const getAntisenseSizeWeight = monomers => monomers.reduce((amount, monomer) => amount + (monomer instanceof UnsplitNucleotide.UnsplitNucleotide ? UNSPLIT_NUCLEOTIDE_MONOMERS_AMOUNT : 1), 0);
const SNAKE_LAYOUT_Y_OFFSET_BETWEEN_CHAINS = layout.SnakeLayoutCellWidth * 2 + 30;
const MONOMER_START_X_POSITION = 20 + layout.SnakeLayoutCellWidth / 2;
const MONOMER_START_Y_POSITION = 20 + layout.SnakeLayoutCellWidth / 2;
class DrawingEntitiesManager {
  monomers = new Map();
  polymerBonds = new Map();
  bondsMonomersOverlaps = new Map();
  atoms = new Map();
  bonds = new Map();
  monomerToAtomBonds = new Map();
  rxnArrows = new Map();
  multitailArrows = new Map();
  rxnPluses = new Map();
  stereoFlags = new Map();
  sgroups = new Map();
  micromoleculesHiddenEntities = new struct.Struct();
  canvasMatrix;
  snakeLayoutMatrix;
  antisenseMonomerToSenseChain = new Map();
  nextArrowId = 0;
  ensureArrowId(arrow) {
    const arrowId = arrow.arrowId ?? this.nextArrowId;
    arrow.arrowId = arrowId;
    this.nextArrowId = Math.max(this.nextArrowId, arrowId + 1);
    return arrow;
  }
  resetArrowIdCounter() {
    this.nextArrowId = 0;
  }
  static normalizeInitiallySelected(initiallySelected) {
    return typeof initiallySelected === 'boolean' ? initiallySelected : undefined;
  }
  get bottomRightMonomerPosition() {
    let position = null;
    this.monomers.forEach(monomer => {
      if (!position || monomer.position.x + monomer.position.y > position.x + position.y) {
        position = monomer.position;
      }
    });
    return position ?? new vec2.Vec2(0, 0, 0);
  }
  get bottomLeftMonomerPosition() {
    const bbox = structureBbox.getStructureBbox(this.monomersArray);
    return new vec2.Vec2(bbox.left, bbox.bottom);
  }
  get selectedEntitiesArr() {
    const selectedEntities = [];
    this.allEntities.forEach(([, drawingEntity]) => {
      if (drawingEntity.selected) {
        selectedEntities.push(drawingEntity);
      }
    });
    return selectedEntities;
  }
  get selectedEntities() {
    return this.allEntities.filter(([, drawingEntity]) => drawingEntity.selected);
  }
  get selectedMonomers() {
    return this.monomersArray.filter(monomer => monomer.selected);
  }
  get selectedMicromoleculeEntities() {
    return this.selectedEntitiesArr.filter(entity => !(entity instanceof BaseMonomer.BaseMonomer || entity instanceof PolymerBond.PolymerBond || entity instanceof HydrogenBond.HydrogenBond));
  }
  get externalConnectionsToSelection() {
    const connectedMonomers = [];
    this.selectedMonomers.forEach(monomer => {
      monomer.bonds.forEach(bond => {
        if (!(bond instanceof PolymerBond.PolymerBond || bond instanceof HydrogenBond.HydrogenBond) || !bond.secondMonomer) {
          return;
        }
        if (bond.firstMonomer === monomer && !bond.secondMonomer.selected) {
          connectedMonomers.push({
            monomerFromSelection: monomer,
            monomerConnectedToSelection: bond.secondMonomer,
            bond
          });
        } else if (bond.secondMonomer === monomer && !bond.firstMonomer.selected) {
          connectedMonomers.push({
            monomerFromSelection: monomer,
            monomerConnectedToSelection: bond.firstMonomer,
            bond
          });
        }
      });
    });
    return connectedMonomers;
  }
  get allEntities() {
    return [...this.monomers, ...this.polymerBonds, ...this.monomerToAtomBonds, ...this.atoms, ...this.bonds, ...this.rxnArrows, ...this.multitailArrows, ...this.rxnPluses, ...this.stereoFlags];
  }
  get allEntitiesArray() {
    return this.allEntities.map(([, drawingEntity]) => drawingEntity);
  }
  get hasDrawingEntities() {
    return this.allEntities.length !== 0;
  }
  get hasMonomers() {
    const monomers = [...this.monomers.values()].filter(monomer => !monomer.monomerItem.props.isMicromoleculeFragment || monomers$1.isMonomerSgroupWithAttachmentPoints(monomer));
    return monomers.length !== 0;
  }
  get allBondsToMonomers() {
    return [...this.polymerBonds, ...this.monomerToAtomBonds];
  }
  deleteSelectedEntities() {
    const mergedCommand = new Command.Command();
    this.selectedEntities.forEach(([, drawingEntity]) => {
      const command = this.deleteDrawingEntity(drawingEntity);
      mergedCommand.merge(command);
    });
    return mergedCommand;
  }
  deleteAllEntities() {
    const mergedCommand = new Command.Command();
    this.allEntities.forEach(([, drawingEntity]) => {
      const command = this.deleteDrawingEntity(drawingEntity, false);
      mergedCommand.merge(command);
    });
    this.sgroups.forEach(sgroup => {
      mergedCommand.merge(this.deleteSGroup(sgroup));
    });
    this.clearMicromoleculesHiddenEntities();
    this.resetArrowIdCounter();
    return mergedCommand;
  }
  addMonomerChangeModel(monomerItem, position, _monomer) {
    if (_monomer) {
      this.monomers.set(_monomer.id, _monomer);
      return _monomer;
    }
    const newMonomer = this.createMonomer(monomerItem, position);
    newMonomer.moveAbsolute(position);
    this.monomers.set(newMonomer.id, newMonomer);
    return newMonomer;
  }
  createMonomer(monomerItem, position, generateId = true) {
    if (monomers$2.isAmbiguousMonomerLibraryItem(monomerItem)) {
      return new AmbiguousMonomer.AmbiguousMonomer(monomerItem, position, generateId);
    } else {
      const [Monomer] = monomerEntityFactory.monomerEntityFactory(monomerItem);
      return new Monomer(monomerItem, position, {
        generateId
      });
    }
  }
  updateMonomerItem(monomer, monomerItemNew) {
    const initialMonomer = this.monomers.get(monomer.id);
    if (!initialMonomer) return monomer;
    initialMonomer.monomerItem = Object.isFrozen(monomerItemNew) ? {
      ...monomerItemNew
    } : monomerItemNew;
    initialMonomer.recalculateAttachmentPoints();
    this.monomers.set(monomer.id, initialMonomer);
    return initialMonomer;
  }
  addMonomer(monomerItem, position, _monomer) {
    const command = new Command.Command();
    let addMonomerChangeModelCallback = this.addMonomerChangeModel.bind(this, monomerItem, position);
    if (_monomer) {
      addMonomerChangeModelCallback = addMonomerChangeModelCallback.bind(this, _monomer);
    }
    const operation = new MonomerAddOperation.MonomerAddOperation(addMonomerChangeModelCallback, this.deleteMonomerChangeModel.bind(this));
    command.addOperation(operation);
    return command;
  }
  deleteDrawingEntity(drawingEntity, needToDeleteConnectedEntities = true, force = false) {
    if (drawingEntity instanceof BaseMonomer.BaseMonomer) {
      return this.deleteMonomer(drawingEntity, needToDeleteConnectedEntities, force);
    } else if (drawingEntity instanceof PolymerBond.PolymerBond || drawingEntity instanceof HydrogenBond.HydrogenBond) {
      return this.deletePolymerBond(drawingEntity);
    } else if (drawingEntity instanceof MonomerToAtomBond.MonomerToAtomBond) {
      return this.deleteMonomerToAtomBond(drawingEntity);
    } else if (drawingEntity instanceof CoreBond.Bond) {
      return this.deleteBond(drawingEntity);
    } else if (drawingEntity instanceof CoreAtom.Atom) {
      return this.deleteAtom(drawingEntity, needToDeleteConnectedEntities);
    } else if (drawingEntity instanceof CoreRxnArrow.RxnArrow) {
      return this.deleteRxnArrow(drawingEntity);
    } else if (drawingEntity instanceof CoreMultitailArrow.MultitailArrow) {
      return this.deleteMultitailArrow(drawingEntity);
    } else if (drawingEntity instanceof CoreRxnPlus.RxnPlus) {
      return this.deleteRxnPlus(drawingEntity);
    } else if (drawingEntity instanceof CoreStereoFlag.CoreStereoFlag) {
      return this.deleteStereoFlag(drawingEntity);
    } else {
      return new Command.Command();
    }
  }
  selectDrawingEntity(drawingEntity) {
    const command = this.unselectAllDrawingEntities();
    drawingEntity.turnOnSelection();
    command.merge(this.createDrawingEntitySelectionCommand(drawingEntity));
    command.merge(this.syncStereoFlagsSelectionWithMonomers());
    return command;
  }
  selectDrawingEntitiesModelChange(drawingEntity) {
    drawingEntity.turnOnSelection();
  }
  selectDrawingEntities(drawingEntities) {
    const command = this.unselectAllDrawingEntities();
    drawingEntities.forEach(drawingEntity => {
      drawingEntity.turnOnSelection();
      const operation = new index.DrawingEntitySelectOperation(drawingEntity, this.selectDrawingEntitiesModelChange.bind(this, drawingEntity));
      command.addOperation(operation);
    });
    command.merge(this.syncStereoFlagsSelectionWithMonomers());
    return command;
  }
  createDrawingEntitySelectionCommand(drawingEntity) {
    const command = new Command.Command();
    const selectionCommand = new index.DrawingEntitySelectOperation(drawingEntity);
    command.addOperation(selectionCommand);
    return command;
  }
  unselectAllDrawingEntities() {
    const command = new Command.Command();
    this.allEntities.forEach(([, drawingEntity]) => {
      if (drawingEntity.selected) {
        command.merge(this.unselectDrawingEntity(drawingEntity));
      }
    });
    const editor = editorSingleton.provideEditorInstance();
    editor.events.selectEntities.dispatch(this.selectedEntities.map(entity => entity[1]));
    return command;
  }
  unselectDrawingEntity(drawingEntity) {
    const command = new Command.Command();
    drawingEntity.turnOffSelection();
    command.addOperation(new index.DrawingEntitySelectOperation(drawingEntity));
    return command;
  }
  selectAllDrawingEntities() {
    const command = new Command.Command();
    this.allEntities.forEach(([, drawingEntity]) => {
      if (!drawingEntity.selected) {
        drawingEntity.turnOnSelection();
        const operation = new index.DrawingEntitySelectOperation(drawingEntity);
        command.addOperation(operation);
      }
    });
    command.merge(this.syncStereoFlagsSelectionWithMonomers());
    const editor = editorSingleton.provideEditorInstance();
    editor.events.selectEntities.dispatch(this.selectedEntities.map(entity => entity[1]));
    return command;
  }
  addDrawingEntitiesToSelection(drawingEntities) {
    const command = new Command.Command();
    drawingEntities.forEach(drawingEntity => {
      if (drawingEntity.selected) {
        drawingEntity.turnOffSelection();
      } else {
        drawingEntity.turnOnSelection();
      }
      command.addOperation(new index.DrawingEntitySelectOperation(drawingEntity));
    });
    command.merge(this.syncStereoFlagsSelectionWithMonomers());
    return command;
  }
  moveDrawingEntityModelChange(drawingEntity, offset) {
    if (drawingEntity instanceof PolymerBond.PolymerBond || drawingEntity instanceof HydrogenBond.HydrogenBond) {
      drawingEntity.moveToLinkedEntities();
      drawingEntity.isOverlappedByMonomer = this.checkBondForOverlapsByMonomers(drawingEntity);
    } else if (drawingEntity instanceof CoreBond.Bond) {
      drawingEntity.moveToLinkedAtoms();
    } else if (drawingEntity instanceof MonomerToAtomBond.MonomerToAtomBond) {
      drawingEntity.moveToLinkedEntities();
    } else {
      assert.assert(offset);
      drawingEntity.moveRelative(offset);
      if (drawingEntity instanceof BaseMonomer.BaseMonomer && monomers$1.isMonomerSgroupWithAttachmentPoints(drawingEntity)) {
        this.moveChemAtomsPoint(drawingEntity, offset);
      }
    }
    return drawingEntity;
  }
  moveChemAtomsPoint(drawingEntity, offset) {
    if (drawingEntity.monomerItem.props.isMicromoleculeFragment && offset) {
      drawingEntity.monomerItem.struct.atoms.forEach(atom => {
        atom.pp.add_(offset);
      });
      drawingEntity.monomerItem.struct.sgroups.forEach(sgroup => {
        sgroup.pp?.add_(offset);
      });
    }
  }
  moveSelectedDrawingEntities(partOfMovementOffset, fullMovementOffset) {
    const command = new Command.Command();
    [...this.atoms.values(), ...this.monomers.values(), ...this.rxnArrows.values(), ...this.multitailArrows.values(), ...this.rxnPluses.values(), ...this.stereoFlags.values()].forEach(drawingEntity => {
      if (drawingEntity instanceof BaseMonomer.BaseMonomer && drawingEntity.monomerItem.props.isMicromoleculeFragment && !monomers$1.isMonomerSgroupWithAttachmentPoints(drawingEntity)) {
        return;
      }
      if (drawingEntity.selected) {
        command.merge(this.createDrawingEntityMovingCommand(drawingEntity, partOfMovementOffset, fullMovementOffset));
      }
    });
    this.polymerBonds.forEach(drawingEntity => {
      if (drawingEntity.selected || drawingEntity.firstMonomer.selected || drawingEntity.secondMonomer?.selected) {
        command.merge(this.createDrawingEntityMovingCommand(drawingEntity, partOfMovementOffset, fullMovementOffset));
      }
    });
    this.monomerToAtomBonds.forEach(drawingEntity => {
      if (drawingEntity.selected || drawingEntity.monomer.selected || drawingEntity.atom.selected) {
        command.merge(this.createDrawingEntityMovingCommand(drawingEntity, partOfMovementOffset, fullMovementOffset));
      }
    });
    this.bonds.forEach(drawingEntity => {
      if (drawingEntity.selected || drawingEntity.firstAtom.selected || drawingEntity.secondAtom.selected) {
        command.merge(this.createDrawingEntityMovingCommand(drawingEntity, partOfMovementOffset, fullMovementOffset));
      }
    });
    return command;
  }
  rotateSelectedDrawingEntities(center, angleInDegrees, isPartialRotation = true) {
    const command = new Command.Command();
    [...this.atoms.values(), ...this.monomers.values(), ...this.rxnArrows.values(), ...this.multitailArrows.values(), ...this.rxnPluses.values()].forEach(drawingEntity => {
      if (drawingEntity instanceof BaseMonomer.BaseMonomer && drawingEntity.monomerItem.props.isMicromoleculeFragment && !monomers$1.isMonomerSgroupWithAttachmentPoints(drawingEntity)) {
        return;
      }
      if (drawingEntity.selected) {
        const newPosition = drawingEntity.position.rotateAroundOrigin(angleInDegrees, center);
        const positionDelta = newPosition.sub(drawingEntity.position);
        if (isPartialRotation) {
          command.merge(this.createDrawingEntityMovingCommand(drawingEntity, positionDelta));
        } else {
          command.merge(this.createDrawingEntityMovingCommand(drawingEntity, positionDelta, positionDelta));
        }
      }
    });
    this.polymerBonds.forEach(drawingEntity => {
      if (drawingEntity.selected || drawingEntity.firstMonomer.selected || drawingEntity.secondMonomer?.selected) {
        command.addOperation(this.movePolymerBond(drawingEntity));
      }
    });
    this.monomerToAtomBonds.forEach(drawingEntity => {
      if (drawingEntity.selected || drawingEntity.monomer.selected || drawingEntity.atom.selected) {
        command.merge(this.createDrawingEntityMovingCommand(drawingEntity, new vec2.Vec2(0, 0), new vec2.Vec2(0, 0)));
      }
    });
    this.bonds.forEach(drawingEntity => {
      if (drawingEntity.selected || drawingEntity.firstAtom.selected || drawingEntity.secondAtom.selected) {
        command.merge(this.createDrawingEntityMovingCommand(drawingEntity, new vec2.Vec2(0, 0), new vec2.Vec2(0, 0)));
      }
    });
    return command;
  }
  flipSelectedDrawingEntities(flipDirection) {
    const command = new Command.Command();
    const center = this.getSelectedEntitiesCenter();
    const zeroOffset = new vec2.Vec2(0, 0);
    if (!center) {
      return command;
    }
    [...this.atoms.values(), ...this.monomers.values(), ...this.rxnArrows.values(), ...this.multitailArrows.values(), ...this.rxnPluses.values()].forEach(drawingEntity => {
      if (drawingEntity instanceof BaseMonomer.BaseMonomer && drawingEntity.monomerItem.props.isMicromoleculeFragment && !monomers$1.isMonomerSgroupWithAttachmentPoints(drawingEntity)) {
        return;
      }
      if (drawingEntity.selected) {
        let newPosition;
        if (flipDirection === 'horizontal') {
          newPosition = new vec2.Vec2(center.x - (drawingEntity.position.x - center.x), drawingEntity.position.y);
        } else {
          newPosition = new vec2.Vec2(drawingEntity.position.x, center.y - (drawingEntity.position.y - center.y));
        }
        const positionDelta = newPosition.sub(drawingEntity.position);
        command.merge(this.createDrawingEntityMovingCommand(drawingEntity, positionDelta, positionDelta));
      }
    });
    this.polymerBonds.forEach(drawingEntity => {
      if (drawingEntity.selected || drawingEntity.firstMonomer.selected || drawingEntity.secondMonomer?.selected) {
        command.merge(this.createDrawingEntityMovingCommand(drawingEntity, zeroOffset, zeroOffset));
      }
    });
    this.monomerToAtomBonds.forEach(drawingEntity => {
      if (drawingEntity.selected || drawingEntity.monomer.selected || drawingEntity.atom.selected) {
        command.merge(this.createDrawingEntityMovingCommand(drawingEntity, zeroOffset, zeroOffset));
      }
    });
    this.bonds.forEach(drawingEntity => {
      if (drawingEntity.selected || drawingEntity.firstAtom.selected || drawingEntity.secondAtom.selected) {
        command.merge(this.createDrawingEntityMovingCommand(drawingEntity, zeroOffset, zeroOffset));
      }
    });
    return command;
  }
  getSelectedEntitiesBoundingBox() {
    const selectedEntities = this.selectedEntitiesArr;
    if (selectedEntities.length === 0) {
      return null;
    }
    return structureBbox.getStructureBbox(selectedEntities);
  }
  getSelectedEntitiesCenter() {
    const bbox = this.getSelectedEntitiesBoundingBox();
    if (!bbox) {
      return null;
    }
    return new vec2.Vec2(bbox.left + bbox.width / 2, bbox.top + bbox.height / 2);
  }
  createDrawingEntityMovingCommand(drawingEntity, partOfMovementOffset, fullMovementOffset) {
    const command = new Command.Command();
    const movingCommand = new index.DrawingEntityMoveOperation(this.moveDrawingEntityModelChange.bind(this, drawingEntity, partOfMovementOffset), this.moveDrawingEntityModelChange.bind(this, drawingEntity, fullMovementOffset ? fullMovementOffset.negated() : partOfMovementOffset.negated()), this.moveDrawingEntityModelChange.bind(this, drawingEntity, fullMovementOffset || partOfMovementOffset), drawingEntity);
    command.addOperation(movingCommand);
    return command;
  }
  createDrawingEntityRedrawCommand(drawingEntityRedrawModelChange, invertDrawingEntityRedrawModelChange) {
    const command = new Command.Command();
    const redrawCommand = new index.DrawingEntityRedrawOperation(drawingEntityRedrawModelChange, invertDrawingEntityRedrawModelChange);
    command.addOperation(redrawCommand);
    return command;
  }
  deleteMonomerChangeModel(monomer) {
    this.monomers.delete(monomer.id);
  }
  deleteMonomer(monomer, needToDeleteConnectedBonds = true, force = false) {
    const command = new Command.Command();
    if (monomer instanceof EmptyMonomer.EmptyMonomer) {
      return command;
    }
    const operation = new MonomerDeleteOperation.MonomerDeleteOperation(monomer, this.addMonomerChangeModel.bind(this, monomer.monomerItem, monomer.position), this.deleteMonomerChangeModel.bind(this));
    command.addOperation(operation);
    if (needToDeleteConnectedBonds && monomer.hasBonds) {
      monomer.forEachBond(bond => {
        if (bond.selected && !force) return;
        if (bond instanceof PolymerBond.PolymerBond || bond instanceof HydrogenBond.HydrogenBond) {
          bond.turnOnSelection();
          command.merge(this.deletePolymerBond(bond));
        } else {
          command.merge(this.deleteMonomerToAtomBond(bond));
        }
      });
    }
    return command;
  }
  modifyMonomerItem(monomer, monomerItemNew) {
    const command = new Command.Command();
    const operation = new MonomerItemModifyOperation.MonomerItemModifyOperation(monomer, this.updateMonomerItem.bind(this, monomer, monomerItemNew), this.updateMonomerItem.bind(this, monomer, monomer.monomerItem));
    command.addOperation(operation);
    return command;
  }
  selectIfLocatedInRectangle(rectangleTopLeftPoint, rectangleBottomRightPoint, previousSelectedEntities, shiftKey = false) {
    const command = new Command.Command();
    this.allEntities.forEach(([, drawingEntity]) => {
      if (drawingEntity instanceof Chem.Chem && drawingEntity.monomerItem.props.isMicromoleculeFragment && !monomers$1.isMonomerSgroupWithAttachmentPoints(drawingEntity)) {
        return;
      }
      const isPreviousSelected = previousSelectedEntities.find(([, entity]) => entity === drawingEntity);
      let isValueChanged;
      const editor = editorSingleton.provideEditorInstance();
      if (editor.mode.modeName === 'sequence-layout-mode' && drawingEntity instanceof PolymerBond.PolymerBond) {
        isValueChanged = this.checkBondSelectionForSequenceMode(drawingEntity);
      } else {
        isValueChanged = drawingEntity.selectIfLocatedInRectangle(rectangleTopLeftPoint, rectangleBottomRightPoint, !!isPreviousSelected, shiftKey);
      }
      if (isValueChanged) {
        const selectionCommand = this.createDrawingEntitySelectionCommand(drawingEntity);
        command.merge(selectionCommand);
      }
    });
    command.merge(this.syncStereoFlagsSelectionWithMonomers());
    return command;
  }
  selectIfLocatedInPolygon(polygonPoints, previousSelectedEntities, shiftKey = false) {
    const command = new Command.Command();
    this.allEntities.forEach(([, drawingEntity]) => {
      if (drawingEntity instanceof Chem.Chem && drawingEntity.monomerItem.props.isMicromoleculeFragment && !monomers$1.isMonomerSgroupWithAttachmentPoints(drawingEntity)) {
        return;
      }
      const isPreviousSelected = previousSelectedEntities.find(([, entity]) => entity === drawingEntity);
      let isValueChanged;
      const editor = editorSingleton.provideEditorInstance();
      if (editor.mode.modeName === 'sequence-layout-mode' && drawingEntity instanceof PolymerBond.PolymerBond) {
        isValueChanged = this.checkBondSelectionForSequenceMode(drawingEntity);
      } else {
        isValueChanged = drawingEntity.selectIfLocatedInPolygon(polygonPoints, !!isPreviousSelected, shiftKey);
      }
      if (isValueChanged) {
        const selectionCommand = this.createDrawingEntitySelectionCommand(drawingEntity);
        command.merge(selectionCommand);
      }
    });
    command.merge(this.syncStereoFlagsSelectionWithMonomers());
    return command;
  }
  syncStereoFlagsSelectionWithMonomers() {
    const command = new Command.Command();
    this.stereoFlags.forEach(stereoFlag => {
      const relatedMonomer = stereoFlag.relatedMonomer;
      const monomerAtoms = [...this.atoms.values()].filter(atom => atom.monomer === relatedMonomer);
      const allMonomerAtomsSelected = monomerAtoms.length > 0 && monomerAtoms.every(atom => atom.selected);
      const shouldBeSelected = relatedMonomer.selected || allMonomerAtomsSelected;
      if (stereoFlag.selected !== shouldBeSelected) {
        if (shouldBeSelected) {
          stereoFlag.turnOnSelection();
        } else {
          stereoFlag.turnOffSelection();
        }
        command.merge(this.createDrawingEntitySelectionCommand(stereoFlag));
      }
    });
    return command;
  }
  checkBondSelectionForSequenceMode(bond) {
    const prevSelectedValue = bond.selected;
    if (bond.firstMonomer.selected && bond.secondMonomer?.selected) {
      bond.turnOnSelection();
    } else {
      bond.turnOffSelection();
    }
    return prevSelectedValue !== bond.selected;
  }
  startPolymerBondCreationChangeModel(firstMonomer, startPosition, endPosition, bondType = types.MACROMOLECULES_BOND_TYPES.SINGLE, _polymerBond) {
    if (_polymerBond) {
      this.polymerBonds.set(_polymerBond.id, _polymerBond);
      return _polymerBond;
    }
    const polymerBond = bondType === types.MACROMOLECULES_BOND_TYPES.HYDROGEN ? new HydrogenBond.HydrogenBond(firstMonomer) : new PolymerBond.PolymerBond(firstMonomer);
    this.polymerBonds.set(polymerBond.id, polymerBond);
    if (firstMonomer.chosenFirstAttachmentPointForBond) {
      const startBondAttachmentPoint = firstMonomer.startBondAttachmentPoint;
      firstMonomer.setBond(startBondAttachmentPoint, polymerBond);
      firstMonomer.setPotentialBond(startBondAttachmentPoint, polymerBond);
    }
    polymerBond.moveBondStartAbsolute(startPosition.x, startPosition.y);
    polymerBond.moveBondEndAbsolute(endPosition.x, endPosition.y);
    return polymerBond;
  }
  startPolymerBondCreation(firstMonomer, startPosition, endPosition, bondType) {
    const command = new Command.Command();
    const operation = new index$1.PolymerBondAddOperation(this.startPolymerBondCreationChangeModel.bind(this, firstMonomer, startPosition, endPosition, bondType), this.deletePolymerBondChangeModel.bind(this));
    command.addOperation(operation);
    return {
      command,
      polymerBond: operation.polymerBond
    };
  }
  deletePolymerBondChangeModel(polymerBond) {
    if (this.polymerBonds.get(polymerBond.id) !== polymerBond) {
      return;
    }
    this.polymerBonds.delete(polymerBond.id);
    const firstMonomerAttachmentPoint = polymerBond.firstMonomer.getAttachmentPointByBond(polymerBond);
    const secondMonomerAttachmentPoint = polymerBond.secondMonomer?.getAttachmentPointByBond(polymerBond);
    polymerBond.firstMonomer.removePotentialBonds();
    polymerBond.secondMonomer?.removePotentialBonds();
    polymerBond.firstMonomer.turnOffSelection();
    polymerBond.secondMonomer?.turnOffSelection();
    if (firstMonomerAttachmentPoint || polymerBond instanceof HydrogenBond.HydrogenBond) {
      polymerBond.firstMonomer.unsetBond(firstMonomerAttachmentPoint, polymerBond);
    }
    if (secondMonomerAttachmentPoint || polymerBond instanceof HydrogenBond.HydrogenBond) {
      polymerBond.secondMonomer?.unsetBond(secondMonomerAttachmentPoint, polymerBond);
    }
  }
  deletePolymerBond(polymerBond) {
    const command = new Command.Command();
    const firstAttachmentPoint = polymerBond.firstMonomer.getAttachmentPointByBond(polymerBond);
    const secondAttachmentPoint = polymerBond.secondMonomer?.getAttachmentPointByBond(polymerBond);
    const operation = new index$1.PolymerBondDeleteOperation(polymerBond, this.deletePolymerBondChangeModel.bind(this, polymerBond), _polymerBond => this.finishPolymerBondCreationModelChange(polymerBond.firstMonomer, polymerBond.secondMonomer, firstAttachmentPoint, secondAttachmentPoint, types.MACROMOLECULES_BOND_TYPES.SINGLE, _polymerBond));
    command.addOperation(operation);
    return command;
  }
  cancelPolymerBondCreation(polymerBond, secondMonomer) {
    this.polymerBonds.delete(polymerBond.id);
    const command = new Command.Command();
    polymerBond.firstMonomer.removeBond(polymerBond);
    polymerBond.firstMonomer.removePotentialBonds(true);
    polymerBond.firstMonomer.turnOffSelection();
    polymerBond.firstMonomer.turnOffHover();
    polymerBond.firstMonomer.turnOffAttachmentPointsVisibility();
    secondMonomer?.turnOffSelection();
    secondMonomer?.turnOffHover();
    secondMonomer?.turnOffAttachmentPointsVisibility();
    const operation = new index$1.PolymerBondCancelCreationOperation(polymerBond, secondMonomer);
    command.addOperation(operation);
    return command;
  }
  movePolymerBond(polymerBond, position) {
    const command = new Command.Command();
    if (position) {
      polymerBond.moveBondEndAbsolute(position.x, position.y);
    } else {
      polymerBond.moveToLinkedEntities();
    }
    const operation = new index$1.PolymerBondMoveOperation(polymerBond);
    command.addOperation(operation);
    return command;
  }
  finishPolymerBondCreationModelChange(firstMonomer, secondMonomer, firstMonomerAttachmentPoint, secondMonomerAttachmentPoint, bondType, _polymerBond) {
    if (_polymerBond) {
      this.polymerBonds.set(_polymerBond.id, _polymerBond);
      firstMonomer.setBond(firstMonomerAttachmentPoint, _polymerBond);
      secondMonomer.setBond(secondMonomerAttachmentPoint, _polymerBond);
      return _polymerBond;
    }
    const isHydrogenBond = bondType === types.MACROMOLECULES_BOND_TYPES.HYDROGEN;
    const polymerBond = isHydrogenBond ? new HydrogenBond.HydrogenBond(firstMonomer) : new PolymerBond.PolymerBond(firstMonomer);
    this.polymerBonds.set(polymerBond.id, polymerBond);
    polymerBond.setSecondMonomer(secondMonomer);
    polymerBond.firstMonomer.setBond(firstMonomerAttachmentPoint, polymerBond);
    assert.assert(polymerBond.secondMonomer);
    polymerBond.secondMonomer.setBond(secondMonomerAttachmentPoint, polymerBond);
    polymerBond.firstMonomer.removePotentialBonds(true);
    polymerBond.secondMonomer.removePotentialBonds(true);
    polymerBond.firstMonomer.setChosenFirstAttachmentPoint(null);
    polymerBond.secondMonomer?.setChosenSecondAttachmentPoint(null);
    polymerBond.moveToLinkedEntities();
    polymerBond.firstMonomer.turnOffSelection();
    polymerBond.firstMonomer.turnOffHover();
    polymerBond.firstMonomer.turnOffAttachmentPointsVisibility();
    polymerBond.secondMonomer.turnOffSelection();
    polymerBond.secondMonomer.turnOffHover();
    polymerBond.secondMonomer.turnOffAttachmentPointsVisibility();
    polymerBond.turnOffHover();
    return polymerBond;
  }
  finishPolymerBondCreation(polymerBond, secondMonomer, firstMonomerAttachmentPoint, secondMonomerAttachmentPoint, bondType = types.MACROMOLECULES_BOND_TYPES.SINGLE) {
    const command = new Command.Command();
    const editor = editorSingleton.provideEditorInstance();
    const firstMonomer = polymerBond.firstMonomer;
    this.polymerBonds.delete(polymerBond.id);
    const operation = new index$1.PolymerBondFinishCreationOperation(polymerBond => this.finishPolymerBondCreationModelChange(firstMonomer, secondMonomer, firstMonomerAttachmentPoint, secondMonomerAttachmentPoint, bondType, polymerBond), this.deletePolymerBondChangeModel.bind(this));
    command.addOperation(operation);
    if (editor.mode.modeName === 'snake-layout-mode') {
      command.merge(this.recalculateCanvasMatrix());
    }
    command.merge(this.recalculateAntisenseChains());
    return command;
  }
  createPolymerBond(firstMonomer, secondMonomer, firstMonomerAttachmentPoint, secondMonomerAttachmentPoint, bondType = types.MACROMOLECULES_BOND_TYPES.SINGLE) {
    const command = new Command.Command();
    const operation = new index$1.PolymerBondFinishCreationOperation(polymerBond => this.finishPolymerBondCreationModelChange(firstMonomer, secondMonomer, firstMonomerAttachmentPoint, secondMonomerAttachmentPoint, bondType, polymerBond), this.deletePolymerBondChangeModel.bind(this));
    command.addOperation(operation);
    return command;
  }
  intendToStartBondCreation(monomer) {
    const command = new Command.Command();
    monomer.turnOnHover();
    monomer.turnOnAttachmentPointsVisibility();
    const operation = new MonomerHoverOperation.MonomerHoverOperation(monomer, true);
    command.addOperation(operation);
    return command;
  }
  intendToStartAttachmenPointBondCreation(monomer, attachmentPointName) {
    const command = new Command.Command();
    monomer.turnOnHover();
    monomer.turnOnAttachmentPointsVisibility();
    const operation = new AttachmentPointHoverOperation.AttachmentPointHoverOperation(monomer, attachmentPointName);
    command.addOperation(operation);
    return command;
  }
  intendToFinishBondCreation(monomer, bond, shouldCalculateBonds) {
    const command = new Command.Command();
    monomer.turnOnHover();
    monomer.turnOnAttachmentPointsVisibility();
    if (shouldCalculateBonds) {
      bond.firstMonomer.removePotentialBonds();
      monomer.removePotentialBonds();
      const firstMonomerValidSourcePoint = bond.firstMonomer.getValidSourcePoint(monomer);
      const secondMonomerValidTargetPoint = monomer.getValidTargetPoint(bond.firstMonomer);
      bond.firstMonomer.setPotentialBond(firstMonomerValidSourcePoint, bond);
      monomer.setPotentialBond(secondMonomerValidTargetPoint, bond);
    }
    const connectFirstMonomerOperation = new MonomerHoverOperation.MonomerHoverOperation(bond.firstMonomer, true);
    const connectSecondMonomerOperation = new MonomerHoverOperation.MonomerHoverOperation(monomer, true);
    command.addOperation(connectFirstMonomerOperation);
    command.addOperation(connectSecondMonomerOperation);
    return command;
  }
  intendToFinishAttachmenPointBondCreation(monomer, bond, attachmentPointName, shouldCalculateBonds) {
    const command = new Command.Command();
    monomer.turnOnHover();
    monomer.turnOnAttachmentPointsVisibility();
    if (monomer.isAttachmentPointUsed(attachmentPointName)) {
      const operation = new MonomerHoverOperation.MonomerHoverOperation(monomer, true);
      command.addOperation(operation);
      return command;
    }
    if (attachmentPointName) {
      monomer.setPotentialSecondAttachmentPoint(attachmentPointName);
      monomer.setPotentialBond(attachmentPointName, bond);
    }
    if (shouldCalculateBonds) {
      bond.firstMonomer.removePotentialBonds();
      monomer.removePotentialBonds();
      const firstMonomerValidSourcePoint = bond.firstMonomer.getValidSourcePoint(monomer);
      const secondMonomerValidTargetPoint = monomer.getValidTargetPoint(bond.firstMonomer);
      bond.firstMonomer.setPotentialBond(firstMonomerValidSourcePoint, bond);
      monomer.setPotentialBond(secondMonomerValidTargetPoint, bond);
    }
    const connectFirstMonomerOperation = new MonomerHoverOperation.MonomerHoverOperation(bond.firstMonomer, true);
    const connectSecondMonomerOperation = new AttachmentPointHoverOperation.AttachmentPointHoverOperation(monomer, attachmentPointName);
    command.addOperation(connectFirstMonomerOperation);
    command.addOperation(connectSecondMonomerOperation);
    return command;
  }
  cancelIntentionToFinishBondCreation(monomer, polymerBond) {
    const command = new Command.Command();
    monomer.turnOffHover();
    monomer.turnOffAttachmentPointsVisibility();
    monomer.setPotentialSecondAttachmentPoint(null);
    monomer.removePotentialBonds();
    const operation = new MonomerHoverOperation.MonomerHoverOperation(monomer, true);
    command.addOperation(operation);
    if (polymerBond && !polymerBond.firstMonomer.chosenFirstAttachmentPointForBond) {
      polymerBond.firstMonomer.removePotentialBonds();
      const operation = new MonomerHoverOperation.MonomerHoverOperation(polymerBond.firstMonomer, true);
      command.addOperation(operation);
    }
    return command;
  }
  intendToSelectDrawingEntity(drawingEntity) {
    const command = new Command.Command();
    drawingEntity.turnOnHover();
    const operation = new index.DrawingEntityHoverOperation(drawingEntity);
    command.addOperation(operation);
    return command;
  }
  intendToSelectAllConnectedDrawingEntities(startEntity) {
    const command = new Command.Command();
    this.visitAllConnectedEntities(startEntity, drawingEntity => {
      drawingEntity.turnOnHover();
      const operation = new index.DrawingEntityHoverOperation(drawingEntity);
      command.addOperation(operation);
    });
    return command;
  }
  cancelIntentionToSelectDrawingEntity(drawingEntity) {
    const command = new Command.Command();
    drawingEntity.turnOffHover();
    const operation = new index.DrawingEntityHoverOperation(drawingEntity);
    command.addOperation(operation);
    return command;
  }
  cancelIntentionToSelectAllConnectedDrawingEntities(startEntity) {
    const command = new Command.Command();
    this.visitAllConnectedEntities(startEntity, drawingEntity => {
      drawingEntity.turnOffHover();
      const operation = new index.DrawingEntityHoverOperation(drawingEntity);
      command.addOperation(operation);
    });
    return command;
  }
  showPolymerBondInformation(polymerBond) {
    const command = new Command.Command();
    polymerBond.turnOnHover();
    polymerBond.firstMonomer.turnOnHover();
    assert.assert(polymerBond.secondMonomer);
    polymerBond.secondMonomer.turnOnHover();
    if (!(polymerBond instanceof HydrogenBond.HydrogenBond)) {
      polymerBond.firstMonomer.turnOnAttachmentPointsVisibility();
      polymerBond.secondMonomer.turnOnAttachmentPointsVisibility();
    }
    const operation = new index$1.PolymerBondShowInfoOperation(polymerBond);
    command.addOperation(operation);
    return command;
  }
  hidePolymerBondInformation(polymerBond) {
    const command = new Command.Command();
    polymerBond.turnOffHover();
    polymerBond.firstMonomer.turnOffHover();
    polymerBond.firstMonomer.turnOffAttachmentPointsVisibility();
    assert.assert(polymerBond.secondMonomer);
    polymerBond.secondMonomer.turnOffHover();
    polymerBond.secondMonomer.turnOffAttachmentPointsVisibility();
    const operation = new index$1.PolymerBondShowInfoOperation(polymerBond);
    command.addOperation(operation);
    return command;
  }
  hideAllMonomersHoverAndAttachmentPoints() {
    const command = new Command.Command();
    this.monomers.forEach(monomer => {
      monomer.turnOffHover();
      monomer.turnOffAttachmentPointsVisibility();
      const operation = new MonomerHoverOperation.MonomerHoverOperation(monomer, true);
      command.addOperation(operation);
    });
    return command;
  }
  addRnaPresetFromNode = (node, connections) => {
    const command = new Command.Command();
    const sugarMonomer = node.monomers.find(monomer => monomer instanceof Sugar.Sugar);
    const phosphateMonomer = node.monomers.find(monomer => monomer instanceof Phosphate.Phosphate);
    const rnaBaseMonomer = node.monomers.find(monomer => monomers$2.isRnaBaseOrAmbiguousRnaBase(monomer));
    const monomers = [rnaBaseMonomer, sugarMonomer, phosphateMonomer].filter(monomer => monomer !== undefined);
    monomers.forEach((monomer, monomerIndex) => {
      const monomerAddOperation = monomer instanceof AmbiguousMonomer.AmbiguousMonomer ? new MonomerAddOperation.MonomerAddOperation(this.addAmbiguousMonomerChangeModel.bind(this, monomer.variantMonomerItem, monomer.position, monomer), this.deleteMonomerChangeModel.bind(this)) : new MonomerAddOperation.MonomerAddOperation(this.addMonomerChangeModel.bind(this, monomer.monomerItem, monomer.position, monomer), this.deleteMonomerChangeModel.bind(this));
      command.addOperation(monomerAddOperation);
      if (monomerIndex > 0) {
        const previousMonomer = monomers[monomerIndex - 1];
        const connectionTemplate = this.findGroupTemplateConnection(connections || [], previousMonomer.monomerItem, monomer.monomerItem);
        let attPointStart;
        let attPointEnd;
        if (connectionTemplate) {
          const isEndpoint1 = connectionTemplate.endpoint1.templateId === helpers.getMonomerTemplateRefFromMonomerItem(previousMonomer.monomerItem);
          attPointStart = isEndpoint1 ? connectionTemplate.endpoint1.attachmentPointId : connectionTemplate.endpoint2.attachmentPointId;
          attPointEnd = isEndpoint1 ? connectionTemplate.endpoint2.attachmentPointId : connectionTemplate.endpoint1.attachmentPointId;
        } else {
          attPointStart = previousMonomer.getValidSourcePoint(monomer);
          attPointEnd = monomer.getValidSourcePoint(previousMonomer);
        }
        assert.assert(attPointStart);
        assert.assert(attPointEnd);
        const operation = new index$1.PolymerBondFinishCreationOperation(polymerBond => this.finishPolymerBondCreationModelChange(previousMonomer, monomer, attPointStart, attPointEnd, types.MACROMOLECULES_BOND_TYPES.SINGLE, polymerBond), this.deletePolymerBondChangeModel.bind(this));
        command.addOperation(operation);
      }
    });
    return command;
  };
  findGroupTemplateConnection(connections, monomer1, monomer2) {
    return monomer2 && connections?.find(connection => {
      return connection.endpoint1.templateId === helpers.getMonomerTemplateRefFromMonomerItem(monomer1) && connection.endpoint2.templateId === helpers.getMonomerTemplateRefFromMonomerItem(monomer2) || connection.endpoint2.templateId === helpers.getMonomerTemplateRefFromMonomerItem(monomer1) && connection.endpoint1.templateId === helpers.getMonomerTemplateRefFromMonomerItem(monomer2);
    });
  }
  addRnaPreset({
    sugar,
    sugarPosition: _sugarPosition,
    phosphate,
    phosphatePosition: _phosphatePosition,
    rnaBase,
    rnaBasePosition: _rnaBasePosition,
    connections
  }) {
    const sugarPhosphateConnectionTemplate = this.findGroupTemplateConnection(connections || [], sugar, phosphate);
    const isFivePrimePhosphate = sugarPhosphateConnectionTemplate?.endpoint1.templateId === helpers.getMonomerTemplateRefFromMonomerItem(sugar) ? sugarPhosphateConnectionTemplate?.endpoint1.attachmentPointId === monomers$3.AttachmentPointName.R1 : sugarPhosphateConnectionTemplate?.endpoint2.attachmentPointId === monomers$3.AttachmentPointName.R1;
    const sugarPosition = isFivePrimePhosphate && _phosphatePosition ? _phosphatePosition : _sugarPosition;
    const phosphatePosition = isFivePrimePhosphate ? _sugarPosition : _phosphatePosition;
    const rnaBasePosition = isFivePrimePhosphate && sugarPosition && _rnaBasePosition ? new vec2.Vec2(sugarPosition.x, _rnaBasePosition.y) : _rnaBasePosition;
    const command = new Command.Command();
    const monomersToAdd = [];
    if (rnaBase && rnaBasePosition) {
      monomersToAdd.push([rnaBase, rnaBasePosition]);
    }
    monomersToAdd.push([sugar, sugarPosition]);
    if (phosphate && phosphatePosition) {
      monomersToAdd.push([phosphate, phosphatePosition]);
    }
    const monomers = [];
    monomersToAdd.forEach(([monomerItem, monomerPosition], monomerIndex) => {
      const monomerAddOperation = new MonomerAddOperation.MonomerAddOperation(this.addMonomerChangeModel.bind(this, monomerItem, monomerPosition), this.deleteMonomerChangeModel.bind(this));
      const monomer = monomerAddOperation.monomer;
      monomers.push(monomer);
      command.addOperation(monomerAddOperation);
      if (monomerIndex > 0) {
        const previousMonomer = monomers[monomerIndex - 1];
        const connectionTemplate = this.findGroupTemplateConnection(connections || [], previousMonomer.monomerItem, monomer.monomerItem);
        let attPointStart;
        let attPointEnd;
        if (connectionTemplate) {
          const isEndpoint1 = connectionTemplate.endpoint1.templateId === helpers.getMonomerTemplateRefFromMonomerItem(previousMonomer.monomerItem);
          attPointStart = isEndpoint1 ? connectionTemplate.endpoint1.attachmentPointId : connectionTemplate.endpoint2.attachmentPointId;
          attPointEnd = isEndpoint1 ? connectionTemplate.endpoint2.attachmentPointId : connectionTemplate.endpoint1.attachmentPointId;
        } else {
          attPointStart = previousMonomer.getValidSourcePoint(monomer);
          attPointEnd = monomer.getValidSourcePoint(previousMonomer);
        }
        assert.assert(attPointStart);
        assert.assert(attPointEnd);
        const operation = new index$1.PolymerBondFinishCreationOperation(polymerBond => this.finishPolymerBondCreationModelChange(previousMonomer, monomer, attPointStart, attPointEnd, types.MACROMOLECULES_BOND_TYPES.SINGLE, polymerBond), this.deletePolymerBondChangeModel.bind(this));
        command.addOperation(operation);
      }
    });
    return {
      command,
      monomers
    };
  }
  rearrangeChainModelChange(monomer, newPosition) {
    if (monomers$1.isMonomerSgroupWithAttachmentPoints(monomer)) {
      const offset = newPosition.sub(monomer.position);
      this.moveChemAtomsPoint(monomer, offset);
    }
    monomer.moveAbsolute(newPosition);
    return monomer;
  }
  addRnaOperations(command, oldMonomerPosition, newPosition, monomer) {
    if (!monomer || !oldMonomerPosition || !newPosition) {
      return;
    }
    const operation = new MonomerMoveOperation.MonomerMoveOperation(this.rearrangeChainModelChange.bind(this, monomer, coordinates.Coordinates.canvasToModel(newPosition)), this.rearrangeChainModelChange.bind(this, monomer, oldMonomerPosition));
    command.addOperation(operation);
  }
  recalculateCanvasMatrixModelChange(snakeLayoutMatrix, _chainsCollection) {
    if (!snakeLayoutMatrix || snakeLayoutMatrix.height === 0) {
      return;
    }
    const chainsCollection = _chainsCollection || ChainsCollection.ChainsCollection.fromMonomers(Array.from(this.monomers.values()));
    if (!_chainsCollection) {
      chainsCollection.rearrange();
    }
    this.canvasMatrix = new CanvasMatrix.CanvasMatrix(chainsCollection, {
      initialMatrix: snakeLayoutMatrix
    });
    return this.redrawBonds();
  }
  recalculateCanvasMatrix(chainsCollection, previousSnakeLayoutMatrix) {
    const command = new Command.Command();
    command.addOperation(new snake.RecalculateCanvasMatrixOperation(this.recalculateCanvasMatrixModelChange.bind(this, this.snakeLayoutMatrix, chainsCollection), this.recalculateCanvasMatrixModelChange.bind(this, previousSnakeLayoutMatrix, chainsCollection)));
    return command;
  }
  calculateSnakeLayoutMatrix(chainsCollection) {
    const snakeLayoutMatrix = new Matrix.Matrix();
    const monomersGroupedByY = new Map();
    const monomerToNode = chainsCollection.monomerToNode;
    this.monomers.forEach(monomer => {
      const x = Number(monomer.position.x.toFixed());
      const y = Number(monomer.position.y.toFixed());
      if (!monomersGroupedByY.has(y)) {
        monomersGroupedByY.set(y, new Map());
      }
      const monomersGroupedByX = monomersGroupedByY.get(y);
      monomersGroupedByX?.set(x, monomer);
    });
    const sortedGroupedMonomers = [...monomersGroupedByY.entries()].map(([y, groupedByX]) => {
      const groupedByYArray = [y, [...groupedByX.entries()]];
      return groupedByYArray;
    });
    sortedGroupedMonomers.sort((a, b) => a[0] - b[0]);
    sortedGroupedMonomers.forEach(([y, groupedByY], index) => {
      groupedByY.sort((a, b) => Number(a[0]) - Number(b[0]));
      sortedGroupedMonomers[index] = [y, groupedByY];
    });
    const monomerXToIndexInMatrix = {};
    const allXPositions = new Set();
    sortedGroupedMonomers.forEach(([, groupedByX]) => {
      groupedByX.forEach(([x]) => {
        allXPositions.add(x);
      });
    });
    const sortedXPositions = [...allXPositions].sort((a, b) => a - b);
    sortedXPositions.forEach((x, index) => {
      monomerXToIndexInMatrix[x] = index;
    });
    sortedGroupedMonomers.forEach(([, groupedByX], indexY) => {
      groupedByX.forEach(([x, monomer]) => {
        snakeLayoutMatrix.set(Number(indexY), Number(monomerXToIndexInMatrix[x]), new Cell.Cell(monomerToNode.get(monomer), [], Number(indexY), Number(monomerXToIndexInMatrix[x]), monomer));
      });
    });
    return snakeLayoutMatrix;
  }
  rearrangeSingleMonomerSnakeLayoutNode(snakeLayoutNode, newPosition, rearrangedMonomersSet, needRepositionMonomers = true) {
    const command = new Command.Command();
    if (needRepositionMonomers) {
      this.addRnaOperations(command, snakeLayoutNode.monomer.position, newPosition, snakeLayoutNode.monomer);
    }
    rearrangedMonomersSet.add(snakeLayoutNode.monomer?.id);
    return command;
  }
  rearrangeSugarWithBaseSnakeLayoutNode(snakeLayoutNode, newSugarPosition, rearrangedMonomersSet, needRepositionMonomers = true, isAntisense = false) {
    const command = new Command.Command();
    if (needRepositionMonomers) {
      this.addRnaOperations(command, snakeLayoutNode.sugar.position, newSugarPosition, snakeLayoutNode.sugar);
      this.addRnaOperations(command, snakeLayoutNode.base?.position, new vec2.Vec2(newSugarPosition.x, newSugarPosition.y + (isAntisense ? -1 : 1) * layout.SnakeLayoutCellWidth), snakeLayoutNode.base);
    }
    rearrangedMonomersSet.add(snakeLayoutNode.sugar.id);
    rearrangedMonomersSet.add(snakeLayoutNode.base?.id);
    return command;
  }
  applySnakeLayout(isSnakeMode, needRedrawBonds = true, needRepositionMonomers = true, needRecalculateOldAntisense = true, needRepositionMolecules = true) {
    if (this.monomers.size === 0) {
      return new Command.Command();
    }
    const previousSnakeLayoutMatrix = this.snakeLayoutMatrix;
    const command = new Command.Command();
    let chainsCollection;
    command.merge(this.recalculateAntisenseChains(needRecalculateOldAntisense));
    if (isSnakeMode) {
      const editor = editorSingleton.provideEditorInstance();
      const editorSettings$1 = editorSettings.provideEditorSettings();
      const canvasWidth = editor.canvas.width.baseVal.value;
      const cellWidthInAngstroms = layout.SnakeLayoutCellWidth / editorSettings$1.macroModeScale;
      const lineLengthFromSettings = SettingsManager.SettingsManager.editorLineLength['snake-layout-mode'];
      const lineLengthFromCanvasWidth = Math.floor((canvasWidth - layout.SnakeLayoutCellWidth) / layout.SnakeLayoutCellWidth);
      if (lineLengthFromSettings === 0) {
        SettingsManager.SettingsManager.editorLineLength = {
          'snake-layout-mode': lineLengthFromCanvasWidth
        };
      }
      const rearrangedMonomersSet = new Set();
      let lastPosition = new vec2.Vec2({
        x: MONOMER_START_X_POSITION,
        y: MONOMER_START_Y_POSITION
      });
      chainsCollection = ChainsCollection.ChainsCollection.fromMonomers([...this.monomers.values()]);
      chainsCollection.rearrange();
      const snakeLayoutModel = new SnakeLayoutModel.SnakeLayoutModel(chainsCollection, this, needRepositionMolecules);
      let hasAntisenseInRow = false;
      let hasRnaInRow = false;
      let previousSenseNode;
      let previousAntisenseNode;
      let newSenseNodePosition = lastPosition;
      snakeLayoutModel.forEachChain(chain => {
        chain.forEachRow(row => {
          const firstNodeInRow = row.snakeLayoutModelItems[0];
          if (hasAntisenseInRow && types$1.isTwoStrandedSnakeLayoutNode(firstNodeInRow)) {
            const r1BondToPreviousMonomer = firstNodeInRow.senseNode?.monomers[0].attachmentPointsToBonds.R1;
            if (r1BondToPreviousMonomer instanceof PolymerBond.PolymerBond) {
              r1BondToPreviousMonomer.hasAntisenseInRow = true;
            }
            const r2BondFromPreviousSenseNode = previousSenseNode?.monomers[0].attachmentPointsToBonds.R2;
            const r1BondFromPreviousAntisenseNode = previousAntisenseNode?.monomers[0].attachmentPointsToBonds.R1;
            if (r2BondFromPreviousSenseNode instanceof PolymerBond.PolymerBond) {
              r2BondFromPreviousSenseNode.nextRowPositionX = newSenseNodePosition.x;
            }
            if (r1BondFromPreviousAntisenseNode instanceof PolymerBond.PolymerBond) {
              r1BondFromPreviousAntisenseNode.nextRowPositionX = newSenseNodePosition.x;
            }
          }
          hasAntisenseInRow = false;
          hasRnaInRow = false;
          row.snakeLayoutModelItems.forEach(twoStrandedSnakeLayoutNode => {
            if (twoStrandedSnakeLayoutNode instanceof MoleculeSnakeLayoutNode.MoleculeSnakeLayoutNode) {
              const moleculeBbox = structureBbox.getStructureBbox(twoStrandedSnakeLayoutNode.molecule);
              const offset = vec2.Vec2.diff(coordinates.Coordinates.canvasToModel(newSenseNodePosition), new vec2.Vec2(moleculeBbox.left + cellWidthInAngstroms / 4, moleculeBbox.top + cellWidthInAngstroms / 4));
              twoStrandedSnakeLayoutNode.molecule.forEach(atom => {
                command.merge(this.createDrawingEntityMovingCommand(atom, offset));
              });
            } else if (types$1.isTwoStrandedSnakeLayoutNode(twoStrandedSnakeLayoutNode)) {
              const senseNode = twoStrandedSnakeLayoutNode.senseNode;
              const antisenseNode = twoStrandedSnakeLayoutNode.antisenseNode;
              if (senseNode) {
                if (senseNode instanceof SugarWithBaseSnakeLayoutNode.SugarWithBaseSnakeLayoutNode) {
                  command.merge(this.rearrangeSugarWithBaseSnakeLayoutNode(senseNode, newSenseNodePosition, rearrangedMonomersSet, needRepositionMonomers));
                  hasRnaInRow = true;
                } else if (senseNode instanceof SingleMonomerSnakeLayoutNode.SingleMonomerSnakeLayoutNode) {
                  command.merge(this.rearrangeSingleMonomerSnakeLayoutNode(senseNode, newSenseNodePosition, rearrangedMonomersSet, needRepositionMonomers));
                }
              }
              if (antisenseNode) {
                if (antisenseNode instanceof SugarWithBaseSnakeLayoutNode.SugarWithBaseSnakeLayoutNode) {
                  command.merge(this.rearrangeSugarWithBaseSnakeLayoutNode(antisenseNode, new vec2.Vec2(newSenseNodePosition.x, newSenseNodePosition.y + layout.SnakeLayoutCellWidth * 3), rearrangedMonomersSet, needRepositionMonomers, true));
                  hasRnaInRow = true;
                } else if (antisenseNode instanceof SingleMonomerSnakeLayoutNode.SingleMonomerSnakeLayoutNode) {
                  command.merge(this.rearrangeSingleMonomerSnakeLayoutNode(antisenseNode, new vec2.Vec2(newSenseNodePosition.x, newSenseNodePosition.y + layout.SnakeLayoutCellWidth * 3), rearrangedMonomersSet, needRepositionMonomers));
                }
                hasAntisenseInRow = true;
              }
              previousSenseNode = senseNode || previousSenseNode;
              previousAntisenseNode = antisenseNode || previousAntisenseNode;
            }
            lastPosition = newSenseNodePosition;
            newSenseNodePosition = new vec2.Vec2(lastPosition.x + layout.SnakeLayoutCellWidth, lastPosition.y);
          });
          newSenseNodePosition = new vec2.Vec2(MONOMER_START_X_POSITION, lastPosition.y + (hasRnaInRow || hasAntisenseInRow
          ? VERTICAL_OFFSET_FROM_ROW_WITH_RNA : VERTICAL_DISTANCE_FROM_ROW_WITHOUT_RNA) + (hasAntisenseInRow ? SNAKE_LAYOUT_Y_OFFSET_BETWEEN_CHAINS : 0));
        });
      });
      const snakeLayoutMatrix = this.calculateSnakeLayoutMatrix(chainsCollection);
      this.snakeLayoutMatrix = snakeLayoutMatrix;
      command.merge(this.recalculateCanvasMatrix(chainsCollection, previousSnakeLayoutMatrix));
    }
    if (needRedrawBonds) {
      command.merge(this.redrawBonds());
    }
    return command;
  }
  redrawBondsModelChange(bond, startPosition, endPosition) {
    if (bond instanceof MonomerToAtomBond.MonomerToAtomBond) {
      bond.moveToLinkedEntities();
      return bond;
    }
    if (startPosition && endPosition) {
      bond.moveBondStartAbsolute(startPosition.x, startPosition.y);
      bond.moveBondEndAbsolute(endPosition.x, endPosition.y);
    } else {
      bond.moveToLinkedEntities();
    }
    return bond;
  }
  redrawBonds() {
    const command = new Command.Command();
    [...this.polymerBonds.values(), ...this.monomerToAtomBonds.values(), ...this.bonds.values()].forEach(polymerBond => {
      command.merge(this.createDrawingEntityRedrawCommand(this.redrawBondsModelChange.bind(this, polymerBond), this.redrawBondsModelChange.bind(this, polymerBond, polymerBond.startPosition, polymerBond.endPosition)));
    });
    return command;
  }
  isNucleosideAndPhosphateConnectedAsNucleotide(nucleoside, phosphate) {
    if (!(nucleoside instanceof Nucleoside.Nucleoside) || !(phosphate instanceof Phosphate.Phosphate)) return false;
    const r2Bond = nucleoside.sugar.attachmentPointsToBonds.R2;
    return !(r2Bond instanceof MonomerToAtomBond.MonomerToAtomBond) && r2Bond?.secondMonomer === phosphate;
  }
  setMicromoleculesHiddenEntities(struct) {
    this.clearMicromoleculesHiddenEntities();
    struct.mergeInto(this.micromoleculesHiddenEntities);
    this.micromoleculesHiddenEntities.atoms = new pool.Pool();
    this.micromoleculesHiddenEntities.bonds = new pool.Pool();
    this.micromoleculesHiddenEntities.halfBonds = new pool.Pool();
    this.micromoleculesHiddenEntities.sgroups = new pool.Pool();
    this.micromoleculesHiddenEntities.functionalGroups = new pool.Pool();
    this.micromoleculesHiddenEntities.sGroupForest = new sgroupForest.SGroupForest();
    this.micromoleculesHiddenEntities.frags = new pool.Pool();
    this.micromoleculesHiddenEntities.rxnArrows = new pool.Pool();
    this.micromoleculesHiddenEntities.rxnPluses = new pool.Pool();
    this.micromoleculesHiddenEntities.multitailArrows = new pool.Pool();
  }
  clearMicromoleculesHiddenEntities() {
    this.micromoleculesHiddenEntities = new struct.Struct();
  }
  mergeInto(targetDrawingEntitiesManager) {
    const command = new Command.Command();
    const monomerToNewMonomer = new Map();
    const atomToNewAtom = new Map();
    const mergedDrawingEntities = new DrawingEntitiesManager();
    const editor = editorSingleton.provideEditorInstance();
    const viewModel = editor.viewModel;
    this.monomers.forEach(monomer => {
      const monomerAddCommand = monomer instanceof AmbiguousMonomer.AmbiguousMonomer ? targetDrawingEntitiesManager.addAmbiguousMonomer({
        ...monomer.variantMonomerItem
      }, monomer.position) : targetDrawingEntitiesManager.addMonomer(monomer.monomerItem, monomer.position);
      command.merge(monomerAddCommand);
      const addedMonomer = monomerAddCommand.operations[0].monomer;
      mergedDrawingEntities.monomers.set(addedMonomer.id, addedMonomer);
      monomerToNewMonomer.set(monomer, monomerAddCommand.operations[0].monomer);
    });
    this.polymerBonds.forEach(polymerBond => {
      assert.assert(polymerBond.secondMonomer);
      const polymerBondCreateCommand = targetDrawingEntitiesManager.createPolymerBond(monomerToNewMonomer.get(polymerBond.firstMonomer), monomerToNewMonomer.get(polymerBond.secondMonomer), polymerBond.firstMonomer.getAttachmentPointByBond(polymerBond), polymerBond.secondMonomer.getAttachmentPointByBond(polymerBond), polymerBond instanceof HydrogenBond.HydrogenBond ? types.MACROMOLECULES_BOND_TYPES.HYDROGEN : types.MACROMOLECULES_BOND_TYPES.SINGLE);
      command.merge(polymerBondCreateCommand);
      const addedPolymerBond = polymerBondCreateCommand.operations[0].polymerBond;
      mergedDrawingEntities.polymerBonds.set(addedPolymerBond.id, addedPolymerBond);
    });
    this.atoms.forEach(atom => {
      const atomAddCommand = targetDrawingEntitiesManager.addAtom(atom.position, monomerToNewMonomer.get(atom.monomer), atom.atomIdInMicroMode, atom.label, atom.properties);
      const addedAtom = atomAddCommand.operations[0].atom;
      command.merge(atomAddCommand);
      mergedDrawingEntities.atoms.set(addedAtom.id, addedAtom);
      atomToNewAtom.set(atom, addedAtom);
    });
    this.bonds.forEach(bond => {
      const newFirstAtom = atomToNewAtom.get(bond.firstAtom);
      const newSecondAtom = atomToNewAtom.get(bond.secondAtom);
      if (!newFirstAtom || !newSecondAtom) {
        return;
      }
      const bondAddCommand = targetDrawingEntitiesManager.addBond(newFirstAtom, newSecondAtom, bond.type, bond.stereo, bond.bondIdInMicroMode, bond.cip);
      const addedBond = bondAddCommand.operations[0].bond;
      command.merge(bondAddCommand);
      mergedDrawingEntities.bonds.set(addedBond.id, addedBond);
    });
    viewModel.initialize([...targetDrawingEntitiesManager.bonds.values()]);
    this.monomerToAtomBonds.forEach(monomerToAtomBond => {
      const bondAddCommand = targetDrawingEntitiesManager.addMonomerToAtomBond(monomerToNewMonomer.get(monomerToAtomBond.monomer), atomToNewAtom.get(monomerToAtomBond.atom), monomerToAtomBond.monomer.getAttachmentPointByBond(monomerToAtomBond));
      const addedBond = bondAddCommand.operations[0].monomerToAtomBond;
      command.merge(bondAddCommand);
      mergedDrawingEntities.monomerToAtomBonds.set(addedBond.id, addedBond);
    });
    this.sgroups.forEach(sgroup => {
      const monomer = monomerToNewMonomer.get(sgroup.monomer);
      if (!monomer) {
        return;
      }
      const sgroupAddCommand = targetDrawingEntitiesManager.addSGroup(sgroup.sgroup, monomer, sgroup.sgroupIdInMicroMode);
      const addedSGroup = sgroupAddCommand.operations[0]?.sgroupDrawingEntity;
      if (!addedSGroup) {
        return;
      }
      command.merge(sgroupAddCommand);
      mergedDrawingEntities.sgroups.set(addedSGroup.id, addedSGroup);
    });
    this.rxnArrows.forEach(rxnArrow => {
      const rxnArrowAddCommand = targetDrawingEntitiesManager.addRxnArrow(rxnArrow.type, rxnArrow.startEndPosition, rxnArrow.height, rxnArrow.initiallySelected, rxnArrow.arrowId);
      const addedRxnArrow = rxnArrowAddCommand.operations[0].rxnArrow;
      command.merge(rxnArrowAddCommand);
      mergedDrawingEntities.rxnArrows.set(addedRxnArrow.id, addedRxnArrow);
    });
    this.multitailArrows.forEach(multitailArrow => {
      const arrowAddCommand = targetDrawingEntitiesManager.addMultitailArrow(multitailArrow.toKetNode(), multitailArrow.arrowId);
      const addedArrow = arrowAddCommand.operations[0].multitailArrow;
      command.merge(arrowAddCommand);
      mergedDrawingEntities.multitailArrows.set(addedArrow.id, addedArrow);
    });
    this.rxnPluses.forEach(rxnPlus => {
      const plusAddCommand = targetDrawingEntitiesManager.addRxnPlus(rxnPlus.position);
      const addedPlus = plusAddCommand.operations[0].rxnPlus;
      command.merge(plusAddCommand);
      mergedDrawingEntities.rxnPluses.set(addedPlus.id, addedPlus);
    });
    this.micromoleculesHiddenEntities.mergeInto(targetDrawingEntitiesManager.micromoleculesHiddenEntities);
    this.stereoFlags.forEach(stereoFlag => {
      const newMonomer = monomerToNewMonomer.get(stereoFlag.relatedMonomer);
      if (newMonomer) {
        const stereoFlagAddCommand = targetDrawingEntitiesManager.addStereoFlag(stereoFlag.position, stereoFlag.flagType, newMonomer);
        command.merge(stereoFlagAddCommand);
        const addedStereoFlag = stereoFlagAddCommand.operations[0].stereoFlag;
        mergedDrawingEntities.stereoFlags.set(addedStereoFlag.id, addedStereoFlag);
      }
    });
    return {
      command,
      mergedDrawingEntities
    };
  }
  filterSelection() {
    const filteredDrawingEntitiesManager = new DrawingEntitiesManager();
    this.selectedEntities.forEach(([, entity]) => {
      if (entity instanceof BaseMonomer.BaseMonomer) {
        filteredDrawingEntitiesManager.addMonomerChangeModel(entity.monomerItem, entity.position, entity);
      } else if (entity instanceof CoreAtom.Atom) {
        filteredDrawingEntitiesManager.addMonomerChangeModel(entity.monomer.monomerItem, entity.monomer.position, entity.monomer);
      } else if (entity instanceof PolymerBond.PolymerBond && entity.secondMonomer) {
        const firstAttachmentPoint = entity.firstMonomer.getAttachmentPointByBond(entity);
        const secondAttachmentPoint = entity.secondMonomer?.getAttachmentPointByBond(entity);
        if (firstAttachmentPoint && secondAttachmentPoint && entity.firstMonomer.selected && entity.secondMonomer?.selected) {
          filteredDrawingEntitiesManager.finishPolymerBondCreationModelChange(entity.firstMonomer, entity.secondMonomer, firstAttachmentPoint, secondAttachmentPoint, undefined, entity);
        }
      } else if (entity instanceof HydrogenBond.HydrogenBond && entity.secondMonomer) {
        filteredDrawingEntitiesManager.finishPolymerBondCreationModelChange(entity.firstMonomer, entity.secondMonomer, monomers$3.AttachmentPointName.HYDROGEN, monomers$3.AttachmentPointName.HYDROGEN, types.MACROMOLECULES_BOND_TYPES.HYDROGEN, entity);
      } else if (entity instanceof MonomerToAtomBond.MonomerToAtomBond) {
        filteredDrawingEntitiesManager.addMonomerToAtomBondChangeModel(entity.monomer, entity.atom, entity.monomer.getAttachmentPointByBond(entity), entity);
      } else if (entity instanceof CoreBond.Bond) {
        filteredDrawingEntitiesManager.addBondChangeModel(entity.firstAtom, entity.secondAtom, entity.type, entity.stereo, entity.bondIdInMicroMode, entity, entity.cip);
      } else if (entity instanceof CoreRxnArrow.RxnArrow) {
        filteredDrawingEntitiesManager.addRxnArrowModelChange(entity.type, entity.startEndPosition, entity.height, entity.initiallySelected, undefined, entity);
      } else if (entity instanceof CoreMultitailArrow.MultitailArrow) {
        filteredDrawingEntitiesManager.addMultitailArrowArrowModelChange(entity.toKetNode(), undefined, entity);
      } else if (entity instanceof CoreRxnPlus.RxnPlus) {
        filteredDrawingEntitiesManager.addRxnPlusModelChange(entity.position, entity.initiallySelected, entity);
      }
    });
    return filteredDrawingEntitiesManager;
  }
  centerMacroStructure() {
    const centerPointOfModel = coordinates.Coordinates.canvasToModel(this.getCurrentCenterPointOfCanvas());
    const structCenter = this.getMacroStructureCenter();
    const offset = vec2.Vec2.diff(centerPointOfModel, structCenter);
    this.allEntities.forEach(([, entity]) => {
      this.moveDrawingEntityModelChange(entity, offset);
    });
  }
  getCurrentCenterPointOfCanvas() {
    const editor = editorSingleton.provideEditorInstance();
    const originalCenterPointOfCanvas = new vec2.Vec2(editor.canvasOffset.width / 2, editor.canvasOffset.height / 2);
    return coordinates.Coordinates.viewToCanvas(originalCenterPointOfCanvas);
  }
  getMacroStructureCenter() {
    let xmin = 1e50;
    let ymin = xmin;
    let xmax = -xmin;
    let ymax = -ymin;
    this.monomers.forEach(monomer => {
      xmin = Math.min(xmin, monomer.position.x);
      ymin = Math.min(ymin, monomer.position.y);
      xmax = Math.max(xmax, monomer.position.x);
      ymax = Math.max(ymax, monomer.position.y);
    });
    this.polymerBonds.forEach(bond => {
      xmin = Math.min(xmin, bond.position.x);
      ymin = Math.min(ymin, bond.position.y);
      xmax = Math.max(xmax, bond.position.x);
      ymax = Math.max(ymax, bond.position.y);
    });
    return new vec2.Vec2((xmin + xmax) / 2, (ymin + ymax) / 2);
  }
  rerenderMolecules() {
    const editor = editorSingleton.provideEditorInstance();
    this.atoms.forEach(atom => {
      editor.renderersContainer.deleteAtom(atom);
      editor.renderersContainer.addAtom(atom);
    });
    this.bonds.forEach(bond => {
      editor.renderersContainer.deleteBond(bond);
      editor.renderersContainer.addBond(bond);
    });
    this.rxnArrows.forEach(rxnArrow => {
      editor.renderersContainer.deleteRxnArrow(rxnArrow);
      editor.renderersContainer.addRxnArrow(rxnArrow);
    });
    this.multitailArrows.forEach(multitailArrow => {
      editor.renderersContainer.deleteMultitailArrow(multitailArrow);
      editor.renderersContainer.addMultitailArrow(multitailArrow);
    });
    this.rxnPluses.forEach(rxnPlus => {
      editor.renderersContainer.deleteRxnPlus(rxnPlus);
      editor.renderersContainer.addRxnPlus(rxnPlus);
    });
    this.sgroups.forEach(sgroup => {
      editor.renderersContainer.deleteSGroup(sgroup);
      editor.renderersContainer.addSGroup(sgroup);
    });
    this.stereoFlags.forEach(flag => {
      editor.renderersContainer.deleteStereoFlag(flag);
      editor.renderersContainer.addStereoFlag(flag);
    });
  }
  applyMonomersSequenceLayout() {
    const chainsCollection = ChainsCollection.ChainsCollection.fromMonomers([...this.monomers.values()]);
    chainsCollection.rearrange();
    this.rerenderMolecules();
    SequenceRenderer.SequenceRenderer.show(chainsCollection);
    return chainsCollection;
  }
  clearCanvas() {
    const editor = editorSingleton.provideEditorInstance();
    this.monomers.forEach(monomer => {
      editor.renderersContainer.deleteMonomer(monomer);
    });
    this.polymerBonds.forEach(polymerBond => {
      editor.renderersContainer.deletePolymerBond(polymerBond);
    });
    this.monomerToAtomBonds.forEach(monomerToAtomBond => {
      editor.renderersContainer.deleteMonomerToAtomBond(monomerToAtomBond);
    });
    this.atoms.forEach(atom => {
      editor.renderersContainer.deleteAtom(atom);
    });
    this.bonds.forEach(bond => {
      editor.renderersContainer.deleteBond(bond);
    });
    this.rxnArrows.forEach(bond => {
      editor.renderersContainer.deleteRxnArrow(bond);
    });
    this.multitailArrows.forEach(bond => {
      editor.renderersContainer.deleteMultitailArrow(bond);
    });
    this.rxnPluses.forEach(rxnPlus => {
      editor.renderersContainer.deleteRxnPlus(rxnPlus);
    });
    this.stereoFlags.forEach(stereoFlag => {
      editor.renderersContainer.deleteStereoFlag(stereoFlag);
    });
    this.sgroups.forEach(sgroup => {
      editor.renderersContainer.deleteSGroup(sgroup);
    });
    SequenceRenderer.SequenceRenderer.clear();
  }
  applyFlexLayoutMode(needRedrawBonds = false) {
    const editor = editorSingleton.provideEditorInstance();
    const command = new Command.Command();
    if (needRedrawBonds) {
      command.merge(this.redrawBonds());
    }
    this.detectBondsOverlappedByMonomers();
    this.monomers.forEach(monomer => {
      editor.renderersContainer.deleteMonomer(monomer);
      editor.renderersContainer.addMonomer(monomer);
    });
    this.polymerBonds.forEach(polymerBond => {
      editor.renderersContainer.deletePolymerBond(polymerBond);
      editor.renderersContainer.addPolymerBond(polymerBond);
    });
    this.rerenderMolecules();
    this.monomerToAtomBonds.forEach(monomerToAtomBond => {
      editor.renderersContainer.deleteMonomerToAtomBond(monomerToAtomBond);
      editor.renderersContainer.addMonomerToAtomBond(monomerToAtomBond);
    });
    return command;
  }
  rerenderBondsOverlappedByMonomers() {
    const editor = editorSingleton.provideEditorInstance();
    if (editor.mode.modeName === 'sequence-layout-mode') {
      return;
    }
    const monomersToCheck = this.selectedEntities.filter(([, entity]) => entity instanceof BaseMonomer.BaseMonomer).map(([, entity]) => entity);
    const outstandingBonds = this.polymerBondsArray.filter(polymerBond => monomersToCheck.some(monomer => polymerBond.firstMonomer !== monomer && polymerBond.secondMonomer !== monomer));
    outstandingBonds.forEach(polymerBond => {
      const previousIsOverlappedByMonomer = polymerBond.isOverlappedByMonomer;
      polymerBond.isOverlappedByMonomer = this.checkBondForOverlapsByMonomers(polymerBond);
      if (polymerBond.isOverlappedByMonomer !== previousIsOverlappedByMonomer) {
        editor.renderersContainer.deletePolymerBond(polymerBond, false, false);
        editor.renderersContainer.addPolymerBond(polymerBond, false);
      }
    });
  }
  getAllSelectedEntitiesForEntities(drawingEntities) {
    const command = new Command.Command();
    const editor = editorSingleton.provideEditorInstance();
    editor.events.selectEntities.dispatch(drawingEntities);
    const newDrawingEntities = drawingEntities.reduce((selectedDrawingEntities, drawingEntity) => {
      const res = editor.drawingEntitiesManager.getAllSelectedEntitiesForSingleEntity(drawingEntity, true, selectedDrawingEntities);
      res.drawingEntities.forEach(entity => command.addOperation(new index.DrawingEntitySelectOperation(entity)));
      return selectedDrawingEntities.concat(res.drawingEntities);
    }, []);
    return {
      command,
      drawingEntities: newDrawingEntities
    };
  }
  getAllSelectedEntitiesForSGroup(sgroupDrawingEntity, selectedDrawingEntities) {
    const command = new Command.Command();
    const drawingEntities = [];
    const struct = sgroupDrawingEntity.monomer.monomerItem.struct;
    const sgroupAtomIds = new Set(sgroup.SGroup.getAtoms(struct, sgroupDrawingEntity.sgroup));
    const sgroupBondIds = new Set(sgroup.SGroup.getBonds(struct, sgroupDrawingEntity.sgroup));
    const addDrawingEntity = drawingEntity => {
      if (drawingEntities.includes(drawingEntity) || selectedDrawingEntities?.includes(drawingEntity)) {
        return;
      }
      drawingEntity.turnOnSelection();
      drawingEntities.push(drawingEntity);
      command.addOperation(new index.DrawingEntitySelectOperation(drawingEntity));
    };
    this.atoms.forEach(atom => {
      if (atom.monomer === sgroupDrawingEntity.monomer && sgroupAtomIds.has(atom.atomIdInMicroMode)) {
        addDrawingEntity(atom);
      }
    });
    this.bonds.forEach(bond => {
      if (bond.firstAtom.monomer === sgroupDrawingEntity.monomer && bond.secondAtom.monomer === sgroupDrawingEntity.monomer && sgroupBondIds.has(bond.bondIdInMicroMode)) {
        addDrawingEntity(bond);
      }
    });
    return {
      command,
      drawingEntities
    };
  }
  getAllSelectedEntitiesForSingleEntity(drawingEntity, needToSelectConnectedBonds = true, selectedDrawingEntities) {
    if (drawingEntity instanceof SGroupDrawingEntity.SGroupDrawingEntity) {
      return this.getAllSelectedEntitiesForSGroup(drawingEntity, selectedDrawingEntities);
    }
    const command = new Command.Command();
    command.addOperation(new index.DrawingEntitySelectOperation(drawingEntity));
    drawingEntity.turnOnSelection();
    let drawingEntities = [drawingEntity];
    const editor = editorSingleton.provideEditorInstance();
    if (editor.mode.modeName !== 'sequence-layout-mode' || drawingEntity instanceof PolymerBond.PolymerBond) {
      return {
        command,
        drawingEntities
      };
    }
    if (drawingEntity instanceof Sugar.Sugar && drawingEntity.isPartOfRNA) {
      const sugar = drawingEntity;
      if (monomers$2.isValidNucleoside(sugar)) {
        const nucleoside = Nucleoside.Nucleoside.fromSugar(sugar);
        drawingEntities = nucleoside.monomers;
      } else if (monomers$2.isValidNucleotide(sugar)) {
        const nucleotide = Nucleotide.Nucleotide.fromSugar(sugar);
        drawingEntities = nucleotide.monomers;
      }
      drawingEntities.forEach(entity => {
        if (!(entity instanceof Sugar.Sugar)) {
          entity.turnOnSelection();
          command.addOperation(new index.DrawingEntitySelectOperation(entity));
        }
      });
    }
    drawingEntities.forEach(entity => {
      const monomer = entity;
      if (needToSelectConnectedBonds && monomer.hasBonds) {
        monomer.forEachBond(polymerBond => {
          if (!selectedDrawingEntities?.includes(polymerBond) && !drawingEntities.includes(polymerBond) && polymerBond instanceof PolymerBond.PolymerBond && polymerBond.getAnotherMonomer(monomer)?.selected) {
            drawingEntities.push(polymerBond);
            polymerBond.turnOnSelection();
            command.addOperation(new index.DrawingEntitySelectOperation(polymerBond));
          }
        });
      }
    });
    return {
      command,
      drawingEntities
    };
  }
  validateIfApplicableForFasta() {
    if (this.monomers.size === 0 && this.micromoleculesHiddenEntities.atoms.size > 0) {
      return false;
    }
    const monomerTypes = new Set();
    let isValid = true;
    this.monomers.forEach(monomer => {
      let monomerType = monomer.monomerItem.props.MonomerType;
      if (monomer instanceof AmbiguousMonomer.AmbiguousMonomer) {
        monomerType = monomer.monomerClass === monomers.KetMonomerClass.CHEM ? monomers.MONOMER_CONST.CHEM : monomer.monomers[0].monomerItem.props.MonomerType;
      }
      monomerTypes.add(monomerType);
      if (monomerType === monomers.MONOMER_CONST.CHEM || monomerTypes.size > 1) {
        isValid = false;
      }
    });
    return isValid;
  }
  moveMonomer(monomer, position) {
    const oldMonomerPosition = monomer.position;
    const command = new Command.Command();
    const operation = new MonomerMoveOperation.MonomerMoveOperation(this.rearrangeChainModelChange.bind(this, monomer, position), this.rearrangeChainModelChange.bind(this, monomer, oldMonomerPosition));
    command.addOperation(operation);
    return command;
  }
  removeHoverForAllMonomers() {
    const command = new Command.Command();
    this.monomers.forEach(monomer => {
      if (!monomer.hovered) {
        return;
      }
      monomer.turnOffHover();
      monomer.turnOffAttachmentPointsVisibility();
      command.addOperation(new MonomerHoverOperation.MonomerHoverOperation(monomer, true));
    });
    return command;
  }
  reconnectPolymerBondModelChange(polymerBond, {
    newFirstMonomerAttachmentPoint,
    newSecondMonomerAttachmentPoint,
    initialFirstMonomerAttachmentPoint,
    initialSecondMonomerAttachmentPoint
  }) {
    polymerBond.firstMonomer.unsetBond(initialFirstMonomerAttachmentPoint);
    polymerBond.secondMonomer?.unsetBond(initialSecondMonomerAttachmentPoint);
    polymerBond.firstMonomer.setBond(newFirstMonomerAttachmentPoint, polymerBond);
    polymerBond.secondMonomer?.setBond(newSecondMonomerAttachmentPoint, polymerBond);
    return polymerBond;
  }
  reconnectPolymerBond(polymerBond, newFirstMonomerAttachmentPoint, newSecondMonomerAttachmentPoint, initialFirstMonomerAttachmentPoint, initialSecondMonomerAttachmentPoint) {
    const command = new Command.Command();
    command.addOperation(new index$1.ReconnectPolymerBondOperation(this.reconnectPolymerBondModelChange.bind(this, polymerBond, {
      newFirstMonomerAttachmentPoint,
      newSecondMonomerAttachmentPoint,
      initialFirstMonomerAttachmentPoint,
      initialSecondMonomerAttachmentPoint
    }), this.reconnectPolymerBondModelChange.bind(this, polymerBond, {
      newFirstMonomerAttachmentPoint: initialFirstMonomerAttachmentPoint,
      newSecondMonomerAttachmentPoint: initialSecondMonomerAttachmentPoint,
      initialFirstMonomerAttachmentPoint: newFirstMonomerAttachmentPoint,
      initialSecondMonomerAttachmentPoint: newSecondMonomerAttachmentPoint
    })));
    return command;
  }
  addAmbiguousMonomerChangeModel(variantMonomerItem, position, _monomer) {
    if (_monomer) {
      this.monomers.set(_monomer.id, _monomer);
      return _monomer;
    }
    const monomer = new AmbiguousMonomer.AmbiguousMonomer(variantMonomerItem, position);
    this.monomers.set(monomer.id, monomer);
    return monomer;
  }
  addAmbiguousMonomer(ambiguousMonomerItem, position) {
    const command = new Command.Command();
    const operation = new MonomerAddOperation.MonomerAddOperation(this.addAmbiguousMonomerChangeModel.bind(this, ambiguousMonomerItem, position), this.deleteMonomerChangeModel.bind(this));
    command.addOperation(operation);
    return command;
  }
  addAtomChangeModel(position, monomer, atomIdInMicroMode, label, properties, _atom) {
    if (_atom) {
      this.atoms.set(_atom.id, _atom);
      return _atom;
    }
    const atom = new CoreAtom.Atom(position, monomer, atomIdInMicroMode, label, properties);
    this.atoms.set(atom.id, atom);
    return atom;
  }
  addAtom(position, monomer, atomIdInMicroMode, label, properties) {
    const command = new Command.Command();
    const atomAddOperation = new atom.AtomAddOperation(atom => this.addAtomChangeModel(position, monomer, atomIdInMicroMode, label, properties, atom), this.deleteAtomChangeModel.bind(this));
    command.addOperation(atomAddOperation);
    return command;
  }
  deleteAtomChangeModel(atom) {
    this.atoms.delete(atom.id);
    return atom;
  }
  deleteAtom(atom$1, needToDeleteConnectedEntities = true) {
    const command = new Command.Command();
    command.addOperation(new atom.AtomDeleteOperation(atom$1, this.deleteAtomChangeModel.bind(this, atom$1), () => this.addAtomChangeModel(atom$1.position, atom$1.monomer, atom$1.atomIdInMicroMode, atom$1.label, atom$1.properties, atom$1)));
    if (needToDeleteConnectedEntities) {
      atom$1.bonds.forEach(bond => {
        if (bond.selected) {
          return;
        }
        if (bond instanceof CoreBond.Bond) {
          command.merge(this.deleteBond(bond));
        }
      });
      this.monomerToAtomBonds.forEach(monomerToAtomBond => {
        if (monomerToAtomBond.atom === atom$1 && !monomerToAtomBond.selected) {
          command.merge(this.deleteMonomerToAtomBond(monomerToAtomBond));
        }
      });
    }
    return command;
  }
  addBondChangeModel(firstAtom, secondAtom, type, stereo, bondIdInMicroMode, _bond, cip) {
    if (_bond) {
      this.bonds.set(_bond.id, _bond);
      return _bond;
    }
    const bond = new CoreBond.Bond(firstAtom, secondAtom, bondIdInMicroMode, type, stereo, cip);
    this.bonds.set(bond.id, bond);
    firstAtom.addBond(bond);
    secondAtom.addBond(bond);
    return bond;
  }
  addBond(firstAtom, secondAtom, type, stereo, bondIdInMicroMode, cip) {
    const command = new Command.Command();
    const bondAddOperation = new bond.BondAddOperation(bond => this.addBondChangeModel(firstAtom, secondAtom, type, stereo, bondIdInMicroMode, bond, cip), bond => this.deleteBondChangeModel(bond));
    command.addOperation(bondAddOperation);
    return command;
  }
  deleteBondChangeModel(bond) {
    this.bonds.delete(bond.id);
    const firstAtom = bond.firstAtom;
    const secondAtom = bond.secondAtom;
    [firstAtom, secondAtom].forEach(atom => {
      atom.deleteBond(bond.id);
    });
    return bond;
  }
  deleteBond(bond$1, needToDeleteDisconnectedAtoms = true) {
    const command = new Command.Command();
    command.addOperation(new bond.BondDeleteOperation(bond$1, this.deleteBondChangeModel.bind(this, bond$1), bond => this.addBondChangeModel(bond.firstAtom, bond.secondAtom, bond.type, bond.stereo, bond.bondIdInMicroMode, bond)));
    const firstAtom = bond$1.firstAtom;
    const secondAtom = bond$1.secondAtom;
    [firstAtom, secondAtom].forEach(atom => {
      atom.deleteBond(bond$1.id);
      if (!needToDeleteDisconnectedAtoms || !atom.bonds.every(atomBond => atomBond instanceof MonomerToAtomBond.MonomerToAtomBond)) {
        return;
      }
      this.monomerToAtomBonds.forEach(monomerToAtomBond => {
        if (monomerToAtomBond.atom !== atom || monomerToAtomBond.selected) {
          return;
        }
        command.merge(this.deleteAtom(atom, true));
      });
    });
    return command;
  }
  addSGroupChangeModel(sgroup, monomer, sgroupIdInMicroMode, existingSGroupDrawingEntity) {
    if (existingSGroupDrawingEntity) {
      this.sgroups.set(existingSGroupDrawingEntity.id, existingSGroupDrawingEntity);
      return existingSGroupDrawingEntity;
    }
    const sgroupDrawingEntity = new SGroupDrawingEntity.SGroupDrawingEntity(sgroup, monomer, sgroupIdInMicroMode);
    this.sgroups.set(sgroupDrawingEntity.id, sgroupDrawingEntity);
    return sgroupDrawingEntity;
  }
  addSGroup(sgroup, monomer, sgroupIdInMicroMode) {
    const command = new Command.Command();
    const sgroupAddOperation = new sgroup$1.SGroupAddOperation(sgroupDrawingEntity => this.addSGroupChangeModel(sgroup, monomer, sgroupIdInMicroMode, sgroupDrawingEntity), this.deleteSGroupChangeModel.bind(this));
    command.addOperation(sgroupAddOperation);
    return command;
  }
  deleteSGroupChangeModel(sgroupDrawingEntity) {
    this.sgroups.delete(sgroupDrawingEntity.id);
    return sgroupDrawingEntity;
  }
  deleteSGroup(sgroupDrawingEntity) {
    const command = new Command.Command();
    command.addOperation(new sgroup$1.SGroupDeleteOperation(sgroupDrawingEntity, this.deleteSGroupChangeModel.bind(this, sgroupDrawingEntity), sgroupToRestore => this.addSGroupChangeModel(sgroupToRestore.sgroup, sgroupToRestore.monomer, sgroupToRestore.sgroupIdInMicroMode, sgroupToRestore)));
    return command;
  }
  addMonomerToAtomBondChangeModel(monomer, atom, attachmentPoint, _monomerToAtomBond) {
    if (_monomerToAtomBond) {
      this.monomerToAtomBonds.set(_monomerToAtomBond.id, _monomerToAtomBond);
      monomer.setBond(attachmentPoint, _monomerToAtomBond);
      atom.addBond(_monomerToAtomBond);
      return _monomerToAtomBond;
    }
    const monomerToAtomBond = new MonomerToAtomBond.MonomerToAtomBond(monomer, atom);
    atom.addBond(monomerToAtomBond);
    this.monomerToAtomBonds.set(monomerToAtomBond.id, monomerToAtomBond);
    monomerToAtomBond.moveToLinkedEntities();
    monomer.setBond(attachmentPoint, monomerToAtomBond);
    monomer.turnOffAttachmentPointsVisibility();
    monomer.turnOffHover();
    return monomerToAtomBond;
  }
  deleteMonomerToAtomBondChangeModel(monomerAtomBond) {
    const attachmentPointName = monomerAtomBond.monomer.getAttachmentPointByBond(monomerAtomBond);
    if (attachmentPointName) {
      monomerAtomBond.monomer.unsetBond(attachmentPointName);
    }
    this.monomerToAtomBonds.delete(monomerAtomBond.id);
    monomerAtomBond.atom.deleteBond(monomerAtomBond.id);
    return monomerAtomBond;
  }
  deleteMonomerToAtomBond(monomerAtomBond) {
    const command = new Command.Command();
    command.addOperation(new monomerToAtomBond.MonomerToAtomBondDeleteOperation(monomerAtomBond, this.deleteMonomerToAtomBondChangeModel.bind(this, monomerAtomBond), this.addMonomerToAtomBondChangeModel.bind(this, monomerAtomBond.monomer, monomerAtomBond.atom, monomerAtomBond.monomer.getAttachmentPointByBond(monomerAtomBond))));
    return command;
  }
  addMonomerToAtomBond(monomer, atom, attachmentPoint) {
    const command = new Command.Command();
    const monomerAddToAtomBondOperation = new monomerToAtomBond.MonomerToAtomBondAddOperation(this.addMonomerToAtomBondChangeModel.bind(this, monomer, atom, attachmentPoint), this.deleteMonomerToAtomBondChangeModel.bind(this));
    command.addOperation(monomerAddToAtomBondOperation);
    return command;
  }
  static antisenseChainBasesMap(isDnaAntisense) {
    const antisenseMap = {
      [monomers.RnaDnaNaturalAnaloguesEnum.ADENINE]: monomers.RnaDnaNaturalAnaloguesEnum.URACIL,
      [monomers.RnaDnaNaturalAnaloguesEnum.CYTOSINE]: monomers.RnaDnaNaturalAnaloguesEnum.GUANINE,
      [monomers.RnaDnaNaturalAnaloguesEnum.GUANINE]: monomers.RnaDnaNaturalAnaloguesEnum.CYTOSINE,
      [monomers.RnaDnaNaturalAnaloguesEnum.THYMINE]: monomers.RnaDnaNaturalAnaloguesEnum.ADENINE,
      [monomers.RnaDnaNaturalAnaloguesEnum.URACIL]: monomers.RnaDnaNaturalAnaloguesEnum.ADENINE,
      [monomers.StandardAmbiguousRnaBase.N]: monomers.StandardAmbiguousRnaBase.N,
      [monomers.StandardAmbiguousRnaBase.B]: monomers.StandardAmbiguousRnaBase.V,
      [monomers.StandardAmbiguousRnaBase.D]: monomers.StandardAmbiguousRnaBase.H,
      [monomers.StandardAmbiguousRnaBase.H]: monomers.StandardAmbiguousRnaBase.D,
      [monomers.StandardAmbiguousRnaBase.K]: monomers.StandardAmbiguousRnaBase.M,
      [monomers.StandardAmbiguousRnaBase.W]: monomers.StandardAmbiguousRnaBase.W,
      [monomers.StandardAmbiguousRnaBase.Y]: monomers.StandardAmbiguousRnaBase.R,
      [monomers.StandardAmbiguousRnaBase.M]: monomers.StandardAmbiguousRnaBase.K,
      [monomers.StandardAmbiguousRnaBase.R]: monomers.StandardAmbiguousRnaBase.Y,
      [monomers.StandardAmbiguousRnaBase.S]: monomers.StandardAmbiguousRnaBase.S,
      [monomers.StandardAmbiguousRnaBase.V]: monomers.StandardAmbiguousRnaBase.B
    };
    if (isDnaAntisense) {
      antisenseMap[monomers.RnaDnaNaturalAnaloguesEnum.ADENINE] = monomers.RnaDnaNaturalAnaloguesEnum.THYMINE;
    }
    return antisenseMap;
  }
  markMonomerAsAntisense(monomer) {
    const command = new Command.Command();
    command.merge(this.modifyMonomerItem(monomer, {
      ...monomer.monomerItem,
      isSense: false,
      isAntisense: true
    }));
    return command;
  }
  markMonomerAsSense(monomer) {
    const command = new Command.Command();
    command.merge(this.modifyMonomerItem(monomer, {
      ...monomer.monomerItem,
      isSense: true,
      isAntisense: false
    }));
    return command;
  }
  recalculateAntisenseChains(needRecalculateOldAntisense = true) {
    const command = new Command.Command();
    const chainsCollection = ChainsCollection.ChainsCollection.fromMonomers([...this.monomers.values()]);
    const handledChains = new Set();
    if (needRecalculateOldAntisense) {
      this.monomers.forEach(monomer => {
        command.merge(this.modifyMonomerItem(monomer, {
          ...monomer.monomerItem,
          isAntisense: false,
          isSense: false
        }));
      });
      this.antisenseMonomerToSenseChain = new Map();
    }
    chainsCollection.chains.forEach(chain => {
      if (handledChains.has(chain)) {
        return;
      }
      if (!needRecalculateOldAntisense) {
        const isAntisenseChain = chain.monomers.some(monomer => monomer.monomerItem.isAntisense);
        const isSenseChain = chain.monomers.some(monomer => monomer.monomerItem.isSense);
        if (isSenseChain) {
          chain.monomers.forEach(monomer => {
            command.merge(this.markMonomerAsSense(monomer));
          });
          return;
        }
        if (isAntisenseChain) {
          chain.monomers.forEach(monomer => {
            command.merge(this.markMonomerAsAntisense(monomer));
          });
          return;
        }
      }
      let senseChain;
      const chainsToCheck = chainsCollection.getAllChainsWithConnectionInBlock(chain);
      const chainToMonomers = new Map();
      chainsToCheck.forEach(chainToCheck => {
        chainToMonomers.set(chainToCheck, chainToCheck.chain.monomers);
      });
      const largestChainsMonomersAmount = Math.max(...[...chainToMonomers.values()].map(monomers => getAntisenseSizeWeight(monomers)));
      const largestChains = [...chainToMonomers.entries()].filter(([, monomers]) => getAntisenseSizeWeight(monomers) === largestChainsMonomersAmount);
      if (largestChains.length === 1) {
        senseChain = largestChains[0][0];
      } else {
        const chainsToCenters = new Map();
        const chainsToComplimentaryChainsAmount = new Map();
        largestChains.forEach(([chainToCheck]) => {
          const complimentayChains = chainsCollection.getComplimentaryChainsWithData(chainToCheck.chain);
          chainsToComplimentaryChainsAmount.set(chainToCheck, complimentayChains.length);
        });
        largestChains.forEach(([chainToCheck, monomers]) => {
          const chainBbox = structureBbox.getStructureBbox(monomers);
          chainsToCenters.set(chainToCheck, new vec2.Vec2(chainBbox.left + chainBbox.width / 2, chainBbox.top + chainBbox.height / 2));
        });
        const chainsToCenterArray = [...chainsToCenters.entries()];
        const chainWithLowestCenter = chainsToCenterArray.reduce(([previousChain, previousChainCenter], [chainToCheck, center]) => {
          return center.y < previousChainCenter.y ? [chainToCheck, center] : [previousChain, previousChainCenter];
        }, chainsToCenterArray[0]);
        const chainsToComplimentaryChainsAmountArray = [...chainsToComplimentaryChainsAmount.entries()];
        const chainWithMoreComplimentaryChains = chainsToComplimentaryChainsAmountArray.reduce(([previousChain, previousChainComplimentaryChainsAmount], [chainToCheck, complimentaryChainsAmount]) => {
          return complimentaryChainsAmount > previousChainComplimentaryChainsAmount ? [chainToCheck, complimentaryChainsAmount] : [previousChain, previousChainComplimentaryChainsAmount];
        }, chainsToComplimentaryChainsAmountArray[0]);
        senseChain = chainsToComplimentaryChainsAmount.size === 1 ? chainWithMoreComplimentaryChains[0] : chainWithLowestCenter[0];
      }
      const {
        group: senseGroup
      } = senseChain;
      chainsToCheck.forEach(({
        chain,
        group
      }) => {
        handledChains.add(chain);
        if (group === senseGroup) {
          chain.monomers.forEach(monomer => {
            command.merge(this.markMonomerAsSense(monomer));
          });
        } else {
          chain.monomers.forEach(monomer => {
            command.merge(this.markMonomerAsAntisense(monomer));
            this.antisenseMonomerToSenseChain.set(monomer, senseChain.chain);
          });
        }
      });
    });
    return command;
  }
  get hasAntisenseChains() {
    return [...this.monomers.values()].some(monomer => monomer.monomerItem.isAntisense);
  }
  static getAntisenseBaseLabel(rnaBaseMonomerOrLabel, isDnaAntisense) {
    let baseLabelKey;
    if (typeof rnaBaseMonomerOrLabel === 'string') {
      baseLabelKey = rnaBaseMonomerOrLabel;
    } else if (rnaBaseMonomerOrLabel instanceof AmbiguousMonomer.AmbiguousMonomer) {
      baseLabelKey = rnaBaseMonomerOrLabel.monomerItem.label;
    } else {
      baseLabelKey = rnaBaseMonomerOrLabel.monomerItem.props.MonomerNaturalAnalogCode;
    }
    return DrawingEntitiesManager.antisenseChainBasesMap(isDnaAntisense)[baseLabelKey];
  }
  static getAntisenseBaseLabelForNode(node, isDnaAntisense) {
    if (node instanceof Nucleotide.Nucleotide || node instanceof Nucleoside.Nucleoside) {
      const {
        rnaBase
      } = node;
      if (rnaBase.hydrogenBonds.length > 0 || rnaBase.covalentBonds.length > 1) {
        return undefined;
      }
      return DrawingEntitiesManager.getAntisenseBaseLabel(rnaBase, isDnaAntisense);
    }
    if (isUnsplitNucleotideNode(node)) {
      if (node.monomer.hydrogenBonds.length > 0) {
        return undefined;
      }
      const naturalAnalogCode = node.monomer.monomerItem.props.MonomerNaturalAnalogCode;
      return SENSE_NATURAL_ANALOGUES.includes(naturalAnalogCode) ? DrawingEntitiesManager.getAntisenseBaseLabel(naturalAnalogCode, isDnaAntisense) : undefined;
    }
    return undefined;
  }
  static createAntisenseNode(node, isDnaAntisense) {
    const antisenseBaseLabel = DrawingEntitiesManager.getAntisenseBaseLabelForNode(node, isDnaAntisense);
    if (!antisenseBaseLabel) {
      return;
    }
    const sugarName = isDnaAntisense ? monomers.RNA_DNA_NON_MODIFIED_PART.SUGAR_DNA : monomers.RNA_DNA_NON_MODIFIED_PART.SUGAR_RNA;
    return Nucleoside.Nucleoside.createOnCanvas(antisenseBaseLabel, node.monomer.position.add(new vec2.Vec2(0, 3)), sugarName);
  }
  createAntisenseChain(isDnaAntisense) {
    const editor = editorSingleton.provideEditorInstance();
    const command = new Command.Command();
    const selectedMonomers = this.selectedEntities.filter(([, drawingEntity]) => drawingEntity instanceof BaseMonomer.BaseMonomer).map(([, monomer]) => monomer);
    const chainsCollection = ChainsCollection.ChainsCollection.fromMonomers(selectedMonomers);
    const chainsForAntisenseCreation = chainsCollection.chains.filter(chain => {
      return chain.subChains.some(subChain => subChain.nodes.some(node => Boolean(DrawingEntitiesManager.getAntisenseBaseLabelForNode(node, isDnaAntisense)) && node.monomer.selected));
    });
    const selectedPiecesInChains = [];
    chainsForAntisenseCreation.forEach(chain => {
      let selectedPiece = [];
      let hasRnaInPiece = false;
      chain.nodes.forEach(node => {
        const hasSelectedMonomerInNode = node.monomers.some(monomer => monomer.selected);
        if (!hasSelectedMonomerInNode) {
          if (hasRnaInPiece) {
            selectedPiecesInChains.push(selectedPiece);
          }
          selectedPiece = [];
          hasRnaInPiece = false;
        } else {
          selectedPiece.push(node);
        }
        if (node instanceof Nucleoside.Nucleoside || node instanceof Nucleotide.Nucleotide || isUnsplitNucleotideNode(node)) {
          hasRnaInPiece = true;
        }
      });
      if (hasRnaInPiece) {
        selectedPiecesInChains.push(selectedPiece);
      }
      selectedPiece = [];
      hasRnaInPiece = false;
    });
    let lastAddedNode;
    let lastAddedMonomer;
    selectedPiecesInChains.forEach(selectedPiece => {
      [...selectedPiece].reverse().forEach(nodeToHandle => {
        const senseNode = nodeToHandle instanceof Nucleotide.Nucleotide && nodeToHandle.phosphate.selected && !nodeToHandle.monomer.selected ? new MonomerSequenceNode.MonomerSequenceNode(nodeToHandle.phosphate) : nodeToHandle;
        if (!senseNode.monomer.selected) {
          lastAddedMonomer = undefined;
          lastAddedNode = undefined;
          return;
        }
        if (senseNode instanceof Nucleotide.Nucleotide || senseNode instanceof Nucleoside.Nucleoside || isUnsplitNucleotideNode(senseNode)) {
          const antisenseNodeCreationResult = DrawingEntitiesManager.createAntisenseNode(senseNode, isDnaAntisense);
          if (!antisenseNodeCreationResult) {
            lastAddedNode = undefined;
            lastAddedMonomer = undefined;
            return;
          }
          const {
            modelChanges: addNucleotideCommand,
            node: addedNode
          } = antisenseNodeCreationResult;
          command.merge(addNucleotideCommand);
          let addedPhosphate;
          if (senseNode instanceof Nucleotide.Nucleotide && senseNode.phosphate.selected || isUnsplitNucleotideNode(senseNode)) {
            const phosphateLibraryItem = rna.getRnaPartLibraryItem(editor, monomers.RNA_DNA_NON_MODIFIED_PART.PHOSPHATE);
            if (!phosphateLibraryItem) {
              KetcherLogger.KetcherLogger.warn('Phosphate is not found in monomers library. Skipping phosphate addition.');
              lastAddedNode = undefined;
              lastAddedMonomer = undefined;
              return;
            }
            const phosphateSeedPosition = senseNode instanceof Nucleotide.Nucleotide ? senseNode.phosphate.position : senseNode.monomer.position;
            const monomerAddCommand = this.addMonomer(phosphateLibraryItem, phosphateSeedPosition.add(new vec2.Vec2(0, 3)));
            addedPhosphate = monomerAddCommand.operations[0].monomer;
            command.merge(monomerAddCommand);
            command.merge(this.createPolymerBond(addedPhosphate, addedNode.firstMonomerInNode, monomers$3.AttachmentPointName.R2, monomers$3.AttachmentPointName.R1));
          }
          if (lastAddedNode) {
            command.merge(this.createPolymerBond(lastAddedMonomer || lastAddedNode.lastMonomerInNode, addedPhosphate || addedNode.firstMonomerInNode, monomers$3.AttachmentPointName.R2, monomers$3.AttachmentPointName.R1));
          }
          const senseMonomerForHydrogenBond = senseNode instanceof Nucleotide.Nucleotide || senseNode instanceof Nucleoside.Nucleoside ? senseNode.rnaBase : senseNode.monomer;
          command.merge(this.createPolymerBond(senseMonomerForHydrogenBond, addedNode.rnaBase, monomers$3.AttachmentPointName.HYDROGEN, monomers$3.AttachmentPointName.HYDROGEN, types.MACROMOLECULES_BOND_TYPES.HYDROGEN));
          lastAddedMonomer = undefined;
          lastAddedNode = addedNode;
        } else {
          lastAddedMonomer = lastAddedMonomer || lastAddedNode?.lastMonomerInNode;
          [...senseNode.monomers].reverse().forEach(monomer => {
            if (!monomer.selected) {
              lastAddedMonomer = undefined;
              lastAddedNode = undefined;
              return;
            }
            if (!monomer.hasAttachmentPoint(monomers$3.AttachmentPointName.R2)) {
              editor.events.error.dispatch(`Monomer ${monomer.label} does not have attachment point R2. Antisense was not created for this monomer.`);
              return;
            }
            if (lastAddedMonomer && !lastAddedMonomer.hasAttachmentPoint(monomers$3.AttachmentPointName.R1)) {
              editor.events.error.dispatch(`Monomer ${lastAddedMonomer.label} does not have attachment point R1. Antisense was not created for this monomer.`);
              return;
            }
            const isModifiedPhosphate = monomer instanceof Phosphate.Phosphate && monomer.isModification;
            const isAmbiguousMonomer = monomer instanceof AmbiguousMonomer.AmbiguousMonomer;
            let antisenseMonomerItem = monomer.monomerItem;
            if (isModifiedPhosphate || isAmbiguousMonomer) {
              const nonModifiedPhosphateItem = rna.getRnaPartLibraryItem(editor, monomers.RNA_DNA_NON_MODIFIED_PART.PHOSPHATE);
              if (nonModifiedPhosphateItem) {
                antisenseMonomerItem = nonModifiedPhosphateItem;
              } else if (isAmbiguousMonomer) {
                antisenseMonomerItem = monomer.variantMonomerItem;
              }
            }
            const monomerAddCommand = this.addMonomer(antisenseMonomerItem, monomer.position.add(new vec2.Vec2(0, 4.25)));
            const addedMonomer = monomerAddCommand.operations[0].monomer;
            command.merge(monomerAddCommand);
            if (lastAddedMonomer) {
              command.merge(this.createPolymerBond(lastAddedMonomer, addedMonomer, monomers$3.AttachmentPointName.R2, monomers$3.AttachmentPointName.R1));
            }
            lastAddedNode = senseNode;
            lastAddedMonomer = addedMonomer;
          });
        }
      });
      lastAddedNode = undefined;
      lastAddedMonomer = undefined;
    });
    command.merge(this.applySnakeLayout(true, true));
    if (editor.mode.modeName === 'sequence-layout-mode') {
      command.addOperation(new index$2.ReinitializeModeOperation());
    }
    command.setUndoOperationsByPriority();
    return command;
  }
  get monomersArray() {
    return [...this.monomers.values()];
  }
  get polymerBondsArray() {
    return [...this.polymerBonds.values()];
  }
  get molecules() {
    return this.monomersArray.filter(monomer => {
      return monomer.monomerItem.props.isMicromoleculeFragment && !monomers$1.isMonomerSgroupWithAttachmentPoints(monomer);
    });
  }
  checkBondForOverlapsByMonomers(polymerBond, monomers$1) {
    const editor = editorSingleton.provideEditorInstance();
    if (!editor || editor.mode.modeName === 'sequence-layout-mode') {
      return false;
    }
    const secondMonomer = polymerBond.secondMonomer;
    if (!secondMonomer) {
      return false;
    }
    if (!polymerBond.isHorizontal && !polymerBond.isVertical) {
      return false;
    }
    const monomersToUse = monomers$1 ?? this.monomersArray;
    if (monomersToUse.length > 500) {
      return false;
    }
    const previousOverlap = this.bondsMonomersOverlaps.get(polymerBond.id);
    const monomersToUseWithPreviousOverlap = previousOverlap ? [previousOverlap, ...monomersToUse] : monomersToUse;
    const overlappingMonomer = monomersToUseWithPreviousOverlap.find(monomer => {
      if (monomer.id === polymerBond.firstMonomer.id || monomer.id === secondMonomer.id) {
        return false;
      }
      const distanceFromMonomerToLine = monomer.center.calculateDistanceToLine([polymerBond.firstMonomer.center, secondMonomer.center]);
      return distanceFromMonomerToLine < monomers.HalfMonomerSize;
    });
    if (overlappingMonomer) {
      this.bondsMonomersOverlaps.set(polymerBond.id, overlappingMonomer);
    }
    return Boolean(overlappingMonomer);
  }
  detectBondsOverlappedByMonomers(polymerBonds) {
    const bondsToCheck = polymerBonds ?? this.polymerBondsArray;
    bondsToCheck.forEach(polymerBond => {
      polymerBond.isOverlappedByMonomer = this.checkBondForOverlapsByMonomers(polymerBond);
    });
  }
  deleteRxnArrowModelChange(rxnArrow) {
    this.rxnArrows.delete(rxnArrow.id);
  }
  addRxnArrowModelChange(type, position, height, initiallySelected, arrowId, _arrow) {
    if (_arrow) {
      this.ensureArrowId(_arrow);
      this.rxnArrows.set(_arrow.id, _arrow);
      return _arrow;
    }
    const rxnArrow = new CoreRxnArrow.RxnArrow(type, position, height, DrawingEntitiesManager.normalizeInitiallySelected(initiallySelected));
    rxnArrow.arrowId = arrowId;
    this.ensureArrowId(rxnArrow);
    this.rxnArrows.set(rxnArrow.id, rxnArrow);
    return rxnArrow;
  }
  addRxnArrow(type, position, height, initiallySelected, arrowId) {
    const command = new Command.Command();
    const operation = new rxnArrow.RxnArrowAddOperation(arrow => this.addRxnArrowModelChange(type, position, height, initiallySelected, arrowId, arrow), this.deleteRxnArrowModelChange.bind(this));
    command.addOperation(operation);
    return command;
  }
  deleteRxnArrow(rxnArrow$1) {
    const command = new Command.Command();
    const operation = new rxnArrow.RxnArrowDeleteOperation(rxnArrow$1, this.deleteRxnArrowModelChange.bind(this), arrow => this.addRxnArrowModelChange(rxnArrow$1.type, rxnArrow$1.startEndPosition, rxnArrow$1.height, rxnArrow$1.initiallySelected, rxnArrow$1.arrowId, arrow));
    command.addOperation(operation);
    return command;
  }
  deleteMultitailArrowModelChange(multitailArrow) {
    this.multitailArrows.delete(multitailArrow.id);
  }
  addMultitailArrowArrowModelChange(multitailArrowKetNode, arrowId, _arrow) {
    if (_arrow) {
      this.ensureArrowId(_arrow);
      this.multitailArrows.set(_arrow.id, _arrow);
      return _arrow;
    }
    const multitailArrow = CoreMultitailArrow.MultitailArrow.fromKet(multitailArrowKetNode);
    multitailArrow.arrowId = arrowId;
    this.ensureArrowId(multitailArrow);
    this.multitailArrows.set(multitailArrow.id, multitailArrow);
    return multitailArrow;
  }
  addMultitailArrow(multitailArrowKetNode, arrowId) {
    const command = new Command.Command();
    const operation = new multitailArrow.MultitailArrowAddOperation(arrow => this.addMultitailArrowArrowModelChange(multitailArrowKetNode, arrowId, arrow), this.deleteMultitailArrowModelChange.bind(this));
    command.addOperation(operation);
    return command;
  }
  deleteMultitailArrow(multitailArrow$1) {
    const command = new Command.Command();
    const operation = new multitailArrow.MultitailArrowDeleteOperation(multitailArrow$1, this.deleteMultitailArrowModelChange.bind(this), arrow => this.addMultitailArrowArrowModelChange(multitailArrow$1.toKetNode(), multitailArrow$1.arrowId, arrow));
    command.addOperation(operation);
    return command;
  }
  deleteRxnPlusModelChange(rxnPlus) {
    this.rxnPluses.delete(rxnPlus.id);
  }
  addRxnPlusModelChange(position, initiallySelected, _rxnPlus) {
    if (_rxnPlus) {
      this.rxnPluses.set(_rxnPlus.id, _rxnPlus);
      return _rxnPlus;
    }
    const rxnPlus = new CoreRxnPlus.RxnPlus(position, DrawingEntitiesManager.normalizeInitiallySelected(initiallySelected));
    this.rxnPluses.set(rxnPlus.id, rxnPlus);
    return rxnPlus;
  }
  addRxnPlus(position, initiallySelected) {
    const command = new Command.Command();
    const operation = new rxnPlus.RxnPlusAddOperation(this.addRxnPlusModelChange.bind(this, position, initiallySelected), this.deleteRxnPlusModelChange.bind(this));
    command.addOperation(operation);
    return command;
  }
  deleteRxnPlus(rxnPlus$1) {
    const command = new Command.Command();
    const operation = new rxnPlus.RxnPlusDeleteOperation(rxnPlus$1, this.deleteRxnPlusModelChange.bind(this), this.addRxnPlusModelChange.bind(this, rxnPlus$1.position, rxnPlus$1.initiallySelected));
    command.addOperation(operation);
    return command;
  }
  selectAllConnectedEntities(startEntity) {
    const command = new Command.Command();
    const process = entity => {
      entity.selected = true;
      command.merge(this.createDrawingEntitySelectionCommand(entity));
    };
    this.visitAllConnectedEntities(startEntity, process);
    return command;
  }
  visitAllConnectedEntities(startEntity, process) {
    const queue = [startEntity];
    const visited = new Set();
    while (queue.length > 0) {
      const current = queue.shift();
      if (!current || visited.has(current.id)) continue;
      process(current);
      visited.add(current.id);
      if (current instanceof BaseMonomer.BaseMonomer) {
        queue.push(...current.hydrogenBonds, ...current.bonds);
      } else if (current instanceof HydrogenBond.HydrogenBond) {
        queue.push(current.firstEndEntity, ...(current.secondEndEntity ? [current.secondEndEntity] : []));
      } else if (current instanceof PolymerBond.PolymerBond) {
        queue.push(current.firstMonomer);
        if (current.secondMonomer) queue.push(current.secondMonomer);
      } else if (current instanceof MonomerToAtomBond.MonomerToAtomBond) {
        queue.push(current.monomer, current.atom);
      } else if (current instanceof CoreBond.Bond) {
        queue.push(current.firstAtom, current.secondAtom);
      } else if (current instanceof CoreAtom.Atom) {
        queue.push(...current.bonds);
      }
    }
  }
  getConnectedMolecule(startEntity, entitiesToReturn = [CoreAtom.Atom, CoreBond.Bond]) {
    const connectedMoleculeMonomers = [];
    const queue = [startEntity];
    const visited = new Set();
    while (queue.length > 0) {
      const current = queue.shift();
      if (!current || visited.has(current.id)) continue;
      visited.add(current.id);
      if (current instanceof CoreBond.Bond) {
        queue.push(current.firstAtom, current.secondAtom);
        if (entitiesToReturn.includes(CoreBond.Bond)) {
          connectedMoleculeMonomers.push(current);
        }
      } else if (current instanceof CoreAtom.Atom) {
        queue.push(...current.bonds);
        if (entitiesToReturn.includes(CoreAtom.Atom)) {
          connectedMoleculeMonomers.push(current);
        }
      }
    }
    return connectedMoleculeMonomers;
  }
  createRotationHistoryCommand(initialPositions) {
    const command = new Command.Command();
    const zeroOffset = new vec2.Vec2(0, 0);
    [...this.atoms.values(), ...this.monomers.values(), ...this.rxnArrows.values(), ...this.multitailArrows.values(), ...this.rxnPluses.values()].forEach(drawingEntity => {
      if (drawingEntity instanceof BaseMonomer.BaseMonomer && drawingEntity.monomerItem.props.isMicromoleculeFragment && !monomers$1.isMonomerSgroupWithAttachmentPoints(drawingEntity)) {
        return;
      }
      if (!drawingEntity.selected) {
        return;
      }
      const initialPosition = initialPositions.get(drawingEntity.id);
      if (!initialPosition) {
        return;
      }
      const delta = drawingEntity.position.sub(initialPosition);
      if (delta.length() === 0) {
        return;
      }
      command.merge(this.createDrawingEntityMovingCommand(drawingEntity, zeroOffset, delta));
    });
    this.polymerBonds.forEach(drawingEntity => {
      if (drawingEntity.selected || drawingEntity.firstMonomer.selected || drawingEntity.secondMonomer?.selected) {
        command.merge(this.createDrawingEntityMovingCommand(drawingEntity, zeroOffset, zeroOffset));
      }
    });
    this.monomerToAtomBonds.forEach(drawingEntity => {
      if (drawingEntity.selected || drawingEntity.monomer.selected || drawingEntity.atom.selected) {
        command.merge(this.createDrawingEntityMovingCommand(drawingEntity, zeroOffset, zeroOffset));
      }
    });
    this.bonds.forEach(drawingEntity => {
      if (drawingEntity.selected || drawingEntity.firstAtom.selected || drawingEntity.secondAtom.selected) {
        command.merge(this.createDrawingEntityMovingCommand(drawingEntity, zeroOffset, zeroOffset));
      }
    });
    return command;
  }
  deleteStereoFlagModelChange(stereoFlag) {
    this.stereoFlags.delete(stereoFlag.id);
  }
  addStereoFlagModelChange(position, flagType, relatedMonomer, _stereoFlag) {
    if (_stereoFlag) {
      this.stereoFlags.set(_stereoFlag.id, _stereoFlag);
      return _stereoFlag;
    }
    const stereoFlag = new CoreStereoFlag.CoreStereoFlag(position, flagType, relatedMonomer);
    this.stereoFlags.set(stereoFlag.id, stereoFlag);
    return stereoFlag;
  }
  addStereoFlag(position, flagType, relatedMonomer) {
    const command = new Command.Command();
    const operation = new index$3.StereoFlagAddOperation(this.addStereoFlagModelChange.bind(this, position, flagType, relatedMonomer), this.deleteStereoFlagModelChange.bind(this));
    command.addOperation(operation);
    return command;
  }
  deleteStereoFlag(stereoFlag) {
    const command = new Command.Command();
    const operation = new index$3.StereoFlagDeleteOperation(stereoFlag, this.deleteStereoFlagModelChange.bind(this), this.addStereoFlagModelChange.bind(this, stereoFlag.position, stereoFlag.flagType, stereoFlag.relatedMonomer));
    command.addOperation(operation);
    return command;
  }
  getStereoFlagForMonomer(monomer) {
    for (const stereoFlag of this.stereoFlags.values()) {
      if (stereoFlag.relatedMonomer === monomer) {
        return stereoFlag;
      }
    }
    return undefined;
  }
  replaceMonomer(oldMonomer, newTemplate) {
    const command = new Command.Command();
    const position = new vec2.Vec2(oldMonomer.position.x, oldMonomer.position.y);
    const originalBonds = replacementHelpers.collectMonomerBonds(oldMonomer);
    const addCommand = this.addMonomer(newTemplate, position);
    command.merge(addCommand);
    const monomerAddOp = addCommand.operations[0];
    const newMonomer = monomerAddOp.monomer;
    const plan = replacementHelpers.computeReestablishableBonds(originalBonds, newMonomer);
    command.merge(this.deleteMonomer(oldMonomer, true ));
    for (const record of plan.lost) {
      if (record.bond instanceof PolymerBond.PolymerBond || record.bond instanceof HydrogenBond.HydrogenBond) {
        command.merge(this.deletePolymerBond(record.bond));
      }
    }
    for (const record of plan.reestablishable) {
      if (record.attachmentPointName === 'hydrogen') {
        continue;
      }
      if (record.otherAttachmentPointName === null) continue;
      command.merge(this.createPolymerBond(newMonomer, record.otherEntity, record.attachmentPointName, record.otherAttachmentPointName));
    }
    command.setUndoOperationsByPriority();
    return {
      command,
      newMonomer
    };
  }
  replacePreset(oldSugar, newPresetTemplate, initialSugarPosition, originalComponentsOverride) {
    const command = new Command.Command();
    if (!newPresetTemplate.sugar) {
      KetcherLogger.KetcherLogger.error('New preset template must have a sugar component');
      return {
        command
      };
    }
    const originalComponents = originalComponentsOverride && originalComponentsOverride.length > 0 ? originalComponentsOverride : [oldSugar];
    const allOriginalBonds = [];
    const bondToOriginalComponent = new Map();
    for (const component of originalComponents) {
      const componentBonds = replacementHelpers.collectMonomerBonds(component);
      for (const record of componentBonds) {
        bondToOriginalComponent.set(record.bond, component);
      }
      allOriginalBonds.push(...componentBonds);
    }
    const externalBonds = allOriginalBonds.filter(record => !originalComponents.includes(record.otherEntity));
    for (const component of originalComponents) {
      command.merge(this.deleteMonomer(component, false));
    }
    const uniqueBonds = new Set(allOriginalBonds.map(r => r.bond));
    for (const bond of uniqueBonds) {
      if (bond instanceof PolymerBond.PolymerBond || bond instanceof HydrogenBond.HydrogenBond) {
        command.merge(this.deletePolymerBond(bond));
      }
    }
    const {
      sugarPosition,
      rnaBasePosition,
      phosphatePosition
    } = this.computePresetPositions(newPresetTemplate, initialSugarPosition);
    const {
      command: addPresetCommand,
      monomers: newComponents
    } = this.addRnaPreset({
      sugar: newPresetTemplate.sugar,
      sugarPosition,
      rnaBase: newPresetTemplate.base,
      rnaBasePosition,
      phosphate: newPresetTemplate.phosphate,
      phosphatePosition,
      connections: newPresetTemplate.connections
    });
    command.merge(addPresetCommand);
    const newSugar = newComponents.find(m => m instanceof Sugar.Sugar);
    for (const record of externalBonds) {
      if (record.attachmentPointName === 'hydrogen') {
        continue;
      }
      if (record.otherAttachmentPointName === null) continue;
      const newComponent = this.findNewPresetComponentForBond(record, originalComponents, newComponents, bondToOriginalComponent);
      if (!newComponent) continue;
      if (!newComponent.isAttachmentPointExistAndFree(record.attachmentPointName)) {
        continue;
      }
      command.merge(this.createPolymerBond(newComponent, record.otherEntity, record.attachmentPointName, record.otherAttachmentPointName));
    }
    command.setUndoOperationsByPriority();
    return {
      command,
      newSugar: newSugar ?? newComponents[0]
    };
  }
  computePresetPositions(preset, initialSugarPosition) {
    const baseOffset = coordinates.Coordinates.canvasToModel(new vec2.Vec2(0, layout.SnakeLayoutCellWidth));
    const isLeftPhosphate = preset.phosphate && rnaPresetConnections.getRnaPresetPhosphatePosition(preset) === 'left';
    const phosphateOffset = coordinates.Coordinates.canvasToModel(new vec2.Vec2(layout.SnakeLayoutCellWidth, 0));
    const sugarPosition = isLeftPhosphate ? initialSugarPosition.sub(phosphateOffset) : initialSugarPosition;
    return {
      sugarPosition,
      rnaBasePosition: preset.base ? sugarPosition.add(baseOffset) : undefined,
      phosphatePosition: preset.phosphate ? sugarPosition.add(phosphateOffset) : undefined
    };
  }
  findNewPresetComponentForBond(record, originalComponents, newComponents, bondToOriginalComponent) {
    const originalComponent = bondToOriginalComponent.get(record.bond) ?? originalComponents.find(c => {
      const bonds = replacementHelpers.collectMonomerBonds(c);
      return bonds.some(b => b.bond === record.bond);
    });
    if (!originalComponent) return undefined;
    if (monomers$2.isSugarOrAmbiguousSugar(originalComponent)) {
      return newComponents.find(monomers$2.isSugarOrAmbiguousSugar);
    }
    if (monomers$2.isRnaBaseOrAmbiguousRnaBase(originalComponent)) {
      return newComponents.find(monomers$2.isRnaBaseOrAmbiguousRnaBase);
    }
    if (monomers$2.isPhosphateOrAmbiguousPhosphate(originalComponent)) {
      return newComponents.find(monomers$2.isPhosphateOrAmbiguousPhosphate);
    }
    const newSugar = newComponents.find(monomers$2.isSugarOrAmbiguousSugar);
    if (newSugar?.isAttachmentPointExistAndFree(record.attachmentPointName)) {
      return newSugar;
    }
    const newPhosphate = newComponents.find(monomers$2.isPhosphateOrAmbiguousPhosphate);
    if (newPhosphate?.isAttachmentPointExistAndFree(record.attachmentPointName)) {
      return newPhosphate;
    }
    const newBase = newComponents.find(monomers$2.isRnaBaseOrAmbiguousRnaBase);
    if (newBase?.isAttachmentPointExistAndFree(record.attachmentPointName)) {
      return newBase;
    }
    return undefined;
  }
}

exports.DrawingEntitiesManager = DrawingEntitiesManager;
exports.MONOMER_START_X_POSITION = MONOMER_START_X_POSITION;
exports.MONOMER_START_Y_POSITION = MONOMER_START_Y_POSITION;
exports.SNAKE_LAYOUT_Y_OFFSET_BETWEEN_CHAINS = SNAKE_LAYOUT_Y_OFFSET_BETWEEN_CHAINS;
//# sourceMappingURL=DrawingEntitiesManager.js.map
