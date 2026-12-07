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
import { DrawingEntity } from './DrawingEntity.modern.js';
import { BondType } from './CoreBond.modern.js';
import { Elements } from '../constants/elements.modern.js';
import { AtomLabel } from '../constants/element.types.modern.js';
import '../constants/generics.modern.js';
import '../constants/chains.modern.js';
import '../constants/monomers.modern.js';
import { isNumber } from 'lodash';
import { MonomerToAtomBond } from './MonomerToAtomBond.modern.js';

var AtomRadical;
(function (AtomRadical) {
  AtomRadical[AtomRadical["None"] = 0] = "None";
  AtomRadical[AtomRadical["Single"] = 1] = "Single";
  AtomRadical[AtomRadical["Doublet"] = 2] = "Doublet";
  AtomRadical[AtomRadical["Triplet"] = 3] = "Triplet";
})(AtomRadical || (AtomRadical = {}));
class Atom extends DrawingEntity {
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
    return this.label === AtomLabel.C;
  }
  calculateConnections() {
    let connectionsAmount = 0;
    for (const bond of this.bonds) {
      if (bond instanceof MonomerToAtomBond) {
        connectionsAmount += 1;
      } else {
        switch (bond.type) {
          case BondType.Single:
            connectionsAmount += 1;
            break;
          case BondType.Double:
            connectionsAmount += 2;
            break;
          case BondType.Triple:
            connectionsAmount += 3;
            break;
          case BondType.Dative:
          case BondType.Hydrogen:
            break;
          case BondType.Aromatic:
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
    return isNumber(this.properties.radical) && this.properties.radical !== 0;
  }
  get hasCharge() {
    return isNumber(this.properties.charge) && this.properties.charge !== 0;
  }
  get hasExplicitValence() {
    return isNumber(this.properties.explicitValence) && this.properties.explicitValence !== -1;
  }
  get hasExplicitIsotope() {
    return isNumber(this.properties.isotope) && this.properties.isotope >= 0;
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
      case AtomRadical.Single:
      case AtomRadical.Triplet:
        return 2;
      case AtomRadical.Doublet:
        return 1;
      default:
        return 0;
    }
  }
  get valenceWithoutHydrogen() {
    const charge = this.properties.charge ?? 0;
    const label = this.label;
    const element = Elements.get(this.label);
    const elementGroupNumber = element?.group;
    const radicalAmount = this.radicalAmount;
    const connectionAmount = this.calculateConnections();
    const absoluteCharge = Math.abs(charge);
    if (elementGroupNumber === 3) {
      if (label === AtomLabel.B || label === AtomLabel.Al || label === AtomLabel.Ga || label === AtomLabel.In) {
        if (charge === -1) {
          if (radicalAmount + connectionAmount <= 4) {
            return radicalAmount + connectionAmount;
          }
        }
      }
    } else if (elementGroupNumber === 5) {
      if (label === AtomLabel.N || label === AtomLabel.P || label === AtomLabel.Sb || label === AtomLabel.Bi || label === AtomLabel.As) {
        if (charge === 1 || charge === 2) {
          return radicalAmount + connectionAmount;
        }
      }
    } else if (elementGroupNumber === 6) {
      if (label === AtomLabel.O) {
        if (charge >= 1) {
          return radicalAmount + connectionAmount;
        }
      } else if (label === AtomLabel.S || label === AtomLabel.Se || label === AtomLabel.Po) {
        if (charge === 1) {
          return radicalAmount + connectionAmount;
        }
      }
    } else if (elementGroupNumber === 7) {
      if (label === AtomLabel.Cl || label === AtomLabel.Br || label === AtomLabel.I || label === AtomLabel.At) {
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
    const element = Elements.get(label);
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
      if (label === AtomLabel.D || label === AtomLabel.T) {
        valence = 1;
        hydrogenAmount = 1 - radicalAmount - connectionAmount - absCharge;
      }
    } else if (elementGroupNumber === 1) {
      if (label === AtomLabel.H || label === AtomLabel.Li || label === AtomLabel.Na || label === AtomLabel.K || label === AtomLabel.Rb || label === AtomLabel.Cs || label === AtomLabel.Fr) {
        valence = 1;
        hydrogenAmount = 1 - radicalAmount - connectionAmount - absCharge;
      }
    } else if (elementGroupNumber === 2) {
      if (connectionAmount + radicalAmount + absCharge === 2 || connectionAmount + radicalAmount + absCharge === 0) {
        valence = 2;
      } else hydrogenAmount = -1;
    } else if (elementGroupNumber === 3) {
      if (label === AtomLabel.B || label === AtomLabel.Al || label === AtomLabel.Ga || label === AtomLabel.In) {
        if (charge === -1) {
          valence = 4;
          hydrogenAmount = 4 - radicalAmount - connectionAmount;
        } else {
          valence = 3;
          hydrogenAmount = 3 - radicalAmount - connectionAmount - absCharge;
        }
      } else if (label === AtomLabel.Tl) {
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
      if (label === AtomLabel.C || label === AtomLabel.Si || label === AtomLabel.Ge) {
        valence = 4;
        hydrogenAmount = 4 - radicalAmount - connectionAmount - absCharge;
      } else if (label === AtomLabel.Sn || label === AtomLabel.Pb) {
        if (connectionAmount + radicalAmount + absCharge <= 2) {
          valence = 2;
          hydrogenAmount = 2 - radicalAmount - connectionAmount - absCharge;
        } else {
          valence = 4;
          hydrogenAmount = 4 - radicalAmount - connectionAmount - absCharge;
        }
      }
    } else if (elementGroupNumber === 5) {
      if (label === AtomLabel.N || label === AtomLabel.P) {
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
      } else if (label === AtomLabel.Bi || label === AtomLabel.Sb || label === AtomLabel.As) {
        if (charge === 1) {
          if (radicalAmount + connectionAmount <= 2 && label !== AtomLabel.As) {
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
      if (label === AtomLabel.O) {
        if (charge >= 1) {
          valence = 3;
          hydrogenAmount = 3 - radicalAmount - connectionAmount;
        } else {
          valence = 2;
          hydrogenAmount = 2 - radicalAmount - connectionAmount - absCharge;
        }
      } else if (label === AtomLabel.S || label === AtomLabel.Se || label === AtomLabel.Po) {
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
      } else if (label === AtomLabel.Te) {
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
      if (label === AtomLabel.F) {
        valence = 1;
        hydrogenAmount = 1 - radicalAmount - connectionAmount - absCharge;
      } else if (label === AtomLabel.Cl || label === AtomLabel.Br || label === AtomLabel.I || label === AtomLabel.At) {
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
      if (label === AtomLabel.Pt) {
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

export { Atom, AtomRadical };
//# sourceMappingURL=CoreAtom.modern.js.map
