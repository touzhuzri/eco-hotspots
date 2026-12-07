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

var generalEnumTypes = require('../../render/restruct/generalEnumTypes.js');
require('../../../utilities/runAsyncAction.js');
var KetcherLogger = require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');

class BaseOperation {
  _inverted;
  type;
  priority;
  data;
  static InverseConstructor;
  constructor(type, priority = 0) {
    this.type = type;
    this.priority = priority;
  }
  execute(_restruct) {
    throw new Error('Operation.execute() is not implemented');
  }
  perform(restruct) {
    this.execute(restruct);
    if (!this._inverted) {
      this._inverted = this.invert();
      this._inverted._inverted = this;
    }
    return this._inverted;
  }
  invert() {
    const InverseConstructor = this.constructor.InverseConstructor;
    if (!InverseConstructor) {
      KetcherLogger.KetcherLogger.error('Operation.invert() is not implemented');
      return this;
    }
    const inverted = new InverseConstructor();
    inverted.data = this.data;
    return inverted;
  }
  isDummy(_restruct) {
    return false;
  }
  static invalidateAtom(restruct, atomId, level = 0) {
    const atom = restruct.atoms.get(atomId);
    if (!atom) {
      return;
    }
    restruct.markAtom(atomId, level ? 1 : 0);
    const halfBonds = restruct.molecule.halfBonds;
    atom.a.neighbors.forEach(halfBondId => {
      if (!halfBonds.has(halfBondId)) {
        return;
      }
      const halfBond = halfBonds.get(halfBondId);
      if (!halfBond) {
        return;
      }
      restruct.markBond(halfBond.bid, 1);
      restruct.markAtom(halfBond.end, 0);
      if (level) {
        BaseOperation.invalidateLoop(restruct, halfBond.bid);
      }
    });
    const fragment = atom.a.fragment;
    const stereoLabelStyle = restruct.render.options.stereoLabelStyle;
    restruct.atoms.forEach((atom, atomId) => {
      if (stereoLabelStyle === generalEnumTypes.StereoLabelStyleType.IUPAC || stereoLabelStyle === generalEnumTypes.StereoLabelStyleType.Classic) {
        if (atom.a.fragment === fragment) restruct.markAtom(atomId, 0);
      }
    });
  }
  static invalidateLoop(restruct, bondId) {
    const bond = restruct.bonds.get(bondId);
    if (!bond?.b.hb1 || !bond.b.hb2) {
      return;
    }
    const halfBond1 = restruct.molecule.halfBonds.get(bond.b.hb1);
    const halfBond2 = restruct.molecule.halfBonds.get(bond.b.hb2);
    const halfBond1Loop = halfBond1?.loop;
    if (halfBond1Loop !== undefined && halfBond1Loop >= 0) {
      restruct.loopRemove(halfBond1Loop);
    }
    const halfBond2Loop = halfBond2?.loop;
    if (halfBond2Loop !== undefined && halfBond2Loop >= 0) {
      restruct.loopRemove(halfBond2Loop);
    }
  }
  static invalidateBond(restruct, bondId) {
    BaseOperation.invalidateLoop(restruct, bondId);
    const bond = restruct.bonds.get(bondId);
    if (!bond) {
      return;
    }
    BaseOperation.invalidateAtom(restruct, bond.b.begin, 0);
    BaseOperation.invalidateAtom(restruct, bond.b.end, 0);
  }
  static invalidateItem(restruct, mapName, id, level = 0) {
    if (mapName === 'atoms') {
      BaseOperation.invalidateAtom(restruct, id, level);
      return;
    }
    if (mapName === 'bonds') {
      BaseOperation.invalidateBond(restruct, id);
      if (level > 0) {
        BaseOperation.invalidateLoop(restruct, id);
      }
      return;
    }
    restruct.markItem(mapName, id, level);
  }
  static invalidateEnhancedFlag(restruct, fragmentId) {
    BaseOperation.invalidateItem(restruct, 'enhancedFlags', fragmentId, 1);
  }
}

exports.BaseOperation = BaseOperation;
exports["default"] = BaseOperation;
//# sourceMappingURL=BaseOperation.js.map
