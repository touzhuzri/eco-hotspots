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
import { AmbiguousMonomer } from '../../domain/entities/AmbiguousMonomer.modern.js';
import { Bond } from '../../domain/entities/bond.modern.js';
import { FunctionalGroup } from '../../domain/entities/functionalGroup.modern.js';
import { Pile } from '../../domain/entities/pile.modern.js';
import { RxnArrow } from '../../domain/entities/rxnArrow.modern.js';
import { MultitailArrow } from '../../domain/entities/multitailArrow.modern.js';
import { RxnPlus } from '../../domain/entities/rxnPlus.modern.js';
import { SGroup } from '../../domain/entities/sgroup.modern.js';
import { Fragment } from '../../domain/entities/fragment.modern.js';
import { SGroupAttachmentPoint } from '../../domain/entities/sGroupAttachmentPoint.modern.js';
import { Vec2 } from '../../domain/entities/vec2.modern.js';
import '../../domain/constants/generics.modern.js';
import { getAttachmentPointNumberFromLabel, getAttachmentPointLabel } from '../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../utilities/runAsyncAction.modern.js';
import '../../utilities/KetcherLogger.modern.js';
import '../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../utilities/clipboardUtils.modern.js';
import { isMonomerSgroupWithAttachmentPoints } from '../../utilities/monomers.modern.js';
import { assert } from '../../utilities/assert.modern.js';
import '../../domain/constants/elements.modern.js';
import '../../domain/constants/element.types.modern.js';
import '../../domain/constants/chains.modern.js';
import { MONOMER_CONST } from '../../domain/constants/monomers.modern.js';
import ReAtom from '../render/restruct/reatom.modern.js';
import ReBond from '../render/restruct/rebond.modern.js';
import '../render/restruct/generalEnumTypes.modern.js';
import '../render/restruct/rergroup.modern.js';
import ReRxnArrow from '../render/restruct/rerxnarrow.modern.js';
import ReRxnPlus from '../render/restruct/rerxnplus.modern.js';
import ReSGroup from '../render/restruct/resgroup.modern.js';
import '../../domain/entities/simpleObject.modern.js';
import { isNumber, cloneDeepWith, invert } from 'lodash';
import '../render/restruct/showHydrogenLabels.modern.js';
import '../render/renderers/constants.modern.js';
import '../render/raphael-ext.modern.js';
import 'svgpath';
import '../../domain/entities/atom.modern.js';
import '../render/render.constants.modern.js';
import { MonomerMicromolecule } from '../../domain/entities/monomerMicromolecule.modern.js';
import 'lodash/fp';
import { ReMultitailArrow } from '../render/restruct/remultitailArrow.modern.js';
import { Command } from '../../domain/entities/Command.modern.js';
import { HydrogenBond } from '../../domain/entities/HydrogenBond.modern.js';
import { MACROMOLECULES_BOND_TYPES } from './tools/types.modern.js';
import { monomerFactory } from '../render/renderers/monomerFactory.modern.js';

