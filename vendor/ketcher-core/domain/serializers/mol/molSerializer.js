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

var molfile = require('./molfile.js');
require('../../../utilities/runAsyncAction.js');
var KetcherLogger = require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
var ketSerializer = require('../ket/ketSerializer.js');

class MolSerializer {
  static DefaultOptions = {
    badHeaderRecover: false,
    ignoreErrors: false,
    noRgroups: false,
    preserveIndigoDesc: false,
    reactionRelayout: false
  };
  options;
  constructor(options) {
    this.options = {
      ...MolSerializer.DefaultOptions,
      ...options
    };
  }
  deserialize(content) {
    const molfile$1 = new molfile.Molfile();
    const lines = content?.split(/\r\n|[\n\r]/g);
    const parseCTFileParams = {
      molfileLines: lines,
      shouldReactionRelayout: this.options.reactionRelayout,
      ignoreChiralFlag: this.options.ignoreChiralFlag
    };
    try {
      return molfile$1.parseCTFile(parseCTFileParams);
    } catch (error) {
      KetcherLogger.KetcherLogger.error('molSerializer::MolSerializer::deserialize', error);
      if (this.options.badHeaderRecover) {
        try {
          return molfile$1.parseCTFile({
            ...parseCTFileParams,
            molfileLines: lines.slice(1)
          });
        } catch (extraLineError) {
          KetcherLogger.KetcherLogger.error('molSerializer::MolSerializer::deserialize', extraLineError);
        }
        try {
          return molfile$1.parseCTFile({
            ...parseCTFileParams,
            molfileLines: [''].concat(lines)
          });
        } catch (missingFirstLineError) {
          KetcherLogger.KetcherLogger.error('molSerializer::MolSerializer::deserialize', missingFirstLineError);
        }
      }
      throw error;
    }
  }
  serialize(_struct) {
    const struct = ketSerializer.KetSerializer.removeLeavingGroupsFromConnectedAtoms(_struct);
    return new molfile.Molfile().saveMolecule(struct, this.options.ignoreErrors, this.options.noRgroups, this.options.preserveIndigoDesc);
  }
}

exports.MolSerializer = MolSerializer;
//# sourceMappingURL=molSerializer.js.map
