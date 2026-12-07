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
var coordinates = require('../shared/coordinates.js');
require('../editor.types.js');
require('../../../domain/entities/atom.js');
require('../../../domain/constants/elements.js');
require('../../../domain/constants/element.types.js');
require('../../../domain/constants/generics.js');
require('../../../domain/constants/chains.js');
require('../../../domain/constants/monomers.js');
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
require('../../../domain/entities/vec2.js');
require('../../../domain/entities/rxnArrow.js');
require('../../../domain/entities/simpleObject.js');
require('lodash');
require('../../../domain/entities/text.js');
require('../../../domain/entities/Axis.js');
require('../../formatters/types/ket.js');
require('../../../domain/helpers/monomers.js');
require('../../../domain/entities/multitailArrow.js');
var monomers = require('../../../domain/types/monomers.js');
require('../../../domain/types/entities.js');
var MonomerToAtomBond = require('../../../domain/entities/MonomerToAtomBond.js');
var HydrogenBond = require('../../../domain/entities/HydrogenBond.js');
var Command = require('../../../domain/entities/Command.js');
require('../../../domain/entities/AmbiguousMonomer.js');
require('../../../domain/entities/monomer-chains/types.js');
var types = require('./types.js');
require('../../../domain/entities/CoreAtom.js');
require('./Zoom.js');
require('d3');
require('../../render/renderers/constants.js');
require('../../render/raphael-ext.js');
require('../../render/restruct/generalEnumTypes.js');
require('../../render/restruct/reatom.js');
require('../../render/restruct/showHydrogenLabels.js');
require('svgpath');
require('../../render/render.constants.js');
require('../../render/restruct/rergroup.js');
require('../shared/constants.js');
require('paper');
require('lodash/fp');
require('../../render/restruct/remultitailArrow.js');
require('../../render/notifyRenderComplete.js');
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
var bondConnectionHelpers = require('./bondConnectionHelpers.js');

