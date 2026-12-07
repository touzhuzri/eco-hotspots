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
import './formatters/formatProperties.modern.js';
import './formatters/structFormatter.types.modern.js';
import { FormatterFactory } from './formatters/formatterFactory.modern.js';
import '../utilities/runAsyncAction.modern.js';
import '../utilities/KetcherLogger.modern.js';
import '../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../utilities/clipboardUtils.modern.js';
import { assert } from '../utilities/assert.modern.js';
import './formatters/types/ket.modern.js';
import { Ketcher } from './ketcher.modern.js';
import { ketcherProvider } from './ketcherProvider.modern.js';
import { SettingsService } from './settings/SettingsService.modern.js';
import { LocalStorageAdapter } from './settings/LocalStorageAdapter.modern.js';
import 'jsonschema';

const DefaultStructServiceOptions = {
  'smart-layout': true,
  'ignore-stereochemistry-errors': true,
  'mass-skip-error-on-pseudoatoms': false,
  'gross-formula-add-rsites': true,
  'aromatize-skip-superatoms': true,
  'dearomatize-on-load': false,
  'ignore-no-chiral-flag': false
};
class KetcherBuilder {
  #structServiceProvider;
  #settingsService;
  #storageAdapter;
  #initialSettings;
  withStructServiceProvider(structServiceProvider) {
    this.#structServiceProvider = structServiceProvider;
    return this;
  }
  withSettingsService(settingsService) {
    this.#settingsService = settingsService;
    return this;
  }
  withStorageAdapter(storageAdapter) {
    this.#storageAdapter = storageAdapter;
    return this;
  }
  withSettings(settings) {
    this.#initialSettings = settings;
    return this;
  }
  async build(serviceOptions) {
    assert(this.#structServiceProvider !== undefined);
    const structServiceProvider = this.#structServiceProvider;
    const mergedServiceOptions = {
      ...DefaultStructServiceOptions,
      ...serviceOptions
    };
    const structService = structServiceProvider.createStructService(mergedServiceOptions);
    let settingsService = this.#settingsService;
    if (!settingsService) {
      settingsService = await SettingsService.getInstance({
        storage: this.#storageAdapter ?? new LocalStorageAdapter(),
        defaults: this.#initialSettings,
        autoSave: true,
        migrateOnLoad: true
      });
    }
    const ketcher = new Ketcher(structService, new FormatterFactory(structService), settingsService);
    structService.addKetcherId(ketcher.id);
    ketcher[structServiceProvider.mode] = true;
    ketcherProvider.addKetcherInstance(ketcher);
    return ketcher;
  }
}

export { DefaultStructServiceOptions, KetcherBuilder };
//# sourceMappingURL=ketcherBuilder.modern.js.map
