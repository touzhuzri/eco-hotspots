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

var BaseOperation = require('../BaseOperation.js');
var OperationType = require('../OperationType.js');
var reImage = require('../../../render/restruct/reImage.js');
require('../../../../domain/constants/elements.js');
require('../../../../domain/constants/element.types.js');
require('../../../../domain/constants/generics.js');
var image = require('../../../../domain/constants/image.js');
require('../../../../domain/constants/chains.js');
require('../../../../domain/constants/monomers.js');

class ImageUpsert extends BaseOperation.BaseOperation {
  image;
  data;
  constructor(image, id) {
    super(OperationType.OperationType.IMAGE_UPSERT);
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
    reStruct.images.set(id, new reImage.ReImage(item));
    BaseOperation.BaseOperation.invalidateItem(reStruct, image.IMAGE_KEY, id, 1);
  }
  invert() {
    if (this.data.id === undefined) {
      throw new Error('ImageUpsert.invert: operation has not been executed');
    }
    return new ImageDelete(this.data.id);
  }
}
class ImageDelete extends BaseOperation.BaseOperation {
  image;
  data;
  constructor(id) {
    super(OperationType.OperationType.IMAGE_DELETE);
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

exports.ImageDelete = ImageDelete;
exports.ImageUpsert = ImageUpsert;
//# sourceMappingURL=imageUpsertDelete.js.map
