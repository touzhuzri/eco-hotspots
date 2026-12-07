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

class FixedPrecisionCoordinates {
  static MULTIPLIER = 10 ** 5;
  value;
  static fromFloatingPrecision(value) {
    return new FixedPrecisionCoordinates(Math.round(value * FixedPrecisionCoordinates.MULTIPLIER));
  }
  constructor(value) {
    this.value = value instanceof FixedPrecisionCoordinates ? value.value : value;
  }
  add(fixedPrecisionValue) {
    return new FixedPrecisionCoordinates(this.value + fixedPrecisionValue.value);
  }
  sub(fixedPrecisionValue) {
    return new FixedPrecisionCoordinates(this.value - fixedPrecisionValue.value);
  }
  multiply(value) {
    const isFixedPrecision = value instanceof FixedPrecisionCoordinates;
    const multiplier = isFixedPrecision ? value.value : value;
    const result = this.value * multiplier;
    return new FixedPrecisionCoordinates(Math.round(isFixedPrecision ? result / FixedPrecisionCoordinates.MULTIPLIER : result));
  }
  divide(value) {
    const isFixedPrecision = value instanceof FixedPrecisionCoordinates;
    const delimiter = isFixedPrecision ? value.value : value;
    const result = this.value / delimiter;
    return new FixedPrecisionCoordinates(Math.round(isFixedPrecision ? result * FixedPrecisionCoordinates.MULTIPLIER : result));
  }
  getFloatingPrecision() {
    return this.value / FixedPrecisionCoordinates.MULTIPLIER;
  }
}

exports.FixedPrecisionCoordinates = FixedPrecisionCoordinates;
//# sourceMappingURL=fixedPrecision.js.map
