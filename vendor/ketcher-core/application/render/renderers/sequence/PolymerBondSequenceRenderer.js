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

require('../../../../utilities/runAsyncAction.js');
require('../../../../utilities/KetcherLogger.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');
var assert = require('../../../../utilities/assert.js');
var BaseSequenceRenderer = require('./BaseSequenceRenderer.js');
var vec2 = require('../../../../domain/entities/vec2.js');
var constants = require('../constants.js');
var BaseSequenceItemRenderer = require('./BaseSequenceItemRenderer.js');
var HydrogenBond = require('../../../../domain/entities/HydrogenBond.js');

class PolymerBondSequenceRenderer extends BaseSequenceRenderer.BaseSequenceRenderer {
  polymerBond;
  firstNode;
  secondNode;
  selectionElement;
  constructor(polymerBond, firstNode, secondNode) {
    super(polymerBond);
    this.polymerBond = polymerBond;
    this.firstNode = firstNode;
    this.secondNode = secondNode;
  }
  get isHydrogenBond() {
    return this.polymerBond instanceof HydrogenBond.HydrogenBond;
  }
  get firstMonomer() {
    return this.firstNode?.monomer || this.polymerBond.firstMonomer;
  }
  get secondMonomer() {
    return this.secondNode?.monomer || this.polymerBond.secondMonomer;
  }
  get areMonomersOnSameRow() {
    assert.assert(this.firstMonomer.renderer instanceof BaseSequenceItemRenderer.BaseSequenceItemRenderer);
    assert.assert(this.secondMonomer?.renderer instanceof BaseSequenceItemRenderer.BaseSequenceItemRenderer);
    return this.firstMonomer.renderer?.scaledMonomerPositionForSequence.y === this.secondMonomer?.renderer?.scaledMonomerPositionForSequence.y;
  }
  get scaledPosition() {
    assert.assert(this.firstMonomer.renderer instanceof BaseSequenceItemRenderer.BaseSequenceItemRenderer);
    assert.assert(this.secondMonomer?.renderer instanceof BaseSequenceItemRenderer.BaseSequenceItemRenderer);
    const firstMonomerY = this.firstMonomer.renderer.scaledMonomerPositionForSequence.y;
    const firstMonomerX = this.firstMonomer.renderer.scaledMonomerPositionForSequence.x;
    const secondMonomerY = this.secondMonomer.renderer.scaledMonomerPositionForSequence.y;
    const secondMonomerX = this.secondMonomer.renderer.scaledMonomerPositionForSequence.x;
    return {
      startPosition: new vec2.Vec2(firstMonomerX, firstMonomerY),
      endPosition: new vec2.Vec2(secondMonomerX, secondMonomerY)
    };
  }
  get center() {
    return vec2.Vec2.centre(new vec2.Vec2(this.scaledPosition.startPosition.x + 6, this.mainLineY.mainLineY1), new vec2.Vec2(this.scaledPosition.startPosition.x + 6, this.mainLineY.mainLineY2));
  }
  get mainLineY() {
    const mainLineY1 = this.scaledPosition.startPosition.y - (this.scaledPosition.startPosition.y > this.scaledPosition.endPosition.y ? 15 : -3) + (this.areMonomersOnSameRow ? -25 : 0);
    const mainLineY2 = this.scaledPosition.endPosition.y - (this.scaledPosition.endPosition.y > this.scaledPosition.startPosition.y ? 15 : -3) + (this.areMonomersOnSameRow ? -25 : 0);
    return {
      mainLineY1,
      mainLineY2
    };
  }
  show() {
    this.rootElement = this.canvas.insert('g', `:first-child`).data([this]);
    this.rootElement?.append('path').attr('stroke', 'black').attr('fill', 'none').attr('d', this.getBondPath()).attr('stroke-dasharray', this.isHydrogenBond ? '2' : '0');
  }
  drawSelection() {
    assert.assert(this.rootElement);
    if (this.polymerBond.selected) {
      this.selectionElement?.remove();
      this.selectionElement = this.rootElement?.insert('path', ':first-child').attr('stroke', constants.SELECTION_COLOR).attr('stroke-width', '6').attr('fill', 'none');
      this.selectionElement.attr('d', this.getBondPath());
    } else {
      this.selectionElement?.remove();
    }
  }
  getBondPath() {
    let path;
    if (this.areMonomersOnSameRow) {
      path = `M ${this.scaledPosition.startPosition.x + 6},
      ${this.mainLineY.mainLineY1 + 5} 
      L ${this.scaledPosition.startPosition.x + 6}, ${this.mainLineY.mainLineY1} 
      L ${this.scaledPosition.endPosition.x + 6}, ${this.mainLineY.mainLineY2}
      L ${this.scaledPosition.endPosition.x + 6}, ${this.mainLineY.mainLineY2 + 5}`;
    } else {
      path = `M ${this.scaledPosition.startPosition.x + 6}, ${this.mainLineY.mainLineY1} L ${this.scaledPosition.endPosition.x + 6}, ${this.mainLineY.mainLineY2}`;
    }
    return path;
  }
  moveStart() {
  }
  moveEnd() {
  }
  get isSnake() {
    return false;
  }
  isMonomersOnSameHorizontalLine() {
    return false;
  }
}

exports.PolymerBondSequenceRenderer = PolymerBondSequenceRenderer;
//# sourceMappingURL=PolymerBondSequenceRenderer.js.map
