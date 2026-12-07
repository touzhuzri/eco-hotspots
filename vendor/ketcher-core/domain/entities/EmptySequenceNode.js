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

var EmptySubChain = require('./monomer-chains/EmptySubChain.js');
var EmptyMonomer = require('./EmptyMonomer.js');

class EmptySequenceNode {
  renderer = undefined;
  monomer = new EmptyMonomer.EmptyMonomer();
  monomersCache = [this.monomer];
  get SubChainConstructor() {
    return EmptySubChain.EmptySubChain;
  }
  get firstMonomerInNode() {
    return this.monomer;
  }
  get lastMonomerInNode() {
    return this.monomer;
  }
  get hovered() {
    return false;
  }
  get selected() {
    return false;
  }
  get monomerItem() {
    return {
      props: {
        MonomerNaturalAnalogCode: null
      }
    };
  }
  get monomers() {
    return this.monomersCache;
  }
  setRenderer(renderer) {
    this.renderer = renderer;
    this.monomer.setRenderer(renderer);
  }
  get modified() {
    return false;
  }
}

exports.EmptySequenceNode = EmptySequenceNode;
//# sourceMappingURL=EmptySequenceNode.js.map
