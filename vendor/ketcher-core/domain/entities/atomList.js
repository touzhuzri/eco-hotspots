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

var elements = require('../constants/elements.js');
require('../constants/element.types.js');
require('../constants/generics.js');
require('../constants/chains.js');
require('../constants/monomers.js');

class AtomList {
  notList;
  ids;
  constructor(params) {
    this.notList = params.notList;
    this.ids = params.ids;
  }
  labelList() {
    const labels = [];
    for (const id of this.ids) {
      const currenElement = elements.Elements.get(id);
      if (currenElement) {
        labels.push(currenElement.label);
      }
    }
    return labels;
  }
  label() {
    let label = '[' + this.labelList().join(',') + ']';
    if (this.notList) {
      label = '!' + label;
    }
    return label;
  }
  equals(atomList) {
    const getSortedIds = ids => [...(ids ?? [])].sort((a, b) => a - b).toString();
    return this.notList === atomList.notList && getSortedIds(this.ids) === getSortedIds(atomList.ids);
  }
}

exports.AtomList = AtomList;
//# sourceMappingURL=atomList.js.map
