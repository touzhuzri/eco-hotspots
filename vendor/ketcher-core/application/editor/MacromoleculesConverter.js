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

var AmbiguousMonomer = require('../../domain/entities/AmbiguousMonomer.js');
var bond = require('../../domain/entities/bond.js');
var functionalGroup = require('../../domain/entities/functionalGroup.js');
var pile = require('../../domain/entities/pile.js');
var rxnArrow = require('../../domain/entities/rxnArrow.js');
var multitailArrow = require('../../domain/entities/multitailArrow.js');
var rxnPlus = require('../../domain/entities/rxnPlus.js');
var sgroup = require('../../domain/entities/sgroup.js');
var fragment = require('../../domain/entities/fragment.js');
var sGroupAttachmentPoint = require('../../domain/entities/sGroupAttachmentPoint.js');
var vec2 = require('../../domain/entities/vec2.js');
require('../../domain/constants/generics.js');
var attachmentPointCalculations = require('../../domain/helpers/attachmentPointCalculations.js');
require('../../utilities/runAsyncAction.js');
require('../../utilities/KetcherLogger.js');
require('../../utilities/keynorm.js');
require('react-device-detect');
require('../../utilities/clipboardUtils.js');
var monomers$1 = require('../../utilities/monomers.js');
var assert = require('../../utilities/assert.js');
require('../../domain/constants/elements.js');
require('../../domain/constants/element.types.js');
require('../../domain/constants/chains.js');
var monomers = require('../../domain/constants/monomers.js');
var reatom = require('../render/restruct/reatom.js');
var rebond = require('../render/restruct/rebond.js');
require('../render/restruct/generalEnumTypes.js');
require('../render/restruct/rergroup.js');
var rerxnarrow = require('../render/restruct/rerxnarrow.js');
var rerxnplus = require('../render/restruct/rerxnplus.js');
var resgroup = require('../render/restruct/resgroup.js');
require('../../domain/entities/simpleObject.js');
var _ = require('lodash');
require('../render/restruct/showHydrogenLabels.js');
require('../render/renderers/constants.js');
require('../render/raphael-ext.js');
require('svgpath');
require('../../domain/entities/atom.js');
require('../render/render.constants.js');
var monomerMicromolecule = require('../../domain/entities/monomerMicromolecule.js');
require('lodash/fp');
var remultitailArrow = require('../render/restruct/remultitailArrow.js');
var Command = require('../../domain/entities/Command.js');
var HydrogenBond = require('../../domain/entities/HydrogenBond.js');
var types = require('./tools/types.js');
var monomerFactory = require('../render/renderers/monomerFactory.js');

