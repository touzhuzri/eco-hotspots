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
import { SupportedFormat } from './structFormatter.types.modern.js';
import { KetSerializer } from '../../domain/serializers/ket/ketSerializer.modern.js';
import { MolSerializer } from '../../domain/serializers/mol/molSerializer.modern.js';
import { KetFormatter } from './ketFormatter.modern.js';
import { ServerFormatter } from './serverFormatter.modern.js';
import { MolfileV2000Formatter } from './molfileV2000Formatter.modern.js';
import { exceedsMolfileV2000Limit } from './constants.modern.js';

class FormatterFactory {
  #structService;
  constructor(structService) {
    this.#structService = structService;
  }
  separateOptions(options) {
    if (!options) {
      return [{}, {}];
    }
    const {
      reactionRelayout,
      badHeaderRecover,
      ignoreChiralFlag,
      ...structServiceOptions
    } = options;
    const molfileParseOptions = {};
    if (typeof reactionRelayout === 'boolean') {
      molfileParseOptions.reactionRelayout = reactionRelayout;
    }
    if (typeof badHeaderRecover === 'boolean') {
      molfileParseOptions.badHeaderRecover = badHeaderRecover;
    }
    if (typeof ignoreChiralFlag === 'boolean') {
      molfileParseOptions.ignoreChiralFlag = ignoreChiralFlag;
      structServiceOptions['ignore-no-chiral-flag'] = ignoreChiralFlag;
    }
    return [molfileParseOptions, structServiceOptions];
  }
  create(format, options, queryPropertiesAreUsed, struct) {
    const [molSerializerOptions, structServiceOptions] = this.separateOptions(options);
    let formatter;
    const isLoading = struct === undefined;
    const shouldDelegateToIndigo = Boolean(queryPropertiesAreUsed) || isLoading && Boolean(structServiceOptions['dearomatize-on-load']);
    switch (format) {
      case SupportedFormat.ket:
        formatter = new KetFormatter(new KetSerializer());
        break;
      case SupportedFormat.mol:
        if (shouldDelegateToIndigo) {
          formatter = new ServerFormatter(this.#structService, new KetSerializer(), format, structServiceOptions);
        } else if (struct && exceedsMolfileV2000Limit(struct)) {
          formatter = new ServerFormatter(this.#structService, new KetSerializer(), SupportedFormat.molAuto, structServiceOptions);
        } else {
          formatter = new MolfileV2000Formatter(new MolSerializer(molSerializerOptions));
        }
        break;
      case SupportedFormat.cml:
      case SupportedFormat.inChIAuxInfo:
      case SupportedFormat.inChI:
      case SupportedFormat.inChIKey:
      case SupportedFormat.molV3000:
      case SupportedFormat.smiles:
      case SupportedFormat.rxnV3000:
      case SupportedFormat.smilesExt:
      case SupportedFormat.smarts:
      case SupportedFormat.cdxml:
      case SupportedFormat.cdx:
      case SupportedFormat.binaryCdx:
      case SupportedFormat.unknown:
      case SupportedFormat.rxn:
      default:
        formatter = new ServerFormatter(this.#structService, new KetSerializer(), format, structServiceOptions);
    }
    return formatter;
  }
}

export { FormatterFactory };
//# sourceMappingURL=formatterFactory.modern.js.map
