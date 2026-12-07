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
import '../../../../utilities/runAsyncAction.modern.js';
import '../../../../utilities/KetcherLogger.modern.js';
import '../../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../../utilities/clipboardUtils.modern.js';
import { assert } from '../../../../utilities/assert.modern.js';
import { BaseSequenceRenderer } from './BaseSequenceRenderer.modern.js';
import { Vec2 } from '../../../../domain/entities/vec2.modern.js';
import { BaseSequenceItemRenderer } from './BaseSequenceItemRenderer.modern.js';

class MonomerToAtomBondSequenceRenderer extends BaseSequenceRenderer {
  monomerToAtomBond;
  monomerNode;
  constructor(monomerToAtomBond, monomerNode) {
    super(monomerToAtomBond);
    this.monomerToAtomBond = monomerToAtomBond;
    this.monomerNode = monomerNode;
    this.monomerToAtomBond.setRenderer(this);
  }
  get monomer() {
    return this.monomerNode.monomer;
  }
  get atom() {
    return this.monomerToAtomBond.atom;
  }
  get scaledPosition() {
    assert(this.monomer.renderer instanceof BaseSequenceItemRenderer);
    const monomerY = this.monomer.renderer.scaledMonomerPositionForSequence.y;
    const monomerX = this.monomer.renderer.scaledMonomerPositionForSequence.x;
    const atomY = this.atom.renderer?.center.y;
    const atomX = this.atom.renderer?.center.x;
    return {
      startPosition: new Vec2(monomerX, monomerY),
      endPosition: new Vec2(atomX, atomY)
    };
  }
  get center() {
    return Vec2.centre(new Vec2(this.scaledPosition.startPosition.x + 6, this.mainLineY.mainLineY1), new Vec2(this.scaledPosition.startPosition.x + 6, this.mainLineY.mainLineY2));
  }
  get mainLineY() {
    const mainLineY1 = this.scaledPosition.startPosition.y - (this.scaledPosition.startPosition.y > this.scaledPosition.endPosition.y ? 15 : -3);
    const mainLineY2 = this.scaledPosition.endPosition.y;
    return {
      mainLineY1,
      mainLineY2
    };
  }
  show() {
    this.rootElement = this.canvas.insert('g', `:first-child`).data([this]);
    this.rootElement?.append('path').attr('stroke', 'black').attr('fill', 'none').attr('d', this.getBondPath());
  }
  getBondPath() {
    return `M ${this.scaledPosition.startPosition.x + 6}, ${this.mainLineY.mainLineY1} L ${this.scaledPosition.endPosition.x}, ${this.mainLineY.mainLineY2}`;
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

export { MonomerToAtomBondSequenceRenderer };
//# sourceMappingURL=MonomerToAtomBondSequenceRenderer.modern.js.map
