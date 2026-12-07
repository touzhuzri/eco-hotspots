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

var atom = require('../../../domain/entities/atom.js');
var bond = require('../../../domain/entities/bond.js');
var functionalGroup = require('../../../domain/entities/functionalGroup.js');
var box2Abs = require('../../../domain/entities/box2Abs.js');
var fragment = require('../../../domain/entities/fragment.js');
var vec2 = require('../../../domain/entities/vec2.js');
var elementColor = require('../../../domain/constants/elementColor.js');
var elements = require('../../../domain/constants/elements.js');
require('../../../domain/constants/element.types.js');
require('../../../domain/constants/generics.js');
require('../../../domain/constants/chains.js');
require('../../../domain/constants/monomers.js');
var generalEnumTypes = require('./generalEnumTypes.js');
var reobject = require('./reobject.js');
var scale = require('../../../domain/helpers/scale.js');
var attachmentPointCalculations = require('../../../domain/helpers/attachmentPointCalculations.js');
var draw = require('../draw.js');
var util = require('../util.js');
var toFixed = require('../../../utilities/toFixed.js');
require('../../../utilities/runAsyncAction.js');
require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
var assert = require('../../../utilities/assert.js');
var render_constants = require('../render.constants.js');
var monomerMicromolecule = require('../../../domain/entities/monomerMicromolecule.js');
var monomers = require('../../../domain/types/monomers.js');
require('../../../domain/types/entities.js');
var constants = require('./constants.js');
var attachmentPointTooltips = require('../../../domain/helpers/attachmentPointTooltips.js');
var showHydrogenLabels = require('./showHydrogenLabels.js');

