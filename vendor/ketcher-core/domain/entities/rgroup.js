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

var pile = require('./pile.js');

class RGroup {
  frags;
  resth;
  range;
  ifthen;
  index;
  constructor(atrributes) {
    this.frags = new pile.Pile();
    this.resth = atrributes?.resth ?? false;
    this.range = atrributes?.range ?? '';
    this.ifthen = atrributes?.ifthen ?? 0;
    this.index = atrributes?.index ?? -1;
  }
  static findRGroupByFragment(rgroups, frid) {
    return rgroups.find((_rgid, rgroup) => rgroup.frags.has(frid));
  }
  getAttrs() {
    return {
      resth: this.resth,
      range: this.range,
      ifthen: this.ifthen,
      index: this.index
    };
  }
  clone(fidMap) {
    const ret = new RGroup(this);
    this.frags.forEach(fid => {
      if (!fidMap) {
        ret.frags.add(fid);
      } else {
        const mappedFid = fidMap.get(fid);
        if (mappedFid !== undefined) {
          ret.frags.add(mappedFid);
        }
      }
    });
    return ret;
  }
}

exports.RGroup = RGroup;
//# sourceMappingURL=rgroup.js.map
