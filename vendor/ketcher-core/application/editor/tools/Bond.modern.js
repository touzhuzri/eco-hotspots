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
import { Coordinates } from '../shared/coordinates.modern.js';
import '../editor.types.modern.js';
import '../../../domain/entities/atom.modern.js';
import '../../../domain/constants/elements.modern.js';
import '../../../domain/constants/element.types.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/constants/chains.modern.js';
import '../../../domain/constants/monomers.modern.js';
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
import '../../../domain/entities/vec2.modern.js';
import '../../../domain/entities/rxnArrow.modern.js';
import '../../../domain/entities/simpleObject.modern.js';
import 'lodash';
import '../../../domain/entities/text.modern.js';
import '../../../domain/entities/Axis.modern.js';
import '../../formatters/types/ket.modern.js';
import '../../../domain/helpers/monomers.modern.js';
import '../../../domain/entities/multitailArrow.modern.js';
import { AttachmentPointName } from '../../../domain/types/monomers.modern.js';
import '../../../domain/types/entities.modern.js';
import { MonomerToAtomBond } from '../../../domain/entities/MonomerToAtomBond.modern.js';
import { HydrogenBond } from '../../../domain/entities/HydrogenBond.modern.js';
import { Command } from '../../../domain/entities/Command.modern.js';
import '../../../domain/entities/AmbiguousMonomer.modern.js';
import '../../../domain/entities/monomer-chains/types.modern.js';
import { ToolName, MACROMOLECULES_BOND_TYPES } from './types.modern.js';
import '../../../domain/entities/CoreAtom.modern.js';
import './Zoom.modern.js';
import 'd3';
import '../../render/renderers/constants.modern.js';
import '../../render/raphael-ext.modern.js';
import '../../render/restruct/generalEnumTypes.modern.js';
import '../../render/restruct/reatom.modern.js';
import '../../render/restruct/showHydrogenLabels.modern.js';
import 'svgpath';
import '../../render/render.constants.modern.js';
import '../../render/restruct/rergroup.modern.js';
import '../shared/constants.modern.js';
import 'paper';
import 'lodash/fp';
import '../../render/restruct/remultitailArrow.modern.js';
import '../../render/notifyRenderComplete.modern.js';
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
import { shouldInvokeConnectionModal } from './bondConnectionHelpers.modern.js';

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
    this.history = EditorHistory.getInstance(this.editor);
    this.bondType = options.toolName === ToolName.bondSingle ? MACROMOLECULES_BOND_TYPES.SINGLE : MACROMOLECULES_BOND_TYPES.HYDROGEN;
  }
  get isHydrogenBond() {
    return this.bondType === MACROMOLECULES_BOND_TYPES.HYDROGEN;
  }
  mouseDownAttachmentPoint(event) {
    if (this.isHydrogenBond) {
      return;
    }
    const selectedRenderer = event.target?.__data__;
    if (selectedRenderer instanceof AttachmentPoint && !selectedRenderer.monomer.isAttachmentPointUsed(event.attachmentPointName)) {
      selectedRenderer.monomer.setChosenFirstAttachmentPoint(event.attachmentPointName);
    }
  }
  removeBond() {
    const modelChanges = this.bondRenderer ? this.editor.drawingEntitiesManager.cancelPolymerBondCreation(this.bondRenderer.polymerBond) : new Command();
    this.bondRenderer = undefined;
    return modelChanges;
  }
  mousedown(event) {
    const selectedRenderer = event.target?.__data__;
    if (selectedRenderer instanceof BaseMonomerRenderer || selectedRenderer instanceof AttachmentPoint) {
      const startAttachmentPoint = selectedRenderer.monomer.startBondAttachmentPoint;
      if (!startAttachmentPoint && !this.isHydrogenBond) {
        this.editor.events.error.dispatch("Selected monomer doesn't have any free attachment points");
        return;
      }
      const {
        polymerBond,
        command: modelChanges
      } = this.editor.drawingEntitiesManager.startPolymerBondCreation(selectedRenderer.monomer, selectedRenderer.monomer.position, Coordinates.canvasToModel(this.editor.lastCursorPositionOfCanvas), this.bondType);
      this.editor.renderersContainer.update(modelChanges);
      this.bondRenderer = polymerBond.renderer;
    }
  }
  mousemove() {
    if (this.bondRenderer) {
      const modelChanges = this.editor.drawingEntitiesManager.movePolymerBond(this.bondRenderer.polymerBond, Coordinates.canvasToModel(this.editor.lastCursorPositionOfCanvas));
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
    if (eventToElementData instanceof AttachmentPoint && eventToElementData.monomer === eventFromElementData?.monomer) {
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
          const existingBondIsSingleBond = !(bond instanceof HydrogenBond);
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
    assert(this.bondRenderer);
    if (!this.isHydrogenBond && !secondMonomer.hasFreeAttachmentPoint) {
      this.editor.events.error.dispatch("Monomers don't have any connection point available");
      return this.editor.drawingEntitiesManager.cancelPolymerBondCreation(this.bondRenderer.polymerBond);
    }
    if (this.isHydrogenBond && secondMonomer.hasHydrogenBondWithMonomer(this.bondRenderer?.polymerBond.firstMonomer)) {
      this.editor.events.error.dispatch('Unable to establish multiple hydrogen bonds between two monomers');
      return this.editor.drawingEntitiesManager.cancelPolymerBondCreation(this.bondRenderer.polymerBond);
    }
    const firstMonomerAttachmentPoint = this.isHydrogenBond ? AttachmentPointName.HYDROGEN : this.bondRenderer.polymerBond.firstMonomer.getPotentialAttachmentPointByBond(this.bondRenderer.polymerBond);
    const secondMonomerAttachmentPoint = this.isHydrogenBond ? AttachmentPointName.HYDROGEN : secondMonomer.getPotentialAttachmentPointByBond(this.bondRenderer.polymerBond);
    assert(firstMonomerAttachmentPoint);
    assert(secondMonomerAttachmentPoint);
    if (firstMonomerAttachmentPoint === secondMonomerAttachmentPoint && !this.isHydrogenBond) {
      this.editor.events.error.dispatch('You have connected monomers with attachment points of the same group');
    }
    return this.editor.drawingEntitiesManager.finishPolymerBondCreation(this.bondRenderer.polymerBond, secondMonomer, firstMonomerAttachmentPoint, this.isHydrogenBond ? AttachmentPointName.HYDROGEN : secondMonomerAttachmentPoint, this.bondType);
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
          const existingBondIsSingleBond = !(bond instanceof HydrogenBond);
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
    const existingBondWithMonomer = atom.bonds.find(bond => bond instanceof MonomerToAtomBond && bond.monomer === monomer);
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
    assert(this.bondRenderer);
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
    return shouldInvokeConnectionModal(firstMonomer, secondMonomer, checkForPotentialBonds, this.isHydrogenBond);
  }
}

export { PolymerBond };
//# sourceMappingURL=Bond.modern.js.map
