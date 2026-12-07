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
class MonomerSequenceNode {
  monomer;
  monomersCache = [];
  constructor(monomer) {
    this.monomer = monomer;
    this.monomersCache = [monomer];
  }
  get SubChainConstructor() {
    return this.monomer.SubChainConstructor;
  }
  get firstMonomerInNode() {
    return this.monomer;
  }
  get lastMonomerInNode() {
    return this.monomer;
  }
  get monomers() {
    return this.monomersCache;
  }
  get renderer() {
    return this.monomer.renderer;
  }
  get modified() {
    return this.monomer.isModification;
  }
}

export { MonomerSequenceNode };
//# sourceMappingURL=MonomerSequenceNode.modern.js.map