class MacromoleculesConverter {
  static convertMonomerToMonomerMicromolecule(monomer, struct) {
    const monomerMicromolecule$1 = new monomerMicromolecule.MonomerMicromolecule(sgroup.SGroup.TYPES.SUP, monomer);
    const sgroupId = struct.sgroups.add(monomerMicromolecule$1);
    monomerMicromolecule$1.data.name = monomer.monomerItem.label;
    monomerMicromolecule$1.data.expanded = Boolean(monomer.monomerItem.expanded);
    monomerMicromolecule$1.id = sgroupId;
    monomerMicromolecule$1.pp = monomer.position;
    return monomerMicromolecule$1;
  }
  static addMonomerAtomToStruct(atom, monomer, monomerMicromolecule, struct) {
    const atomClone = atom.clone();
    atomClone.pp = monomer.position.add(atom.pp);
    atomClone.sgs = new pile.Pile([monomerMicromolecule.id]);
    atomClone.fragment = -1;
    const atomId = struct.atoms.add(atomClone);
    monomerMicromolecule.atoms.push(atomId);
    return {
      atomId,
      atom: atomClone
    };
  }
  static convertAttachmentPointNameToNumber(attachmentPointName) {
    if (attachmentPointName === 'hydrogen') {
      return 0;
    }
    return Number(attachmentPointName?.replace('R', ''));
  }
  static findAttachmentPointAtom(polymerBond, monomer, monomerToAtomIdMap) {
    const attachmentPointName = monomer.getAttachmentPointByBond(polymerBond);
    if (!attachmentPointName) {
      return {
        attachmentAtomId: undefined,
        attachmentPointNumber: undefined
      };
    }
    const attachmentPointNumber = MacromoleculesConverter.convertAttachmentPointNameToNumber(attachmentPointName);
    const attachmentPointIndex = attachmentPointName === 'hydrogen' ? 0 : monomer.listOfAttachmentPoints.indexOf(attachmentPointName);
    const attachmentPoint = monomer.monomerItem.attachmentPoints?.[attachmentPointIndex];
    const atomIdMap = monomerToAtomIdMap.get(monomer);
    const attachmentPointAtomId = monomer instanceof AmbiguousMonomer.AmbiguousMonomer ? 0 : attachmentPoint?.attachmentAtom;
    return {
      globalAttachmentAtomId: _.isNumber(attachmentPointAtomId) && atomIdMap?.get(attachmentPointAtomId),
      attachmentAtomId: _.isNumber(attachmentPointAtomId) && attachmentPointAtomId,
      attachmentPointNumber
    };
  }
  static convertMonomerAttachmentPointsToSGroupAttachmentPoints(monomer, atomIdsMap) {
    return monomer.listOfAttachmentPoints.map((attachmentPointName, attachmentPointIndex) => {
      const attachmentPointNumber = attachmentPointCalculations.getAttachmentPointNumberFromLabel(attachmentPointName);
      const attachmentPoint = monomer.monomerItem.attachmentPoints?.[attachmentPointIndex];
      return new sGroupAttachmentPoint.SGroupAttachmentPoint(atomIdsMap ? atomIdsMap.get(attachmentPoint.attachmentAtom) : attachmentPoint.attachmentAtom, atomIdsMap ? atomIdsMap.get(attachmentPoint.leavingGroup?.atoms[0]) : attachmentPoint.leavingGroup?.atoms[0], undefined, attachmentPointNumber);
    });
  }
  static convertDrawingEntitiesToStruct(drawingEntitiesManager, struct, reStruct, preserveSource = false) {
    const monomerToAtomIdMap = new Map();
    drawingEntitiesManager.micromoleculesHiddenEntities.mergeInto(struct);
    if (!preserveSource) {
      drawingEntitiesManager.clearMicromoleculesHiddenEntities();
    }
    drawingEntitiesManager.monomers.forEach(monomer => {
      const monomerStruct = preserveSource ? _.cloneDeepWith(monomer.monomerItem.struct, entity => entity instanceof fragment.Fragment ? entity.clone(new Map(entity.stereoAtoms.map(id => [id, id]))) : undefined) : monomer.monomerItem.struct;
      const stereoFlag = drawingEntitiesManager.getStereoFlagForMonomer(monomer);
      if (stereoFlag) {
        monomerStruct.frags.forEach(fragment => {
          if (fragment?.enhancedStereoFlag) {
            fragment.stereoFlagPosition = new vec2.Vec2(stereoFlag.position);
          }
        });
      }
      if (monomer.monomerItem.props.isMicromoleculeFragment) {
        const atomIdMap = new Map();
        monomerStruct.mergeInto(struct, null, null, false, false, atomIdMap);
        monomerToAtomIdMap.set(monomer, atomIdMap);
      } else {
        const atomIdsMap = new Map();
        let convertedMonomer = monomer;
        if (preserveSource) {
          if (monomer instanceof AmbiguousMonomer.AmbiguousMonomer) {
            convertedMonomer = new AmbiguousMonomer.AmbiguousMonomer(monomer.variantMonomerItem, new vec2.Vec2(monomer.position));
          } else {
            const [Monomer] = monomerFactory.monomerFactory(monomer.monomerItem);
            convertedMonomer = new Monomer({
              ...monomer.monomerItem,
              struct: monomerStruct
            }, new vec2.Vec2(monomer.position));
          }
        }
        const monomerMicromolecule = this.convertMonomerToMonomerMicromolecule(convertedMonomer, struct);
        reStruct?.sgroups.set(monomerMicromolecule.id, new resgroup["default"](monomerMicromolecule));
        const monomerAtoms = monomer instanceof AmbiguousMonomer.AmbiguousMonomer ? monomer.monomers[0].monomerItem.struct.atoms : monomerStruct.atoms;
        const monomerBonds = monomer instanceof AmbiguousMonomer.AmbiguousMonomer ? monomer.monomers[0].monomerItem.struct.bonds : monomerStruct.bonds;
        monomerAtoms.forEach((oldAtom, oldAtomId) => {
          const {
            atom,
            atomId
          } = this.addMonomerAtomToStruct(oldAtom, monomer, monomerMicromolecule, struct);
          atomIdsMap.set(oldAtomId, atomId);
          monomerToAtomIdMap.set(monomer, atomIdsMap);
          reStruct?.atoms.set(atomId, new reatom["default"](atom));
        });
        monomerMicromolecule.addAttachmentPoints(MacromoleculesConverter.convertMonomerAttachmentPointsToSGroupAttachmentPoints(monomer, atomIdsMap) || [], false);
        struct.sGroupForest.insert(monomerMicromolecule);
        monomerBonds.forEach(bond => {
          const bondClone = bond.clone();
          bondClone.begin = atomIdsMap.get(bondClone.begin);
          bondClone.end = atomIdsMap.get(bondClone.end);
          const bondId = struct.bonds.add(bondClone);
          reStruct?.bonds.set(bondId, new rebond["default"](bondClone));
        });
        struct.functionalGroups.add(new functionalGroup.FunctionalGroup(monomerMicromolecule));
      }
    });
    let conversionErrorMessage = '';
    drawingEntitiesManager.polymerBonds.forEach(polymerBond => {
      assert.assert(polymerBond.secondMonomer);
      if (polymerBond instanceof HydrogenBond.HydrogenBond) {
        const beginAtom = monomerToAtomIdMap.get(polymerBond.firstMonomer)?.values().next().value;
        const endAtom = monomerToAtomIdMap.get(polymerBond.secondMonomer)?.values().next().value;
        if (!_.isNumber(beginAtom) || !_.isNumber(endAtom)) {
          conversionErrorMessage = 'There is no atom for provided attachment point. Bond between monomers was not created.';
          return;
        }
        const bond$1 = new bond.Bond({
          type: bond.Bond.PATTERN.TYPE.HYDROGEN,
          begin: beginAtom,
          end: endAtom
        });
        const bondId = struct.bonds.add(bond$1);
        reStruct?.bonds.set(bondId, new rebond["default"](bond$1));
        return;
      }
      const {
        globalAttachmentAtomId: beginAtom,
        attachmentPointNumber: beginSuperatomAttachmentPointNumber
      } = this.findAttachmentPointAtom(polymerBond, polymerBond.firstMonomer, monomerToAtomIdMap);
      const {
        globalAttachmentAtomId: endAtom,
        attachmentPointNumber: endSuperatomAttachmentPointNumber
      } = this.findAttachmentPointAtom(polymerBond, polymerBond.secondMonomer, monomerToAtomIdMap);
      if (!_.isNumber(beginAtom) || !_.isNumber(endAtom)) {
        conversionErrorMessage = 'There is no atom for provided attachment point. Bond between monomers was not created.';
        return;
      }
      const bond$1 = new bond.Bond({
        type: polymerBond instanceof HydrogenBond.HydrogenBond ? bond.Bond.PATTERN.TYPE.HYDROGEN : bond.Bond.PATTERN.TYPE.SINGLE,
        begin: beginAtom,
        end: endAtom,
        beginSuperatomAttachmentPointNumber,
        endSuperatomAttachmentPointNumber
      });
      const bondId = struct.bonds.add(bond$1);
      reStruct?.bonds.set(bondId, new rebond["default"](bond$1));
    });
    drawingEntitiesManager.monomerToAtomBonds.forEach(monomerToAtomBond => {
      const {
        globalAttachmentAtomId: beginAtom,
        attachmentPointNumber: beginSuperatomAttachmentPointNumber
      } = this.findAttachmentPointAtom(monomerToAtomBond, monomerToAtomBond.monomer, monomerToAtomIdMap);
      const endAtom = monomerToAtomIdMap?.get(monomerToAtomBond.atom.monomer)?.get(monomerToAtomBond.atom.atomIdInMicroMode);
      if (!_.isNumber(beginAtom) || !_.isNumber(endAtom)) {
        conversionErrorMessage = 'There is no atom for provided attachment point. Bond between monomers was not created.';
        return;
      }
      const bond$1 = new bond.Bond({
        type: bond.Bond.PATTERN.TYPE.SINGLE,
        begin: beginAtom,
        end: endAtom,
        beginSuperatomAttachmentPointNumber
      });
      const bondId = struct.bonds.add(bond$1);
      reStruct?.bonds.set(bondId, new rebond["default"](bond$1));
    });
    drawingEntitiesManager.rxnArrows.forEach(rxnArrow$1 => {
      const micromoleculeRxnArrow = new rxnArrow.RxnArrow({
        mode: rxnArrow$1.type,
        pos: [rxnArrow$1.startPosition, rxnArrow$1.endPosition],
        height: rxnArrow$1.height,
        initiallySelected: rxnArrow$1.initiallySelected,
        arrowId: rxnArrow$1.arrowId
      });
      const arrowId = struct.addRxnArrow(micromoleculeRxnArrow);
      reStruct?.rxnArrows.set(arrowId, new rerxnarrow["default"](micromoleculeRxnArrow));
    });
    drawingEntitiesManager.multitailArrows.forEach(multitailArrow$1 => {
      const micromoleculeMultitailArrow = multitailArrow.MultitailArrow.fromKetNode(multitailArrow$1.toKetNode());
      micromoleculeMultitailArrow.arrowId = multitailArrow$1.arrowId;
      const arrowId = struct.addMultitailArrow(micromoleculeMultitailArrow);
      reStruct?.multitailArrows.set(arrowId, new remultitailArrow.ReMultitailArrow(micromoleculeMultitailArrow));
    });
    drawingEntitiesManager.rxnPluses.forEach(rxnPlus$1 => {
      const micromoleculeRxnPlus = new rxnPlus.RxnPlus({
        pp: rxnPlus$1.position,
        initiallySelected: rxnPlus$1.initiallySelected
      });
      const rxnPlusId = struct.rxnPluses.add(micromoleculeRxnPlus);
      reStruct?.rxnPluses.set(rxnPlusId, new rerxnplus["default"](micromoleculeRxnPlus));
    });
    struct.findConnectedComponents();
    struct.setImplicitHydrogen();
    struct.setStereoLabelsToAtoms();
    struct.applyStereoBondsToExpandedMonomers();
    struct.markFragments();
    return {
      struct,
      reStruct,
      conversionErrorMessage,
      monomerToAtomIdMap
    };
  }
  static convertMonomerMicromoleculeToMonomer(monomerMicromolecule, drawingEntitiesManager, sgroupToMonomer) {
    const command = new Command.Command();
    const monomerAdditionCommand = monomerMicromolecule.monomer instanceof AmbiguousMonomer.AmbiguousMonomer ? drawingEntitiesManager.addAmbiguousMonomer(monomerMicromolecule.monomer.variantMonomerItem, monomerMicromolecule.monomer.position) : drawingEntitiesManager.addMonomer(monomerMicromolecule.monomer.monomerItem, monomerMicromolecule.pp);
    command.merge(monomerAdditionCommand);
    sgroupToMonomer.set(monomerMicromolecule, monomerAdditionCommand.operations[0].monomer);
    return command;
  }
  static convertFragmentToChem(fragmentNumber, fragmentStruct, drawingEntitiesManager) {
    const fragmentBbox = fragmentStruct.getCoordBoundingBox();
    return drawingEntitiesManager.addMonomer({
      struct: fragmentStruct,
      label: 'F' + fragmentNumber,
      colorScheme: undefined,
      favorite: false,
      props: {
        Name: 'F' + fragmentNumber,
        MonomerNaturalAnalogCode: '',
        MonomerName: 'F' + fragmentNumber,
        MonomerType: monomers.MONOMER_CONST.CHEM,
        isMicromoleculeFragment: true
      }
    }, new vec2.Vec2(fragmentBbox.max.x - (fragmentBbox.max.x - fragmentBbox.min.x) / 2, fragmentBbox.max.y - (fragmentBbox.max.y - fragmentBbox.min.y) / 2));
  }
  static getAttachmentPointLabel(atom) {
    let attachmentPointLabel = '';
    const atomRglabel = Number(atom.rglabel);
    assert.assert(Number.isInteger(atomRglabel));
    for (let rgi = 0; rgi < 32; rgi++) {
      if (atomRglabel & 1 << rgi) {
        attachmentPointLabel = 'R' + (rgi + 1).toString();
      }
    }
    return attachmentPointLabel;
  }
  static getFragmentsGroupedBySgroup(struct) {
    const groupedFragments = [];
    struct.frags.forEach((_fragment, fragmentId) => {
      const isAlreadyGrouped = groupedFragments.find(fragmentsGroup => fragmentsGroup.includes(fragmentId));
      if (isAlreadyGrouped) {
        return;
      }
      const fragmentSgroups = new Set();
      struct.atoms.forEach((atom, atomId) => {
        if (atom.fragment !== fragmentId) return;
        const sgroup = struct.getGroupFromAtomId(atomId);
        if (sgroup && !this.shouldSplitSgroupIntoSeparateFragments(sgroup, struct)) {
          fragmentSgroups.add(sgroup);
        }
      });
      const lastFragmentGroupIndex = groupedFragments.push([fragmentId]) - 1;
      fragmentSgroups.forEach(sgroup => {
        sgroup.atoms.forEach(aid => {
          const atomFragmentId = struct.atoms.get(aid)?.fragment;
          if (_.isNumber(atomFragmentId) && !groupedFragments[lastFragmentGroupIndex].includes(atomFragmentId)) {
            groupedFragments[lastFragmentGroupIndex].push(atomFragmentId);
          }
        });
      });
    });
    return groupedFragments;
  }
  static shouldSplitSgroupIntoSeparateFragments(sgroup, struct) {
    const attachmentPointFragmentIds = new Set();
    sgroup.getAttachmentPoints().forEach(attachmentPoint => {
      const fragmentId = struct.atoms.get(attachmentPoint.atomId)?.fragment;
      if (_.isNumber(fragmentId)) {
        attachmentPointFragmentIds.add(fragmentId);
      }
    });
    return attachmentPointFragmentIds.size > 1;
  }
  static clonePartialSgroupsWithAttachmentPoints(struct, fragmentStruct, atomIdMap) {
    struct.sgroups.forEach(sgroup$1 => {
      if (!this.shouldSplitSgroupIntoSeparateFragments(sgroup$1, struct) || sgroup$1.atoms.every(atomId => atomIdMap.has(atomId))) {
        return;
      }
      const mappedAtomIds = sgroup$1.atoms.map(atomId => atomIdMap.get(atomId)).filter(_.isNumber);
      if (mappedAtomIds.length === 0) {
        return;
      }
      const attachmentPoints = sgroup$1.getAttachmentPoints().map(attachmentPoint => {
        const atomId = atomIdMap.get(attachmentPoint.atomId);
        if (!_.isNumber(atomId)) {
          return undefined;
        }
        const leaveAtomId = _.isNumber(attachmentPoint.leaveAtomId) ? atomIdMap.get(attachmentPoint.leaveAtomId) : attachmentPoint.leaveAtomId;
        return new sGroupAttachmentPoint.SGroupAttachmentPoint(atomId, leaveAtomId, attachmentPoint.attachmentId, attachmentPoint.attachmentPointNumber);
      }).filter(attachmentPoint => attachmentPoint !== undefined);
      if (attachmentPoints.length === 0) {
        return;
      }
      const partialSgroup = new sgroup.SGroup(sgroup$1.type);
      Object.keys(sgroup$1.data).forEach(field => {
        partialSgroup.data[field] = sgroup$1.data[field];
      });
      partialSgroup.pp = sgroup$1.pp ? new vec2.Vec2(sgroup$1.pp) : null;
      const partialSgroupId = fragmentStruct.sgroups.add(partialSgroup);
      partialSgroup.id = partialSgroupId;
      mappedAtomIds.forEach(atomId => {
        fragmentStruct.atomAddToSGroup(partialSgroupId, atomId);
      });
      partialSgroup.addAttachmentPoints(attachmentPoints);
      fragmentStruct.sGroupForest.insert(partialSgroup);
    });
  }
  static findAtomByMicromoleculeAtomId(drawingEntitiesManager, atomId, monomer) {
    return [...drawingEntitiesManager.atoms.values()].find(atom => atom.atomIdInMicroMode === atomId && (!monomer || monomer === atom.monomer));
  }
  static convertStructToDrawingEntities(struct, drawingEntitiesManager) {
    const sgroupToMonomer = new Map();
    const fragmentIdToMonomer = new Map();
    const command = new Command.Command();
    struct.sgroups.forEach(sgroup => {
      if (sgroup instanceof monomerMicromolecule.MonomerMicromolecule) {
        command.merge(this.convertMonomerMicromoleculeToMonomer(sgroup, drawingEntitiesManager, sgroupToMonomer));
      }
    });
    const fragments = this.getFragmentsGroupedBySgroup(struct);
    let fragmentNumber = 1;
    const fragmentIdToAtomIdMap = new Map();
    const globalAtomIdToMonomerMap = new Map();
    fragments.forEach(_fragment => {
      const atomIdMap = new Map();
      const fragmentStruct = struct.getFragmentOnly(_fragment, atomIdMap);
      this.clonePartialSgroupsWithAttachmentPoints(struct, fragmentStruct, atomIdMap);
      const monomerAddCommand = this.convertFragmentToChem(fragmentNumber, fragmentStruct, drawingEntitiesManager);
      const monomer = monomerAddCommand.operations[0].monomer;
      const atomIdMapObject = Object.fromEntries(atomIdMap.entries());
      const localAtomIdToGlobalAtomId = _.invert(atomIdMapObject);
      const atomsMap = new Map();
      _fragment.forEach(fragmentId => {
        fragmentIdToMonomer.set(fragmentId, monomer);
        fragmentIdToAtomIdMap.set(fragmentId, atomIdMap);
      });
      command.merge(monomerAddCommand);
      fragmentStruct.sgroups.forEach((sgroup, sgroupId) => {
        command.merge(drawingEntitiesManager.addSGroup(sgroup, monomer, sgroupId));
      });
      if (monomer.monomerItem.props.isMicromoleculeFragment && !monomers$1.isMonomerSgroupWithAttachmentPoints(monomer)) {
        monomer.monomerItem.struct.atoms.forEach((atom, atomId) => {
          const atomAddCommand = drawingEntitiesManager.addAtom(atom.pp, monomer, atomId, atom.label, {
            charge: atom.charge,
            explicitValence: atom.explicitValence,
            isotope: atom.isotope,
            radical: atom.radical,
            alias: atom.alias,
            cip: atom.cip,
            stereoLabel: atom.stereoLabel,
            atomList: atom.atomList
          });
          command.merge(atomAddCommand);
          atomsMap.set(atomId, atomAddCommand.operations[0].atom);
          globalAtomIdToMonomerMap.set(Number(localAtomIdToGlobalAtomId[atomId]), monomer);
        });
        monomer.monomerItem.struct.bonds.forEach((bond, bondId) => {
          const firstAtom = atomsMap.get(bond.begin);
          const secondAtom = atomsMap.get(bond.end);
          if (!firstAtom || !secondAtom) {
            return;
          }
          command.merge(drawingEntitiesManager.addBond(firstAtom, secondAtom, bond.type, bond.stereo, bondId, bond.cip));
        });
        monomer.monomerItem.struct.frags.forEach(fragment$1 => {
          if (fragment$1?.enhancedStereoFlag) {
            const stereoFlagPosition = fragment$1.stereoFlagPosition || fragment.Fragment.getDefaultStereoFlagPosition(monomer.monomerItem.struct, 0);
            if (stereoFlagPosition) {
              command.merge(drawingEntitiesManager.addStereoFlag(stereoFlagPosition, fragment$1.enhancedStereoFlag, monomer));
            }
          }
        });
      }
      fragmentNumber++;
    });
    const superatomAttachmentPointToBond = new Map();
    struct.bonds.forEach(bond => {
      const beginAtom = struct.atoms.get(bond.begin);
      const endAtom = struct.atoms.get(bond.end);
      const beginAtomSgroup = struct.getGroupFromAtomId(bond.begin);
      beginAtomSgroup?.getAttachmentPoints();
      const endAtomSgroup = struct.getGroupFromAtomId(bond.end);
      const isConnectionBetweenMonomerAndMolecule = beginAtomSgroup instanceof monomerMicromolecule.MonomerMicromolecule && !(endAtomSgroup instanceof monomerMicromolecule.MonomerMicromolecule) && !endAtomSgroup?.isSuperatomWithoutLabel || endAtomSgroup instanceof monomerMicromolecule.MonomerMicromolecule && !(beginAtomSgroup instanceof monomerMicromolecule.MonomerMicromolecule) && !beginAtomSgroup?.isSuperatomWithoutLabel;
      if (!isConnectionBetweenMonomerAndMolecule) {
        return;
      }
      const moleculeAtomId = beginAtomSgroup instanceof monomerMicromolecule.MonomerMicromolecule ? bond.end : bond.begin;
      const moleculeAtom = beginAtomSgroup instanceof monomerMicromolecule.MonomerMicromolecule ? endAtom : beginAtom;
      const monomerSgroup = beginAtomSgroup instanceof monomerMicromolecule.MonomerMicromolecule ? beginAtomSgroup : endAtomSgroup;
      if (!moleculeAtom || !monomerSgroup) {
        return;
      }
      const atomsMap = fragmentIdToAtomIdMap.get(moleculeAtom.fragment);
      const atomIdInMicromolecules = atomsMap?.get(moleculeAtomId);
      const monomer = sgroupToMonomer.get(monomerSgroup);
      if (!_.isNumber(atomIdInMicromolecules) || !monomer) {
        return;
      }
      const atomToConnect = MacromoleculesConverter.findAtomByMicromoleculeAtomId(drawingEntitiesManager, atomIdInMicromolecules, globalAtomIdToMonomerMap.get(moleculeAtomId));
      const attachmentPointNumber = bond.beginSuperatomAttachmentPointNumber ?? bond.endSuperatomAttachmentPointNumber;
      if (!atomToConnect || !_.isNumber(attachmentPointNumber)) {
        return;
      }
      command.merge(drawingEntitiesManager.addMonomerToAtomBond(monomer, atomToConnect, attachmentPointCalculations.getAttachmentPointLabel(attachmentPointNumber)));
    });
    struct.bonds.forEach(bond$1 => {
      const beginAtom = struct.atoms.get(bond$1.begin);
      const endAtom = struct.atoms.get(bond$1.end);
      if (!beginAtom || !endAtom) {
        return;
      }
      const beginAtomSgroup = struct.getGroupFromAtomId(bond$1.begin);
      const beginAtomSgroupAttachmentPoints = beginAtomSgroup?.getAttachmentPoints();
      const endAtomSgroup = struct.getGroupFromAtomId(bond$1.end);
      const endAtomSgroupAttachmentPoints = endAtomSgroup?.getAttachmentPoints();
      const beginAtomAttachmentPointNumber = _.isNumber(bond$1.beginSuperatomAttachmentPointNumber) ? bond$1.beginSuperatomAttachmentPointNumber : beginAtomSgroupAttachmentPoints?.findIndex(sgroupAttachmentPoint => sgroupAttachmentPoint.atomId === bond$1.begin && !superatomAttachmentPointToBond.has(sgroupAttachmentPoint));
      const beginAtomAttachmentPoint = _.isNumber(beginAtomAttachmentPointNumber) && beginAtomSgroupAttachmentPoints?.find(attachmentPoint => attachmentPoint.attachmentPointNumber === beginAtomAttachmentPointNumber);
      const endAtomAttachmentPointNumber = _.isNumber(bond$1.endSuperatomAttachmentPointNumber) ? bond$1.endSuperatomAttachmentPointNumber : endAtomSgroupAttachmentPoints?.findIndex(sgroupAttachmentPoint => sgroupAttachmentPoint.atomId === bond$1.end && !superatomAttachmentPointToBond.has(sgroupAttachmentPoint));
      const endAtomAttachmentPoint = _.isNumber(endAtomAttachmentPointNumber) && endAtomSgroupAttachmentPoints?.find(attachmentPoint => attachmentPoint.attachmentPointNumber === endAtomAttachmentPointNumber);
      if (beginAtomAttachmentPoint) {
        superatomAttachmentPointToBond.set(beginAtomAttachmentPoint, bond$1);
      }
      if (endAtomAttachmentPoint) {
        superatomAttachmentPointToBond.set(endAtomAttachmentPoint, bond$1);
      }
      if (endAtomSgroup !== beginAtomSgroup && _.isNumber(beginAtomAttachmentPointNumber) && _.isNumber(endAtomAttachmentPointNumber) && beginAtomSgroup && endAtomSgroup && (beginAtomSgroup instanceof monomerMicromolecule.MonomerMicromolecule || beginAtomSgroup.isSuperatomWithoutLabel) && (endAtomSgroup instanceof monomerMicromolecule.MonomerMicromolecule || endAtomSgroup.isSuperatomWithoutLabel)) {
        const firstMonomer = beginAtomSgroup instanceof monomerMicromolecule.MonomerMicromolecule ? sgroupToMonomer.get(beginAtomSgroup) : fragmentIdToMonomer.get(beginAtom.fragment);
        const secondMonomer = endAtomSgroup instanceof monomerMicromolecule.MonomerMicromolecule ? sgroupToMonomer.get(endAtomSgroup) : fragmentIdToMonomer.get(endAtom.fragment);
        assert.assert(firstMonomer);
        assert.assert(secondMonomer);
        command.merge(drawingEntitiesManager.createPolymerBond(firstMonomer, secondMonomer, attachmentPointCalculations.getAttachmentPointLabel(beginAtomAttachmentPointNumber), attachmentPointCalculations.getAttachmentPointLabel(endAtomAttachmentPointNumber), bond$1.type === bond.Bond.PATTERN.TYPE.HYDROGEN ? types.MACROMOLECULES_BOND_TYPES.HYDROGEN : types.MACROMOLECULES_BOND_TYPES.SINGLE));
      }
    });
    struct.rxnArrows.forEach(rxnArrow => {
      const arrowAddCommand = drawingEntitiesManager.addRxnArrow(rxnArrow.mode, rxnArrow.pos, rxnArrow.height, rxnArrow.initiallySelected, rxnArrow.arrowId);
      command.merge(arrowAddCommand);
    });
    struct.multitailArrows.forEach(multitailArrow => {
      const arrowAddCommand = drawingEntitiesManager.addMultitailArrow(multitailArrow.toKetNode(), multitailArrow.arrowId);
      command.merge(arrowAddCommand);
    });
    struct.rxnPluses.forEach(rxnPlus => {
      const rxnPlusAddCommand = drawingEntitiesManager.addRxnPlus(rxnPlus.pp, rxnPlus.initiallySelected);
      command.merge(rxnPlusAddCommand);
    });
    drawingEntitiesManager.setMicromoleculesHiddenEntities(struct);
    drawingEntitiesManager.detectBondsOverlappedByMonomers();
    return {
      drawingEntitiesManager,
      modelChanges: command,
      fragmentIdToMonomer,
      fragmentIdToAtomIdMap
    };
  }
}

exports.MacromoleculesConverter = MacromoleculesConverter;
//# sourceMappingURL=MacromoleculesConverter.js.map
