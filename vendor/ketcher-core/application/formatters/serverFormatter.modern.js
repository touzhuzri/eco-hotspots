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
import { getPropertiesByFormat } from './formatProperties.modern.js';
import '../../utilities/runAsyncAction.modern.js';
import { KetcherLogger } from '../../utilities/KetcherLogger.modern.js';
import '../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../utilities/clipboardUtils.modern.js';
import { SmilesFormatter } from './smilesFormatter.modern.js';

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
    const formatProperties = getPropertiesByFormat(this.#format);
    try {
      const stringifiedStruct = this.#ketSerializer.serialize(struct, drawingEntitiesManager);
      const convertResult = await this.#structService.convert({
        struct: stringifiedStruct,
        output_format: formatProperties.mime
      }, {
        ...this.#options,
        ...formatProperties.options
      });
      return convertResult.struct;
    } catch (e) {
      let message;
      if (e instanceof Error && e.message === 'Server is not compatible') {
        message = `${formatProperties.name} is not supported.`;
      } else {
        const details = e instanceof Error ? e.message : String(e);
        message = `Convert error!\n${details}`;
      }
      KetcherLogger.error('serverFormatter.ts::getStringFromStructureAsync', e);
      throw new Error(message, {
        cause: e
      });
    }
  }
  getCallingMethod(stringifiedStruct, format) {
    if (this.#format === SupportedFormat.smiles) {
      return {
        method: SmilesFormatter.isContainsCoordinates(stringifiedStruct) ? this.#structService.convert : this.#structService.layout,
        struct: stringifiedStruct.trim()
      };
    }
    const withCoords = getPropertiesByFormat(format).supportsCoords;
    const shouldConvert = format === SupportedFormat.idt || withCoords;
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
      output_format: getPropertiesByFormat(SupportedFormat.ket).mime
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
        KetcherLogger.error('serverFormatter.ts::getStructureFromStringAsync', e);
        const details = e instanceof Error ? e.message : String(e);
        throw new Error(`Convert error!\n${details}`, {
          cause: e
        });
      }
      const formatError = this.#format === 'smiles' ? `${getPropertiesByFormat(SupportedFormat.smilesExt).name} and opening of ${getPropertiesByFormat(SupportedFormat.smiles).name}` : getPropertiesByFormat(this.#format).name;
      throw new Error(`${formatError} is not supported in standalone mode.`, {
        cause: e
      });
    }
  }
}

export { ServerFormatter };
//# sourceMappingURL=serverFormatter.modern.js.map
