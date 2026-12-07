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

var AtomRenderer = require('./AtomRenderer.js');
var BaseRenderer = require('./BaseRenderer.js');
var scale = require('../../../domain/helpers/scale.js');
require('../../../domain/constants/generics.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
var constants = require('./constants.js');
var box2Abs = require('../../../domain/entities/box2Abs.js');
var vec2 = require('../../../domain/entities/vec2.js');
var util = require('../util.js');

class MonomerToAtomBondRenderer extends BaseRenderer.BaseRenderer {
  monomerToAtomBond;
  selectionElement;
  constructor(monomerToAtomBond) {
    super(monomerToAtomBond);
    this.monomerToAtomBond = monomerToAtomBond;
    this.monomerToAtomBond.setRenderer(this);
  }
  get scaledPosition() {
    const startPositionInPixels = scale.Scale.modelToCanvas(this.monomerToAtomBond.startPosition, this.editorSettings);
    const endPositionInPixels = scale.Scale.modelToCanvas(this.monomerToAtomBond.endPosition, this.editorSettings);
    if (this.monomerToAtomBond.atom.baseRenderer instanceof AtomRenderer.AtomRenderer && !this.monomerToAtomBond.atom.baseRenderer.isLabelVisible) {
      return {
        startPosition: startPositionInPixels,
        endPosition: endPositionInPixels
      };
    }
    const atomRenderer = this.monomerToAtomBond.atom.baseRenderer;
    const atomRootBoundingClientRect = atomRenderer.rootBoundingClientRect;
    if (atomRootBoundingClientRect) {
      const atomVisualBBox = new box2Abs.Box2Abs(new vec2.Vec2(atomRootBoundingClientRect.x - atomRenderer.scaledPosition.x, atomRootBoundingClientRect.y - atomRenderer.scaledPosition.y), new vec2.Vec2(atomRootBoundingClientRect.x - atomRenderer.scaledPosition.x + atomRootBoundingClientRect.width, atomRootBoundingClientRect.y - atomRenderer.scaledPosition.y + atomRootBoundingClientRect.height));
      let combinedVisualBBox;
      if (atomRenderer.isLabelVisible && atomRenderer.labelBoundingBox) {
        const labelBBox = atomRenderer.labelBoundingBox;
        combinedVisualBBox = new box2Abs.Box2Abs(new vec2.Vec2(labelBBox.x, labelBBox.y), new vec2.Vec2(labelBBox.x + labelBBox.width, labelBBox.y + labelBBox.height));
      } else {
        combinedVisualBBox = new box2Abs.Box2Abs(new vec2.Vec2(atomVisualBBox.p0.x, atomVisualBBox.p0.y), new vec2.Vec2(atomVisualBBox.p1.x, atomVisualBBox.p1.y));
      }
      const directionX = endPositionInPixels.x - startPositionInPixels.x;
      const directionY = endPositionInPixels.y - startPositionInPixels.y;
      const distance = Math.hypot(directionX, directionY);
      const normalizedDirectionX = directionX / distance;
      const normalizedDirectionY = directionY / distance;
      const bondDirection = new vec2.Vec2(normalizedDirectionX, normalizedDirectionY);
      const rayDirection = bondDirection.negated();
      const shift = util["default"].shiftRayBox(new vec2.Vec2(0, 0), rayDirection, combinedVisualBBox);
      endPositionInPixels.x = endPositionInPixels.x + rayDirection.x * (shift + 6);
      endPositionInPixels.y = endPositionInPixels.y + rayDirection.y * (shift + 6);
    }
    return {
      startPosition: startPositionInPixels,
      endPosition: endPositionInPixels
    };
  }
  show() {
    const atomRenderer = this.monomerToAtomBond.atom.baseRenderer;
    if (!atomRenderer?.rootBoundingClientRect) {
      setTimeout(() => {
        if (this.monomerToAtomBond.renderer === this) {
          this.show();
        }
      }, 10);
      return;
    }
    this.rootElement = this.rootElement || this.canvas.insert('g', `.monomer`).data([this]).attr('data-testid', 'bond').attr('data-bondtype', 'covalent').attr('data-bondid', this.monomerToAtomBond.id).attr('data-frommonomerid', this.monomerToAtomBond.monomer.id).attr('data-toatomid', this.monomerToAtomBond.atom.id).attr('data-fromconnectionpoint', this.monomerToAtomBond.monomer.getAttachmentPointByBond(this.monomerToAtomBond) ?? '').attr('transform', `translate(${this.scaledPosition.startPosition.x}, ${this.scaledPosition.startPosition.y})`);
    this.rootElement?.append('line').attr('x1', 0).attr('y1', 0).attr('x2', this.scaledPosition.endPosition.x - this.scaledPosition.startPosition.x).attr('y2', this.scaledPosition.endPosition.y - this.scaledPosition.startPosition.y).attr('stroke', '#000').attr('stroke-width', this.editorSettings.microModeScale / 20);
    this.appendHover();
  }
  appendHover() {
    this.rootElement?.append('line').attr('x1', 0).attr('y1', 0).attr('x2', this.scaledPosition.endPosition.x - this.scaledPosition.startPosition.x).attr('y2', this.scaledPosition.endPosition.y - this.scaledPosition.startPosition.y).attr('stroke', 'transparent').attr('stroke-width', 10);
  }
  appendHoverAreaElement() {
  }
  drawSelection() {
    if (!this.rootElement) {
      return;
    }
    if (this.monomerToAtomBond.selected) {
      this.appendSelection();
    } else {
      this.removeSelection();
    }
  }
  appendSelection() {
    this.selectionElement = this.rootElement?.insert('line', ':first-child').attr('x1', 0).attr('y1', 0).attr('x2', this.scaledPosition.endPosition.x - this.scaledPosition.startPosition.x).attr('y2', this.scaledPosition.endPosition.y - this.scaledPosition.startPosition.y).attr('stroke', constants.SELECTION_COLOR).attr('stroke-width', 10);
  }
  removeSelection() {
    this.selectionElement?.remove();
    this.selectionElement = undefined;
  }
  move() {
    if (!this.rootElement) {
      return;
    }
    this.remove();
    this.show();
  }
  removeHover() {
    this.hoverElement?.remove();
    this.hoverElement = undefined;
  }
  moveSelection() {
  }
}

exports.MonomerToAtomBondRenderer = MonomerToAtomBondRenderer;
//# sourceMappingURL=MonomerToAtomBondRenderer.js.map
