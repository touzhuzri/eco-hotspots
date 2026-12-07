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

var atomList = require('./atomList.js');
var vec2 = require('./vec2.js');
var elements = require('../constants/elements.js');
require('../constants/element.types.js');
require('../constants/generics.js');
require('../constants/chains.js');
require('../constants/monomers.js');
var pile = require('./pile.js');
var BaseMicromoleculeEntity = require('./BaseMicromoleculeEntity.js');
var _ = require('lodash');
var sgroup = require('./sgroup.js');
var functionalGroup = require('./functionalGroup.js');

exports.AttachmentPoints = void 0;
(function (AttachmentPoints) {
  AttachmentPoints[AttachmentPoints["None"] = 0] = "None";
  AttachmentPoints[AttachmentPoints["FirstSideOnly"] = 1] = "FirstSideOnly";
  AttachmentPoints[AttachmentPoints["SecondSideOnly"] = 2] = "SecondSideOnly";
  AttachmentPoints[AttachmentPoints["BothSides"] = 3] = "BothSides";
})(exports.AttachmentPoints || (exports.AttachmentPoints = {}));
exports.StereoLabel = void 0;
(function (StereoLabel) {
  StereoLabel["Abs"] = "abs";
  StereoLabel["And"] = "&";
  StereoLabel["Or"] = "or";
})(exports.StereoLabel || (exports.StereoLabel = {}));
class Atom extends BaseMicromoleculeEntity.BaseMicromoleculeEntity {
  static PATTERN = {
    RADICAL: {
      NONE: 0,
      SINGLET: 1,
      DOUPLET: 2,
      TRIPLET: 3
    },
    STEREO_PARITY: {
      NONE: 0,
      ODD: 1,
      EVEN: 2,
      EITHER: 3
    }
  };
  static attrlist = {
    alias: null,
    label: 'C',
    isotope: null,
    radical: 0,
    cip: null,
    charge: null,
    explicitValence: -1,
    ringBondCount: 0,
    substitutionCount: 0,
    unsaturatedAtom: 0,
    hCount: 0,
    queryProperties: {
      aromaticity: null,
      ringMembership: null,
      ringSize: null,
      connectivity: null,
      chirality: null,
      customQuery: null
    },
    atomList: null,
    invRet: 0,
    exactChangeFlag: 0,
    rglabel: null,
    attachmentPoints: null,
    aam: 0,
    isPreview: false,
    stereoLabel: null,
    stereoParity: 0,
    implicitHCount: null
  };
  label;
  fragment;
  atomList;
  attachmentPoints;
  isotope;
  isPreview;
  hCount;
  radical;
  cip;
  charge;
  explicitValence;
  ringBondCount;
  queryProperties;
  unsaturatedAtom;
  substitutionCount;
  valence;
  implicitH;
  implicitHCount;
  pp;
  neighbors;
  sgs;
  badConn;
  alias;
  rglabel;
  aam;
  invRet;
  exactChangeFlag;
  rxnFragmentType;
  stereoLabel;
  stereoParity;
  hasImplicitH;
  pseudo;
  get attpnt() {
    return this.attachmentPoints;
  }
  constructor(attributes) {
    super(attributes?.initiallySelected);
    this.label = attributes.label;
    this.fragment = getValueOrDefault(attributes.fragment, -1);
    this.alias = getValueOrDefault(attributes.alias, Atom.attrlist.alias);
    this.isotope = getValueOrDefault(attributes.isotope, Atom.attrlist.isotope);
    this.radical = getValueOrDefault(attributes.radical, Atom.attrlist.radical);
    this.cip = getValueOrDefault(attributes.cip, Atom.attrlist.cip);
    this.charge = getValueOrDefault(attributes.charge, Atom.attrlist.charge);
    this.rglabel = getValueOrDefault(attributes.rglabel, Atom.attrlist.rglabel);
    this.attachmentPoints = getValueOrDefault(attributes.attachmentPoints, Atom.attrlist.attachmentPoints);
    this.implicitHCount = getValueOrDefault(attributes.implicitHCount, null);
    this.explicitValence = getValueOrDefault(attributes.explicitValence, Atom.attrlist.explicitValence);
    this.isPreview = getValueOrDefault(attributes.isPreview, Atom.attrlist.isPreview);
    this.valence = 0;
    this.implicitH = attributes.implicitHCount ?? attributes.implicitH ?? 0;
    this.pp = attributes.pp ? new vec2.Vec2(attributes.pp) : new vec2.Vec2();
    this.sgs = new pile.Pile();
    this.ringBondCount = getValueOrDefault(attributes.ringBondCount, Atom.attrlist.ringBondCount);
    this.substitutionCount = getValueOrDefault(attributes.substitutionCount, Atom.attrlist.substitutionCount);
    this.unsaturatedAtom = getValueOrDefault(attributes.unsaturatedAtom, Atom.attrlist.unsaturatedAtom);
    this.hCount = getValueOrDefault(attributes.hCount, Atom.attrlist.hCount);
    this.queryProperties = {};
    for (const property in Atom.attrlist.queryProperties) {
      this.queryProperties[property] = getValueOrDefault(attributes.queryProperties?.[property], Atom.attrlist.queryProperties[property]);
    }
    this.aam = getValueOrDefault(attributes.aam, Atom.attrlist.aam);
    this.invRet = getValueOrDefault(attributes.invRet, Atom.attrlist.invRet);
    this.exactChangeFlag = getValueOrDefault(attributes.exactChangeFlag, Atom.attrlist.exactChangeFlag);
    this.rxnFragmentType = getValueOrDefault(attributes.rxnFragmentType, -1);
    this.stereoLabel = getValueOrDefault(attributes.stereoLabel, Atom.attrlist.stereoLabel);
    this.stereoParity = getValueOrDefault(attributes.stereoParity, Atom.attrlist.stereoParity);
    this.atomList = attributes.atomList ? new atomList.AtomList(attributes.atomList) : null;
    this.neighbors = [];
    this.badConn = false;
    Object.defineProperty(this, 'pseudo', {
      enumerable: true,
      get: function () {
        return getPseudo(this.label);
      },
      set: function (value) {
        if (isCorrectPseudo(value)) {
          this.label = value;
        }
      }
    });
  }
  get isRGroupAttachmentPointEditDisabled() {
    return this.label === 'R#' && this.rglabel !== null;
  }
  setRGAttachmentPointForDisplayPurpose() {
    this.attachmentPoints = exports.AttachmentPoints.FirstSideOnly;
  }
  static getConnectedBondIds(struct, atomId) {
    const result = [];
    for (const [bondId, bond] of struct.bonds.entries()) {
      if (bond.begin === atomId || bond.end === atomId) {
        result.push(bondId);
      }
    }
    return result;
  }
  static getAttrHash(atom) {
    const attrs = {};
    for (const attr in Atom.attrlist) {
      if (atom[attr] !== undefined) attrs[attr] = atom[attr];
    }
    return attrs;
  }
  static attrGetDefault(attr) {
    if (attr in Atom.attrlist) {
      return Atom.attrlist[attr];
    }
  }
  static isHeteroAtom(label) {
    return label !== 'C' && label !== 'H';
  }
  static isInAromatizedRing(struct, atomId) {
    const atom = struct.atoms.get(atomId);
    if (atom && Atom.isHeteroAtom(atom.label)) {
      for (const [_, loop] of struct.loops) {
        const halfBondIds = loop.hbs;
        if (loop.aromatic) {
          for (const halfBondId of halfBondIds) {
            const halfBond = struct.halfBonds.get(halfBondId);
            if (!halfBond) return false;
            const {
              begin,
              end
            } = halfBond;
            if (begin === atomId || end === atomId) {
              return true;
            }
          }
        }
      }
    }
    return false;
  }
  clone(fidMap) {
    const ret = new Atom(this);
    const fragmentId = fidMap?.get(this.fragment);
    if (fragmentId !== undefined) {
      ret.fragment = fragmentId;
    }
    return ret;
  }
  isQuery() {
    const {
      queryProperties
    } = this;
    const isAnyAtom = this.label === 'A';
    const isAnyMetal = this.label === 'M' || this.label === 'MH';
    const isAnyHalogen = this.label === 'X' || this.label === 'XH';
    const isAnyGroup = this.label === 'G' || this.label === 'G*' || this.label === 'GH' || this.label === 'GH*';
    return Boolean(this.substitutionCount !== 0 || this.unsaturatedAtom !== 0 || this.ringBondCount !== 0 || isAnyAtom || isAnyMetal || isAnyHalogen || isAnyGroup || this.hCount !== 0 || this.atomList !== null || Object.values(queryProperties).some(value => Boolean(value) || value === 0));
  }
  pureHydrogen() {
    return this.label === 'H' && this.isotope === 0;
  }
  isPlainCarbon() {
    return this.label === 'C' && this.isotope === null && this.radical === 0 && this.charge === null && this.explicitValence < 0 && this.ringBondCount === 0 && this.substitutionCount === 0 && this.unsaturatedAtom === 0 && this.hCount === 0 && !this.atomList;
  }
  isPseudo() {
    return !this.atomList && !this.rglabel && !elements.Elements.get(this.label);
  }
  hasRxnProps() {
    return !!(this.invRet || this.exactChangeFlag || this.attachmentPoints !== null || this.aam);
  }
  calcValence(connectionCount) {
    const label = this.label;
    const charge = this.charge ?? 0;
    if (this.isQuery() || this.attachmentPoints) {
      this.implicitH = 0;
      return true;
    }
    const element = elements.Elements.get(label);
    const radicalCount = radicalElectrons(this.radical);
    const absCharge = Math.abs(charge);
    const valenceResult = this.calculateValenceResult(element?.group, {
      label,
      charge,
      connectionCount,
      radicalCount,
      absCharge
    });
    if (!valenceResult) {
      return true;
    }
    const hydrogenCount = this.overrideHydrogenCountIfNeeded(valenceResult.hydrogenCount);
    return this.applyValenceResult(valenceResult.valence, hydrogenCount, connectionCount);
  }
  calculateValenceResult(groupno, context) {
    if (groupno === undefined) {
      return this.calculateUndefinedGroupValence(context);
    }
    switch (groupno) {
      case 1:
        return this.calculateGroup1Valence(context);
      case 2:
        return this.calculateGroup2Valence(context);
      case 3:
        return this.calculateGroup3Valence(context);
      case 4:
        return this.calculateGroup4Valence(context);
      case 5:
        return this.calculateGroup5Valence(context);
      case 6:
        return this.calculateGroup6Valence(context);
      case 7:
        return this.calculateGroup7Valence(context);
      case 8:
        return this.calculateGroup8Valence(context);
      default:
        return {
          valence: context.connectionCount,
          hydrogenCount: 0
        };
    }
  }
  calculateUndefinedGroupValence({
    label,
    connectionCount,
    radicalCount,
    absCharge
  }) {
    if (label === 'D' || label === 'T') {
      return {
        valence: 1,
        hydrogenCount: 1 - radicalCount - connectionCount - absCharge
      };
    }
    this.implicitH = 0;
    return null;
  }
  calculateGroup1Valence({
    label,
    connectionCount,
    radicalCount,
    absCharge
  }) {
    if (label === 'H' || label === 'Li' || label === 'Na' || label === 'K' || label === 'Rb' || label === 'Cs' || label === 'Fr') {
      return {
        valence: 1,
        hydrogenCount: 1 - radicalCount - connectionCount - absCharge
      };
    }
    return {
      valence: connectionCount,
      hydrogenCount: 0
    };
  }
  calculateGroup2Valence({
    connectionCount,
    radicalCount,
    absCharge
  }) {
    if (connectionCount + radicalCount + absCharge === 2 || connectionCount + radicalCount + absCharge === 0) {
      return {
        valence: 2,
        hydrogenCount: 0
      };
    }
    return {
      valence: connectionCount,
      hydrogenCount: -1
    };
  }
  calculateGroup3Valence({
    label,
    charge,
    connectionCount,
    radicalCount,
    absCharge
  }) {
    if (label === 'B' || label === 'Al' || label === 'Ga' || label === 'In') {
      if (charge === -1) {
        return {
          valence: 4,
          hydrogenCount: 4 - radicalCount - connectionCount
        };
      }
      return {
        valence: 3,
        hydrogenCount: 3 - radicalCount - connectionCount - absCharge
      };
    }
    if (label === 'Tl') {
      if (charge === -1) {
        if (radicalCount + connectionCount <= 2) {
          return {
            valence: 2,
            hydrogenCount: 2 - radicalCount - connectionCount
          };
        }
        return {
          valence: 4,
          hydrogenCount: 4 - radicalCount - connectionCount
        };
      }
      if (charge === -2) {
        if (radicalCount + connectionCount <= 3) {
          return {
            valence: 3,
            hydrogenCount: 3 - radicalCount - connectionCount
          };
        }
        return {
          valence: 5,
          hydrogenCount: 5 - radicalCount - connectionCount
        };
      }
      if (radicalCount + connectionCount + absCharge <= 1) {
        return {
          valence: 1,
          hydrogenCount: 1 - radicalCount - connectionCount - absCharge
        };
      }
      return {
        valence: 3,
        hydrogenCount: 3 - radicalCount - connectionCount - absCharge
      };
    }
    return {
      valence: connectionCount,
      hydrogenCount: 0
    };
  }
  calculateGroup4Valence({
    label,
    connectionCount,
    radicalCount,
    absCharge
  }) {
    if (label === 'C' || label === 'Si' || label === 'Ge') {
      return {
        valence: 4,
        hydrogenCount: 4 - radicalCount - connectionCount - absCharge
      };
    }
    if (label === 'Sn' || label === 'Pb') {
      if (connectionCount + radicalCount + absCharge <= 2) {
        return {
          valence: 2,
          hydrogenCount: 2 - radicalCount - connectionCount - absCharge
        };
      }
      return {
        valence: 4,
        hydrogenCount: 4 - radicalCount - connectionCount - absCharge
      };
    }
    return {
      valence: connectionCount,
      hydrogenCount: 0
    };
  }
  calculateGroup5Valence({
    label,
    charge,
    connectionCount,
    radicalCount,
    absCharge
  }) {
    if (label === 'N' || label === 'P') {
      if (charge === 1) {
        return {
          valence: 4,
          hydrogenCount: 4 - radicalCount - connectionCount
        };
      }
      if (charge === 2) {
        return {
          valence: 3,
          hydrogenCount: 3 - radicalCount - connectionCount
        };
      }
      if (radicalCount + connectionCount + absCharge <= 3) {
        return {
          valence: 3,
          hydrogenCount: 3 - radicalCount - connectionCount - absCharge
        };
      }
      return {
        valence: 5,
        hydrogenCount: 5 - radicalCount - connectionCount - absCharge
      };
    }
    if (label === 'Bi' || label === 'Sb' || label === 'As') {
      if (charge === 1) {
        if (radicalCount + connectionCount <= 2 && label !== 'As') {
          return {
            valence: 2,
            hydrogenCount: 2 - radicalCount - connectionCount
          };
        }
        return {
          valence: 4,
          hydrogenCount: 4 - radicalCount - connectionCount
        };
      }
      if (charge === 2) {
        return {
          valence: 3,
          hydrogenCount: 3 - radicalCount - connectionCount
        };
      }
      if (radicalCount + connectionCount <= 3) {
        return {
          valence: 3,
          hydrogenCount: 3 - radicalCount - connectionCount - absCharge
        };
      }
      return {
        valence: 5,
        hydrogenCount: 5 - radicalCount - connectionCount - absCharge
      };
    }
    return {
      valence: connectionCount,
      hydrogenCount: 0
    };
  }
  calculateGroup6Valence({
    label,
    charge,
    connectionCount,
    radicalCount,
    absCharge
  }) {
    if (label === 'O') {
      if (charge >= 1) {
        return {
          valence: 3,
          hydrogenCount: 3 - radicalCount - connectionCount
        };
      }
      return {
        valence: 2,
        hydrogenCount: 2 - radicalCount - connectionCount - absCharge
      };
    }
    if (label === 'S' || label === 'Se' || label === 'Po') {
      if (charge === 1) {
        if (connectionCount <= 3) {
          return {
            valence: 3,
            hydrogenCount: 3 - radicalCount - connectionCount
          };
        }
        return {
          valence: 5,
          hydrogenCount: 5 - radicalCount - connectionCount
        };
      }
      if (connectionCount + radicalCount + absCharge <= 2) {
        return {
          valence: 2,
          hydrogenCount: 2 - radicalCount - connectionCount - absCharge
        };
      }
      if (connectionCount + radicalCount + absCharge <= 4) {
        return {
          valence: 4,
          hydrogenCount: 4 - radicalCount - connectionCount - absCharge
        };
      }
      return {
        valence: 6,
        hydrogenCount: 6 - radicalCount - connectionCount - absCharge
      };
    }
    if (label === 'Te') {
      let valence = connectionCount;
      let hydrogenCount = 0;
      if ((charge === -1 || charge === 0 || charge === 2) && connectionCount <= 2) {
        valence = 2;
        hydrogenCount = 2 - radicalCount - connectionCount - absCharge;
      } else if (charge === 0 || charge === 2) {
        if (connectionCount <= 4) {
          valence = 4;
          hydrogenCount = 4 - radicalCount - connectionCount - absCharge;
        } else if (charge === 0 && connectionCount <= 6) {
          valence = 6;
          hydrogenCount = 6 - radicalCount - connectionCount - absCharge;
        } else {
          hydrogenCount = -1;
        }
      }
      return {
        valence,
        hydrogenCount
      };
    }
    return {
      valence: connectionCount,
      hydrogenCount: 0
    };
  }
  calculateGroup7Valence({
    label,
    charge,
    connectionCount,
    radicalCount,
    absCharge
  }) {
    if (label === 'F') {
      return {
        valence: 1,
        hydrogenCount: 1 - radicalCount - connectionCount - absCharge
      };
    }
    if (label === 'Cl' || label === 'Br' || label === 'I' || label === 'At') {
      if (charge === 1) {
        if (connectionCount <= 2) {
          return {
            valence: 2,
            hydrogenCount: 2 - radicalCount - connectionCount
          };
        }
        if (connectionCount === 3 || connectionCount === 5 || connectionCount >= 7) {
          return {
            valence: connectionCount,
            hydrogenCount: -1
          };
        }
      } else if (charge === 0) {
        if (connectionCount <= 1) {
          return {
            valence: 1,
            hydrogenCount: 1 - radicalCount - connectionCount
          };
        }
        if (connectionCount === 2 || connectionCount === 4 || connectionCount === 6) {
          if (radicalCount === 1) {
            return {
              valence: connectionCount,
              hydrogenCount: 0
            };
          }
          return {
            valence: connectionCount,
            hydrogenCount: -1
          };
        }
        if (connectionCount > 7) {
          return {
            valence: connectionCount,
            hydrogenCount: -1
          };
        }
      }
    }
    return {
      valence: connectionCount,
      hydrogenCount: 0
    };
  }
  calculateGroup8Valence({
    label,
    connectionCount,
    radicalCount,
    absCharge
  }) {
    if (label === 'Pt') {
      if (connectionCount + radicalCount + absCharge <= 2) {
        return {
          valence: 2,
          hydrogenCount: 2 - radicalCount - connectionCount - absCharge
        };
      }
      if (connectionCount + radicalCount + absCharge <= 4) {
        return {
          valence: 4,
          hydrogenCount: 4 - radicalCount - connectionCount - absCharge
        };
      }
      return {
        valence: connectionCount,
        hydrogenCount: -1
      };
    }
    if (connectionCount + radicalCount + absCharge === 0) {
      return {
        valence: 1,
        hydrogenCount: 0
      };
    }
    return {
      valence: connectionCount,
      hydrogenCount: -1
    };
  }
  overrideHydrogenCountIfNeeded(hydrogenCount) {
    if (this.implicitHCount !== null) {
      return this.implicitHCount;
    }
    return hydrogenCount;
  }
  applyValenceResult(valence, hydrogenCount, connectionCount) {
    this.valence = valence;
    this.implicitH = hydrogenCount;
    if (this.implicitH < 0) {
      this.valence = connectionCount;
      this.implicitH = 0;
      this.badConn = true;
      return false;
    }
    return true;
  }
  calcValenceMinusHyd(conn) {
    const charge = this.charge ?? 0;
    const label = this.label;
    const element = elements.Elements.get(this.label);
    if (!element) {
      this.implicitH = 0;
      return 0;
    }
    const groupno = element.group;
    const rad = radicalElectrons(this.radical);
    if (groupno === 3) {
      if (label === 'B' || label === 'Al' || label === 'Ga' || label === 'In') {
        if (charge === -1) {
          if (rad + conn <= 4) return rad + conn;
        }
      }
    } else if (groupno === 5) {
      if ((label === 'N' || label === 'P' || label === 'Sb' || label === 'Bi' || label === 'As') && (charge === 1 || charge === 2)) {
        return rad + conn;
      }
    } else if (groupno === 6) {
      if (label === 'O') {
        if (charge >= 1) return rad + conn;
      } else if (label === 'S' || label === 'Se' || label === 'Po') {
        if (charge === 1) return rad + conn;
      }
    } else if (groupno === 7) {
      if (label === 'Cl' || label === 'Br' || label === 'I' || label === 'At') {
        if (charge === 1) return rad + conn;
      }
    }
    return rad + conn + Math.abs(charge);
  }
  static getSuperAtomAttachmentPointByAttachmentAtom(struct, atomId, searchBySgroups = false) {
    const sgroup = searchBySgroups ? struct.getGroupFromAtomIdBySgroups(atomId) : struct.getGroupFromAtomId(atomId);
    return sgroup?.getAttachmentPoints().find(attachmentPoint => attachmentPoint.atomId === atomId);
  }
  static getSuperAtomAttachmentPointByLeavingGroup(structOrSgroup, atomId, searchBySgroups = false) {
    let sgroup;
    if (Atom.isSGroup(structOrSgroup)) {
      sgroup = structOrSgroup;
    } else if (searchBySgroups) {
      sgroup = structOrSgroup.getGroupFromAtomIdBySgroups(atomId);
    } else {
      sgroup = structOrSgroup.getGroupFromAtomId(atomId);
    }
    return sgroup?.getAttachmentPoints().find(attachmentPoint => attachmentPoint.leaveAtomId === atomId);
  }
  static isSuperatomLeavingGroupAtom(structOrSgroup, atomId, searchBySgroups = false) {
    if (atomId === undefined) {
      return false;
    }
    return Boolean(Atom.getSuperAtomAttachmentPointByLeavingGroup(structOrSgroup, atomId, searchBySgroups));
  }
  static isSuperatomAttachmentAtom(struct, atomId) {
    if (atomId === undefined) {
      return false;
    }
    return Boolean(Atom.getSuperAtomAttachmentPointByAttachmentAtom(struct, atomId));
  }
  static getAttachmentAtomExternalConnections(struct, attachmentAtomId, leavingGroupAtomid, searchBySgroups = false) {
    const bonds = struct.bonds;
    const atomId = _.isNumber(attachmentAtomId) ? attachmentAtomId : leavingGroupAtomid;
    const atom = struct.atoms.get(atomId);
    const attachmentPoint = _.isNumber(attachmentAtomId) ? Atom.getSuperAtomAttachmentPointByAttachmentAtom(struct, atomId, searchBySgroups) : Atom.getSuperAtomAttachmentPointByLeavingGroup(struct, atomId, searchBySgroups);
    const attachmentPointAtomBonds = attachmentPoint ? bonds.filter((_, bond) => bond.begin === attachmentPoint.atomId && bond.end !== attachmentPoint.leaveAtomId || bond.end === attachmentPoint.atomId && bond.begin !== attachmentPoint.leaveAtomId) : undefined;
    const attachmentAtomExternalConnection = attachmentPointAtomBonds?.filter((_, bond) => {
      const beginAtom = struct.atoms.get(bond.begin);
      const endAtom = struct.atoms.get(bond.end);
      const isExternalBondBetweenMonomers = bond.isExternalBondBetweenMonomers(struct);
      return isExternalBondBetweenMonomers || beginAtom?.fragment !== atom?.fragment || endAtom?.fragment !== atom?.fragment;
    });
    return attachmentAtomExternalConnection;
  }
  static isHiddenLeavingGroupAtom(struct, atomId, searchBySgroups = false, includeAtomsInCollapsedSgroups = false) {
    const atom = struct.atoms.get(atomId);
    if (atom && !includeAtomsInCollapsedSgroups && functionalGroup.FunctionalGroup.isAtomInContractedFunctionalGroup(atom, struct.sgroups, struct.functionalGroups)) {
      return false;
    }
    const attachmentAtomExternalConnections = Atom.getAttachmentAtomExternalConnections(struct, undefined, atomId, searchBySgroups);
    const attachmentPoint = Atom.getSuperAtomAttachmentPointByLeavingGroup(struct, atomId);
    const sGroup = searchBySgroups ? struct.getGroupFromAtomIdBySgroups(atomId) : struct.getGroupFromAtomId(atomId);
    const isMonomer = sGroup?.isMonomer;
    if (!sGroup || !isMonomer && !sGroup?.isSuperatomWithoutLabel) {
      return false;
    }
    return Boolean(Atom.isSuperatomLeavingGroupAtom(struct, atomId, searchBySgroups) && attachmentAtomExternalConnections?.find((_, bond) => bond.begin === attachmentPoint?.atomId ? bond.beginSuperatomAttachmentPointNumber === attachmentPoint?.attachmentPointNumber : bond.endSuperatomAttachmentPointNumber === attachmentPoint?.attachmentPointNumber) !== null);
  }
  static isSGroup(structOrSgroup) {
    return structOrSgroup instanceof sgroup.SGroup;
  }
}
function radicalElectrons(radical) {
  const normalizedRadical = Number(radical);
  if (normalizedRadical === Atom.PATTERN.RADICAL.DOUPLET) return 1;else if (normalizedRadical === Atom.PATTERN.RADICAL.SINGLET || normalizedRadical === Atom.PATTERN.RADICAL.TRIPLET) {
    return 2;
  } else {
    return 0;
  }
}
function getValueOrDefault(value, defaultValue) {
  return value !== undefined ? value : defaultValue;
}
function isCorrectPseudo(label) {
  return !elements.Elements.get(label) && label !== 'L' && label !== 'L#' && label !== 'R#';
}
function getPseudo(label) {
  return isCorrectPseudo(label) ? label : '';
}

exports.Atom = Atom;
exports.radicalElectrons = radicalElectrons;
//# sourceMappingURL=atom.js.map
