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

class TextUpdate extends BaseOperation.BaseOperation {
  data;
  constructor(id, content) {
    super(OperationType.OperationType.TEXT_UPDATE);
    this.data = {
      id,
      content
    };
  }
  execute(restruct) {
    if (this.data.shouldSkip) {
      return;
    }
    const {
      id,
      content
    } = this.data;
    const text = restruct.molecule.texts.get(id);
    if (text) {
      this.data.previousContent = text.content;
      text.content = content;
    }
    BaseOperation.BaseOperation.invalidateItem(restruct, 'texts', id, 1);
  }
  invert() {
    if (this.data.shouldSkip) {
      const inverted = new TextUpdate(this.data.id, this.data.content);
      inverted.data.previousContent = this.data.previousContent ?? this.data.content;
      inverted.data.shouldSkip = true;
      return inverted;
    }
    if (this.data.previousContent === undefined) {
      const inverted = new TextUpdate(this.data.id, this.data.content);
      inverted.data.previousContent = this.data.content;
      inverted.data.shouldSkip = true;
      return inverted;
    }
    const inverted = new TextUpdate(this.data.id, this.data.previousContent);
    inverted.data.previousContent = this.data.content;
    return inverted;
  }
  isDummy(restruct) {
    if (!restruct) return false;
    const text = restruct.molecule.texts.get(this.data.id);
    if (!text) return false;
    return text.content === this.data.content;
  }
}

exports.TextUpdate = TextUpdate;
//# sourceMappingURL=TextUpdate.js.map
