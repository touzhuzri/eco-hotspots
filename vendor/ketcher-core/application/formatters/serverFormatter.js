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
var formatProperties = require('./formatProperties.js');
require('../../utilities/runAsyncAction.js');
var KetcherLogger = require('../../utilities/KetcherLogger.js');
require('../../utilities/keynorm.js');
require('react-device-detect');
require('../../utilities/clipboardUtils.js');
var smilesFormatter = require('./smilesFormatter.js');

class ServerFormatter {
  #structService;
  #ketSerializer;
  #format;
  #options;
  constructor(structService, ketSerializer, format, options) {
    this.#structService = structService;
    this.#ketSerializer = ketSerializer;
    this.#format = format;
    this.#options = options;
  }
  async getStringFromStructureAsync(struct, drawingEntitiesManager) {
    const formatProperties$1 = formatProperties.getPropertiesByFormat(this.#format);
    try {
      const stringifiedStruct = this.#ketSerializer.serialize(struct, drawingEntitiesManager);
      const convertResult = await this.#structService.convert({
        struct: stringifiedStruct,
        output_format: formatProperties$1.mime
      }, {
        ...this.#options,
        ...formatProperties$1.options
      });
      return convertResult.struct;
    } catch (e) {
      let message;
      if (e instanceof Error && e.message === 'Server is not compatible') {
        message = `${formatProperties$1.name} is not supported.`;
      } else {
        const details = e instanceof Error ? e.message : String(e);
        message = `Convert error!\n${details}`;
      }
      KetcherLogger.KetcherLogger.error('serverFormatter.ts::getStringFromStructureAsync', e);
      throw new Error(message, {
        cause: e
      });
    }
  }
  getCallingMethod(stringifiedStruct, format) {
    if (this.#format === structFormatter_types.SupportedFormat.smiles) {
      return {
        method: smilesFormatter.SmilesFormatter.isContainsCoordinates(stringifiedStruct) ? this.#structService.convert : this.#structService.layout,
        struct: stringifiedStruct.trim()
      };
    }
    const withCoords = formatProperties.getPropertiesByFormat(format).supportsCoords;
    const shouldConvert = format === structFormatter_types.SupportedFormat.idt || withCoords;
    if (shouldConvert) {
      return {
        method: this.#structService.convert,
        struct: stringifiedStruct
      };
    }
    return {
      method: this.#structService.layout,
      struct: stringifiedStruct.trim()
    };
  }
  async getStructureFromStringAsync(stringifiedStruct) {
    const {
      method,
      struct
    } = this.getCallingMethod(stringifiedStruct, this.#format);
    const data = {
      struct,
      output_format: formatProperties.getPropertiesByFormat(structFormatter_types.SupportedFormat.ket).mime
    };
    try {
      const result = await method(data, this.#options);
      const parsedStruct = this.#ketSerializer.deserialize(result.struct);
      if (method === this.#structService.layout) {
        parsedStruct.rescale();
      }
      return parsedStruct;
    } catch (e) {
      if (!(e instanceof Error) || e.message !== 'Server is not compatible') {
        KetcherLogger.KetcherLogger.error('serverFormatter.ts::getStructureFromStringAsync', e);
        const details = e instanceof Error ? e.message : String(e);
        throw new Error(`Convert error!\n${details}`, {
          cause: e
        });
      }
      const formatError = this.#format === 'smiles' ? `${formatProperties.getPropertiesByFormat(structFormatter_types.SupportedFormat.smilesExt).name} and opening of ${formatProperties.getPropertiesByFormat(structFormatter_types.SupportedFormat.smiles).name}` : formatProperties.getPropertiesByFormat(this.#format).name;
      throw new Error(`${formatError} is not supported in standalone mode.`, {
        cause: e
      });
    }
  }
}

exports.ServerFormatter = ServerFormatter;
//# sourceMappingURL=serverFormatter.js.map
