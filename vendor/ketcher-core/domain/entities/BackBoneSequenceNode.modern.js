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
import { EmptySubChain } from './monomer-chains/EmptySubChain.modern.js';
import { EmptyMonomer } from './EmptyMonomer.modern.js';

class BackBoneSequenceNode {
  firstConnectedNode;
  secondConnectedNode;
  renderer = undefined;
  monomer = new EmptyMonomer();
  constructor(firstConnectedNode, secondConnectedNode) {
    this.firstConnectedNode = firstConnectedNode;
    this.secondConnectedNode = secondConnectedNode;
  }
  get SubChainConstructor() {
    return EmptySubChain;
  }
  get firstMonomerInNode() {
    return this.firstConnectedNode.firstMonomerInNode;
  }
  get lastMonomerInNode() {
    return this.firstConnectedNode.lastMonomerInNode;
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
    return [this.monomer];
  }
  setRenderer(renderer) {
    this.renderer = renderer;
    this.monomer.setRenderer(renderer);
  }
  get modified() {
    return false;
  }
}

export { BackBoneSequenceNode };
//# sourceMappingURL=BackBoneSequenceNode.modern.js.map