const StereoLabelMinOpacity = 0.3;
const DEFAULT_ATOM_COLOR = '#000';
const DEFAULT_STEREO_COLOR = '#000';
const MAX_LABEL_LENGTH = 8;
exports.ShowHydrogenLabelNames = void 0;
(function (ShowHydrogenLabelNames) {
  ShowHydrogenLabelNames["Off"] = "Off";
  ShowHydrogenLabelNames["Hetero"] = "Hetero";
  ShowHydrogenLabelNames["Terminal"] = "Terminal";
  ShowHydrogenLabelNames["TerminalAndHetero"] = "Terminal and Hetero";
  ShowHydrogenLabelNames["On"] = "On";
})(exports.ShowHydrogenLabelNames || (exports.ShowHydrogenLabelNames = {}));
class ReAtom extends reobject["default"] {
  a;
  showLabel;
  showInfoLabel;
  hydrogenOnTheLeft;
  color;
  component;
  label;
  infoLabel;
  cip;
  expandedMonomerAttachmentPoints;
  labelBoxCount = 0;
  constructor(atom) {
    super('atom');
    this.a = atom;
    this.showLabel = false;
    this.showInfoLabel = false;
    this.hydrogenOnTheLeft = false;
    this.color = '#000000';
    this.component = -1;
  }
  static isSelectable() {
    return true;
  }
  getVBoxObj(render) {
    if (this.visel.boundingBox) {
      return reobject["default"].prototype.getVBoxObj.call(this, render);
    }
    return new box2Abs.Box2Abs(this.a.pp, this.a.pp);
  }
  drawHover(render, drawOutline = true) {
    const ret = this.makeHoverPlate(render, drawOutline);
    render.ctab.addReObjectPath(generalEnumTypes.LayerMap.atom, this.visel, ret);
    this.attachHighlightTriggerForAttachmentPointAtom(ret, render);
    this.drawHoverForPotentialAttachmentPointAtomsInMonomerCreationWizard(render, drawOutline);
    return ret;
  }
  attachHighlightTriggerForAttachmentPointAtom(hoverElement, render) {
    if (!render.monomerCreationState) {
      return;
    }
    const atomId = render.ctab.molecule.atoms.keyOf(this.a);
    if (atomId === null) {
      return;
    }
    const {
      assignedAttachmentPoints
    } = render.monomerCreationState;
    const attachmentPointEntry = Array.from(assignedAttachmentPoints.entries()).find(([, atomsPair]) => {
      const [attachmentAtomId, leavingAtomId] = atomsPair;
      return attachmentAtomId === atomId || leavingAtomId === atomId;
    });
    if (attachmentPointEntry && hoverElement) {
      const [attachmentPointName] = attachmentPointEntry;
      hoverElement.hover(() => {
        window.dispatchEvent(new CustomEvent('highlightAttachmentPointControls', {
          detail: attachmentPointName
        }));
      }, () => {
        window.dispatchEvent(new CustomEvent('resetHighlightAttachmentPointControls', {
          detail: attachmentPointName
        }));
      });
    }
  }
  drawHoverForPotentialAttachmentPointAtomsInMonomerCreationWizard(render, drawOutline = true) {
    if (!render.monomerCreationState || !drawOutline) {
      return;
    }
    const {
      potentialAttachmentPoints,
      assignedAttachmentPoints
    } = render.monomerCreationState;
    const atomId = render.ctab.molecule.atoms.keyOf(this.a);
    if (atomId === null) {
      return;
    }
    const potentialLeavingGroups = Array.from(potentialAttachmentPoints.values());
    const isAtomInAssignedAttachmentPoint = Array.from(assignedAttachmentPoints.values()).some(atomsPair => {
      const [attachmentAtomId, leavingAtomId] = atomsPair;
      return attachmentAtomId === atomId || leavingAtomId === atomId;
    });
    if (isAtomInAssignedAttachmentPoint) {
      return;
    }
    const isPotentialAttachmentPointAtom = potentialAttachmentPoints.has(atomId) || this.a.implicitH > 0 || potentialLeavingGroups.some(leavingAtomIds => leavingAtomIds.has(atomId));
    if (isPotentialAttachmentPointAtom) {
      const path = this.makeHighlightePlate(render.ctab, {
        stroke: '#43B5C0',
        'stroke-dasharray': '- '
      });
      render.ctab.addReObjectPath(generalEnumTypes.LayerMap.atom, this.visel, path);
    }
  }
  setHover(hover, render, drawOutline = true) {
    super.setHover(hover, render, drawOutline);
    if (!hover || this.selected) {
      this.expandedMonomerAttachmentPoints?.hide();
      return;
    }
    if (this.expandedMonomerAttachmentPoints?.removed) {
      this.expandedMonomerAttachmentPoints = undefined;
    }
    if (this.expandedMonomerAttachmentPoints) {
      this.expandedMonomerAttachmentPoints.show();
    } else {
      this.expandedMonomerAttachmentPoints = this.makeMonomerAttachmentPointHighlightPlate(render);
    }
    return this.hover;
  }
  makeMonomerAttachmentPointHighlightPlate(render) {
    const restruct = render.ctab;
    const struct = restruct.molecule;
    const aid = struct.atoms.keyOf(this.a) ?? undefined;
    const sgroup = struct.getGroupFromAtomId(aid);
    if (!(sgroup instanceof monomerMicromolecule.MonomerMicromolecule)) {
      return;
    }
    let style;
    if (atom.Atom.isSuperatomAttachmentAtom(struct, aid)) {
      style = {
        fill: 'none',
        stroke: '#4da3f8',
        'stroke-width': '2px'
      };
    }
    if (atom.Atom.isSuperatomLeavingGroupAtom(struct, aid)) {
      style = {
        fill: '#fff8c5',
        stroke: '#f8dc8f',
        'stroke-width': '2px'
      };
    }
    if (style) {
      const path = this.makeHighlightePlate(restruct, style, -4);
      restruct.addReObjectPath(generalEnumTypes.LayerMap.atom, this.visel, path);
      return path;
    }
  }
  getLabelVBoxObj(render) {
    const labelBoxes = this.visel.boxes.slice(0, this.labelBoxCount);
    if (labelBoxes.length === 0) {
      return this.getVBoxObj(render);
    }
    let vbox = labelBoxes.slice(1).reduce((union, box) => box2Abs.Box2Abs.union(union, box), labelBoxes[0]);
    if (render.options.offset) {
      vbox = vbox.translate(render.options.offset.negated());
    }
    return vbox.transform(scale.Scale.canvasToModel, render.options);
  }
  getLabeledSelectionContour(render, highlightPadding = 0) {
    const {
      paper,
      ctab: restruct,
      options
    } = render;
    const {
      fontszInPx,
      radiusScaleFactor
    } = options;
    const padding = fontszInPx * radiusScaleFactor + highlightPadding;
    const radius = fontszInPx * radiusScaleFactor * 2 + highlightPadding;
    const box = this.getLabelVBoxObj(restruct.render);
    if (!box) {
      return this.getUnlabeledSelectionContour(render, highlightPadding);
    }
    const ps1 = scale.Scale.modelToCanvas(box.p0, restruct.render.options);
    const ps2 = scale.Scale.modelToCanvas(box.p1, restruct.render.options);
    const width = ps2.x - ps1.x;
    const height = fontszInPx * 1.23;
    return paper.rect(ps1.x - padding, ps1.y - padding, width + padding * 2, height + padding * 2, radius);
  }
  getUnlabeledSelectionContour(render, highlightPadding = 0) {
    const {
      paper,
      options
    } = render;
    const {
      atomSelectionPlateRadius
    } = options;
    const ps = scale.Scale.modelToCanvas(this.a.pp, options);
    return paper.circle(ps.x, ps.y, atomSelectionPlateRadius + highlightPadding);
  }
  getSelectionContour(render, highlightPadding = 0) {
    const hasLabel = this.a.pseudo?.length > 1 && !getQueryAttrsText(this) || this.showLabel && this.a.implicitH !== 0 || this.a.atomList !== null;
    return hasLabel ? this.getLabeledSelectionContour(render, highlightPadding) : this.getUnlabeledSelectionContour(render, highlightPadding);
  }
  isPlateShouldBeHidden = (atom$1, render) => {
    const sgroups = render.ctab.sgroups;
    const functionalGroups = render.ctab.molecule.functionalGroups;
    const struct = render.ctab.molecule;
    const atomId = struct.atoms.keyOf(atom$1);
    return functionalGroup.FunctionalGroup.isAtomInContractedFunctionalGroup(atom$1, sgroups, functionalGroups) || atom.Atom.isHiddenLeavingGroupAtom(struct, atomId);
  };
  makeHighlightePlate = (restruct, style, highlightPadding = -2) => {
    const atom = this.a;
    const {
      render
    } = restruct;
    if (this.isPlateShouldBeHidden(atom, render)) {
      return null;
    }
    return this.getSelectionContour(render, highlightPadding).attr(style);
  };
  makeHoverPlate(render, drawOutline = true) {
    const atom = this.a;
    const {
      options
    } = render;
    if (this.isPlateShouldBeHidden(atom, render)) {
      return null;
    }
    return this.getSelectionContour(render).attr(drawOutline ? options.hoverStyle : {
      fill: options.hoverStyle.fill,
      stroke: 'none'
    });
  }
  makeSelectionPlate(restruct) {
    const atom = this.a;
    const {
      render
    } = restruct;
    const {
      options
    } = render;
    if (this.isPlateShouldBeHidden(atom, render)) {
      return null;
    }
    return this.getSelectionContour(render).attr(options.selectionStyle);
  }
  createInvisibleAtomTarget(restruct, render, position) {
    const invisibleAtomTarget = this.getSelectionContour(render).attr({
      opacity: 0,
      fill: DEFAULT_ATOM_COLOR,
      stroke: 'none',
      'stroke-width': 0
    });
    restruct.addReObjectPath(generalEnumTypes.LayerMap.data, this.visel, invisibleAtomTarget, position);
    return invisibleAtomTarget;
  }
  isNeedShiftForCharge(showCharge, bondLength) {
    const MIN_BOND_LENGTH = 24;
    const isBondLengthTooShort = bondLength <= MIN_BOND_LENGTH;
    const hasCharge = this.a.charge !== null && this.a.charge !== 0;
    return showCharge && isBondLengthTooShort && hasCharge;
  }
  getRatio(renderOptions, bondLen) {
    const DEFAULT_BOND_LENGTH = 40;
    const DEFAULT_SUB_FONT_SIZE = 13;
    const subFontSize = renderOptions.fontszsubInPx ?? DEFAULT_SUB_FONT_SIZE;
    if (!bondLen) return 1;
    const showCharge = renderOptions.showCharge;
    const isNeedShift = this.isNeedShiftForCharge(showCharge, bondLen);
    if (!isNeedShift) {
      return 1;
    }
    const DEFAULT_PROPORTION = DEFAULT_BOND_LENGTH / DEFAULT_SUB_FONT_SIZE;
    const currentProportion = bondLen / subFontSize;
    const ratio = currentProportion / DEFAULT_PROPORTION;
    return ratio;
  }
  getShiftedSegmentPosition(renderOptions, direction, _atomPosition, bondLen = null) {
    const atomPosition = scale.Scale.modelToCanvas(_atomPosition ?? this.a.pp, renderOptions);
    let atomSymbolShift = 0;
    const exts = this.visel.exts;
    const ratio = this.getRatio(renderOptions, bondLen);
    for (const ext of exts) {
      const box = ext.translate(atomPosition);
      const shiftRayBox = util["default"].shiftRayBox(atomPosition, direction, box);
      const shift = shiftRayBox * ratio;
      atomSymbolShift = Math.max(atomSymbolShift, shift);
    }
    if (bondLen) {
      const maxShift = Math.max(bondLen / 2 - 3 * renderOptions.lineWidth, 0);
      atomSymbolShift = Math.min(atomSymbolShift, maxShift);
    }
    if (atomSymbolShift > 0) {
      return atomPosition.addScaled(direction, atomSymbolShift + 3 * renderOptions.lineWidth);
    } else {
      return atomPosition;
    }
  }
  hasAttachmentPoint() {
    return Boolean(this.a.attachmentPoints);
  }
  show(restruct, aid, options) {
    const struct = restruct.molecule;
    const atom$1 = struct.atoms.get(aid);
    if (!atom$1) {
      return;
    }
    const sgroups = struct.sgroups;
    const functionalGroups = struct.functionalGroups;
    const render = restruct.render;
    const ps = scale.Scale.modelToCanvas(this.a.pp, render.options);
    const sgroup = restruct.molecule.getGroupFromAtomId(aid);
    if (functionalGroup.FunctionalGroup.isAtomInContractedFunctionalGroup(atom$1, sgroups, functionalGroups)) {
      if (sgroup) {
        const {
          atomId: contractedAtomId,
          position: contractedPosition
        } = sgroup.getContractedPosition(restruct.molecule);
        const isPositionAtom = contractedAtomId === aid;
        if (isPositionAtom) {
          const position = scale.Scale.modelToCanvas(contractedPosition, render.options);
          const fontFamily = options.font.substr(options.font.indexOf(' ') + 1, options.font.length);
          const sGroupName = sgroup.superatomLabel;
          const path = render.paper.text(position.x, position.y, sGroupName).attr({
            'font-weight': 700,
            'font-size': options.fontszInPx,
            'font-family': fontFamily
          });
          path.node?.setAttribute('data-testid', 's-group-label');
          path.node?.setAttribute('data-label-text', sGroupName);
          path.node?.setAttribute('data-sgroup-id', sgroup.id);
          path.node?.setAttribute('data-sgroup-name', sGroupName);
          path.node?.setAttribute('data-sgroup-type', sgroup.type);
          restruct.addReObjectPath(generalEnumTypes.LayerMap.data, this.visel, path, position, true);
        }
        return;
      }
    }
    if (atom.Atom.isHiddenLeavingGroupAtom(struct, aid)) {
      return;
    }
    this.hydrogenOnTheLeft = shouldHydrogenBeOnLeft(restruct.molecule, this);
    this.showLabel = isLabelVisible(restruct, render.options, this);
    this.color = 'black';
    let delta = 0;
    let rightMargin = 0;
    let leftMargin = 0;
    let implh = 0;
    let isHydrogen = false;
    let label;
    let index = null;
    if (this.showLabel) {
      const data = buildLabel(this, render.paper, ps, options, aid, sgroup);
      delta = 0.5 * options.lineWidth;
      label = data.label;
      rightMargin = data.rightMargin;
      leftMargin = data.leftMargin;
      implh = Math.floor(this.a.implicitH);
      isHydrogen = label.text === 'H';
      if (label.background) {
        restruct.addReObjectPath(generalEnumTypes.LayerMap.data, this.visel, label.background, ps, true);
      }
      restruct.addReObjectPath(generalEnumTypes.LayerMap.data, this.visel, label.path, ps, true);
    }
    if (options.showAtomIds) {
      const text = aid.toString();
      let idPos = this.hydrogenOnTheLeft ? vec2.Vec2.lc(ps, 1, new vec2.Vec2({
        x: -2,
        y: 0,
        z: 0
      }), 6) : vec2.Vec2.lc(ps, 1, new vec2.Vec2({
        x: 2,
        y: 0,
        z: 0
      }), 6);
      if (this.showLabel) {
        idPos = vec2.Vec2.lc(idPos, 1, new vec2.Vec2({
          x: 1,
          y: -3,
          z: 0
        }), 6);
      }
      const path = render.paper.text(idPos.x, idPos.y, text).attr({
        font: options.font,
        'font-size': options.fontszsubInPx,
        fill: '#070'
      });
      const rbb = util["default"].relBox(path.getBBox());
      draw["default"].recenterText(path, rbb);
      index = {
        text,
        path,
        rbb
      };
      restruct.addReObjectPath(generalEnumTypes.LayerMap.indices, this.visel, index.path, ps);
    }
    if (this.showLabel) {
      let hydroIndex = null;
      if (isHydrogen && implh > 0) {
        hydroIndex = showHydroIndex(this, render, implh, rightMargin);
        rightMargin += hydroIndex.rbb.width + delta;
        restruct.addReObjectPath(generalEnumTypes.LayerMap.data, this.visel, hydroIndex.path, ps, true);
      }
      if (this.a.radical !== 0) {
        const radical = showRadical(this, render);
        restruct.addReObjectPath(generalEnumTypes.LayerMap.data, this.visel, radical.path, ps, true);
      }
      if (this.a.isotope !== null) {
        const isotope = showIsotope(this, render, leftMargin);
        leftMargin -= isotope.rbb.width + delta;
        restruct.addReObjectPath(generalEnumTypes.LayerMap.data, this.visel, isotope.path, ps, true);
      }
      const isPreviewMode = options.usageInMacromolecule === render_constants.UsageInMacromolecule.MonomerPreview || options.usageInMacromolecule === render_constants.UsageInMacromolecule.BondPreview || options.usageInMacromolecule === render_constants.UsageInMacromolecule.MonomerConnectionsModal || options.usageInMacromolecule === undefined && !sgroup;
      const isLeavingGroupAtom = this.a.rglabel !== null && this.a.rglabel !== 0;
      const shouldHideHydrogenInPreview = isPreviewMode && isLeavingGroupAtom;
      if (!isHydrogen && !this.a.alias && implh > 0 && displayHydrogen(struct, this, options.showHydrogenLabels) && !shouldHideHydrogenInPreview) {
        const data = showHydrogen(this, render, implh, {
          hydroIndex,
          rightMargin,
          leftMargin
        });
        const hydrogen = data.hydrogen;
        hydroIndex = data.hydroIndex;
        rightMargin = data.rightMargin;
        leftMargin = data.leftMargin;
        restruct.addReObjectPath(generalEnumTypes.LayerMap.data, this.visel, hydrogen.path, ps, true);
        if (hydroIndex != null) {
          restruct.addReObjectPath(generalEnumTypes.LayerMap.data, this.visel, hydroIndex.path, ps, true);
        }
      }
      if (this.a.charge === 0) {
        this.a.charge = null;
      }
      if (this.a.charge && options.showCharge) {
        const charge = showCharge(this, render, rightMargin);
        rightMargin += charge.rbb.width + delta;
        restruct.addReObjectPath(generalEnumTypes.LayerMap.data, this.visel, charge.path, ps, true);
      }
      if (this.a.explicitValence >= 0 && options.showValence) {
        const valence = showExplicitValence(this, render, rightMargin);
        rightMargin += valence.rbb.width + delta;
        restruct.addReObjectPath(generalEnumTypes.LayerMap.data, this.visel, valence.path, ps, true);
      }
      if (this.a.badConn && options.showValenceWarnings) {
        const warning = showWarning(this, render, leftMargin, rightMargin);
        restruct.addReObjectPath(generalEnumTypes.LayerMap.warnings, this.visel, warning.path, ps, true);
      }
      if (index && label) {
        pathAndRBoxTranslate(index.path, index.rbb, -0.5 * label.rbb.width - 0.5 * index.rbb.width - delta, 0.3 * label.rbb.height);
      }
    }
    if (render.monomerCreationState) {
      const {
        assignedAttachmentPoints: allAssignedAttachmentPoints,
        visibleAssignedAttachmentPoints,
        problematicAttachmentPoints,
        problematicAtoms,
        connectionAttachmentPoints
      } = render.monomerCreationState;
      const assignedAttachmentPoints = visibleAssignedAttachmentPoints ?? allAssignedAttachmentPoints;
      const restruct = render.ctab;
      const struct = restruct.molecule;
      const aid = struct.atoms.keyOf(this.a);
      if (aid !== null) {
        const [attachmentAtoms, leavingGroups] = Array.from(assignedAttachmentPoints.values()).reduce((acc, currentPair) => {
          let attachmentAtomsIds = acc[0];
          const attachmentAtomId = currentPair[0];
          if (!attachmentAtomsIds.includes(attachmentAtomId)) {
            attachmentAtomsIds = attachmentAtomsIds.concat(attachmentAtomId);
          }
          let leavingAtomsIds = acc[1];
          const leavingAtomId = currentPair[1];
          if (!leavingAtomsIds.includes(leavingAtomId)) {
            leavingAtomsIds = leavingAtomsIds.concat(leavingAtomId);
          }
          return [attachmentAtomsIds, leavingAtomsIds];
        }, [[], []]);
        let style;
        if (attachmentAtoms.includes(aid)) {
          style = {
            fill: 'none',
            stroke: '#4da3f8',
            'stroke-width': '2px'
          };
        } else if (leavingGroups.includes(aid)) {
          style = {
            fill: '#fff8c5',
            stroke: '#f8dc8f',
            'stroke-width': '2px'
          };
        }
        if (style) {
          const path = this.makeHighlightePlate(restruct, style, -4);
          restruct.addReObjectPath(generalEnumTypes.LayerMap.atom, this.visel, path);
        }
        if (problematicAtoms?.has(aid)) {
          const path = this.makeHighlightePlate(restruct, {
            fill: 'none',
            stroke: '#F40724',
            'stroke-width': '2px'
          }, -4);
          restruct.addReObjectPath(generalEnumTypes.LayerMap.atom, this.visel, path);
        }
        const attachmentPointName = Array.from(assignedAttachmentPoints.keys()).find(key => {
          const atomsPair = assignedAttachmentPoints.get(key);
          assert.assert(atomsPair);
          return atomsPair[1] === aid;
        });
        if (attachmentPointName) {
          const atomsPair = assignedAttachmentPoints.get(attachmentPointName);
          assert.assert(atomsPair);
          const [attachmentAtomId, leavingGroupAtomId] = atomsPair;
          const attachmentAtom = struct.atoms.get(attachmentAtomId);
          const leavingGroupAtom = struct.atoms.get(leavingGroupAtomId);
          assert.assert(attachmentAtom);
          assert.assert(leavingGroupAtom);
          const attachmentPos = attachmentAtom.pp;
          const leavingGroupPos = leavingGroupAtom.pp;
          const direction = leavingGroupPos.sub(attachmentPos).normalized();
          const shiftedPos = this.getShiftedSegmentPosition(render.options, direction, leavingGroupPos);
          const labelPos = shiftedPos.addScaled(direction, 8);
          const isProblematic = problematicAttachmentPoints.has(attachmentPointName);
          const rLabelElement = render.paper.text(labelPos.x, labelPos.y, attachmentPointName).attr({
            font: options.font,
            'font-size': options.fontszsubInPx,
            fill: isProblematic ? '#F40724' : '#333333',
            'font-weight': '700',
            cursor: 'pointer'
          });
          const selectedClass = render.monomerCreationState?.selectedMonomerClass;
          const apTooltip = attachmentPointTooltips.getAttachmentPointTooltip(selectedClass, attachmentPointName);
          if (apTooltip) {
            addTooltip(rLabelElement.node, apTooltip);
          }
          const labelBBox = rLabelElement.getBBox();
          const bgRadius = Math.max(labelBBox.width, labelBBox.height) / 2 + 5;
          const background = render.paper.circle(labelPos.x, labelPos.y, bgRadius).attr({
            fill: '#167782',
            stroke: 'none',
            cursor: 'pointer',
            opacity: 0
          });
          if (apTooltip) {
            background.node?.setAttribute('data-tooltip', apTooltip);
          }
          if (isProblematic) {
            background.attr({
              fill: 'none',
              stroke: '#F40724',
              'stroke-width': '2px',
              opacity: 1
            });
          }
          const labelGroup = render.paper.set();
          labelGroup.push(background, rLabelElement);
          labelGroup.forEach(element => {
            element.node?.setAttribute('data-attachment-point-alias', attachmentPointName);
            element.node?.setAttribute('data-testid', 'monomer-attachment-point');
          });
          labelGroup.hover(
          () => {
            assert.assert(render.monomerCreationState);
            if (render.monomerCreationState.clickedAttachmentPoint === attachmentPointName || isProblematic) {
              return;
            }
            background.attr({
              opacity: 1
            });
            rLabelElement.attr({
              fill: '#ffffff'
            });
            window.dispatchEvent(new CustomEvent('highlightAttachmentPointControls', {
              detail: attachmentPointName
            }));
          },
          () => {
            assert.assert(render.monomerCreationState);
            if (render.monomerCreationState.clickedAttachmentPoint === attachmentPointName || isProblematic) {
              return;
            }
            background.attr({
              opacity: 0
            });
            rLabelElement.attr({
              fill: '#333333'
            });
            window.dispatchEvent(new CustomEvent('resetHighlightAttachmentPointControls', {
              detail: attachmentPointName
            }));
          });
          labelGroup.mousedown(event => {
            event.stopPropagation();
            if (event.button !== 2) {
              return;
            }
            assert.assert(render.monomerCreationState);
            render.monomerCreationState.clickedAttachmentPoint = attachmentPointName;
            background.attr({
              opacity: 1
            });
            rLabelElement.attr({
              fill: '#ffffff'
            });
          });
          restruct.addReObjectPath(generalEnumTypes.LayerMap.data, this.visel, labelGroup, ps, false);
        }
        if (connectionAttachmentPoints) {
          const isConnectionAtom = Array.from(connectionAttachmentPoints.values()).some(([connectionAtomId]) => connectionAtomId === aid);
          if (isConnectionAtom && !problematicAtoms?.has(aid)) {
            const ringPath = this.makeHighlightePlate(restruct, {
              fill: 'none',
              stroke: '#4da3f8',
              'stroke-width': '2px'
            }, -4);
            restruct.addReObjectPath(generalEnumTypes.LayerMap.atom, this.visel, ringPath);
            const hitArea = render.paper.circle(ps.x, ps.y, 10).attr({
              fill: '#4da3f8',
              stroke: 'none',
              opacity: 0,
              cursor: 'pointer'
            });
            const connectionApNames = Array.from(connectionAttachmentPoints.entries()).filter(([, [caid]]) => caid === aid).map(([apName]) => apName);
            hitArea.hover(() => {
              hitArea.attr({
                opacity: 0.15
              });
              connectionApNames.forEach(apName => {
                window.dispatchEvent(new CustomEvent('highlightAttachmentPointControls', {
                  detail: apName
                }));
              });
            }, () => {
              hitArea.attr({
                opacity: 0
              });
              connectionApNames.forEach(apName => {
                window.dispatchEvent(new CustomEvent('resetHighlightAttachmentPointControls', {
                  detail: apName
                }));
              });
            });
            restruct.addReObjectPath(generalEnumTypes.LayerMap.data, this.visel, hitArea, ps, false);
          }
        }
      }
    }
    this.setHover(this.hover, render);
    this.labelBoxCount = this.visel.boxes.length;
    const stereoLabel = this.a.stereoLabel;
    const aamText = getAamText(this);
    const customQueryText = checkIsSmartPropertiesExist(this.a) ? getOnlyQueryAttributesCustomQuery(this.a) : getQueryAttrsText(this);
    let shortenCustomQueryText = customQueryText;
    let customQueryTooltipText;
    if (shortenCustomQueryText.length > MAX_LABEL_LENGTH) {
      customQueryTooltipText = shortenCustomQueryText;
      shortenCustomQueryText = `${shortenCustomQueryText.substring(0, MAX_LABEL_LENGTH)}...`;
    }
    const fragmentId = Number(restruct.atoms.get(aid)?.a.fragment);
    const fragment = restruct.molecule.frags.get(fragmentId);
    const displayStereoLabel = shouldDisplayStereoLabel(stereoLabel, options.stereoLabelStyle, options.ignoreChiralFlag, fragment?.enhancedStereoFlag);
    let text = '';
    if (displayStereoLabel) {
      text = `${stereoLabel}\n`;
    }
    if (shortenCustomQueryText.length > 0) {
      text += `${shortenCustomQueryText}\n`;
    }
    if (aamText.length > 0) {
      text += `.${aamText}.`;
    }
    if (text.length > 0) {
      const elem = elements.Elements.get(this.a.label);
      const aamPath = render.paper.text(ps.x, ps.y, text).attr({
        font: options.font,
        'font-size': options.fontszsubInPx,
        fill: options.atomColoring && elem ? elementColor.ElementColor[this.a.label] : DEFAULT_ATOM_COLOR
      });
      if (stereoLabel) {
        const color = getStereoAtomColor(render.options, stereoLabel);
        if (color !== undefined) {
          aamPath.node.childNodes[0].setAttribute('fill', color);
        }
        const opacity = getStereoAtomOpacity(render.options, stereoLabel);
        aamPath.node.childNodes[0].setAttribute('fill-opacity', opacity);
      }
      const aamBox = util["default"].relBox(aamPath.getBBox());
      draw["default"].recenterText(aamPath, aamBox);
      const visel = this.visel;
      let t = 3;
      let dir = this.bisectLargestSector(restruct.molecule);
      for (const ext of visel.exts) {
        t = Math.max(t, util["default"].shiftRayBox(ps, dir, ext.translate(ps)));
      }
      t += util["default"].shiftRayBox(ps, dir.negated(), box2Abs.Box2Abs.fromRelBox(aamBox));
      let perpShift = new vec2.Vec2(0, 0);
      if (this.hasAttachmentPoint() && this.a.attachmentPoints !== atom.AttachmentPoints.BothSides && this.a.neighbors.length > 1) {
        perpShift = computeLateralApLabelShift(ps, dir, 8 + t, aamBox.width, aamBox.height, options.microModeScale, visel.exts);
      }
      dir = dir.scaled(8 + t);
      pathAndRBoxTranslate(aamPath, aamBox, dir.x + perpShift.x, dir.y + perpShift.y);
      restruct.addReObjectPath(generalEnumTypes.LayerMap.data, this.visel, aamPath, ps, true);
      if (customQueryTooltipText) {
        addTooltip(aamPath.node, customQueryTooltipText);
      }
    }
    const highlights = restruct.molecule.highlights;
    let isHighlighted = false;
    let highlightColor = '';
    let highlightOutline = false;
    highlights.forEach(highlight => {
      const hasCurrentHighlight = highlight.atoms?.includes(aid);
      isHighlighted = isHighlighted || hasCurrentHighlight;
      if (hasCurrentHighlight) {
        highlightColor = highlight.color;
        highlightOutline = highlight.outline;
      }
    });
    if (isHighlighted && !highlightOutline) {
      const style = {
        fill: highlightColor,
        stroke: 'none'
      };
      const path = this.makeHighlightePlate(restruct, style);
      restruct.addReObjectPath(generalEnumTypes.LayerMap.hovering, this.visel, path);
    }
    if (atom$1.cip) {
      const paper = render.paper;
      const options = render.options;
      const ps = scale.Scale.modelToCanvas(this.a.pp, options);
      const cipText = paper.text(ps.x, ps.y, `(${this.a.cip})`).attr({
        font: options.font,
        'font-size': Math.floor(options.fontszInPx * 0.8),
        'pointer-events': 'none'
      });
      const cipTextBBox = cipText.getBBox();
      const rect = paper.rect(cipTextBBox.x - 1, cipTextBBox.y - 1, cipTextBBox.width + 2, cipTextBBox.height + 2, 3, 3).attr({
        stroke: 'none'
      });
      const cipGroup = paper.set();
      cipGroup.push(rect, cipText);
      const cipGroupRelBox = util["default"].relBox(cipGroup.getBBox());
      let baseDistance = 3;
      const direction = this.bisectLargestSector(render.ctab.molecule);
      for (const ext of this.visel.exts) {
        baseDistance = Math.max(baseDistance, util["default"].shiftRayBox(ps, direction, ext.translate(ps)));
      }
      const shiftDistance = baseDistance + util["default"].shiftRayBox(ps, direction.negated(), box2Abs.Box2Abs.fromRelBox(cipTextBBox));
      const shiftVector = direction.scaled(3 + shiftDistance);
      pathAndRBoxTranslate(cipGroup, cipGroupRelBox, shiftVector.x, shiftVector.y);
      render.ctab.addReObjectPath(generalEnumTypes.LayerMap.additionalInfo, this.visel, cipGroup, ps, false);
      this.cip = {
        path: cipGroup,
        text: cipText,
        rectangle: rect
      };
    }
    if (this.showLabel && this.showInfoLabel) {
      const path = render.paper.text(ps.x, ps.y, this.infoLabel).attr({
        font: options.font,
        'font-size': options.fontszsubInPx * 0.75,
        fill: '#309BBF'
      });
      const bbTooltip = path.getBBox();
      const paddingX = 5;
      const paddingY = 2;
      const halfWidthInfoLabel = bbTooltip.width / 2 + paddingX;
      const halfHeightInfoLabel = bbTooltip.height / 2 + paddingY;
      path.translateAbs(rightMargin + halfWidthInfoLabel, -path.getBBox().height / 2 - halfHeightInfoLabel);
      const rect = render.paper.rect(bbTooltip.x - paddingX, bbTooltip.y - paddingY, bbTooltip.width + paddingX * 2, bbTooltip.height + paddingY * 2, 6).attr({
        fill: '#CDF1FC',
        stroke: 'none'
      });
      restruct.addReObjectPath(generalEnumTypes.LayerMap.data, this.visel, [rect, path], ps, true);
    }
    const atomElement = label?.path ?? this.createInvisibleAtomTarget(restruct, render, ps);
    atomElement?.node?.setAttribute('data-testid', 'atom');
    atomElement?.node?.setAttribute('data-atom-id', restruct.molecule.atoms.keyOf(this.a ?? ''));
    atomElement?.node?.setAttribute('data-atom-type', getAtomType(this.a));
    atomElement?.node?.setAttribute('data-atomLabel', this.a.label ?? '');
    atomElement?.node?.setAttribute('data-atomCharge', this.a.charge ?? '');
    atomElement?.node?.setAttribute('data-atomIsotopeAtomicMass', this.a.isotope ?? '');
    atomElement?.node?.setAttribute('data-atomValence', this.a.valence ?? '');
    atomElement?.node?.setAttribute('data-atomRadical', this.a.radical ?? '');
    atomElement?.node?.setAttribute('data-atomRingBondCount', this.a.ringBondCount ?? '');
    atomElement?.node?.setAttribute('data-atomHCount', this.a.hCount ?? '');
    atomElement?.node?.setAttribute('data-atomSubstitutionCount', this.a.substitutionCount ?? '');
    atomElement?.node?.setAttribute('data-atomUnsaturated', this.a.unsaturatedAtom ?? '');
    atomElement?.node?.setAttribute('data-atomAromaticity', this.a.queryProperties.aromaticity ?? '');
    atomElement?.node?.setAttribute('data-atomImplicitHCount', this.a.implicitHCount ?? '');
    atomElement?.node?.setAttribute('data-atomRingMembership', this.a.queryProperties.ringMembership ?? '');
    atomElement?.node?.setAttribute('data-atomRingSize', this.a.queryProperties.ringSize ?? '');
    atomElement?.node?.setAttribute('data-atomConnectivity', this.a.queryProperties.connectivity ?? '');
    atomElement?.node?.setAttribute('data-atomChirality', this.a.queryProperties.chirality ?? '');
    atomElement?.node?.setAttribute('data-atomInversion', this.a.invRet ?? '');
    atomElement?.node?.setAttribute('data-atomExactChange', this.a.exactChangeFlag ?? '');
    atomElement?.node?.setAttribute('data-atomCustomQuery', this.a.queryProperties.customQuery ?? '');
  }
  getLargestSectorFromNeighbors(struct) {
    let angles = [];
    this.a.neighbors.forEach(halfBondId => {
      const halfBond = struct.halfBonds.get(halfBondId);
      if (halfBond) {
        angles.push(halfBond.ang);
      }
    });
    angles = angles.sort((a, b) => a - b);
    const largeAngles = [];
    for (const [index, angle] of angles.entries()) {
      if (index < angles.length - 1) {
        largeAngles.push(angles[(index + 1) % angles.length] - angle);
      }
    }
    largeAngles.push(angles[0] - angles[angles.length - 1] + 2 * Math.PI);
    let largestAngle = 0;
    let neighborAngle = -Math.PI / 2;
    for (const [index, angle] of angles.entries()) {
      if (largeAngles[index] > largestAngle) {
        largestAngle = largeAngles[index];
        neighborAngle = angle;
      }
    }
    return {
      neighborAngle,
      largestAngle
    };
  }
  bisectLargestSector(struct) {
    const {
      largestAngle,
      neighborAngle
    } = this.getLargestSectorFromNeighbors(struct);
    const bisectAngle = neighborAngle + largestAngle / 2;
    return newVectorFromAngle(bisectAngle);
  }
}
function getStereoAtomColor(options, stereoLabel) {
  if (!stereoLabel || options.colorStereogenicCenters === generalEnumTypes.StereoColoringType.Off || options.colorStereogenicCenters === generalEnumTypes.StereoColoringType.BondsOnly) {
    return DEFAULT_STEREO_COLOR;
  }
  return getColorFromStereoLabel(options, stereoLabel);
}
function getColorFromStereoLabel(options, stereoLabel) {
  const stereoLabelType = stereoLabel.match(/\D+/g)?.[0] ?? '';
  switch (stereoLabelType) {
    case atom.StereoLabel.And:
      return options.colorOfAndCenters ?? DEFAULT_STEREO_COLOR;
    case atom.StereoLabel.Or:
      return options.colorOfOrCenters ?? DEFAULT_STEREO_COLOR;
    case atom.StereoLabel.Abs:
      return options.colorOfAbsoluteCenters;
    default:
      return DEFAULT_STEREO_COLOR;
  }
}
function getStereoAtomOpacity(options, stereoLabel) {
  const stereoLabelType = stereoLabel.match(/\D+/g)?.[0] ?? '';
  const stereoLabelNumber = +stereoLabel.replace(stereoLabelType, '');
  if (!options.autoFadeOfStereoLabels || stereoLabelType === atom.StereoLabel.Abs || options.colorStereogenicCenters === generalEnumTypes.StereoColoringType.Off || options.colorStereogenicCenters === generalEnumTypes.StereoColoringType.BondsOnly) {
    return 1;
  }
  return Math.max(1 - (stereoLabelNumber - 1) / 10, StereoLabelMinOpacity);
}
function shouldDisplayStereoLabel(stereoLabel, labelStyle, ignoreChiralFlag, flag) {
  if (!stereoLabel) {
    return false;
  }
  const stereoLabelType = stereoLabel.match(/\D+/g)?.[0] ?? '';
  if (ignoreChiralFlag && stereoLabelType === atom.StereoLabel.Abs) {
    return false;
  }
  if (ignoreChiralFlag && stereoLabelType !== atom.StereoLabel.Abs) {
    return true;
  }
  switch (labelStyle) {
    case generalEnumTypes.StereoLabelStyleType.Off:
      return false;
    case generalEnumTypes.StereoLabelStyleType.On:
      return true;
    case generalEnumTypes.StereoLabelStyleType.Classic:
      return !!(flag === fragment.StereoFlag.Mixed || stereoLabelType === atom.StereoLabel.Or);
    case generalEnumTypes.StereoLabelStyleType.IUPAC:
      return !!(flag === fragment.StereoFlag.Mixed && stereoLabelType !== atom.StereoLabel.Abs);
    default:
      return true;
  }
}
function isLabelVisible(restruct, options, atom) {
  const isAttachmentPointAtom = Boolean(atom.a.attachmentPoints);
  const isCarbon = atom.a.label.toLowerCase() === 'c';
  const visibleNeighbors = getVisibleNeighborHalfBondIds(restruct.molecule, atom);
  const visibleTerminal = options.showHydrogenLabels !== showHydrogenLabels.ShowHydrogenLabels.Off && options.showHydrogenLabels !== showHydrogenLabels.ShowHydrogenLabels.Hetero;
  const neighborsLength = visibleNeighbors.length === 0 || visibleNeighbors.length < 2 && visibleTerminal;
  if (isAttachmentPointAtom && isCarbon) {
    return false;
  }
  const shouldBeVisible = neighborsLength || options.carbonExplicitly || options.showHydrogenLabels === showHydrogenLabels.ShowHydrogenLabels.On || atom.a.alias || atom.a.isotope !== null || atom.a.radical !== 0 || atom.a.charge !== null || atom.a.explicitValence >= 0 || atom.a.atomList !== null || atom.a.rglabel !== null || atom.a.badConn && options.showValenceWarnings || atom.a.label.toLowerCase() !== 'c';
  if (shouldBeVisible) return true;
  if (visibleNeighbors.length === 2) {
    const nei1 = visibleNeighbors[0];
    const nei2 = visibleNeighbors[1];
    const hb1 = restruct.molecule.halfBonds.get(nei1);
    const hb2 = restruct.molecule.halfBonds.get(nei2);
    if (!hb1 || !hb2) return false;
    const bond1 = restruct.bonds.get(hb1.bid);
    const bond2 = restruct.bonds.get(hb2.bid);
    if (!bond1 || !bond2) return false;
    const sameNotStereo = bond1.b.type === bond2.b.type && bond1.b.stereo === bond.Bond.PATTERN.STEREO.NONE && bond2.b.stereo === bond.Bond.PATTERN.STEREO.NONE;
    if (sameNotStereo && Math.abs(vec2.Vec2.cross(hb1.dir, hb2.dir)) < 0.2) {
      return true;
    }
  }
  return false;
}
function displayHydrogen(struct, atom, hydrogenLabels) {
  const visibleNeighbors = getVisibleNeighborHalfBondIds(struct, atom);
  return hydrogenLabels === showHydrogenLabels.ShowHydrogenLabels.On || hydrogenLabels === showHydrogenLabels.ShowHydrogenLabels.Terminal && visibleNeighbors.length < 2 || hydrogenLabels === showHydrogenLabels.ShowHydrogenLabels.Hetero && atom.label?.text.toLowerCase() !== 'c' || hydrogenLabels === showHydrogenLabels.ShowHydrogenLabels.TerminalAndHetero && (visibleNeighbors.length < 2 || atom.label?.text.toLowerCase() !== 'c');
}
function shouldHydrogenBeOnLeft(struct, atom) {
  const visibleNeighbors = getVisibleNeighborHalfBondIds(struct, atom);
  if (visibleNeighbors.length === 0) {
    if (atom.a.label === 'D' || atom.a.label === 'T') {
      return false;
    } else {
      const element = elements.Elements.get(atom.a.label);
      return !element || Boolean(element.leftH);
    }
  }
  if (visibleNeighbors.length === 1) {
    const neighbor = visibleNeighbors[0];
    const neighborHalfBond = struct.halfBonds.get(neighbor);
    const neighborDirX = neighborHalfBond?.dir.x ?? 0;
    return neighborDirX > 0;
  }
  return false;
}
function getVisibleNeighborHalfBondIds(struct, atom) {
  return atom.a.neighbors.filter(neighborHalfBondId => {
    const halfBond = struct.halfBonds.get(neighborHalfBondId);
    if (!halfBond) {
      return false;
    }
    const bond$1 = struct.bonds.get(halfBond.bid);
    return !bond$1 || !bond.Bond.isBondToHiddenLeavingGroup(struct, bond$1);
  });
}
function getOnlyQueryAttributesCustomQuery(atom) {
  const queryText = atom.queryProperties.customQuery ?? getAtomCustomQuery(atom, true);
  return queryText;
}
function addTooltip(node, text) {
  const tooltip = text.split(/(?<=[;,])/).join(' ');
  node.childNodes[0].setAttribute('data-tooltip', util["default"].escapeHtml(tooltip));
}
function buildLabel(atom, paper, ps, options, atomId, sgroup) {
  const {
    atomColoring,
    font,
    fontszInPx,
    currentlySelectedMonomerAttachmentPoint,
    connectedMonomerAttachmentPoints,
    usageInMacromolecule
  } = options;
  let text = getLabelText(atom.a, atomId, sgroup, options) || 'R#';
  let tooltip = null;
  if (text === atom.a.label) {
    const element = elements.Elements.get(text);
    if (atomColoring && element) {
      atom.color = elementColor.ElementColor[text] ?? DEFAULT_ATOM_COLOR;
    }
  }
  const shouldStyleLabel = usageInMacromolecule !== undefined;
  const isMonomerAttachmentPoint = monomers.attachmentPointNames.includes(text);
  const isMonomerAttachmentPointSelected = currentlySelectedMonomerAttachmentPoint === text;
  const isMonomerAttachmentPointUsed = connectedMonomerAttachmentPoints?.includes(text) ?? false;
  const {
    color,
    fill,
    stroke
  } = util["default"].useLabelStyles(isMonomerAttachmentPointSelected, isMonomerAttachmentPointUsed, usageInMacromolecule ?? render_constants.UsageInMacromolecule.MonomerConnectionsModal);
  if (isMonomerAttachmentPoint && shouldStyleLabel) {
    atom.color = color;
  }
  if (text.length > MAX_LABEL_LENGTH) {
    tooltip = text;
    text = `${text.substring(0, 8)}...`;
  }
  const {
    previewOpacity
  } = options;
  if (text === '*') {
    ps.x = ps.x - 1;
    ps.y = ps.y + 3;
  }
  const path = paper.text(ps.x, ps.y, text).attr({
    font,
    'font-size': fontszInPx,
    fill: atom.color,
    'font-style': atom.a.pseudo ? 'italic' : '',
    'fill-opacity': atom.a.isPreview ? previewOpacity : 1
  });
  const background = isMonomerAttachmentPoint && shouldStyleLabel ? paper.rect(ps.x - fontszInPx * 2 / 2, ps.y - fontszInPx * 2 / 2, fontszInPx * 2, fontszInPx * 2, 10).attr({
    fill
  }).attr({
    stroke
  }) : undefined;
  if (tooltip) {
    addTooltip(path.node, tooltip);
  }
  const rbb = util["default"].relBox(path.getBBox());
  draw["default"].recenterText(path, rbb);
  let rightMargin = rbb.width / 2 * Math.min(options.zoom, 1);
  let leftMargin = -rbb.width / 2 * Math.min(options.zoom, 1);
  if (atom.a.atomList !== null) {
    const xShift = (atom.hydrogenOnTheLeft ? -1 : 1) * (rbb.width - rbb.height) / 2;
    pathAndRBoxTranslate(path, rbb, xShift, 0);
    rightMargin += xShift;
    leftMargin += xShift;
  }
  const label = {
    text,
    path,
    rbb,
    background
  };
  atom.label = label;
  return {
    label,
    rightMargin,
    leftMargin
  };
}
function getLabelText(atom$1, atomId, sgroup, options) {
  if (sgroup?.isSuperatomWithoutLabel) {
    const attachmentPoint = sgroup.getAttachmentPoints().find(attachmentPoint => {
      return attachmentPoint.leaveAtomId === atomId;
    });
    if (attachmentPoint?.attachmentPointNumber) {
      const result = attachmentPointCalculations.getAttachmentPointLabel(attachmentPoint.attachmentPointNumber);
      return result;
    }
  }
  if (atom$1.atomList !== null) return atom$1.atomList.label();
  if (atom$1.pseudo) return atom$1.pseudo;
  if (atom$1.alias) return atom$1.alias;
  if (atom$1.label && atom$1.rglabel !== null && sgroup instanceof monomerMicromolecule.MonomerMicromolecule) {
    const isExpandMode = options?.usageInMacromolecule === undefined && sgroup;
    if (isExpandMode) {
      return atom$1.label;
    }
  }
  if (atom$1.label && atom$1.rglabel !== null) {
    let text = '';
    const rglabelNum = atom$1.rglabel;
    for (let rgi = 0; rgi < 32; rgi++) {
      if (rglabelNum & 1 << rgi) {
        text += 'R' + (rgi + 1).toString();
      }
    }
    if (sgroup instanceof monomerMicromolecule.MonomerMicromolecule && atom.Atom.isSuperatomLeavingGroupAtom(sgroup, atomId)) {
      text = sgroup?.monomer?.monomerItem?.props?.MonomerCaps?.[text] ?? text;
    }
    return text;
  }
  return atom$1.label;
}
function showHydroIndex(atom, render, implh, rightMargin) {
  const ps = scale.Scale.modelToCanvas(atom.a.pp, render.options);
  const options = render.options;
  const delta = 0.5 * options.lineWidth;
  const text = (implh + 1).toString();
  const path = render.paper.text(ps.x, ps.y, text).attr({
    font: options.font,
    'font-size': options.fontszsubInPx,
    fill: atom.color
  });
  const rbb = util["default"].relBox(path.getBBox());
  draw["default"].recenterText(path, rbb);
  const labelHeight = atom.label?.rbb.height ?? 0;
  pathAndRBoxTranslate(path, rbb, rightMargin + 0.5 * rbb.width + delta, 0.2 * labelHeight);
  return {
    text,
    path,
    rbb
  };
}
function showRadical(atom, render) {
  const ps = scale.Scale.modelToCanvas(atom.a.pp, render.options);
  const options = render.options;
  const paper = render.paper;
  let path = paper.set();
  let hshift;
  switch (atom.a.radical) {
    case 1:
      path = paper.set();
      hshift = 1.6 * options.lineWidth;
      path.push(draw["default"].radicalBullet(paper, ps.add(new vec2.Vec2(-hshift, 0)), options), draw["default"].radicalBullet(paper, ps.add(new vec2.Vec2(hshift, 0)), options));
      path.attr('fill', atom.color);
      break;
    case 2:
      path = paper.set();
      path.push(draw["default"].radicalBullet(paper, ps, options));
      path.attr('fill', atom.color);
      break;
    case 3:
      path = paper.set();
      hshift = 1.6 * options.lineWidth;
      path.push(draw["default"].radicalCap(paper, ps.add(new vec2.Vec2(-hshift, 0)), options), draw["default"].radicalCap(paper, ps.add(new vec2.Vec2(hshift, 0)), options));
      path.attr('stroke', atom.color);
      break;
  }
  const rbb = util["default"].relBox(path.getBBox());
  const labelHeight = atom.label?.rbb.height ?? 0;
  let vshift = -0.5 * (labelHeight + rbb.height);
  if (atom.a.radical === 3) vshift -= options.lineWidth / 2;
  pathAndRBoxTranslate(path, rbb, 0, vshift);
  return {
    path,
    rbb
  };
}
function showIsotope(atom, render, leftMargin) {
  const ps = scale.Scale.modelToCanvas(atom.a.pp, render.options);
  const options = render.options;
  const delta = 0.5 * options.lineWidth;
  const text = atom.a.isotope?.toString() ?? '';
  const path = render.paper.text(ps.x, ps.y, text).attr({
    font: options.font,
    'font-size': options.fontszsubInPx,
    fill: atom.color
  });
  const rbb = util["default"].relBox(path.getBBox());
  draw["default"].recenterText(path, rbb);
  pathAndRBoxTranslate(path, rbb, leftMargin - 0.5 * rbb.width - delta, -0.3 * (atom.label?.rbb.height ?? 0));
  return {
    text,
    path,
    rbb
  };
}
function showCharge(atom, render, rightMargin) {
  const ps = scale.Scale.modelToCanvas(atom.a.pp, render.options);
  const options = render.options;
  const delta = 0.5 * options.lineWidth;
  let text = '';
  if (atom.a.charge !== null) {
    const absCharge = Math.abs(atom.a.charge);
    if (absCharge !== 1) text = absCharge.toString();
    if (atom.a.charge < 0) text += '\u2013';else text += '+';
  }
  const path = render.paper.text(ps.x, ps.y, text).attr({
    font: options.font,
    'font-size': options.fontszsubInPx,
    fill: atom.color
  });
  const rbb = util["default"].relBox(path.getBBox());
  draw["default"].recenterText(path, rbb);
  pathAndRBoxTranslate(path, rbb, rightMargin + 0.5 * rbb.width + delta, -0.3 * (atom.label?.rbb.height ?? 0));
  return {
    text,
    path,
    rbb
  };
}
function showExplicitValence(atom, render, rightMargin) {
  const ps = scale.Scale.modelToCanvas(atom.a.pp, render.options);
  const options = render.options;
  const delta = 0.5 * options.lineWidth;
  const baseText = constants.VALENCE_MAP[atom.a.explicitValence];
  if (!baseText) {
    throw new Error('invalid valence ' + atom.a.explicitValence.toString());
  }
  const text = '(' + baseText + ')';
  const path = render.paper.text(ps.x, ps.y, text).attr({
    font: options.font,
    'font-size': options.fontszsubInPx,
    fill: atom.color
  });
  const rbb = util["default"].relBox(path.getBBox());
  draw["default"].recenterText(path, rbb);
  pathAndRBoxTranslate(path, rbb, rightMargin + 0.5 * rbb.width + delta, -0.3 * (atom.label?.rbb.height ?? 0));
  return {
    text,
    path,
    rbb
  };
}
function showHydrogen(atom, render, implh, data) {
  let hydroIndex = data.hydroIndex;
  const hydrogenLeft = atom.hydrogenOnTheLeft;
  const ps = scale.Scale.modelToCanvas(atom.a.pp, render.options);
  const options = render.options;
  const delta = 0.5 * options.lineWidth;
  const hydrogenText = 'H';
  const hydrogenPath = render.paper.text(ps.x, ps.y, hydrogenText).attr({
    font: options.font,
    'font-size': options.fontszInPx,
    fill: atom.color
  });
  const hydrogenRbb = util["default"].relBox(hydrogenPath.getBBox());
  draw["default"].recenterText(hydrogenPath, hydrogenRbb);
  if (!hydrogenLeft) {
    pathAndRBoxTranslate(hydrogenPath, hydrogenRbb, data.rightMargin + 0.35 * hydrogenRbb.width + delta, 0);
    data.rightMargin += hydrogenRbb.width + delta;
  }
  if (implh > 1) {
    const hydroIndexText = implh.toString();
    const hydroIndexPath = render.paper.text(ps.x, ps.y, hydroIndexText).attr({
      font: options.font,
      'font-size': options.fontszsubInPx,
      fill: atom.color
    });
    const hydroIndexRbb = util["default"].relBox(hydroIndexPath.getBBox());
    draw["default"].recenterText(hydroIndexPath, hydroIndexRbb);
    hydroIndex = {
      text: hydroIndexText,
      path: hydroIndexPath,
      rbb: hydroIndexRbb
    };
    if (!hydrogenLeft) {
      pathAndRBoxTranslate(hydroIndexPath, hydroIndexRbb, data.rightMargin + 0.15 * hydroIndexRbb.width * Math.min(options.zoom, 1) + delta, 0.2 * (atom.label?.rbb.height ?? 0));
      data.rightMargin += hydroIndexRbb.width + delta;
    }
  }
  if (hydrogenLeft) {
    if (hydroIndex != null) {
      pathAndRBoxTranslate(hydroIndex.path, hydroIndex.rbb, data.leftMargin - 0.4 * hydroIndex.rbb.width - delta, 0.2 * (atom.label?.rbb.height ?? 0));
      data.leftMargin -= hydroIndex.rbb.width + delta;
    }
    pathAndRBoxTranslate(hydrogenPath, hydrogenRbb, data.leftMargin - 0.4 * hydrogenRbb.width * (implh > 1 && options.zoom < 1 ? options.zoom : 1) - delta, 0);
    data.leftMargin -= hydrogenRbb.width + delta;
  }
  const hydrogen = {
    text: hydrogenText,
    path: hydrogenPath,
    rbb: hydrogenRbb
  };
  return Object.assign(data, {
    hydrogen,
    hydroIndex
  });
}
function showWarning(atom, render, leftMargin, rightMargin) {
  const ps = scale.Scale.modelToCanvas(atom.a.pp, render.options);
  const delta = 0.5 * render.options.lineWidth;
  const labelHeight = atom.label?.rbb.height ?? 0;
  const y = ps.y + labelHeight / 2 + delta;
  const path = render.paper.path('M{0},{1}L{2},{3}', toFixed.toFixed(ps.x + leftMargin), toFixed.toFixed(y), toFixed.toFixed(ps.x + rightMargin), toFixed.toFixed(y)).attr(render.options.lineattr).attr({
    stroke: '#F00'
  });
  const rbb = util["default"].relBox(path.getBBox());
  return {
    path,
    rbb
  };
}
function getAamText(atom) {
  let aamText = '';
  if (atom.a.aam > 0) aamText += atom.a.aam;
  if (atom.a.invRet > 0) {
    if (aamText.length > 0) aamText += ',';
    if (atom.a.invRet === 1) aamText += 'Inv';else if (atom.a.invRet === 2) aamText += 'Ret';else throw new Error('Invalid value for the invert/retain flag');
  }
  if (atom.a.exactChangeFlag > 0) {
    if (aamText.length > 0) aamText += ',';
    if (atom.a.exactChangeFlag === 1) aamText += 'ext';else throw new Error('Invalid value for the exact change flag');
  }
  return aamText;
}
function getRingBondCountAttrText(value) {
  let attrText;
  if (value > 0) {
    attrText = 'rb' + value.toString();
  } else if (value === -1) {
    attrText = 'rb0';
  } else if (value === -2) {
    attrText = 'rb*';
  } else {
    throw new Error('Ring bond count invalid');
  }
  return attrText;
}
function getRingConnectivity(value) {
  if (value > 0) {
    return 'x' + value.toString();
  } else if (value === -1 || value === -2) {
    return 'x0';
  } else {
    return '';
  }
}
function getDegree(value) {
  if (value > 0) {
    return 'D' + value.toString();
  } else if (value === -1 || value === -2) {
    return 'D0';
  } else {
    return '';
  }
}
function getSubstitutionCountAttrText(value) {
  let attrText;
  if (value > 0) {
    attrText = 's' + value.toString();
  } else if (value === -1) {
    attrText = 's0';
  } else if (value === -2) {
    attrText = 's*';
  } else {
    throw new Error('Substitution count invalid');
  }
  return attrText;
}
const EXCLUDED_QUERY_ATTRIBUTES = ['charge', 'explicitValence', 'isotope'];
const atomCustomQueryPatterns = [{
  propertyName: 'isotope',
  getValue: atom => atom.isotope,
  format: value => value
}, {
  propertyName: 'aromaticity',
  getValue: atom => atom.queryProperties?.aromaticity ?? atom.aromaticity ?? null,
  format: value => value === 'aromatic' ? 'a' : 'A'
}, {
  propertyName: 'charge',
  getValue: atom => atom.charge,
  format: value => {
    if (value === '') return value;
    const regExpResult = /^([+-]?)(\d{1,3}|1000)([+-]?)$/.exec(value);
    const charge = regExpResult ? Number.parseInt(regExpResult[1] + regExpResult[3] + regExpResult[2]).toString() : value;
    return !charge.startsWith('-') ? `+${charge}` : charge;
  }
}, {
  propertyName: 'unsaturatedAtom',
  getValue: atom => atom.unsaturatedAtom,
  format: value => value === 'true' || Number(value) === 1 ? 'u' : ''
}, {
  propertyName: 'explicitValence',
  getValue: atom => atom.explicitValence,
  format: value => Number(value) !== -1 ? `v${value}` : ''
}, {
  propertyName: 'ringBondCount',
  getValue: atom => atom.ringBondCount,
  format: value => getRingConnectivity(Number(value))
}, {
  propertyName: 'substitutionCount',
  getValue: atom => atom.substitutionCount,
  format: value => getDegree(Number(value))
}, {
  propertyName: 'hCount',
  getValue: atom => atom.hCount,
  format: value => Number(value) > 0 ? 'H' + (Number(value) - 1).toString() : ''
}, {
  propertyName: 'implicitHCount',
  getValue: atom => atom.implicitHCount,
  format: value => `h${value}`
}, {
  propertyName: 'ringMembership',
  getValue: atom => atom.queryProperties?.ringMembership ?? atom.ringMembership ?? null,
  format: value => `R${value}`
}, {
  propertyName: 'ringSize',
  getValue: atom => atom.queryProperties?.ringSize ?? atom.ringSize ?? null,
  format: value => `r${value}`
}, {
  propertyName: 'connectivity',
  getValue: atom => atom.queryProperties?.connectivity ?? atom.connectivity ?? null,
  format: value => `X${value}`
}, {
  propertyName: 'chirality',
  getValue: atom => atom.queryProperties?.chirality ?? atom.chirality ?? null,
  format: value => value === 'clockwise' ? '@@' : '@'
}];
function getAtomType(atom) {
  if (atom.atomList) {
    return 'list';
  }
  if (atom.pseudo === atom.label) {
    return 'pseudo';
  }
  return 'single';
}
function checkIsSmartPropertiesExist(atom) {
  const smartsSpecificProperties = ['ringMembership', 'ringSize', 'connectivity', 'chirality', 'aromaticity', 'customQuery'];
  return atom.implicitHCount !== null || smartsSpecificProperties.some(name => {
    const value = atom.queryProperties?.[name];
    return Boolean(value) || value === 0;
  });
}
function getAtomCustomQuery(atom, includeOnlyQueryAttributes) {
  let queryAttrsText = '';
  const addSemicolon = () => {
    if (queryAttrsText.length > 0) queryAttrsText += ';';
  };
  for (const {
    propertyName,
    getValue,
    format
  } of atomCustomQueryPatterns) {
    if (includeOnlyQueryAttributes && EXCLUDED_QUERY_ATTRIBUTES.includes(propertyName)) {
      continue;
    }
    const value = getValue(atom);
    if (value === null || value === undefined) {
      continue;
    }
    const attrText = format(String(value));
    if (attrText) {
      addSemicolon();
    }
    queryAttrsText += attrText;
  }
  return queryAttrsText;
}
function getQueryAttrsText(atom) {
  let queryAttrsText = '';
  const addSemicolon = () => {
    if (queryAttrsText.length > 0) queryAttrsText += ';';
  };
  const {
    ringBondCount,
    substitutionCount,
    unsaturatedAtom,
    hCount
  } = atom.a;
  if (ringBondCount !== 0) {
    queryAttrsText += getRingBondCountAttrText(ringBondCount);
  }
  if (substitutionCount !== 0) {
    addSemicolon();
    queryAttrsText += getSubstitutionCountAttrText(substitutionCount);
  }
  if (unsaturatedAtom > 0) {
    addSemicolon();
    if (unsaturatedAtom === 1) queryAttrsText += 'u';else throw new Error('Unsaturated atom invalid value');
  }
  if (hCount > 0) {
    addSemicolon();
    queryAttrsText += 'H' + (hCount - 1).toString();
  }
  return queryAttrsText;
}
function pathAndRBoxTranslate(path, rbb, x, y) {
  path.translateAbs(x, y);
  rbb.x += x;
  rbb.y += y;
}
function newVectorFromAngle(angle) {
  return new vec2.Vec2(Math.cos(angle), Math.sin(angle));
}
function projectBoxOnApAxes(W, H, apDir) {
  const ax = Math.abs(apDir.x);
  const ay = Math.abs(apDir.y);
  return {
    halfAlong: W / 2 * ax + H / 2 * ay,
    halfPerp: W / 2 * ay + H / 2 * ax
  };
}
function countExtOverlaps(exts, atomPos, centerX, centerY, W, H) {
  const box = new box2Abs.Box2Abs(centerX - W / 2, centerY - H / 2, centerX + W / 2, centerY + H / 2);
  let count = 0;
  for (const ext of exts) {
    const ab = ext.translate(atomPos);
    if (!(box.p1.x <= ab.p0.x || box.p0.x >= ab.p1.x || box.p1.y <= ab.p0.y || box.p0.y >= ab.p1.y)) {
      count++;
    }
  }
  return count;
}
function computeLateralApLabelShift(atomPos, apDir, proposedAlongDist, boxWidth, boxHeight, microModeScale, viselExts) {
  const waveHalfPerp = draw.AP_WAVE_HALF_PERP / draw.AP_PATH_SCALE * microModeScale;
  const waveFarAlong = draw.AP_WAVE_FAR_ALONG / draw.AP_PATH_SCALE * microModeScale;
  const nominalLength = 0.85 * microModeScale;
  const {
    halfAlong,
    halfPerp
  } = projectBoxOnApAxes(boxWidth, boxHeight, apDir);
  const intersectsAlong = proposedAlongDist - halfAlong < nominalLength + waveFarAlong && proposedAlongDist + halfAlong > 0;
  if (!intersectsAlong || halfPerp === 0) return new vec2.Vec2(0, 0);
  const shiftMag = waveHalfPerp + halfPerp + 2;
  const perpDir = new vec2.Vec2(-apDir.y, apDir.x);
  const score = sign => countExtOverlaps(viselExts, atomPos, atomPos.x + apDir.x * proposedAlongDist + perpDir.x * sign * shiftMag, atomPos.y + apDir.y * proposedAlongDist + perpDir.y * sign * shiftMag, boxWidth, boxHeight);
  const posScore = score(1);
  const negScore = score(-1);
  const sign = negScore < posScore ? -1 : 1;
  return perpDir.scaled(sign * shiftMag);
}

exports.checkIsSmartPropertiesExist = checkIsSmartPropertiesExist;
exports["default"] = ReAtom;
exports.getAtomCustomQuery = getAtomCustomQuery;
exports.getAtomType = getAtomType;
exports.getColorFromStereoLabel = getColorFromStereoLabel;
//# sourceMappingURL=reatom.js.map
