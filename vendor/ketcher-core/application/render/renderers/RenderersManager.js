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

var editorSingleton = require('../../editor/editorSingleton.js');
var monomerFactory = require('./monomerFactory.js');
var notifyRenderComplete = require('../notifyRenderComplete.js');
var PolymerBondRendererFactory = require('./PolymerBondRenderer/PolymerBondRendererFactory.js');
require('../../../utilities/runAsyncAction.js');
require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
var assert = require('../../../utilities/assert.js');
var LinkerSequenceNode = require('../../../domain/entities/LinkerSequenceNode.js');
var MonomerSequenceNode = require('../../../domain/entities/MonomerSequenceNode.js');
var Nucleoside = require('../../../domain/entities/Nucleoside.js');
var Nucleotide = require('../../../domain/entities/Nucleotide.js');
var UnsplitNucleotide = require('../../../domain/entities/UnsplitNucleotide.js');
var vec2 = require('../../../domain/entities/vec2.js');
var ChainsCollection = require('../../../domain/entities/monomer-chains/ChainsCollection.js');
var AmbiguousMonomer = require('../../../domain/entities/AmbiguousMonomer.js');
var AmbiguousMonomerRenderer = require('./AmbiguousMonomerRenderer.js');
var CoreAtom = require('../../../domain/entities/CoreAtom.js');
var AtomRenderer = require('./AtomRenderer.js');
var BondRenderer = require('./BondRenderer.js');
var CoreBond = require('../../../domain/entities/CoreBond.js');
var MonomerToAtomBondRenderer = require('./MonomerToAtomBondRenderer.js');
var MonomerToAtomBond = require('../../../domain/entities/MonomerToAtomBond.js');
var MonomerToAtomBondSequenceRenderer = require('./sequence/MonomerToAtomBondSequenceRenderer.js');
var SequenceRenderer = require('./sequence/SequenceRenderer.js');
var PeptideSubChain = require('../../../domain/entities/monomer-chains/PeptideSubChain.js');
var RnaSubChain = require('../../../domain/entities/monomer-chains/RnaSubChain.js');
var PhosphateSubChain = require('../../../domain/entities/monomer-chains/PhosphateSubChain.js');
var RxnArrowRenderer = require('./RxnArrowRenderer.js');
var MultitailArrowRenderer = require('./MultitailArrowRenderer.js');
var RxnPlusRenderer = require('./RxnPlusRenderer.js');
var StereoFlagRenderer = require('./StereoFlagRenderer.js');
var scale = require('../../../domain/helpers/scale.js');
require('../../../domain/constants/generics.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
var monomers = require('../../../domain/helpers/monomers.js');
var editorSettings = require('../../editor/editorSettings.js');
var Zoom = require('../../editor/tools/Zoom.js');
var SGroupRenderer = require('./SGroupRenderer.js');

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
    assert.assert(drawingEntity.baseRenderer);
    drawingEntity.baseRenderer.redrawHover();
  }
  selectDrawingEntity(drawingEntity) {
    assert.assert(drawingEntity.baseRenderer);
    drawingEntity.baseRenderer.drawSelection();
  }
  moveDrawingEntity(drawingEntity) {
    assert.assert(drawingEntity.baseRenderer);
    drawingEntity.baseRenderer.moveSelection();
    if (drawingEntity instanceof CoreAtom.Atom) {
      drawingEntity.bonds.forEach(bond => {
        if (!(bond instanceof CoreBond.Bond)) {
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
    if (monomer instanceof AmbiguousMonomer.AmbiguousMonomer) {
      monomerRenderer = new AmbiguousMonomerRenderer.AmbiguousMonomerRenderer(monomer);
    } else {
      const MonomerRenderer = monomerFactory.monomerFactory(monomer.monomerItem)[1];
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
    const polymerBondRenderer = PolymerBondRendererFactory.PolymerBondRendererFactory.createInstance(polymerBond);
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
    return node instanceof Nucleotide.Nucleotide || node instanceof Nucleoside.Nucleoside || node.monomer instanceof UnsplitNucleotide.UnsplitNucleotide;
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
    if (isChainCyclic && !monomers.isValidRnaEnumerationStartMonomer(startMonomer)) {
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
      if (node instanceof Nucleotide.Nucleotide || node instanceof Nucleoside.Nucleoside) {
        node.rnaBase.renderer?.setEnumeration(currentEnumeration);
        node.rnaBase.renderer?.redrawEnumeration(needToDrawTerminalIndicator);
        node.sugar.renderer?.setEnumeration(currentEnumeration);
        node.sugar.renderer?.redrawEnumeration(needToDrawTerminalIndicator);
        currentEnumeration++;
      } else if (node.monomer instanceof UnsplitNucleotide.UnsplitNucleotide) {
        node.monomer.renderer?.setEnumeration(currentEnumeration);
        node.monomer.renderer?.redrawEnumeration(needToDrawTerminalIndicator);
        currentEnumeration++;
      } else if (node instanceof MonomerSequenceNode.MonomerSequenceNode || node instanceof LinkerSequenceNode.LinkerSequenceNode) {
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
    const editor = editorSingleton.provideEditorInstance();
    const chainsCollection = ChainsCollection.ChainsCollection.fromMonomers([...editor.drawingEntitiesManager.monomers.values()]);
    chainsCollection.chains.forEach(chain => {
      chain.subChains.forEach(subChain => {
        if (subChain instanceof PeptideSubChain.PeptideSubChain) {
          this.recalculatePeptideChainEnumeration(subChain);
        } else if (subChain instanceof RnaSubChain.RnaSubChain || subChain instanceof PhosphateSubChain.PhosphateSubChain) {
          this.recalculateRnaChainEnumeration(subChain, chain.isCyclic);
        } else {
          this.resetSubChainEnumeration(subChain);
        }
      });
    });
    this.needRecalculateMonomersEnumeration = false;
  }
  finishPolymerBondCreation(polymerBond) {
    assert.assert(polymerBond.secondMonomer);
    const polymerBondRenderer = PolymerBondRendererFactory.PolymerBondRendererFactory.createInstance(polymerBond);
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
    const editor = editorSingleton.provideEditorInstance();
    const viewModel = editor.viewModel;
    viewModel.initialize([...editor.drawingEntitiesManager.bonds.values()]);
  }
  update(modelChanges) {
    this.reinitializeViewModel();
    modelChanges?.execute(this);
    this.runPostRenderMethods();
    notifyRenderComplete.notifyRenderComplete();
  }
  addAtom(atom) {
    if (atom.renderer) {
      atom.renderer.remove();
    }
    const atomRenderer = new AtomRenderer.AtomRenderer(atom);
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
    const bondRenderer = new BondRenderer.BondRenderer(bond);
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
      const monomerToAtomBonds = [...firstAtom.bonds.filter(bond => bond instanceof MonomerToAtomBond.MonomerToAtomBond), ...secondAtom.bonds.filter(bond => bond instanceof MonomerToAtomBond.MonomerToAtomBond)];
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
    const sgroupRenderer = new SGroupRenderer.SGroupRenderer(sgroupDrawingEntity);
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
      const renderer = new MonomerToAtomBondSequenceRenderer.MonomerToAtomBondSequenceRenderer(bond, sequenceNode);
      SequenceRenderer.SequenceRenderer.showBondRenderer(renderer);
      this.redrawMonomerToAtomBondRelatedState(bond);
      return;
    }
    const renderer = new MonomerToAtomBondRenderer.MonomerToAtomBondRenderer(bond);
    renderer.show();
    this.redrawMonomerToAtomBondRelatedState(bond);
  }
  getSequenceNodeForMonomerToAtomBond(bond) {
    const editor = editorSingleton.provideEditorInstance();
    if (editor.mode.modeName !== 'sequence-layout-mode') {
      return;
    }
    return SequenceRenderer.SequenceRenderer.chainsCollection?.monomerToNode.get(bond.monomer);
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
    const arrowRenderer = new RxnArrowRenderer.RxnArrowRenderer(arrow);
    arrowRenderer.show();
  }
  deleteRxnArrow(arrow) {
    arrow.renderer?.remove();
  }
  addMultitailArrow(arrow) {
    const arrowRenderer = new MultitailArrowRenderer.MultitailArrowRenderer(arrow);
    arrowRenderer.show();
  }
  deleteMultitailArrow(arrow) {
    arrow.renderer?.remove();
  }
  addRxnPlus(rxnPlus) {
    const rxnPlusRenderer = new RxnPlusRenderer.RxnPlusRenderer(rxnPlus);
    rxnPlusRenderer.show();
  }
  deleteRxnPlus(rxnPlus) {
    rxnPlus.renderer?.remove();
  }
  addStereoFlag(stereoFlag) {
    const stereoFlagRenderer = new StereoFlagRenderer.StereoFlagRenderer(stereoFlag);
    stereoFlagRenderer.show();
  }
  deleteStereoFlag(stereoFlag) {
    stereoFlag.renderer?.remove();
  }
  renderAromaticCircles() {
    const editor = editorSingleton.provideEditorInstance();
    const viewModel = editor.viewModel;
    const canvas = Zoom.ZoomTool.instance?.canvas;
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
    const editorSettings$1 = editorSettings.provideEditorSettings();
    let pathStr = '';
    loop.halfEdges.forEach((halfEdge, k) => {
      const nextHalfEdge = loop.halfEdges[(k + 1) % loop.halfEdges.length];
      const angle = Math.atan2(vec2.Vec2.cross(halfEdge.direction, nextHalfEdge.direction), vec2.Vec2.dot(halfEdge.direction, nextHalfEdge.direction));
      const halfAngle = (Math.PI - angle) / 2;
      const dir = nextHalfEdge.direction.rotate(halfAngle);
      const pi = scale.Scale.modelToCanvas(nextHalfEdge.firstAtom.position, editorSettings$1);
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
    const editorSettings$1 = editorSettings.provideEditorSettings();
    let center = new vec2.Vec2(0, 0);
    loop.halfEdges.forEach(halfEdge => {
      const atomPos = scale.Scale.modelToCanvas(halfEdge.firstAtom.position, editorSettings$1);
      center = center.add(atomPos);
    });
    center = center.scaled(1 / loop.halfEdges.length);
    let radius = -1;
    loop.halfEdges.forEach(halfEdge => {
      const apos = scale.Scale.modelToCanvas(halfEdge.firstAtom.position, editorSettings$1);
      const bpos = scale.Scale.modelToCanvas(halfEdge.secondAtom.position, editorSettings$1);
      const n = vec2.Vec2.diff(bpos, apos).rotateSC(1, 0).normalized();
      const dist = vec2.Vec2.dot(vec2.Vec2.diff(apos, center), n);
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

exports.RenderersManager = RenderersManager;
//# sourceMappingURL=RenderersManager.js.map
