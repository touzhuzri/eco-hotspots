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
import { Molfile } from './molfile.modern.js';
import '../../../utilities/runAsyncAction.modern.js';
import { KetcherLogger } from '../../../utilities/KetcherLogger.modern.js';
import '../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../utilities/clipboardUtils.modern.js';
import { KetSerializer } from '../ket/ketSerializer.modern.js';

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
    const molfile = new Molfile();
    const lines = content?.split(/\r\n|[\n\r]/g);
    const parseCTFileParams = {
      molfileLines: lines,
      shouldReactionRelayout: this.options.reactionRelayout,
      ignoreChiralFlag: this.options.ignoreChiralFlag
    };
    try {
      return molfile.parseCTFile(parseCTFileParams);
    } catch (error) {
      KetcherLogger.error('molSerializer::MolSerializer::deserialize', error);
      if (this.options.badHeaderRecover) {
        try {
          return molfile.parseCTFile({
            ...parseCTFileParams,
            molfileLines: lines.slice(1)
          });
        } catch (extraLineError) {
          KetcherLogger.error('molSerializer::MolSerializer::deserialize', extraLineError);
        }
        try {
          return molfile.parseCTFile({
            ...parseCTFileParams,
            molfileLines: [''].concat(lines)
          });
        } catch (missingFirstLineError) {
          KetcherLogger.error('molSerializer::MolSerializer::deserialize', missingFirstLineError);
        }
      }
      throw error;
    }
  }
  serialize(_struct) {
    const struct = KetSerializer.removeLeavingGroupsFromConnectedAtoms(_struct);
    return new Molfile().saveMolecule(struct, this.options.ignoreErrors, this.options.noRgroups, this.options.preserveIndigoDesc);
  }
}

export { MolSerializer };
//# sourceMappingURL=molSerializer.modern.js.map