class PolymerBond {
  editor;
  _bondRenderer;
  get bondRenderer() {
    return this._bondRenderer;
  }
  set bondRenderer(renderer) {
    const isStartingConnection = !this._bondRenderer && Boolean(renderer);
    this._bondRenderer = renderer;
    this.editor.canvas.toggleAttribute('data-drawing-connection', Boolean(renderer));
    if (isStartingConnection) {
      this.editor.drawingEntitiesManager.bonds.forEach(bond => {
        bond.turnOffHover();
        bond.renderer?.redrawHover();
      });
    }
  }
  isBondConnectionModalOpen = false;
  history;
  bondType;
  constructor(editor, ...args) {
    this.editor = editor;
    const [options] = args;
    this.editor = editor;
    this.history = EditorHistory.EditorHistory.getInstance(this.editor);
    this.bondType = options.toolName === types.ToolName.bondSingle ? types.MACROMOLECULES_BOND_TYPES.SINGLE : types.MACROMOLECULES_BOND_TYPES.HYDROGEN;
  }
  get isHydrogenBond() {
    return this.bondType === types.MACROMOLECULES_BOND_TYPES.HYDROGEN;
  }
  mouseDownAttachmentPoint(event) {
    if (this.isHydrogenBond) {
      return;
    }
    const selectedRenderer = event.target?.__data__;
    if (selectedRenderer instanceof AttachmentPoint.AttachmentPoint && !selectedRenderer.monomer.isAttachmentPointUsed(event.attachmentPointName)) {
      selectedRenderer.monomer.setChosenFirstAttachmentPoint(event.attachmentPointName);
    }
  }
  removeBond() {
    const modelChanges = this.bondRenderer ? this.editor.drawingEntitiesManager.cancelPolymerBondCreation(this.bondRenderer.polymerBond) : new Command.Command();
    this.bondRenderer = undefined;
    return modelChanges;
  }
  mousedown(event) {
    const selectedRenderer = event.target?.__data__;
    if (selectedRenderer instanceof BaseMonomerRenderer.BaseMonomerRenderer || selectedRenderer instanceof AttachmentPoint.AttachmentPoint) {
      const startAttachmentPoint = selectedRenderer.monomer.startBondAttachmentPoint;
      if (!startAttachmentPoint && !this.isHydrogenBond) {
        this.editor.events.error.dispatch("Selected monomer doesn't have any free attachment points");
        return;
      }
      const {
        polymerBond,
        command: modelChanges
      } = this.editor.drawingEntitiesManager.startPolymerBondCreation(selectedRenderer.monomer, selectedRenderer.monomer.position, coordinates.Coordinates.canvasToModel(this.editor.lastCursorPositionOfCanvas), this.bondType);
      this.editor.renderersContainer.update(modelChanges);
      this.bondRenderer = polymerBond.renderer;
    }
  }
  mousemove() {
    if (this.bondRenderer) {
      const modelChanges = this.editor.drawingEntitiesManager.movePolymerBond(this.bondRenderer.polymerBond, coordinates.Coordinates.canvasToModel(this.editor.lastCursorPositionOfCanvas));
      this.editor.renderersContainer.update(modelChanges);
    }
  }
  mouseLeavePolymerBond(event) {
    const renderer = event.target?.__data__;
    if (this.bondRenderer || !renderer?.polymerBond) return;
    const modelChanges = this.editor.drawingEntitiesManager.hidePolymerBondInformation(renderer.polymerBond);
    this.editor.renderersContainer.update(modelChanges);
  }
  mouseOverPolymerBond(event) {
    if (this.bondRenderer) return;
    const renderer = event.target?.__data__;
    if (!renderer) return;
    const modelChanges = this.editor.drawingEntitiesManager.showPolymerBondInformation(renderer.polymerBond);
    this.editor.renderersContainer.update(modelChanges);
  }
  mouseOverMonomer(event) {
    const renderer = event.target?.__data__;
    if (!renderer) return;
    let modelChanges;
    if (this.bondRenderer) {
      if (this.bondRenderer?.polymerBond.firstMonomer === renderer.monomer) {
        return;
      }
      const shouldCalculateBonds = !this.shouldInvokeModal(this.bondRenderer?.polymerBond.firstMonomer, renderer.monomer, false);
      modelChanges = this.editor.drawingEntitiesManager.intendToFinishBondCreation(renderer.monomer, this.bondRenderer?.polymerBond, this.isHydrogenBond ? false : shouldCalculateBonds);
    } else {
      modelChanges = this.editor.drawingEntitiesManager.intendToStartBondCreation(renderer.monomer);
    }
    this.editor.renderersContainer.update(modelChanges);
  }
  mouseOverAttachmentPoint(event) {
    if (this.isHydrogenBond) {
      return;
    }
    const renderer = event.target?.__data__;
    let modelChanges;
    if (renderer.monomer.isAttachmentPointUsed(event.attachmentPointName)) {
      return;
    }
    if (this.bondRenderer) {
      if (this.bondRenderer?.polymerBond.firstMonomer === renderer.monomer) {
        return;
      }
      const shouldCalculateBonds = !this.shouldInvokeModal(this.bondRenderer?.polymerBond.firstMonomer, renderer.monomer, false);
      modelChanges = this.editor.drawingEntitiesManager.intendToFinishAttachmenPointBondCreation(renderer.monomer, this.bondRenderer?.polymerBond, event.attachmentPointName, shouldCalculateBonds);
    } else {
      modelChanges = this.editor.drawingEntitiesManager.intendToStartAttachmenPointBondCreation(renderer.monomer, event.attachmentPointName);
    }
    this.editor.renderersContainer.update(modelChanges);
  }
  mouseLeaveMonomer(event) {
    const eventToElementData = event.relatedTarget?.__data__;
    const eventFromElementData = event.target?.__data__;
    if (eventToElementData instanceof AttachmentPoint.AttachmentPoint && eventToElementData.monomer === eventFromElementData?.monomer) {
      eventToElementData.monomer.removePotentialBonds();
      return;
    }
    const renderer = event.target?.__data__;
    if (!renderer) return;
    if (renderer !== this.bondRenderer?.polymerBond?.firstMonomer?.renderer && !this.isBondConnectionModalOpen) {
      const modelChanges = this.editor.drawingEntitiesManager.cancelIntentionToFinishBondCreation(renderer.monomer, this.bondRenderer?.polymerBond);
      this.editor.renderersContainer.update(modelChanges);
    }
  }
  mouseLeaveAttachmentPoint(event) {
    if (this.isBondConnectionModalOpen) {
      return;
    }
    const attachmentPointRenderer = event.target?.__data__;
    if (!attachmentPointRenderer) return;
    if (attachmentPointRenderer.monomer.renderer !== this.bondRenderer?.polymerBond?.firstMonomer?.renderer) {
      const modelChanges = this.editor.drawingEntitiesManager.cancelIntentionToFinishBondCreation(attachmentPointRenderer.monomer, this.bondRenderer?.polymerBond);
      this.editor.renderersContainer.update(modelChanges);
    }
  }
  mouseUpAttachmentPoint(event) {
    const renderer = event.target?.__data__;
    if (!renderer) return;
    const isFirstMonomerHovered = renderer.monomer.renderer === this.bondRenderer?.polymerBond?.firstMonomer?.renderer;
    if (this.bondRenderer && !isFirstMonomerHovered) {
      const firstMonomer = this.bondRenderer?.polymerBond?.firstMonomer;
      const secondMonomer = renderer.monomer;
      if (secondMonomer.isAttachmentPointUsed(event.attachmentPointName)) {
        this.mouseup();
        return;
      }
      for (const attachmentPoint in secondMonomer.attachmentPointsToBonds) {
        const bond = secondMonomer.attachmentPointsToBonds[attachmentPoint];
        if (!bond) {
          continue;
        }
        const alreadyHasBond = bond.firstMonomer === firstMonomer && bond.secondMonomer === secondMonomer || bond.firstMonomer === secondMonomer && bond.secondMonomer === firstMonomer;
        if (alreadyHasBond) {
          const existingBondIsSingleBond = !(bond instanceof HydrogenBond.HydrogenBond);
          if (existingBondIsSingleBond && this.isHydrogenBond) {
            this.editor.events.error.dispatch('Unable to establish a hydrogen bond between two monomers connected with a single bond');
          } else {
            this.editor.events.error.dispatch("There can't be more than 1 bond between the first and the second monomer");
          }
          return;
        }
      }
      secondMonomer.setChosenSecondAttachmentPoint(event.attachmentPointName);
      const showModal = this.shouldInvokeModal(firstMonomer, secondMonomer);
      if (showModal) {
        this.isBondConnectionModalOpen = true;
        this.editor.events.openMonomerConnectionModal.dispatch({
          firstMonomer,
          secondMonomer
        });
        return;
      }
      const modelChanges = this.finishBondCreation(renderer.monomer);
      this.history.update(modelChanges);
      if (modelChanges.operations[0]?.polymerBond) {
        this.editor.drawingEntitiesManager.detectBondsOverlappedByMonomers([modelChanges.operations[0].polymerBond]);
      }
      this.editor.renderersContainer.update(modelChanges);
      this.editor.renderersContainer.deletePolymerBond(this.bondRenderer.polymerBond);
      this.bondRenderer = undefined;
      event.stopPropagation();
    }
  }
  finishBondCreation(secondMonomer) {
    assert.assert(this.bondRenderer);
    if (!this.isHydrogenBond && !secondMonomer.hasFreeAttachmentPoint) {
      this.editor.events.error.dispatch("Monomers don't have any connection point available");
      return this.editor.drawingEntitiesManager.cancelPolymerBondCreation(this.bondRenderer.polymerBond);
    }
    if (this.isHydrogenBond && secondMonomer.hasHydrogenBondWithMonomer(this.bondRenderer?.polymerBond.firstMonomer)) {
      this.editor.events.error.dispatch('Unable to establish multiple hydrogen bonds between two monomers');
      return this.editor.drawingEntitiesManager.cancelPolymerBondCreation(this.bondRenderer.polymerBond);
    }
    const firstMonomerAttachmentPoint = this.isHydrogenBond ? monomers.AttachmentPointName.HYDROGEN : this.bondRenderer.polymerBond.firstMonomer.getPotentialAttachmentPointByBond(this.bondRenderer.polymerBond);
    const secondMonomerAttachmentPoint = this.isHydrogenBond ? monomers.AttachmentPointName.HYDROGEN : secondMonomer.getPotentialAttachmentPointByBond(this.bondRenderer.polymerBond);
    assert.assert(firstMonomerAttachmentPoint);
    assert.assert(secondMonomerAttachmentPoint);
    if (firstMonomerAttachmentPoint === secondMonomerAttachmentPoint && !this.isHydrogenBond) {
      this.editor.events.error.dispatch('You have connected monomers with attachment points of the same group');
    }
    return this.editor.drawingEntitiesManager.finishPolymerBondCreation(this.bondRenderer.polymerBond, secondMonomer, firstMonomerAttachmentPoint, this.isHydrogenBond ? monomers.AttachmentPointName.HYDROGEN : secondMonomerAttachmentPoint, this.bondType);
  }
  mouseup() {
    if (this.isBondConnectionModalOpen) {
      return;
    }
    const modelChanges = this.removeBond();
    this.editor.renderersContainer.update(modelChanges);
  }
  mouseUpMonomer(event) {
    const renderer = event.target?.__data__;
    const isFirstMonomerHovered = renderer === this.bondRenderer?.polymerBond?.firstMonomer?.renderer;
    if (this.bondRenderer && renderer?.monomer && !isFirstMonomerHovered) {
      const firstMonomer = this.bondRenderer?.polymerBond?.firstMonomer;
      const secondMonomer = renderer?.monomer;
      for (const attachmentPoint in secondMonomer?.attachmentPointsToBonds) {
        const bond = secondMonomer.attachmentPointsToBonds[attachmentPoint];
        if (!bond) {
          continue;
        }
        const alreadyHasBond = bond.firstMonomer === firstMonomer && bond.secondMonomer === secondMonomer || bond.firstMonomer === secondMonomer && bond.secondMonomer === firstMonomer;
        if (alreadyHasBond) {
          const existingBondIsSingleBond = !(bond instanceof HydrogenBond.HydrogenBond);
          if (existingBondIsSingleBond && this.isHydrogenBond) {
            this.editor.events.error.dispatch('Unable to establish a hydrogen bond between two monomers connected with a single bond');
          } else {
            this.editor.events.error.dispatch("There can't be more than 1 bond between the first and the second monomer");
          }
          return;
        }
      }
      const showModal = this.shouldInvokeModal(firstMonomer, secondMonomer);
      if (showModal) {
        this.isBondConnectionModalOpen = true;
        this.editor.events.openMonomerConnectionModal.dispatch({
          firstMonomer,
          secondMonomer
        });
        return;
      }
      const modelChanges = this.finishBondCreation(renderer.monomer);
      if (modelChanges.operations[0]?.polymerBond) {
        this.editor.drawingEntitiesManager.detectBondsOverlappedByMonomers([modelChanges.operations[0].polymerBond]);
      }
      this.editor.renderersContainer.update(modelChanges);
      this.editor.renderersContainer.deletePolymerBond(this.bondRenderer.polymerBond);
      this.bondRenderer = undefined;
      this.history.update(modelChanges);
      event.stopPropagation();
    }
  }
  mouseUpAtom(event) {
    if (!this.bondRenderer || this.isHydrogenBond) {
      return;
    }
    const atomRenderer = event.target?.__data__;
    if (!atomRenderer) return;
    const monomer = this.bondRenderer?.polymerBond.firstMonomer;
    if (!this.isHydrogenBond && !monomer.chosenFirstAttachmentPointForBond) {
      this.editor.events.error.dispatch('Monomer to Atom supports only attachment points for bond creation');
      return;
    }
    const attachmentPoint = monomer.getPotentialAttachmentPointByBond(this.bondRenderer?.polymerBond) ?? monomer?.getValidSourcePoint();
    const atom = atomRenderer.atom;
    const existingBondWithMonomer = atom.bonds.find(bond => bond instanceof MonomerToAtomBond.MonomerToAtomBond && bond.monomer === monomer);
    if (existingBondWithMonomer) {
      this.editor.events.error.dispatch('Only one connection between monomer and atom is allowed');
      this.editor.drawingEntitiesManager.deletePolymerBond(this.bondRenderer?.polymerBond);
      this.bondRenderer?.remove();
      this.bondRenderer = undefined;
      monomer.setChosenFirstAttachmentPoint(null);
      return;
    }
    this.editor.drawingEntitiesManager.deletePolymerBond(this.bondRenderer?.polymerBond);
    this.bondRenderer?.remove();
    this.bondRenderer = undefined;
    monomer.setChosenFirstAttachmentPoint(null);
    if (!attachmentPoint) {
      return;
    }
    const modelChanges = this.editor.drawingEntitiesManager.addMonomerToAtomBond(monomer, atomRenderer.atom, attachmentPoint);
    this.editor.renderersContainer.update(modelChanges);
    this.history.update(modelChanges);
  }
  handleBondCreation = payload => {
    assert.assert(this.bondRenderer);
    const {
      secondMonomer,
      firstSelectedAttachmentPoint,
      secondSelectedAttachmentPoint
    } = payload;
    const modelChanges = this.editor.drawingEntitiesManager.finishPolymerBondCreation(this.bondRenderer.polymerBond, secondMonomer, firstSelectedAttachmentPoint, secondSelectedAttachmentPoint);
    this.history.update(modelChanges);
    this.editor.renderersContainer.update(modelChanges);
    if (firstSelectedAttachmentPoint === secondSelectedAttachmentPoint) {
      this.editor.events.error.dispatch('You have connected monomers with attachment points of the same group');
    }
    this.isBondConnectionModalOpen = false;
    this.editor.renderersContainer.deletePolymerBond(this.bondRenderer.polymerBond);
    this.bondRenderer = undefined;
  };
  handleBondCreationCancellation = secondMonomer => {
    if (!this.bondRenderer) {
      return;
    }
    const modelChanges = this.editor.drawingEntitiesManager.cancelPolymerBondCreation(this.bondRenderer.polymerBond, secondMonomer);
    this.editor.renderersContainer.update(modelChanges);
    this.isBondConnectionModalOpen = false;
    this.bondRenderer = undefined;
  };
  destroy() {
    const modelChanges = this.removeBond();
    this.isBondConnectionModalOpen = false;
    modelChanges.merge(this.editor.drawingEntitiesManager.removeHoverForAllMonomers());
    this.editor.renderersContainer.update(modelChanges);
  }
  shouldInvokeModal(firstMonomer, secondMonomer, checkForPotentialBonds = true) {
    return bondConnectionHelpers.shouldInvokeConnectionModal(firstMonomer, secondMonomer, checkForPotentialBonds, this.isHydrogenBond);
  }
}

exports.PolymerBond = PolymerBond;
//# sourceMappingURL=Bond.js.map
