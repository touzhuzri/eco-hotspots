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

var DrawingEntity = require('./DrawingEntity.js');
var CoreBond = require('./CoreBond.js');
var elements = require('../constants/elements.js');
var element_types = require('../constants/element.types.js');
require('../constants/generics.js');
require('../constants/chains.js');
require('../constants/monomers.js');
var _ = require('lodash');
var MonomerToAtomBond = require('./MonomerToAtomBond.js');

exports.AtomRadical = void 0;
(function (AtomRadical) {
  AtomRadical[AtomRadical["None"] = 0] = "None";
  AtomRadical[AtomRadical["Single"] = 1] = "Single";
  AtomRadical[AtomRadical["Doublet"] = 2] = "Doublet";
  AtomRadical[AtomRadical["Triplet"] = 3] = "Triplet";
})(exports.AtomRadical || (exports.AtomRadical = {}));
class Atom extends DrawingEntity.DrawingEntity {
  monomer;
  atomIdInMicroMode;
  label;
  properties;
  bonds = [];
  renderer = undefined;
  constructor(position, monomer, atomIdInMicroMode, label, properties = {}) {
    super(position);
    this.monomer = monomer;
    this.atomIdInMicroMode = atomIdInMicroMode;
    this.label = label;
    this.properties = properties;
  }
  get center() {
    return this.position;
  }
  addBond(bond) {
    if (!this.bonds.includes(bond)) {
      this.bonds.push(bond);
    }
  }
  deleteBond(bondId) {
    this.bonds = this.bonds.filter(bond => bond.id !== bondId);
  }
  setRenderer(renderer) {
    this.renderer = renderer;
    super.setBaseRenderer(renderer);
  }
  get isCarbon() {
    return this.label === element_types.AtomLabel.C;
  }
  calculateConnections() {
    let connectionsAmount = 0;
    for (const bond of this.bonds) {
      if (bond instanceof MonomerToAtomBond.MonomerToAtomBond) {
        connectionsAmount += 1;
      } else {
        switch (bond.type) {
          case CoreBond.BondType.Single:
            connectionsAmount += 1;
            break;
          case CoreBond.BondType.Double:
            connectionsAmount += 2;
            break;
          case CoreBond.BondType.Triple:
            connectionsAmount += 3;
            break;
          case CoreBond.BondType.Dative:
          case CoreBond.BondType.Hydrogen:
            break;
          case CoreBond.BondType.Aromatic:
            if (this.bonds.length === 1) {
              return -1;
            }
            return this.bonds.length;
          default:
            return -1;
        }
      }
    }
    return connectionsAmount;
  }
  get hasAlias() {
    return Boolean(this.properties.alias);
  }
  get hasRadical() {
    return _.isNumber(this.properties.radical) && this.properties.radical !== 0;
  }
  get hasCharge() {
    return _.isNumber(this.properties.charge) && this.properties.charge !== 0;
  }
  get hasExplicitValence() {
    return _.isNumber(this.properties.explicitValence) && this.properties.explicitValence !== -1;
  }
  get hasExplicitIsotope() {
    return _.isNumber(this.properties.isotope) && this.properties.isotope >= 0;
  }
  get hasBadValence() {
    const {
      hydrogenAmount
    } = this.calculateValence();
    return hydrogenAmount < 0;
  }
  get hasStereoLabel() {
    return Boolean(this.properties.stereoLabel);
  }
  get radicalAmount() {
    switch (this.properties.radical) {
      case exports.AtomRadical.Single:
      case exports.AtomRadical.Triplet:
        return 2;
      case exports.AtomRadical.Doublet:
        return 1;
      default:
        return 0;
    }
  }
  get valenceWithoutHydrogen() {
    const charge = this.properties.charge ?? 0;
    const label = this.label;
    const element = elements.Elements.get(this.label);
    const elementGroupNumber = element?.group;
    const radicalAmount = this.radicalAmount;
    const connectionAmount = this.calculateConnections();
    const absoluteCharge = Math.abs(charge);
    if (elementGroupNumber === 3) {
      if (label === element_types.AtomLabel.B || label === element_types.AtomLabel.Al || label === element_types.AtomLabel.Ga || label === element_types.AtomLabel.In) {
        if (charge === -1) {
          if (radicalAmount + connectionAmount <= 4) {
            return radicalAmount + connectionAmount;
          }
        }
      }
    } else if (elementGroupNumber === 5) {
      if (label === element_types.AtomLabel.N || label === element_types.AtomLabel.P || label === element_types.AtomLabel.Sb || label === element_types.AtomLabel.Bi || label === element_types.AtomLabel.As) {
        if (charge === 1 || charge === 2) {
          return radicalAmount + connectionAmount;
        }
      }
    } else if (elementGroupNumber === 6) {
      if (label === element_types.AtomLabel.O) {
        if (charge >= 1) {
          return radicalAmount + connectionAmount;
        }
      } else if (label === element_types.AtomLabel.S || label === element_types.AtomLabel.Se || label === element_types.AtomLabel.Po) {
        if (charge === 1) {
          return radicalAmount + connectionAmount;
        }
      }
    } else if (elementGroupNumber === 7) {
      if (label === element_types.AtomLabel.Cl || label === element_types.AtomLabel.Br || label === element_types.AtomLabel.I || label === element_types.AtomLabel.At) {
        if (charge === 1) {
          return radicalAmount + connectionAmount;
        }
      }
    }
    return radicalAmount + connectionAmount + absoluteCharge;
  }
  calculateValence() {
    if (this.hasExplicitValence) {
      const valence = this.properties.explicitValence;
      const hydrogenAmount = valence - this.valenceWithoutHydrogen;
      return {
        valence,
        hydrogenAmount
      };
    }
    const label = this.label;
    const element = elements.Elements.get(label);
    const elementGroupNumber = element?.group;
    const connectionAmount = this.calculateConnections();
    const radicalAmount = this.radicalAmount;
    const charge = this.properties.charge ?? 0;
    const absCharge = Math.abs(charge);
    let valence = connectionAmount;
    let hydrogenAmount = 0;
    if (connectionAmount === -1) {
      return {
        valence,
        hydrogenAmount
      };
    }
    if (elementGroupNumber === undefined) {
      if (label === element_types.AtomLabel.D || label === element_types.AtomLabel.T) {
        valence = 1;
        hydrogenAmount = 1 - radicalAmount - connectionAmount - absCharge;
      }
    } else if (elementGroupNumber === 1) {
      if (label === element_types.AtomLabel.H || label === element_types.AtomLabel.Li || label === element_types.AtomLabel.Na || label === element_types.AtomLabel.K || label === element_types.AtomLabel.Rb || label === element_types.AtomLabel.Cs || label === element_types.AtomLabel.Fr) {
        valence = 1;
        hydrogenAmount = 1 - radicalAmount - connectionAmount - absCharge;
      }
    } else if (elementGroupNumber === 2) {
      if (connectionAmount + radicalAmount + absCharge === 2 || connectionAmount + radicalAmount + absCharge === 0) {
        valence = 2;
      } else hydrogenAmount = -1;
    } else if (elementGroupNumber === 3) {
      if (label === element_types.AtomLabel.B || label === element_types.AtomLabel.Al || label === element_types.AtomLabel.Ga || label === element_types.AtomLabel.In) {
        if (charge === -1) {
          valence = 4;
          hydrogenAmount = 4 - radicalAmount - connectionAmount;
        } else {
          valence = 3;
          hydrogenAmount = 3 - radicalAmount - connectionAmount - absCharge;
        }
      } else if (label === element_types.AtomLabel.Tl) {
        if (charge === -1) {
          if (radicalAmount + connectionAmount <= 2) {
            valence = 2;
            hydrogenAmount = 2 - radicalAmount - connectionAmount;
          } else {
            valence = 4;
            hydrogenAmount = 4 - radicalAmount - connectionAmount;
          }
        } else if (charge === -2) {
          if (radicalAmount + connectionAmount <= 3) {
            valence = 3;
            hydrogenAmount = 3 - radicalAmount - connectionAmount;
          } else {
            valence = 5;
            hydrogenAmount = 5 - radicalAmount - connectionAmount;
          }
        } else if (radicalAmount + connectionAmount + absCharge <= 1) {
          valence = 1;
          hydrogenAmount = 1 - radicalAmount - connectionAmount - absCharge;
        } else {
          valence = 3;
          hydrogenAmount = 3 - radicalAmount - connectionAmount - absCharge;
        }
      }
    } else if (elementGroupNumber === 4) {
      if (label === element_types.AtomLabel.C || label === element_types.AtomLabel.Si || label === element_types.AtomLabel.Ge) {
        valence = 4;
        hydrogenAmount = 4 - radicalAmount - connectionAmount - absCharge;
      } else if (label === element_types.AtomLabel.Sn || label === element_types.AtomLabel.Pb) {
        if (connectionAmount + radicalAmount + absCharge <= 2) {
          valence = 2;
          hydrogenAmount = 2 - radicalAmount - connectionAmount - absCharge;
        } else {
          valence = 4;
          hydrogenAmount = 4 - radicalAmount - connectionAmount - absCharge;
        }
      }
    } else if (elementGroupNumber === 5) {
      if (label === element_types.AtomLabel.N || label === element_types.AtomLabel.P) {
        if (charge === 1) {
          valence = 4;
          hydrogenAmount = 4 - radicalAmount - connectionAmount;
        } else if (charge === 2) {
          valence = 3;
          hydrogenAmount = 3 - radicalAmount - connectionAmount;
        } else if (radicalAmount + connectionAmount + absCharge <= 3) {
          valence = 3;
          hydrogenAmount = 3 - radicalAmount - connectionAmount - absCharge;
        } else {
          valence = 5;
          hydrogenAmount = 5 - radicalAmount - connectionAmount - absCharge;
        }
      } else if (label === element_types.AtomLabel.Bi || label === element_types.AtomLabel.Sb || label === element_types.AtomLabel.As) {
        if (charge === 1) {
          if (radicalAmount + connectionAmount <= 2 && label !== element_types.AtomLabel.As) {
            valence = 2;
            hydrogenAmount = 2 - radicalAmount - connectionAmount;
          } else {
            valence = 4;
            hydrogenAmount = 4 - radicalAmount - connectionAmount;
          }
        } else if (charge === 2) {
          valence = 3;
          hydrogenAmount = 3 - radicalAmount - connectionAmount;
        } else if (radicalAmount + connectionAmount <= 3) {
          valence = 3;
          hydrogenAmount = 3 - radicalAmount - connectionAmount - absCharge;
        } else {
          valence = 5;
          hydrogenAmount = 5 - radicalAmount - connectionAmount - absCharge;
        }
      }
    } else if (elementGroupNumber === 6) {
      if (label === element_types.AtomLabel.O) {
        if (charge >= 1) {
          valence = 3;
          hydrogenAmount = 3 - radicalAmount - connectionAmount;
        } else {
          valence = 2;
          hydrogenAmount = 2 - radicalAmount - connectionAmount - absCharge;
        }
      } else if (label === element_types.AtomLabel.S || label === element_types.AtomLabel.Se || label === element_types.AtomLabel.Po) {
        if (charge === 1) {
          if (connectionAmount <= 3) {
            valence = 3;
            hydrogenAmount = 3 - radicalAmount - connectionAmount;
          } else {
            valence = 5;
            hydrogenAmount = 5 - radicalAmount - connectionAmount;
          }
        } else if (connectionAmount + radicalAmount + absCharge <= 2) {
          valence = 2;
          hydrogenAmount = 2 - radicalAmount - connectionAmount - absCharge;
        } else if (connectionAmount + radicalAmount + absCharge <= 4) {
          valence = 4;
          hydrogenAmount = 4 - radicalAmount - connectionAmount - absCharge;
        } else {
          valence = 6;
          hydrogenAmount = 6 - radicalAmount - connectionAmount - absCharge;
        }
      } else if (label === element_types.AtomLabel.Te) {
        if (charge === -1) {
          if (connectionAmount <= 2) {
            valence = 2;
            hydrogenAmount = 2 - radicalAmount - connectionAmount - absCharge;
          }
        } else if (charge === 0 || charge === 2) {
          if (connectionAmount <= 2) {
            valence = 2;
            hydrogenAmount = 2 - radicalAmount - connectionAmount - absCharge;
          } else if (connectionAmount <= 4) {
            valence = 4;
            hydrogenAmount = 4 - radicalAmount - connectionAmount - absCharge;
          } else if (charge === 0 && connectionAmount <= 6) {
            valence = 6;
            hydrogenAmount = 6 - radicalAmount - connectionAmount - absCharge;
          } else {
            hydrogenAmount = -1;
          }
        }
      }
    } else if (elementGroupNumber === 7) {
      if (label === element_types.AtomLabel.F) {
        valence = 1;
        hydrogenAmount = 1 - radicalAmount - connectionAmount - absCharge;
      } else if (label === element_types.AtomLabel.Cl || label === element_types.AtomLabel.Br || label === element_types.AtomLabel.I || label === element_types.AtomLabel.At) {
        if (charge === 1) {
          if (connectionAmount <= 2) {
            valence = 2;
            hydrogenAmount = 2 - radicalAmount - connectionAmount;
          } else if (connectionAmount === 3 || connectionAmount === 5 || connectionAmount >= 7) {
            hydrogenAmount = -1;
          }
        } else if (charge === 0) {
          if (connectionAmount <= 1) {
            valence = 1;
            hydrogenAmount = 1 - radicalAmount - connectionAmount;
          } else if (connectionAmount === 2 || connectionAmount === 4 || connectionAmount === 6) {
            if (radicalAmount === 1) {
              valence = connectionAmount;
            } else {
              hydrogenAmount = -1;
            }
          } else if (connectionAmount > 7) {
            hydrogenAmount = -1;
          }
        }
      }
    } else if (elementGroupNumber === 8) {
      if (label === element_types.AtomLabel.Pt) {
        if (connectionAmount + radicalAmount + absCharge <= 2) {
          valence = 2;
          hydrogenAmount = 2 - radicalAmount - connectionAmount - absCharge;
        } else if (connectionAmount + radicalAmount + absCharge <= 4) {
          valence = 4;
          hydrogenAmount = 4 - radicalAmount - connectionAmount - absCharge;
        } else {
          hydrogenAmount = -1;
        }
      } else if (connectionAmount + radicalAmount + absCharge === 0) {
        valence = 1;
      } else {
        hydrogenAmount = -1;
      }
    }
    return {
      valence,
      hydrogenAmount
    };
  }
}

exports.Atom = Atom;
//# sourceMappingURL=CoreAtom.js.map
