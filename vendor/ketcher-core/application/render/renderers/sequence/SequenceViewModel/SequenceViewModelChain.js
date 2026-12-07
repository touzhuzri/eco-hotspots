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

var EmptySequenceNode = require('../../../../../domain/entities/EmptySequenceNode.js');

class SequenceViewModelChain {
  rows = [];
  get lastRow() {
    return this.rows[this.rows.length - 1];
  }
  get lastNode() {
    return this.lastRow.sequenceViewModelItems[this.lastRow.sequenceViewModelItems.length - 1];
  }
  get firstRow() {
    return this.rows[0];
  }
  get firstNode() {
    return this.firstRow.sequenceViewModelItems[0];
  }
  get nodes() {
    return this.rows.reduce((acc, row) => acc.concat(row.sequenceViewModelItems), []);
  }
  get length() {
    return this.nodes.length;
  }
  get hasAntisense() {
    return this.rows.some(row => row.sequenceViewModelItems.some(node => node.antisenseNode && !(node.antisenseNode instanceof EmptySequenceNode.EmptySequenceNode)));
  }
  get isNewSequenceChain() {
    return this.length === 1 && this.firstNode.senseNode instanceof EmptySequenceNode.EmptySequenceNode;
  }
  addRow(row) {
    this.rows.push(row);
  }
  forEachNode(callback) {
    let nodeIndexInChain = 0;
    this.rows.forEach(row => {
      row.sequenceViewModelItems.forEach(node => {
        callback(node, nodeIndexInChain);
        nodeIndexInChain++;
      });
    });
  }
  forEachRow(callback) {
    this.rows.forEach((row, rowIndex) => {
      callback(row, rowIndex);
    });
  }
}

exports.SequenceViewModelChain = SequenceViewModelChain;
//# sourceMappingURL=SequenceViewModelChain.js.map