class MacromoleculesConverter {
  static convertMonomerToMonomerMicromolecule(monomer, struct) {
    const monomerMicromolecule = new MonomerMicromolecule(SGroup.TYPES.SUP, monomer);
    const sgroupId = struct.sgroups.add(monomerMicromolecule);
    monomerMicromolecule.data.name = monomer.monomerItem.label;
    monomerMicromolecule.data.expanded = Boolean(monomer.monomerItem.expanded);
    monomerMicromolecule.id = sgroupId;
    monomerMicromolecule.pp = monomer.position;
    return monomerMicromolecule;
  }
  static addMonomerAtomToStruct(atom, monomer, monomerMicromolecule, struct) {
    const atomClone = atom.clone();
    atomClone.pp = monomer.position.add(atom.pp);
    atomClone.sgs = new Pile([monomerMicromolecule.id]);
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
    const attachmentPointAtomId = monomer instanceof AmbiguousMonomer ? 0 : attachmentPoint?.attachmentAtom;
    return {
      globalAttachmentAtomId: isNumber(attachmentPointAtomId) && atomIdMap?.get(attachmentPointAtomId),
      attachmentAtomId: isNumber(attachmentPointAtomId) && attachmentPointAtomId,
      attachmentPointNumber
    };
  }
  static convertMonomerAttachmentPointsToSGroupAttachmentPoints(monomer, atomIdsMap) {
    return monomer.listOfAttachmentPoints.map((attachmentPointName, attachmentPointIndex) => {
      const attachmentPointNumber = getAttachmentPointNumberFromLabel(attachmentPointName);
      const attachmentPoint = monomer.monomerItem.attachmentPoints?.[attachmentPointIndex];
      return new SGroupAttachmentPoint(atomIdsMap ? atomIdsMap.get(attachmentPoint.attachmentAtom) : attachmentPoint.attachmentAtom, atomIdsMap ? atomIdsMap.get(attachmentPoint.leavingGroup?.atoms[0]) : attachmentPoint.leavingGroup?.atoms[0], undefined, attachmentPointNumber);
    });
  }
  static convertDrawingEntitiesToStruct(drawingEntitiesManager, struct, reStruct, preserveSource = false) {
    const monomerToAtomIdMap = new Map();
    drawingEntitiesManager.micromoleculesHiddenEntities.mergeInto(struct);
    if (!preserveSource) {
      drawingEntitiesManager.clearMicromoleculesHiddenEntities();
    }
    drawingEntitiesManager.monomers.forEach(monomer => {
      const monomerStruct = preserveSource ? cloneDeepWith(monomer.monomerItem.struct, entity => entity instanceof Fragment ? entity.clone(new Map(entity.stereoAtoms.map(id => [id, id]))) : undefined) : monomer.monomerItem.struct;
      const stereoFlag = drawingEntitiesManager.getStereoFlagForMonomer(monomer);
      if (stereoFlag) {
        monomerStruct.frags.forEach(fragment => {
          if (fragment?.enhancedStereoFlag) {
            fragment.stereoFlagPosition = new Vec2(stereoFlag.position);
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
          if (monomer instanceof AmbiguousMonomer) {
            convertedMonomer = new AmbiguousMonomer(monomer.variantMonomerItem, new Vec2(monomer.position));
          } else {
            const [Monomer] = monomerFactory(monomer.monomerItem);
            convertedMonomer = new Monomer({
              ...monomer.monomerItem,
              struct: monomerStruct
            }, new Vec2(monomer.position));
          }
        }
        const monomerMicromolecule = this.convertMonomerToMonomerMicromolecule(convertedMonomer, struct);
        reStruct?.sgroups.set(monomerMicromolecule.id, new ReSGroup(monomerMicromolecule));
        const monomerAtoms = monomer instanceof AmbiguousMonomer ? monomer.monomers[0].monomerItem.struct.atoms : monomerStruct.atoms;
        const monomerBonds = monomer instanceof AmbiguousMonomer ? monomer.monomers[0].monomerItem.struct.bonds : monomerStruct.bonds;
        monomerAtoms.forEach((oldAtom, oldAtomId) => {
          const {
            atom,
            atomId
          } = this.addMonomerAtomToStruct(oldAtom, monomer, monomerMicromolecule, struct);
          atomIdsMap.set(oldAtomId, atomId);
          monomerToAtomIdMap.set(monomer, atomIdsMap);
          reStruct?.atoms.set(atomId, new ReAtom(atom));
        });
        monomerMicromolecule.addAttachmentPoints(MacromoleculesConverter.convertMonomerAttachmentPointsToSGroupAttachmentPoints(monomer, atomIdsMap) || [], false);
        struct.sGroupForest.insert(monomerMicromolecule);
        monomerBonds.forEach(bond => {
          const bondClone = bond.clone();
          bondClone.begin = atomIdsMap.get(bondClone.begin);
          bondClone.end = atomIdsMap.get(bondClone.end);
          const bondId = struct.bonds.add(bondClone);
          reStruct?.bonds.set(bondId, new ReBond(bondClone));
        });
        struct.functionalGroups.add(new FunctionalGroup(monomerMicromolecule));
      }
    });
    let conversionErrorMessage = '';
    drawingEntitiesManager.polymerBonds.forEach(polymerBond => {
      assert(polymerBond.secondMonomer);
      if (polymerBond instanceof HydrogenBond) {
        const beginAtom = monomerToAtomIdMap.get(polymerBond.firstMonomer)?.values().next().value;
        const endAtom = monomerToAtomIdMap.get(polymerBond.secondMonomer)?.values().next().value;
        if (!isNumber(beginAtom) || !isNumber(endAtom)) {
          conversionErrorMessage = 'There is no atom for provided attachment point. Bond between monomers was not created.';
          return;
        }
        const bond = new Bond({
          type: Bond.PATTERN.TYPE.HYDROGEN,
          begin: beginAtom,
          end: endAtom
        });
        const bondId = struct.bonds.add(bond);
        reStruct?.bonds.set(bondId, new ReBond(bond));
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
      if (!isNumber(beginAtom) || !isNumber(endAtom)) {
        conversionErrorMessage = 'There is no atom for provided attachment point. Bond between monomers was not created.';
        return;
      }
      const bond = new Bond({
        type: polymerBond instanceof HydrogenBond ? Bond.PATTERN.TYPE.HYDROGEN : Bond.PATTERN.TYPE.SINGLE,
        begin: beginAtom,
        end: endAtom,
        beginSuperatomAttachmentPointNumber,
        endSuperatomAttachmentPointNumber
      });
      const bondId = struct.bonds.add(bond);
      reStruct?.bonds.set(bondId, new ReBond(bond));
    });
    drawingEntitiesManager.monomerToAtomBonds.forEach(monomerToAtomBond => {
      const {
        globalAttachmentAtomId: beginAtom,
        attachmentPointNumber: beginSuperatomAttachmentPointNumber
      } = this.findAttachmentPointAtom(monomerToAtomBond, monomerToAtomBond.monomer, monomerToAtomIdMap);
      const endAtom = monomerToAtomIdMap?.get(monomerToAtomBond.atom.monomer)?.get(monomerToAtomBond.atom.atomIdInMicroMode);
      if (!isNumber(beginAtom) || !isNumber(endAtom)) {
        conversionErrorMessage = 'There is no atom for provided attachment point. Bond between monomers was not created.';
        return;
      }
      const bond = new Bond({
        type: Bond.PATTERN.TYPE.SINGLE,
        begin: beginAtom,
        end: endAtom,
        beginSuperatomAttachmentPointNumber
      });
      const bondId = struct.bonds.add(bond);
      reStruct?.bonds.set(bondId, new ReBond(bond));
    });
    drawingEntitiesManager.rxnArrows.forEach(rxnArrow => {
      const micromoleculeRxnArrow = new RxnArrow({
        mode: rxnArrow.type,
        pos: [rxnArrow.startPosition, rxnArrow.endPosition],
        height: rxnArrow.height,
        initiallySelected: rxnArrow.initiallySelected,
        arrowId: rxnArrow.arrowId
      });
      const arrowId = struct.addRxnArrow(micromoleculeRxnArrow);
      reStruct?.rxnArrows.set(arrowId, new ReRxnArrow(micromoleculeRxnArrow));
    });
    drawingEntitiesManager.multitailArrows.forEach(multitailArrow => {
      const micromoleculeMultitailArrow = MultitailArrow.fromKetNode(multitailArrow.toKetNode());
      micromoleculeMultitailArrow.arrowId = multitailArrow.arrowId;
      const arrowId = struct.addMultitailArrow(micromoleculeMultitailArrow);
      reStruct?.multitailArrows.set(arrowId, new ReMultitailArrow(micromoleculeMultitailArrow));
    });
    drawingEntitiesManager.rxnPluses.forEach(rxnPlus => {
      const micromoleculeRxnPlus = new RxnPlus({
        pp: rxnPlus.position,
        initiallySelected: rxnPlus.initiallySelected
      });
      const rxnPlusId = struct.rxnPluses.add(micromoleculeRxnPlus);
      reStruct?.rxnPluses.set(rxnPlusId, new ReRxnPlus(micromoleculeRxnPlus));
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
    const command = new Command();
    const monomerAdditionCommand = monomerMicromolecule.monomer instanceof AmbiguousMonomer ? drawingEntitiesManager.addAmbiguousMonomer(monomerMicromolecule.monomer.variantMonomerItem, monomerMicromolecule.monomer.position) : drawingEntitiesManager.addMonomer(monomerMicromolecule.monomer.monomerItem, monomerMicromolecule.pp);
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
        MonomerType: MONOMER_CONST.CHEM,
        isMicromoleculeFragment: true
      }
    }, new Vec2(fragmentBbox.max.x - (fragmentBbox.max.x - fragmentBbox.min.x) / 2, fragmentBbox.max.y - (fragmentBbox.max.y - fragmentBbox.min.y) / 2));
  }
  static getAttachmentPointLabel(atom) {
    let attachmentPointLabel = '';
    const atomRglabel = Number(atom.rglabel);
    assert(Number.isInteger(atomRglabel));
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
          if (isNumber(atomFragmentId) && !groupedFragments[lastFragmentGroupIndex].includes(atomFragmentId)) {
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
      if (isNumber(fragmentId)) {
        attachmentPointFragmentIds.add(fragmentId);
      }
    });
    return attachmentPointFragmentIds.size > 1;
  }
  static clonePartialSgroupsWithAttachmentPoints(struct, fragmentStruct, atomIdMap) {
    struct.sgroups.forEach(sgroup => {
      if (!this.shouldSplitSgroupIntoSeparateFragments(sgroup, struct) || sgroup.atoms.every(atomId => atomIdMap.has(atomId))) {
        return;
      }
      const mappedAtomIds = sgroup.atoms.map(atomId => atomIdMap.get(atomId)).filter(isNumber);
      if (mappedAtomIds.length === 0) {
        return;
      }
      const attachmentPoints = sgroup.getAttachmentPoints().map(attachmentPoint => {
        const atomId = atomIdMap.get(attachmentPoint.atomId);
        if (!isNumber(atomId)) {
          return undefined;
        }
        const leaveAtomId = isNumber(attachmentPoint.leaveAtomId) ? atomIdMap.get(attachmentPoint.leaveAtomId) : attachmentPoint.leaveAtomId;
        return new SGroupAttachmentPoint(atomId, leaveAtomId, attachmentPoint.attachmentId, attachmentPoint.attachmentPointNumber);
      }).filter(attachmentPoint => attachmentPoint !== undefined);
      if (attachmentPoints.length === 0) {
        return;
      }
      const partialSgroup = new SGroup(sgroup.type);
      Object.keys(sgroup.data).forEach(field => {
        partialSgroup.data[field] = sgroup.data[field];
      });
      partialSgroup.pp = sgroup.pp ? new Vec2(sgroup.pp) : null;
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
    const command = new Command();
    struct.sgroups.forEach(sgroup => {
      if (sgroup instanceof MonomerMicromolecule) {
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
      const localAtomIdToGlobalAtomId = invert(atomIdMapObject);
      const atomsMap = new Map();
      _fragment.forEach(fragmentId => {
        fragmentIdToMonomer.set(fragmentId, monomer);
        fragmentIdToAtomIdMap.set(fragmentId, atomIdMap);
      });
      command.merge(monomerAddCommand);
      fragmentStruct.sgroups.forEach((sgroup, sgroupId) => {
        command.merge(drawingEntitiesManager.addSGroup(sgroup, monomer, sgroupId));
      });
      if (monomer.monomerItem.props.isMicromoleculeFragment && !isMonomerSgroupWithAttachmentPoints(monomer)) {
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
        monomer.monomerItem.struct.frags.forEach(fragment => {
          if (fragment?.enhancedStereoFlag) {
            const stereoFlagPosition = fragment.stereoFlagPosition || Fragment.getDefaultStereoFlagPosition(monomer.monomerItem.struct, 0);
            if (stereoFlagPosition) {
              command.merge(drawingEntitiesManager.addStereoFlag(stereoFlagPosition, fragment.enhancedStereoFlag, monomer));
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
      const isConnectionBetweenMonomerAndMolecule = beginAtomSgroup instanceof MonomerMicromolecule && !(endAtomSgroup instanceof MonomerMicromolecule) && !endAtomSgroup?.isSuperatomWithoutLabel || endAtomSgroup instanceof MonomerMicromolecule && !(beginAtomSgroup instanceof MonomerMicromolecule) && !beginAtomSgroup?.isSuperatomWithoutLabel;
      if (!isConnectionBetweenMonomerAndMolecule) {
        return;
      }
      const moleculeAtomId = beginAtomSgroup instanceof MonomerMicromolecule ? bond.end : bond.begin;
      const moleculeAtom = beginAtomSgroup instanceof MonomerMicromolecule ? endAtom : beginAtom;
      const monomerSgroup = beginAtomSgroup instanceof MonomerMicromolecule ? beginAtomSgroup : endAtomSgroup;
      if (!moleculeAtom || !monomerSgroup) {
        return;
      }
      const atomsMap = fragmentIdToAtomIdMap.get(moleculeAtom.fragment);
      const atomIdInMicromolecules = atomsMap?.get(moleculeAtomId);
      const monomer = sgroupToMonomer.get(monomerSgroup);
      if (!isNumber(atomIdInMicromolecules) || !monomer) {
        return;
      }
      const atomToConnect = MacromoleculesConverter.findAtomByMicromoleculeAtomId(drawingEntitiesManager, atomIdInMicromolecules, globalAtomIdToMonomerMap.get(moleculeAtomId));
      const attachmentPointNumber = bond.beginSuperatomAttachmentPointNumber ?? bond.endSuperatomAttachmentPointNumber;
      if (!atomToConnect || !isNumber(attachmentPointNumber)) {
        return;
      }
      command.merge(drawingEntitiesManager.addMonomerToAtomBond(monomer, atomToConnect, getAttachmentPointLabel(attachmentPointNumber)));
    });
    struct.bonds.forEach(bond => {
      const beginAtom = struct.atoms.get(bond.begin);
      const endAtom = struct.atoms.get(bond.end);
      if (!beginAtom || !endAtom) {
        return;
      }
      const beginAtomSgroup = struct.getGroupFromAtomId(bond.begin);
      const beginAtomSgroupAttachmentPoints = beginAtomSgroup?.getAttachmentPoints();
      const endAtomSgroup = struct.getGroupFromAtomId(bond.end);
      const endAtomSgroupAttachmentPoints = endAtomSgroup?.getAttachmentPoints();
      const beginAtomAttachmentPointNumber = isNumber(bond.beginSuperatomAttachmentPointNumber) ? bond.beginSuperatomAttachmentPointNumber : beginAtomSgroupAttachmentPoints?.findIndex(sgroupAttachmentPoint => sgroupAttachmentPoint.atomId === bond.begin && !superatomAttachmentPointToBond.has(sgroupAttachmentPoint));
      const beginAtomAttachmentPoint = isNumber(beginAtomAttachmentPointNumber) && beginAtomSgroupAttachmentPoints?.find(attachmentPoint => attachmentPoint.attachmentPointNumber === beginAtomAttachmentPointNumber);
      const endAtomAttachmentPointNumber = isNumber(bond.endSuperatomAttachmentPointNumber) ? bond.endSuperatomAttachmentPointNumber : endAtomSgroupAttachmentPoints?.findIndex(sgroupAttachmentPoint => sgroupAttachmentPoint.atomId === bond.end && !superatomAttachmentPointToBond.has(sgroupAttachmentPoint));
      const endAtomAttachmentPoint = isNumber(endAtomAttachmentPointNumber) && endAtomSgroupAttachmentPoints?.find(attachmentPoint => attachmentPoint.attachmentPointNumber === endAtomAttachmentPointNumber);
      if (beginAtomAttachmentPoint) {
        superatomAttachmentPointToBond.set(beginAtomAttachmentPoint, bond);
      }
      if (endAtomAttachmentPoint) {
        superatomAttachmentPointToBond.set(endAtomAttachmentPoint, bond);
      }
      if (endAtomSgroup !== beginAtomSgroup && isNumber(beginAtomAttachmentPointNumber) && isNumber(endAtomAttachmentPointNumber) && beginAtomSgroup && endAtomSgroup && (beginAtomSgroup instanceof MonomerMicromolecule || beginAtomSgroup.isSuperatomWithoutLabel) && (endAtomSgroup instanceof MonomerMicromolecule || endAtomSgroup.isSuperatomWithoutLabel)) {
        const firstMonomer = beginAtomSgroup instanceof MonomerMicromolecule ? sgroupToMonomer.get(beginAtomSgroup) : fragmentIdToMonomer.get(beginAtom.fragment);
        const secondMonomer = endAtomSgroup instanceof MonomerMicromolecule ? sgroupToMonomer.get(endAtomSgroup) : fragmentIdToMonomer.get(endAtom.fragment);
        assert(firstMonomer);
        assert(secondMonomer);
        command.merge(drawingEntitiesManager.createPolymerBond(firstMonomer, secondMonomer, getAttachmentPointLabel(beginAtomAttachmentPointNumber), getAttachmentPointLabel(endAtomAttachmentPointNumber), bond.type === Bond.PATTERN.TYPE.HYDROGEN ? MACROMOLECULES_BOND_TYPES.HYDROGEN : MACROMOLECULES_BOND_TYPES.SINGLE));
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

export { MacromoleculesConverter };
//# sourceMappingURL=MacromoleculesConverter.modern.js.map
