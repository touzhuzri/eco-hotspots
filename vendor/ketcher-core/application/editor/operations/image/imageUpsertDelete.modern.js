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
import { BaseOperation } from '../BaseOperation.modern.js';
import { OperationType } from '../OperationType.modern.js';
import { ReImage } from '../../../render/restruct/reImage.modern.js';
import '../../../../domain/constants/elements.modern.js';
import '../../../../domain/constants/element.types.modern.js';
import '../../../../domain/constants/generics.modern.js';
import { IMAGE_KEY } from '../../../../domain/constants/image.modern.js';
import '../../../../domain/constants/chains.modern.js';
import '../../../../domain/constants/monomers.modern.js';

class ImageUpsert extends BaseOperation {
  image;
  data;
  constructor(image, id) {
    super(OperationType.IMAGE_UPSERT);
    this.image = image;
    this.data = {
      id
    };
  }
  execute(reStruct) {
    const struct = reStruct.molecule;
    const id = this.data.id ?? struct.images.newId();
    this.data.id = id;
    const item = this.image.clone();
    struct.images.set(id, item);
    reStruct.images.set(id, new ReImage(item));
    BaseOperation.invalidateItem(reStruct, IMAGE_KEY, id, 1);
  }
  invert() {
    if (this.data.id === undefined) {
      throw new Error('ImageUpsert.invert: operation has not been executed');
    }
    return new ImageDelete(this.data.id);
  }
}
class ImageDelete extends BaseOperation {
  image;
  data;
  constructor(id) {
    super(OperationType.IMAGE_DELETE);
    this.data = {
      id
    };
  }
  execute(reStruct) {
    const reImage = reStruct.images.get(this.data.id);
    if (!reImage) {
      return;
    }
    this.image = reImage.image.clone();
    reStruct.clearVisel(reImage.visel);
    reStruct.markItemRemoved();
    reStruct.images.delete(this.data.id);
    reStruct.molecule.images.delete(this.data.id);
  }
  invert() {
    if (!this.image) {
      throw new Error('ImageDelete.invert: operation has not been executed');
    }
    return new ImageUpsert(this.image, this.data.id);
  }
}

export { ImageDelete, ImageUpsert };
//# sourceMappingURL=imageUpsertDelete.modern.js.map
