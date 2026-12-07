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
import { provideEditorInstance } from '../../editor/editorSingleton.modern.js';
import { monomerFactory } from './monomerFactory.modern.js';
import { notifyRenderComplete } from '../notifyRenderComplete.modern.js';
import { PolymerBondRendererFactory } from './PolymerBondRenderer/PolymerBondRendererFactory.modern.js';
import '../../../utilities/runAsyncAction.modern.js';
import '../../../utilities/KetcherLogger.modern.js';
import '../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../utilities/clipboardUtils.modern.js';
import { assert } from '../../../utilities/assert.modern.js';
import { LinkerSequenceNode } from '../../../domain/entities/LinkerSequenceNode.modern.js';
import { MonomerSequenceNode } from '../../../domain/entities/MonomerSequenceNode.modern.js';
import { Nucleoside } from '../../../domain/entities/Nucleoside.modern.js';
import { Nucleotide } from '../../../domain/entities/Nucleotide.modern.js';
import { UnsplitNucleotide } from '../../../domain/entities/UnsplitNucleotide.modern.js';
import { Vec2 } from '../../../domain/entities/vec2.modern.js';
import { ChainsCollection } from '../../../domain/entities/monomer-chains/ChainsCollection.modern.js';
import { AmbiguousMonomer } from '../../../domain/entities/AmbiguousMonomer.modern.js';
import { AmbiguousMonomerRenderer } from './AmbiguousMonomerRenderer.modern.js';
import { Atom } from '../../../domain/entities/CoreAtom.modern.js';
import { AtomRenderer } from './AtomRenderer.modern.js';
import { BondRenderer } from './BondRenderer.modern.js';
import { Bond } from '../../../domain/entities/CoreBond.modern.js';
import { MonomerToAtomBondRenderer } from './MonomerToAtomBondRenderer.modern.js';
import { MonomerToAtomBond } from '../../../domain/entities/MonomerToAtomBond.modern.js';
import { MonomerToAtomBondSequenceRenderer } from './sequence/MonomerToAtomBondSequenceRenderer.modern.js';
import { SequenceRenderer } from './sequence/SequenceRenderer.modern.js';
import { PeptideSubChain } from '../../../domain/entities/monomer-chains/PeptideSubChain.modern.js';
import { RnaSubChain } from '../../../domain/entities/monomer-chains/RnaSubChain.modern.js';
import { PhosphateSubChain } from '../../../domain/entities/monomer-chains/PhosphateSubChain.modern.js';
import { RxnArrowRenderer } from './RxnArrowRenderer.modern.js';
import { MultitailArrowRenderer } from './MultitailArrowRenderer.modern.js';
import { RxnPlusRenderer } from './RxnPlusRenderer.modern.js';
import { StereoFlagRenderer } from './StereoFlagRenderer.modern.js';
import { Scale } from '../../../domain/helpers/scale.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/helpers/attachmentPointCalculations.modern.js';
import { isValidRnaEnumerationStartMonomer } from '../../../domain/helpers/monomers.modern.js';
import { provideEditorSettings } from '../../editor/editorSettings.modern.js';
import { ZoomTool } from '../../editor/tools/Zoom.modern.js';
import { SGroupRenderer } from './SGroupRenderer.modern.js';

