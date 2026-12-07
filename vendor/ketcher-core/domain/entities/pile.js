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

class Pile extends Set {
  find(predicate) {
    for (const item of this) {
      if (predicate(item)) return item;
    }
    return null;
  }
  equals(setB) {
    return this.isSuperset(setB) && setB.isSuperset(this);
  }
  isSuperset(subset) {
    for (const item of subset) {
      if (!this.has(item)) return false;
    }
    return true;
  }
  filter(expression) {
    return new Pile(Array.from(this).filter(expression));
  }
  union(setB) {
    const result = new Pile();
    for (const item of this) result.add(item);
    for (const item of setB) result.add(item);
    return result;
  }
  intersection(setB) {
    const result = new Pile();
    for (const item of this) {
      if (setB.has(item)) {
        result.add(item);
      }
    }
    return result;
  }
  static unionIntersections(sets) {
    let unionized = false;
    const setsToReturn = sets.reduce((prevSets, curSet) => {
      let isCurSetMerged = false;
      const newSets = prevSets.map(set => {
        const intersec = set.intersection(curSet);
        if (intersec.size > 0) {
          unionized = true;
          isCurSetMerged = true;
          return set.union(curSet);
        }
        return set;
      });
      if (!isCurSetMerged) newSets.push(curSet);
      return newSets;
    }, new Array());
    return unionized ? Pile.unionIntersections(setsToReturn) : setsToReturn;
  }
}

exports.Pile = Pile;
//# sourceMappingURL=pile.js.map
