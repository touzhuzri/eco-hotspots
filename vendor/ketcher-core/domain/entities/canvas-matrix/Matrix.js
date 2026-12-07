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

class Matrix {
  matrix;
  constructor() {
    this.matrix = [];
  }
  get(x, y) {
    if (!this.matrix[x]) {
      return undefined;
    }
    return this.matrix[x][y];
  }
  getRow(x) {
    return this.matrix[x];
  }
  set(x, y, value) {
    if (!this.matrix[x]) {
      this.matrix[x] = [];
    }
    this.matrix[x][y] = value;
  }
  get height() {
    return this.matrix.length;
  }
  get width() {
    return this.matrix.reduce((max, row) => Math.max(max, row.length), 0);
  }
  forEach(callback) {
    for (let x = 0; x < this.matrix.length; x++) {
      for (let y = 0; y < this.matrix[x]?.length; y++) {
        const value = this.matrix[x][y];
        if (value) {
          callback(value, x, y);
        }
      }
    }
  }
  forEachRightToLeft(callback) {
    for (let x = this.matrix.length - 1; x >= 0; x--) {
      for (let y = this.matrix[x]?.length - 1; y >= 0; y--) {
        const value = this.matrix[x][y];
        if (value) {
          callback(value, x, y);
        }
      }
    }
  }
  forEachBottomToTop(callback) {
    for (let y = this.matrix[0]?.length - 1; y >= 0; y--) {
      for (let x = this.matrix.length - 1; x >= 0; x--) {
        const value = this.matrix[x][y];
        if (value) {
          callback(value, x, y);
        }
      }
    }
  }
}

exports.Matrix = Matrix;
//# sourceMappingURL=Matrix.js.map