class RenderersManager {
  theme;
  monomers = new Map();
  polymerBonds = new Map();
  atoms = new Map();
  bonds = new Map();
  sgroups = new Map();
  needRecalculateMonomersEnumeration = false;
  constructor({
    theme
  }) {
    this.theme = theme;
  }
  hoverDrawingEntity(drawingEntity) {
    assert(drawingEntity.baseRenderer);
    drawingEntity.baseRenderer.redrawHover();
  }
  selectDrawingEntity(drawingEntity) {
    assert(drawingEntity.baseRenderer);
    drawingEntity.baseRenderer.drawSelection();
  }
  moveDrawingEntity(drawingEntity) {
    assert(drawingEntity.baseRenderer);
    drawingEntity.baseRenderer.moveSelection();
    if (drawingEntity instanceof Atom) {
      drawingEntity.bonds.forEach(bond => {
        if (!(bond instanceof Bond)) {
          return;
        }
        bond.renderer?.move();
        const connectedAtom = bond.firstAtom === drawingEntity ? bond.secondAtom : bond.firstAtom;
        connectedAtom.renderer?.move();
      });
    }
    drawingEntity.baseRenderer.drawSelection();
  }
  markForReEnumeration() {
    this.needRecalculateMonomersEnumeration = true;
  }
  addMonomer(monomer, callback) {
    let monomerRenderer;
    if (monomer instanceof AmbiguousMonomer) {
      monomerRenderer = new AmbiguousMonomerRenderer(monomer);
    } else {
      const MonomerRenderer = monomerFactory(monomer.monomerItem)[1];
      monomerRenderer = new MonomerRenderer(monomer);
    }
    this.monomers.set(monomer.id, monomerRenderer);
    monomerRenderer.show(this.theme);
    this.markForReEnumeration();
    if (callback) {
      callback();
    }
  }
  moveMonomer(monomer) {
    monomer.renderer?.move();
    monomer.renderer?.drawSelection();
  }
  redrawDrawingEntity(drawingEntity, force = false, recalculateEnumeration = false) {
    drawingEntity.baseRenderer?.remove();
    drawingEntity.baseRenderer?.show(this.theme, force);
    if (recalculateEnumeration) {
      this.markForReEnumeration();
    }
  }
  deleteAllDrawingEntities() {
    this.monomers.forEach(monomerRenderer => {
      monomerRenderer.remove();
    });
    this.polymerBonds.forEach(polymerBondRenderer => {
      polymerBondRenderer.remove();
    });
    this.sgroups.forEach(sgroupRenderer => {
      sgroupRenderer.remove();
    });
  }
  deleteMonomer(monomer) {
    monomer.renderer?.remove();
    this.monomers.delete(monomer.id);
    this.markForReEnumeration();
  }
  addPolymerBond(polymerBond, redrawAttachmentPoints = true) {
    const polymerBondRenderer = PolymerBondRendererFactory.createInstance(polymerBond);
    this.polymerBonds.set(polymerBond.id, polymerBondRenderer);
    polymerBondRenderer.show();
    if (redrawAttachmentPoints) {
      polymerBondRenderer.polymerBond.firstMonomer.renderer?.redrawAttachmentPoints();
    }
    this.markForReEnumeration();
  }
  movePolymerBond(polymerBond) {
    polymerBond.renderer?.moveStart();
    polymerBond.renderer?.moveEnd();
    polymerBond.renderer?.drawSelection();
    if (polymerBond.firstMonomer.chosenFirstAttachmentPointForBond) {
      polymerBond.firstMonomer.renderer?.redrawAttachmentPointsCoordinates();
    }
  }
  showPolymerBondInformation(polymerBond) {
    polymerBond.renderer?.redrawHover();
    polymerBond.firstMonomer.renderer?.redrawAttachmentPoints();
    polymerBond.firstMonomer.renderer?.redrawHover();
    polymerBond.secondMonomer?.renderer?.redrawAttachmentPoints();
    polymerBond.secondMonomer?.renderer?.redrawHover();
  }
  deletePolymerBond(polymerBond, recalculateEnumeration = true, redrawAttachmentPoints = true) {
    polymerBond.renderer?.remove();
    if (redrawAttachmentPoints) {
      polymerBond?.firstMonomer?.renderer?.redrawAttachmentPoints?.();
      polymerBond?.secondMonomer?.renderer?.redrawAttachmentPoints?.();
    }
    this.polymerBonds.delete(polymerBond.id);
    if (recalculateEnumeration) {
      this.markForReEnumeration();
    }
  }
  recalculatePeptideChainEnumeration(subChain) {
    let currentEnumeration = 1;
    subChain.nodes.forEach(node => {
      const monomerRenderer = node.monomer.renderer;
      const needToDrawTerminalIndicator = node.monomer.monomerItem.isAntisense ? currentEnumeration === subChain.length : currentEnumeration === 1;
      if (!monomerRenderer) {
        return;
      }
      monomerRenderer.setEnumeration(currentEnumeration);
      monomerRenderer.redrawEnumeration(needToDrawTerminalIndicator);
      currentEnumeration++;
    });
  }
  isRnaEnumerationNode(node) {
    return node instanceof Nucleotide || node instanceof Nucleoside || node.monomer instanceof UnsplitNucleotide;
  }
  getRnaEnumerationSegmentLength(subChain, startNodeIndex) {
    let segmentLength = 0;
    for (let index = startNodeIndex; index < subChain.nodes.length && this.isRnaEnumerationNode(subChain.nodes[index]); index++) {
      segmentLength++;
    }
    return segmentLength;
  }
  recalculateRnaChainEnumeration(subChain, isChainCyclic) {
    const startMonomer = subChain.nodes[0]?.firstMonomerInNode;
    if (isChainCyclic && !isValidRnaEnumerationStartMonomer(startMonomer)) {
      subChain.nodes.forEach(node => {
        node.monomers.forEach(monomer => {
          monomer.renderer?.setEnumeration(null);
          monomer.renderer?.redrawEnumeration(false);
        });
      });
      return;
    }
    let currentEnumeration = 1;
    let currentSegmentLength = 0;
    subChain.nodes.forEach((node, nodeIndex) => {
      if (this.isRnaEnumerationNode(node) && currentSegmentLength === 0) {
        currentSegmentLength = this.getRnaEnumerationSegmentLength(subChain, nodeIndex);
      }
      const needToDrawTerminalIndicator = node.monomer.monomerItem.isAntisense ? currentEnumeration === currentSegmentLength : currentEnumeration === 1;
      if (node instanceof Nucleotide || node instanceof Nucleoside) {
        node.rnaBase.renderer?.setEnumeration(currentEnumeration);
        node.rnaBase.renderer?.redrawEnumeration(needToDrawTerminalIndicator);
        node.sugar.renderer?.setEnumeration(currentEnumeration);
        node.sugar.renderer?.redrawEnumeration(needToDrawTerminalIndicator);
        currentEnumeration++;
      } else if (node.monomer instanceof UnsplitNucleotide) {
        node.monomer.renderer?.setEnumeration(currentEnumeration);
        node.monomer.renderer?.redrawEnumeration(needToDrawTerminalIndicator);
        currentEnumeration++;
      } else if (node instanceof MonomerSequenceNode || node instanceof LinkerSequenceNode) {
        node.monomers.forEach(monomer => {
          monomer.renderer?.setEnumeration(null);
          monomer.renderer?.redrawEnumeration(false);
        });
        currentEnumeration = 1;
        currentSegmentLength = 0;
      }
    });
  }
  resetSubChainEnumeration(subChain) {
    subChain.nodes.forEach(node => {
      node.monomers.forEach(monomer => {
        monomer.renderer?.setEnumeration(null);
        monomer.renderer?.redrawEnumeration(false);
      });
    });
  }
  recalculateMonomersEnumeration() {
    const editor = provideEditorInstance();
    const chainsCollection = ChainsCollection.fromMonomers([...editor.drawingEntitiesManager.monomers.values()]);
    chainsCollection.chains.forEach(chain => {
      chain.subChains.forEach(subChain => {
        if (subChain instanceof PeptideSubChain) {
          this.recalculatePeptideChainEnumeration(subChain);
        } else if (subChain instanceof RnaSubChain || subChain instanceof PhosphateSubChain) {
          this.recalculateRnaChainEnumeration(subChain, chain.isCyclic);
        } else {
          this.resetSubChainEnumeration(subChain);
        }
      });
    });
    this.needRecalculateMonomersEnumeration = false;
  }
  finishPolymerBondCreation(polymerBond) {
    assert(polymerBond.secondMonomer);
    const polymerBondRenderer = PolymerBondRendererFactory.createInstance(polymerBond);
    this.polymerBonds.set(polymerBond.id, polymerBondRenderer);
    this.markForReEnumeration();
    polymerBond.firstMonomer.renderer?.redrawAttachmentPoints();
    polymerBond.firstMonomer.renderer?.drawSelection();
    polymerBond.firstMonomer.renderer?.redrawHover();
    polymerBond.secondMonomer.renderer?.redrawAttachmentPoints();
    polymerBond.secondMonomer.renderer?.drawSelection();
    polymerBond.secondMonomer.renderer?.redrawHover();
    polymerBond.renderer?.show();
  }
  cancelPolymerBondCreation(polymerBond, secondMonomer) {
    this.deletePolymerBond(polymerBond);
    polymerBond.firstMonomer.renderer?.redrawAttachmentPoints();
    polymerBond.firstMonomer.renderer?.drawSelection();
    polymerBond.firstMonomer.renderer?.redrawHover();
    secondMonomer?.renderer?.redrawAttachmentPoints();
    secondMonomer?.renderer?.drawSelection();
    secondMonomer?.renderer?.redrawHover();
  }
  hoverMonomer(monomer, needRedrawAttachmentPoints) {
    this.hoverDrawingEntity(monomer);
    if (needRedrawAttachmentPoints) {
      monomer.renderer?.redrawAttachmentPoints();
    }
  }
  hoverAttachmentPoint(monomer, attachmentPointName) {
    this.hoverDrawingEntity(monomer);
    monomer.renderer?.hoverAttachmentPoint(attachmentPointName);
    monomer.renderer?.updateAttachmentPoints();
  }
  reinitializeViewModel() {
    const editor = provideEditorInstance();
    const viewModel = editor.viewModel;
    viewModel.initialize([...editor.drawingEntitiesManager.bonds.values()]);
  }
  update(modelChanges) {
    this.reinitializeViewModel();
    modelChanges?.execute(this);
    this.runPostRenderMethods();
    notifyRenderComplete();
  }
  addAtom(atom) {
    if (atom.renderer) {
      atom.renderer.remove();
    }
    const atomRenderer = new AtomRenderer(atom);
    this.atoms.set(atom.id, atomRenderer);
    atomRenderer.show();
  }
  deleteAtom(atom) {
    this.atoms.delete(atom.id);
    atom.renderer?.remove();
  }
  addBond(bond) {
    if (bond.renderer) {
      bond.renderer.remove();
    }
    const bondRenderer = new BondRenderer(bond);
    this.bonds.set(bond.id, bondRenderer);
    [bond.firstAtom, bond.secondAtom].forEach(bondAtom => {
      if (bondAtom.bonds.indexOf(bond) !== -1) return;
      bondAtom.addBond(bond);
      this.atoms.forEach(atom => {
        if (bondAtom.renderer?.atom.id !== atom.atom.id) return;
        atom.redrawLabel();
      });
    });
    bondRenderer.show();
    this.bonds.forEach(redrawBondRenderer => {
      const {
        firstAtom,
        secondAtom
      } = redrawBondRenderer.bond;
      const monomerToAtomBonds = [...firstAtom.bonds.filter(bond => bond instanceof MonomerToAtomBond), ...secondAtom.bonds.filter(bond => bond instanceof MonomerToAtomBond)];
      monomerToAtomBonds.forEach(monomerToAtomBond => monomerToAtomBond.renderer?.move());
      if (firstAtom === bond.secondAtom || secondAtom === bond.firstAtom || firstAtom === bond.firstAtom || secondAtom === bond.secondAtom) {
        redrawBondRenderer.move();
      }
    });
  }
  deleteBond(bond) {
    this.bonds.delete(bond.id);
    bond.renderer?.remove();
  }
  addSGroup(sgroupDrawingEntity) {
    if (sgroupDrawingEntity.renderer) {
      sgroupDrawingEntity.renderer.remove();
    }
    const sgroupRenderer = new SGroupRenderer(sgroupDrawingEntity);
    this.sgroups.set(sgroupDrawingEntity.id, sgroupRenderer);
    sgroupRenderer.show();
    sgroupRenderer.applyExpandedStateToStructure(this.atoms, this.bonds);
    sgroupRenderer.moveLabelsToFront();
  }
  deleteSGroup(sgroupDrawingEntity) {
    this.sgroups.delete(sgroupDrawingEntity.id);
    sgroupDrawingEntity.renderer?.remove();
  }
  rerenderSGroups() {
    this.atoms.forEach(atomRenderer => {
      atomRenderer.setVisibility(true);
    });
    this.bonds.forEach(bondRenderer => {
      bondRenderer.setVisibility(true);
    });
    this.sgroups.forEach(sgroupRenderer => {
      sgroupRenderer.remove();
      sgroupRenderer.show();
      sgroupRenderer.applyExpandedStateToStructure(this.atoms, this.bonds);
      sgroupRenderer.moveLabelsToFront();
    });
  }
  addMonomerToAtomBond(bond) {
    bond.renderer?.remove();
    this.redrawDrawingEntity(bond.atom);
    const sequenceNode = this.getSequenceNodeForMonomerToAtomBond(bond);
    if (sequenceNode) {
      const renderer = new MonomerToAtomBondSequenceRenderer(bond, sequenceNode);
      SequenceRenderer.showBondRenderer(renderer);
      this.redrawMonomerToAtomBondRelatedState(bond);
      return;
    }
    const renderer = new MonomerToAtomBondRenderer(bond);
    renderer.show();
    this.redrawMonomerToAtomBondRelatedState(bond);
  }
  getSequenceNodeForMonomerToAtomBond(bond) {
    const editor = provideEditorInstance();
    if (editor.mode.modeName !== 'sequence-layout-mode') {
      return;
    }
    return SequenceRenderer.chainsCollection?.monomerToNode.get(bond.monomer);
  }
  redrawMonomerToAtomBondRelatedState(bond) {
    bond.monomer.renderer?.redrawAttachmentPoints();
    bond.monomer.renderer?.redrawHover();
  }
  deleteMonomerToAtomBond(bond) {
    bond.renderer?.remove();
    this.redrawDrawingEntity(bond.atom);
  }
  addRxnArrow(arrow) {
    const arrowRenderer = new RxnArrowRenderer(arrow);
    arrowRenderer.show();
  }
  deleteRxnArrow(arrow) {
    arrow.renderer?.remove();
  }
  addMultitailArrow(arrow) {
    const arrowRenderer = new MultitailArrowRenderer(arrow);
    arrowRenderer.show();
  }
  deleteMultitailArrow(arrow) {
    arrow.renderer?.remove();
  }
  addRxnPlus(rxnPlus) {
    const rxnPlusRenderer = new RxnPlusRenderer(rxnPlus);
    rxnPlusRenderer.show();
  }
  deleteRxnPlus(rxnPlus) {
    rxnPlus.renderer?.remove();
  }
  addStereoFlag(stereoFlag) {
    const stereoFlagRenderer = new StereoFlagRenderer(stereoFlag);
    stereoFlagRenderer.show();
  }
  deleteStereoFlag(stereoFlag) {
    stereoFlag.renderer?.remove();
  }
  renderAromaticCircles() {
    const editor = provideEditorInstance();
    const viewModel = editor.viewModel;
    const canvas = ZoomTool.instance?.canvas;
    if (!canvas?.selectAll) {
      return;
    }
    canvas.selectAll('.aromatic-circle').remove();
    viewModel.loops.forEach(loop => {
      if (!loop.aromatic) {
        return;
      }
      if (loop.isConvex) {
        const {
          center,
          radius
        } = this.calculateLoopCenterAndRadius(loop);
        if (radius <= 0) {
          return;
        }
        canvas.append('circle').attr('class', 'aromatic-circle').attr('cx', center.x).attr('cy', center.y).attr('r', radius).attr('stroke', '#000').attr('stroke-width', 1).attr('fill', 'none');
      } else {
        const pathStr = this.calculateDashedPolygonPath(loop);
        if (!pathStr) {
          return;
        }
        canvas.append('path').attr('class', 'aromatic-circle').attr('d', pathStr).attr('stroke', '#000').attr('stroke-width', 1).attr('stroke-dasharray', '2,2').attr('fill', 'none');
      }
    });
  }
  calculateDashedPolygonPath(loop) {
    const editorSettings = provideEditorSettings();
    let pathStr = '';
    loop.halfEdges.forEach((halfEdge, k) => {
      const nextHalfEdge = loop.halfEdges[(k + 1) % loop.halfEdges.length];
      const angle = Math.atan2(Vec2.cross(halfEdge.direction, nextHalfEdge.direction), Vec2.dot(halfEdge.direction, nextHalfEdge.direction));
      const halfAngle = (Math.PI - angle) / 2;
      const dir = nextHalfEdge.direction.rotate(halfAngle);
      const pi = Scale.modelToCanvas(nextHalfEdge.firstAtom.position, editorSettings);
      let sin = Math.sin(halfAngle);
      const minSin = 0.1;
      if (Math.abs(sin) < minSin) {
        sin = sin * minSin / Math.abs(sin);
      }
      const bondSpace = 6;
      const offset = bondSpace / sin;
      const qi = pi.addScaled(dir, -offset);
      pathStr += k === 0 ? `M ${qi.x} ${qi.y}` : ` L ${qi.x} ${qi.y}`;
    });
    pathStr += ' Z';
    return pathStr;
  }
  calculateLoopCenterAndRadius(loop) {
    const editorSettings = provideEditorSettings();
    let center = new Vec2(0, 0);
    loop.halfEdges.forEach(halfEdge => {
      const atomPos = Scale.modelToCanvas(halfEdge.firstAtom.position, editorSettings);
      center = center.add(atomPos);
    });
    center = center.scaled(1 / loop.halfEdges.length);
    let radius = -1;
    loop.halfEdges.forEach(halfEdge => {
      const apos = Scale.modelToCanvas(halfEdge.firstAtom.position, editorSettings);
      const bpos = Scale.modelToCanvas(halfEdge.secondAtom.position, editorSettings);
      const n = Vec2.diff(bpos, apos).rotateSC(1, 0).normalized();
      const dist = Vec2.dot(Vec2.diff(apos, center), n);
      radius = radius < 0 ? dist : Math.min(radius, dist);
    });
    radius *= 0.7;
    return {
      center,
      radius
    };
  }
  runPostRenderMethods() {
    if (this.needRecalculateMonomersEnumeration) {
      this.recalculateMonomersEnumeration();
    }
    this.renderAromaticCircles();
  }
  rerenderSideConnectionPolymerBonds() {
    this.polymerBonds.forEach(polymerBondRenderer => {
      if (!polymerBondRenderer.polymerBond.isSideChainConnection && !polymerBondRenderer.polymerBond.isOverlappedByMonomer) {
        return;
      }
      polymerBondRenderer.remove();
      polymerBondRenderer.show(undefined, true);
    });
  }
}

export { RenderersManager };
//# sourceMappingURL=RenderersManager.modern.js.map
