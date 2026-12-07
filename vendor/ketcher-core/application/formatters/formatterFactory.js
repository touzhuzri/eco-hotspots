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

var structFormatter_types = require('./structFormatter.types.js');
var ketSerializer = require('../../domain/serializers/ket/ketSerializer.js');
var molSerializer = require('../../domain/serializers/mol/molSerializer.js');
var ketFormatter = require('./ketFormatter.js');
var serverFormatter = require('./serverFormatter.js');
var molfileV2000Formatter = require('./molfileV2000Formatter.js');
var constants = require('./constants.js');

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
      case structFormatter_types.SupportedFormat.ket:
        formatter = new ketFormatter.KetFormatter(new ketSerializer.KetSerializer());
        break;
      case structFormatter_types.SupportedFormat.mol:
        if (shouldDelegateToIndigo) {
          formatter = new serverFormatter.ServerFormatter(this.#structService, new ketSerializer.KetSerializer(), format, structServiceOptions);
        } else if (struct && constants.exceedsMolfileV2000Limit(struct)) {
          formatter = new serverFormatter.ServerFormatter(this.#structService, new ketSerializer.KetSerializer(), structFormatter_types.SupportedFormat.molAuto, structServiceOptions);
        } else {
          formatter = new molfileV2000Formatter.MolfileV2000Formatter(new molSerializer.MolSerializer(molSerializerOptions));
        }
        break;
      case structFormatter_types.SupportedFormat.cml:
      case structFormatter_types.SupportedFormat.inChIAuxInfo:
      case structFormatter_types.SupportedFormat.inChI:
      case structFormatter_types.SupportedFormat.inChIKey:
      case structFormatter_types.SupportedFormat.molV3000:
      case structFormatter_types.SupportedFormat.smiles:
      case structFormatter_types.SupportedFormat.rxnV3000:
      case structFormatter_types.SupportedFormat.smilesExt:
      case structFormatter_types.SupportedFormat.smarts:
      case structFormatter_types.SupportedFormat.cdxml:
      case structFormatter_types.SupportedFormat.cdx:
      case structFormatter_types.SupportedFormat.binaryCdx:
      case structFormatter_types.SupportedFormat.unknown:
      case structFormatter_types.SupportedFormat.rxn:
      default:
        formatter = new serverFormatter.ServerFormatter(this.#structService, new ketSerializer.KetSerializer(), format, structServiceOptions);
    }
    return formatter;
  }
}

exports.FormatterFactory = FormatterFactory;
//# sourceMappingURL=formatterFactory.js.map
