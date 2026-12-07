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

class KetcherProvider {
  ketcherInstances = new Map();
  addKetcherInstance(instance) {
    this.ketcherInstances.set(instance.id, instance);
  }
  removeKetcherInstance(id) {
    this.ketcherInstances.delete(id);
  }
  getIndexById(id) {
    return Array.from(this.ketcherInstances.keys()).indexOf(id);
  }
  getKetcher(id) {
    if (!id) {
      return [...this.ketcherInstances.values()][this.ketcherInstances.size - 1];
    }
    const ketcher = this.ketcherInstances.get(id);
    if (!ketcher) {
      throw new Error(`couldn't find ketcher instance ${id}`);
    }
    return ketcher;
  }
}
const ketcherProvider = new KetcherProvider();

exports.ketcherProvider = ketcherProvider;
//# sourceMappingURL=ketcherProvider.js.map
