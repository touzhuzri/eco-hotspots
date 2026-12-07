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

var fragment = require('../../entities/fragment.js');
var sgroup = require('../../entities/sgroup.js');
var monomerMicromolecule = require('../../entities/monomerMicromolecule.js');
var elements = require('../../constants/elements.js');
require('../../constants/element.types.js');
require('../../constants/generics.js');
require('../../constants/chains.js');
require('../../constants/monomers.js');
var common = require('./common.js');
var utils = require('./utils.js');
require('../../../utilities/runAsyncAction.js');
var KetcherLogger = require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
var assert = require('../../../utilities/assert.js');
var geometry = require('../../entities/geometry.js');

const END_V2000 = '2D 1   1.00000     0.00000     0';
const NO_PARENT_SGROUP_ID = -1;
function isErrorWithNumericId(error) {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const {
    id
  } = error;
  return typeof id === 'number';
}
function isErrorWithMessage(error) {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const {
    message
  } = error;
  return typeof message === 'string';
}
class Molfile {
  molecule;
  molfile;
  reaction;
  mapping;
  bondMapping;
  constructor() {
    this.molecule = null;
    this.molfile = null;
    this.reaction = false;
    this.mapping = {};
    this.bondMapping = {};
  }
  parseCTFile(props) {
    const {
      molfileLines,
      shouldReactionRelayout,
      ignoreChiralFlag
    } = props;
    let ret;
    if (molfileLines[0].search(String.raw`\$RXN`) === 0) {
      ret = common["default"].parseRxn(molfileLines, shouldReactionRelayout, ignoreChiralFlag);
    } else {
      ret = common["default"].parseMol(molfileLines, ignoreChiralFlag);
    }
    ret.initHalfBonds();
    ret.initNeighbors();
    ret.bindSGroupsToFunctionalGroups();
    ret.markFragments();
    return ret;
  }
  prepareSGroups(skipErrors, preserveIndigoDesc) {
    const mol = this.molecule;
    if (!mol) return;
    const toRemove = [];
    let errors = 0;
    mol.sGroupForest.getSGroupsBFS().reverse().forEach(id => {
      const sgroup = mol.sgroups.get(id);
      if (!sgroup) return;
      let errorIgnore = false;
      try {
        common["default"].prepareForSaving[sgroup.type](sgroup, mol);
      } catch (error) {
        KetcherLogger.KetcherLogger.error('molfile.ts::Molfile::prepareSGroups', error);
        if (!skipErrors || !isErrorWithNumericId(error)) {
          throw new Error(`Error: ${isErrorWithMessage(error) ? error.message : String(error)}`, {
            cause: error
          });
        }
        errorIgnore = true;
      }
      if (errorIgnore || !preserveIndigoDesc && /^INDIGO_.+_DESC$/i.test(sgroup.data.fieldName)) {
        errors += +errorIgnore;
        toRemove.push(sgroup.id);
      }
    });
    if (errors) {
      throw new Error('Warning: ' + errors + ' invalid S-groups were detected. They will be omitted.');
    }
    for (const sgroupId of toRemove) {
      mol?.sGroupDelete(sgroupId);
    }
  }
  getCTab(molecule, rgroups) {
    this.molecule = molecule.clone();
    this.centerMonomerMicromoleculeAtoms();
    this.prepareSGroups(false, false);
    this.molfile = '';
    this.writeCTab2000(rgroups);
    return this.molfile;
  }
  saveMolecule(molecule, skipSGroupErrors, norgroups, preserveIndigoDesc) {
    this.reaction = molecule.hasRxnArrow();
    this.molfile = '' + molecule.name;
    if (this.reaction) {
      if (molecule.rgroups.size > 0) {
        throw new Error('Reactions with r-groups are not supported at the moment');
      }
      const components = molecule.getComponents();
      const reactants = components.reactants;
      const products = components.products;
      const all = reactants.concat(products);
      this.molfile = '$RXN\n' + molecule.name + '\n\n\n' + utils["default"].paddedNum(reactants.length, 3) + utils["default"].paddedNum(products.length, 3) + utils["default"].paddedNum(0, 3) + '\n';
      for (const component of all) {
        const saver = new Molfile();
        const submol = molecule.clone(component, null, true);
        const molfile = saver.saveMolecule(submol, false, true);
        this.molfile += '$MOL\n' + molfile;
      }
      return this.molfile;
    }
    if (molecule.rgroups.size > 0) {
      if (norgroups) {
        molecule = molecule.getScaffold();
      } else {
        const scaffold = new Molfile().getCTab(molecule.getScaffold(), molecule.rgroups);
        this.molfile = '$MDL  REV  1\n$MOL\n$HDR\n' + molecule.name + '\n\n\n$END HDR\n';
        this.molfile += '$CTAB\n' + scaffold + '$END CTAB\n';
        molecule.rgroups.forEach((rg, rgid) => {
          this.molfile += '$RGP\n';
          this.writePaddedNumber(rgid, 3);
          this.molfile += '\n';
          rg.frags.forEach(fid => {
            const group = new Molfile().getCTab(molecule.getFragment(fid));
            this.molfile += '$CTAB\n' + group + '$END CTAB\n';
          });
          this.molfile += '$END RGP\n';
        });
        this.molfile += '$END MOL\n';
        return this.molfile;
      }
    }
    this.molecule = molecule.clone();
    this.centerMonomerMicromoleculeAtoms();
    this.prepareSGroups(skipSGroupErrors, preserveIndigoDesc);
    this.writeHeader();
    this.writeCTab2000();
    return this.molfile;
  }
  writeHeader() {
    const date = new Date();
    this.writeCR();
    this.writeWhiteSpace(2);
    this.write('Ketcher');
    this.writeWhiteSpace();
    this.writeCR((date.getMonth() + 1 + '').padStart(2) + (date.getDate() + '').padStart(2) + (date.getFullYear() % 100 + '').padStart(2) + (date.getHours() + '').padStart(2) + (date.getMinutes() + '').padStart(2) + END_V2000);
    this.writeCR();
  }
  write(str) {
    this.molfile += str;
  }
  writeCR(str) {
    if (arguments.length === 0) {
      str = '';
    }
    this.molfile += str + '\n';
  }
  writeWhiteSpace(length = 0) {
    if (arguments.length === 0) {
      length = 1;
    }
    this.write(' '.repeat(Math.max(length, 0)));
  }
  writePadded(str, width) {
    this.write(str);
    this.writeWhiteSpace(width - str.length);
  }
  writePaddedNumber(number, width) {
    const str = (number - 0).toString();
    this.writeWhiteSpace(width - str.length);
    this.write(str);
  }
  writePaddedFloat(number, width, precision) {
    this.write(utils["default"].paddedNum(number, width, precision));
  }
  writeCTab2000Header() {
    const molecule = this.molecule;
    assert.assert(molecule !== null, 'molecule is not defined');
    this.writePaddedNumber(molecule.atoms.size, 3);
    this.writePaddedNumber(molecule.bonds.size, 3);
    this.writePaddedNumber(0, 3);
    this.writePaddedNumber(0, 3);
    const isAbsFlag = Array.from(molecule.frags.values()).some(fr => fr ? fr.enhancedStereoFlag === fragment.StereoFlag.Abs : false);
    this.writePaddedNumber(isAbsFlag ? 1 : 0, 3);
    this.writePaddedNumber(0, 3);
    this.writePaddedNumber(0, 3);
    this.writePaddedNumber(0, 3);
    this.writePaddedNumber(0, 3);
    this.writePaddedNumber(0, 3);
    this.writePaddedNumber(999, 3);
    this.writeCR(' V2000');
  }
  writeCTab2000(rgroups) {
    const molecule = this.molecule;
    if (!molecule) return;
    this.writeCTab2000Header();
    this.mapping = {};
    let i = 1;
    const atomsIds = [];
    const atomsProps = [];
    molecule.atoms.forEach((atom, id) => {
      let label = atom.label;
      if (atom.atomList != null) {
        label = 'L';
        atomsIds.push(id);
      } else if (atom.pseudo) {
        if (atom.pseudo.length > 3) {
          label = 'A';
          atomsProps.push({
            id,
            value: `'${atom.pseudo}'`
          });
        }
      } else if (atom.alias) {
        atomsProps.push({
          id,
          value: atom.alias
        });
      } else if (!elements.Elements.get(atom.label) && ['A', 'Q', 'X', '*', 'R#'].indexOf(atom.label) === -1) {
        label = 'C';
        atomsProps.push({
          id,
          value: atom.label
        });
      }
      this.writeAtom(atom, label);
      this.mapping[id] = i++;
    });
    this.bondMapping = {};
    i = 1;
    molecule.bonds.forEach((bond, id) => {
      this.bondMapping[id] = i++;
      this.writeBond(bond);
    });
    while (atomsProps.length > 0) {
      this.writeAtomProps(atomsProps[0]);
      atomsProps.splice(0, 1);
    }
    const chargeList = [];
    const isotopeList = [];
    const radicalList = [];
    const rglabelList = [];
    const rglogicList = [];
    const aplabelList = [];
    const rbcountList = [];
    const unsaturatedList = [];
    const substcountList = [];
    molecule.atoms.forEach((atom, id) => {
      if (atom.charge !== 0 && atom.charge !== null) {
        chargeList.push([id, atom.charge]);
      }
      if (atom.isotope !== 0 && atom.isotope !== null) {
        isotopeList.push([id, atom.isotope]);
      }
      if (atom.radical !== 0) {
        radicalList.push([id, atom.radical]);
      }
      if (atom.rglabel != null && atom.label === 'R#') {
        for (let rgi = 0; rgi < 32; rgi++) {
          if (atom.rglabel & 1 << rgi) {
            rglabelList.push([id, rgi + 1]);
          }
        }
      }
      if (atom.attachmentPoints != null) {
        aplabelList.push([id, atom.attachmentPoints]);
      }
      if (atom.ringBondCount !== 0) {
        rbcountList.push([id, atom.ringBondCount]);
      }
      if (atom.substitutionCount !== 0) {
        substcountList.push([id, atom.substitutionCount]);
      }
      if (atom.unsaturatedAtom !== 0) {
        unsaturatedList.push([id, atom.unsaturatedAtom]);
      }
    });
    if (rgroups) {
      rgroups.forEach((rg, rgid) => {
        if (rg.resth || rg.ifthen > 0 || rg.range.length > 0) {
          const line = '  1 ' + utils["default"].paddedNum(rgid, 3) + ' ' + utils["default"].paddedNum(rg.ifthen, 3) + ' ' + utils["default"].paddedNum(rg.resth ? 1 : 0, 3) + '   ' + rg.range;
          rglogicList.push(line);
        }
      });
    }
    this.writeAtomPropList('M  CHG', chargeList);
    this.writeAtomPropList('M  ISO', isotopeList);
    this.writeAtomPropList('M  RAD', radicalList);
    this.writeAtomPropList('M  RGP', rglabelList);
    for (const logic of rglogicList) {
      this.write('M  LOG' + logic + '\n');
    }
    this.writeAtomPropList('M  APO', aplabelList);
    this.writeAtomPropList('M  RBC', rbcountList);
    this.writeAtomPropList('M  SUB', substcountList);
    this.writeAtomPropList('M  UNS', unsaturatedList);
    if (atomsIds.length > 0) {
      for (const atomId of atomsIds) {
        const atom = molecule.atoms.get(atomId);
        const atomList = atom?.atomList;
        if (!atomList) continue;
        this.write('M  ALS');
        this.writePaddedNumber(atomId + 1, 4);
        this.writePaddedNumber(atomList.ids.length, 3);
        this.writeWhiteSpace();
        this.write(atomList.notList ? 'T' : 'F');
        const labelList = atomList.labelList();
        for (const label of labelList) {
          this.writeWhiteSpace();
          this.writePadded(label, 3);
        }
        this.writeWhiteSpace();
        this.writeCR();
      }
    }
    const sgmap = {};
    let cnt = 1;
    const sgmapback = {};
    const sgorder = molecule.sGroupForest.getSGroupsBFS();
    sgorder.forEach(id => {
      sgmapback[cnt] = id;
      sgmap[id] = cnt++;
    });
    for (const sGroupIdInCTab of Array.from({
      length: cnt - 1
    }, (_, index) => index + 1)) {
      const id = sgmapback[sGroupIdInCTab];
      const sgroup$1 = molecule.sgroups.get(id);
      if (!sgroup$1) continue;
      if (sgroup.SGroup.isQuerySGroup(sgroup$1)) {
        continue;
      }
      this.write('M  STY');
      this.writePaddedNumber(1, 3);
      this.writeWhiteSpace(1);
      this.writePaddedNumber(sGroupIdInCTab, 3);
      this.writeWhiteSpace(1);
      this.writePadded(sgroup$1.type, 3);
      this.writeCR();
      if (sgroup$1.type === 'COP' && sgroup$1.data.subtype) {
        this.write('M  SST');
        this.writePaddedNumber(1, 3);
        this.writeWhiteSpace(1);
        this.writePaddedNumber(sGroupIdInCTab, 3);
        this.writeWhiteSpace(1);
        this.writePadded(sgroup$1.data.subtype.toUpperCase(), 3);
        this.writeCR();
      }
      this.write('M  SLB');
      this.writePaddedNumber(1, 3);
      this.writeWhiteSpace(1);
      this.writePaddedNumber(sGroupIdInCTab, 3);
      this.writeWhiteSpace(1);
      this.writePaddedNumber(sGroupIdInCTab, 3);
      this.writeCR();
      const parentId = molecule.sGroupForest.parent.get(id) ?? NO_PARENT_SGROUP_ID;
      if (parentId >= 0) {
        this.write('M  SPL');
        this.writePaddedNumber(1, 3);
        this.writeWhiteSpace(1);
        this.writePaddedNumber(sGroupIdInCTab, 3);
        this.writeWhiteSpace(1);
        this.writePaddedNumber(sgmap[parentId], 3);
        this.writeCR();
      }
      if (['SRU', 'COP'].includes(sgroup$1.type) && sgroup$1.data.connectivity) {
        const connectivity = ` ${sGroupIdInCTab.toString().padStart(3)} ${(sgroup$1.data.connectivity || '').padEnd(3)}`;
        this.write('M  SCN');
        this.writePaddedNumber(1, 3);
        this.write(connectivity.toUpperCase());
        this.writeCR();
      }
      if (sgroup$1.type === 'SRU') {
        this.write('M  SMT ');
        this.writePaddedNumber(sGroupIdInCTab, 3);
        this.writeWhiteSpace();
        this.write(sgroup$1.data.subscript || 'n');
        this.writeCR();
      }
      sgroup$1.getAttachmentPoints().forEach(attachmentPoint => {
        this.writeSGroupAttachmentPointLine(sGroupIdInCTab, attachmentPoint);
      });
      this.writeCR(common["default"].saveToMolfile[sgroup$1.type](sgroup$1, molecule, sgmap, this.mapping, this.bondMapping));
    }
    const expandedGroups = [];
    molecule.sgroups.forEach(sg => {
      if (sg.isExpanded() && !sgroup.SGroup.isQuerySGroup(sg)) expandedGroups.push(sg.id + 1);
    });
    if (expandedGroups.length) {
      const expandedGroupsLine = `M  SDS EXP  ${expandedGroups.length}   ${expandedGroups.join('   ')}`;
      this.writeCR(expandedGroupsLine);
    }
    this.writeCR('M  END');
  }
  centerMonomerMicromoleculeAtoms() {
    if (!this.molecule) {
      return;
    }
    const mol = this.molecule;
    mol.sgroups.forEach(sgroup => {
      if (!(sgroup instanceof monomerMicromolecule.MonomerMicromolecule) || !sgroup.pp) {
        return;
      }
      const positions = geometry.getAtomPositions(sgroup.atoms, mol.atoms);
      if (!positions.length) {
        return;
      }
      const offset = sgroup.pp.sub(geometry.geometricCenter(positions));
      if (offset.x === 0 && offset.y === 0) {
        return;
      }
      sgroup.atoms.forEach(atomId => {
        const atom = mol.atoms.get(atomId);
        if (atom) atom.pp = atom.pp.add(offset);
      });
    });
  }
  writeAtom(atom, atomLabel) {
    this.writePaddedFloat(atom.pp.x, 10, 4);
    this.writePaddedFloat(-atom.pp.y, 10, 4);
    this.writePaddedFloat(atom.pp.z, 10, 4);
    this.writeWhiteSpace();
    this.writePadded(atomLabel, 3);
    this.writePaddedNumber(0, 2);
    this.writePaddedNumber(0, 3);
    this.writePaddedNumber(0, 3);
    if (atom.hCount === undefined) {
      atom.hCount = 0;
    }
    this.writePaddedNumber(atom.hCount, 3);
    if (atom.stereoCare === undefined) {
      atom.stereoCare = 0;
    }
    this.writePaddedNumber(atom.stereoCare, 3);
    let number;
    if (atom.explicitValence < 0) {
      number = 0;
    } else if (atom.explicitValence === 0) {
      number = 15;
    } else {
      number = atom.explicitValence;
    }
    this.writePaddedNumber(number, 3);
    this.writePaddedNumber(0, 3);
    this.writePaddedNumber(0, 3);
    this.writePaddedNumber(0, 3);
    if (atom.aam === undefined) {
      atom.aam = 0;
    }
    this.writePaddedNumber(atom.aam, 3);
    if (atom.invRet === undefined) {
      atom.invRet = 0;
    }
    this.writePaddedNumber(atom.invRet, 3);
    if (atom.exactChangeFlag === undefined) {
      atom.exactChangeFlag = 0;
    }
    this.writePaddedNumber(atom.exactChangeFlag, 3);
    this.writeCR();
  }
  writeBond(bond) {
    this.writePaddedNumber(this.mapping[bond.begin], 3);
    this.writePaddedNumber(this.mapping[bond.end], 3);
    this.writePaddedNumber(bond.type, 3);
    if (bond.stereo === undefined) {
      bond.stereo = 0;
    }
    this.writePaddedNumber(bond.stereo, 3);
    this.writePadded(bond.xxx, 3);
    if (bond.topology === undefined) {
      bond.topology = 0;
    }
    this.writePaddedNumber(bond.topology, 3);
    if (bond.reactingCenterStatus === undefined) {
      bond.reactingCenterStatus = 0;
    }
    this.writePaddedNumber(bond.reactingCenterStatus, 3);
    this.writeCR();
  }
  writeAtomProps(props) {
    this.write('A  ');
    this.writePaddedNumber(props.id + 1, 3);
    this.writeCR();
    this.writeCR(props.value);
  }
  writeAtomPropList(propId, values) {
    while (values.length > 0) {
      const part = [];
      while (values.length > 0 && part.length < 8) {
        part.push(values[0]);
        values.splice(0, 1);
      }
      this.write(propId);
      this.writePaddedNumber(part.length, 3);
      part.forEach(value => {
        this.writeWhiteSpace();
        this.writePaddedNumber(this.mapping[value[0]], 3);
        this.writeWhiteSpace();
        this.writePaddedNumber(value[1], 3);
      });
      this.writeCR();
    }
  }
  writeSGroupAttachmentPointLine(sgroupId, attachmentPoint) {
    this.write(`M  SAP`);
    this.writeWhiteSpace(1);
    this.writePaddedNumber(sgroupId, 3);
    this.writePaddedNumber(1, 3);
    this.writeWhiteSpace(1);
    const atomId = this.mapping[attachmentPoint.atomId];
    this.writePaddedNumber(atomId, 3);
    this.writeWhiteSpace(1);
    const leaveAtomId = this.mapping[attachmentPoint.leaveAtomId] ?? 0;
    this.writePaddedNumber(leaveAtomId, 3);
    this.writeWhiteSpace(1);
    const attachmentId = attachmentPoint.attachmentId ? attachmentPoint.attachmentId.slice(0, 2) : '  ';
    this.writePadded(attachmentId, 2);
    this.writeCR();
  }
}

exports.Molfile = Molfile;
//# sourceMappingURL=molfile.js.map
