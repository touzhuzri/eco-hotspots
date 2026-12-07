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

var highlight = require('../../../domain/entities/highlight.js');
var BaseOperation = require('./BaseOperation.js');
var OperationType = require('./OperationType.js');

class HighlightAdd extends BaseOperation.BaseOperation {
  data;
  constructor(atoms, bonds, rgroupAttachmentPoints, color, highlightId, outline) {
    super(OperationType.OperationType.ADD_HIGHLIGHT);
    this.data = {
      atoms,
      bonds,
      rgroupAttachmentPoints,
      color,
      highlightId,
      outline
    };
  }
  execute(restruct) {
    const {
      atoms,
      bonds,
      rgroupAttachmentPoints,
      color,
      outline
    } = this.data;
    if (!color) {
      return;
    }
    const struct = restruct.molecule;
    const highlight$1 = new highlight.Highlight({
      atoms,
      bonds,
      rgroupAttachmentPoints,
      color,
      outline
    });
    if (typeof this.data.highlightId === 'number') {
      struct.highlights.set(this.data.highlightId, highlight$1);
    } else {
      this.data.highlightId = struct.highlights.add(highlight$1);
    }
    notifyChanged(restruct, atoms, bonds, rgroupAttachmentPoints);
  }
  invert() {
    const {
      atoms,
      bonds,
      rgroupAttachmentPoints,
      color,
      highlightId
    } = this.data;
    const inverted = new HighlightDelete(highlightId, atoms, bonds, rgroupAttachmentPoints, color);
    return inverted;
  }
}
class HighlightDelete extends BaseOperation.BaseOperation {
  data;
  constructor(highlightId, atoms, bonds, rgroupAttachmentPoints, color) {
    super(OperationType.OperationType.REMOVE_HIGHLIGHT, 5);
    this.data = {
      highlightId,
      atoms: atoms ?? [],
      bonds: bonds ?? [],
      rgroupAttachmentPoints: rgroupAttachmentPoints ?? [],
      color: color ?? 'white'
    };
  }
  execute(restruct) {
    if (typeof this.data.highlightId === 'number') {
      const struct = restruct.molecule;
      const highlightToRemove = struct.highlights.get(this.data.highlightId);
      if (highlightToRemove === undefined) {
        return;
      }
      const {
        atoms,
        bonds,
        color
      } = highlightToRemove;
      this.data.atoms = atoms;
      this.data.bonds = bonds;
      this.data.color = color;
      struct.highlights.delete(this.data.highlightId);
      notifyChanged(restruct, atoms, bonds);
    }
  }
  invert() {
    const {
      atoms,
      bonds,
      rgroupAttachmentPoints,
      color,
      highlightId
    } = this.data;
    const inverted = new HighlightAdd(atoms, bonds, rgroupAttachmentPoints, color, highlightId);
    inverted.data = this.data;
    return inverted;
  }
}
function notifyChanged(restruct, atoms, bonds, rgroupAttachmentPoints) {
  const reAtoms = restruct.atoms;
  const reBonds = restruct.bonds;
  const reRgroupAttachmentPoints = restruct.rgroupAttachmentPoints;
  if (atoms) {
    atoms.forEach(atomId => {
      if (reAtoms.get(atomId) !== undefined) {
        restruct.markAtom(atomId, 1);
      }
    });
  }
  if (bonds) {
    bonds.forEach(bondId => {
      if (reBonds.get(bondId) !== undefined) {
        restruct.markBond(bondId, 1);
      }
    });
  }
  if (rgroupAttachmentPoints) {
    rgroupAttachmentPoints.forEach(rgroupAPid => {
      if (reRgroupAttachmentPoints.get(rgroupAPid) !== undefined) {
        restruct.markRgroupAttachmentPoint(rgroupAPid, 1);
      }
    });
  }
}

exports.HighlightAdd = HighlightAdd;
exports.HighlightDelete = HighlightDelete;
//# sourceMappingURL=highlight.js.map
