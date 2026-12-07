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
import { BaseMicromoleculeEntity } from './BaseMicromoleculeEntity.modern.js';

class RGroupAttachmentPoint extends BaseMicromoleculeEntity {
  atomId;
  type;
  constructor(atomId, type, initiallySelected) {
    super(initiallySelected);
    this.atomId = atomId;
    this.type = type;
  }
  clone(atomToNewAtom) {
    const newAtomId = atomToNewAtom?.get(this.atomId);
    return new RGroupAttachmentPoint(newAtomId ?? this.atomId, this.type, this.initiallySelected);
  }
}

export { RGroupAttachmentPoint };
//# sourceMappingURL=rgroupAttachmentPoint.modern.js.map
