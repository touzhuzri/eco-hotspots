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
import { BaseMonomer } from './BaseMonomer.modern.js';
import { EmptySubChain } from './monomer-chains/EmptySubChain.modern.js';
import { Struct } from './struct.modern.js';

function getEmptyMonomerItem() {
  return {
    label: '',
    struct: new Struct(),
    props: {
      MonomerNaturalAnalogCode: '',
      MonomerName: '',
      Name: ''
    }
  };
}
class EmptyMonomer extends BaseMonomer {
  constructor() {
    super(getEmptyMonomerItem(), undefined, {
      generateId: false
    });
  }
  getValidSourcePoint() {
    return undefined;
  }
  getValidTargetPoint() {
    return undefined;
  }
  get SubChainConstructor() {
    return EmptySubChain;
  }
  isMonomerTypeDifferentForChaining() {
    return true;
  }
}

export { EmptyMonomer };
//# sourceMappingURL=EmptyMonomer.modern.js.map
