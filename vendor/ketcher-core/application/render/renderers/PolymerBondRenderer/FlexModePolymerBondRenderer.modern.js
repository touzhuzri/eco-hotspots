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
import { editorEvents } from '../../../editor/editorEvents.modern.js';
import { SELECTION_COLOR, SELECTION_HOVERED_COLOR } from '../constants.modern.js';
import { Coordinates } from '../../../editor/shared/coordinates.modern.js';
import '../../../../utilities/runAsyncAction.modern.js';
import '../../../../utilities/KetcherLogger.modern.js';
import '../../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../../utilities/clipboardUtils.modern.js';
import { assert } from '../../../../utilities/assert.modern.js';
import '../../../../domain/constants/elements.modern.js';
import '../../../../domain/constants/element.types.modern.js';
import '../../../../domain/constants/generics.modern.js';
import '../../../../domain/constants/chains.modern.js';
import { MonomerSize } from '../../../../domain/constants/monomers.modern.js';
import { Vec2 } from '../../../../domain/entities/vec2.modern.js';
import { getStructureBbox } from '../../../../domain/entities/structureBbox.modern.js';
import { BaseRenderer } from '../BaseRenderer.modern.js';
import { generateCornerFromLeftToBottom, generateCornerFromLeftToTop, generateCornerFromRightToBottom, generateCornerFromRightToTop, generateCornerFromTopToRight, generateCornerFromTopToLeft, generateCornerFromBottomToRight, generateCornerFromBottomToLeft, CORNER_LENGTH } from './helpers.modern.js';

class FlexModePolymerBondRenderer extends BaseRenderer {
  polymerBond;
  editorEvents;
  selectionElement;
  previousStateOfIsMonomersOnSameHorizontalLine = false;
  path = '';
  constructor(polymerBond) {
    super(polymerBond);
    this.polymerBond = polymerBond;
    this.polymerBond.setRenderer(this);
    this.editorEvents = editorEvents;
  }
  get rootBBox() {
    const rootNode = this.rootElement?.node();
    if (!rootNode) return undefined;
    return rootNode.getBBox();
  }
  get width() {
    return this.rootBBox?.width ?? 0;
  }
  get height() {
    return this.rootBBox?.height ?? 0;
  }
  get scaledPosition() {
    const startPositionInPixels = Coordinates.modelToCanvas(this.polymerBond.startPosition);
    const endPositionInPixels = Coordinates.modelToCanvas(this.polymerBond.endPosition);
    return {
      startPosition: startPositionInPixels,
      endPosition: endPositionInPixels
    };
  }
  moveSelection() {
    if (this.previousStateOfIsMonomersOnSameHorizontalLine === this.polymerBond.isHorizontal) {
      assert(this.rootElement);
      this.moveStart();
      this.moveEnd();
    } else {
      this.remove();
      this.show();
    }
    this.previousStateOfIsMonomersOnSameHorizontalLine = this.polymerBond.isHorizontal;
  }
  appendBond(rootElement) {
    if (this.polymerBond.isOverlappedByMonomer) {
      this.generateEnvelopingBondPath();
    } else {
      this.generateLinearBondPath();
    }
    this.appendBondGraph(rootElement);
    return this.bodyElement;
  }
  generateLinearBondPath() {
    const {
      startPosition,
      endPosition
    } = this.scaledPosition;
    this.path = `
      M${startPosition.x},${startPosition.y}
      L${endPosition.x},${endPosition.y}
    `;
  }
  generateEnvelopingBondPath() {
    if (!this.polymerBond.secondMonomer) {
      return;
    }
    const subStructureBBox = getStructureBbox([this.polymerBond.firstMonomer, this.polymerBond.secondMonomer]);
    const expandedBBox = this.getExpandedBoundingBox(subStructureBBox);
    const {
      left,
      top,
      width,
      height
    } = expandedBBox;
    const midX = left + width / 2;
    const midY = top + height / 2;
    const isBoundingBoxVertical = Math.abs(this.polymerBond.startPosition.x - midX) < Math.abs(this.polymerBond.startPosition.y - midY);
    const firstPoint = this.getPointOnBBox(this.polymerBond.startPosition, expandedBBox);
    const secondPoint = this.getPointOnBBox(this.polymerBond.endPosition, expandedBBox);
    let thirdPoint;
    if (isBoundingBoxVertical) {
      thirdPoint = new Vec2(firstPoint.x, secondPoint.y);
    } else {
      thirdPoint = new Vec2(secondPoint.x, firstPoint.y);
    }
    this.path = `M${this.scaledPosition.startPosition.x},${this.scaledPosition.startPosition.y}`;
    const adjustedFirstPoint = this.adjustPointForCorner(this.scaledPosition.startPosition, firstPoint);
    this.path += `L${adjustedFirstPoint.x},${adjustedFirstPoint.y}`;
    this.addCornerBasedOnDirection(this.scaledPosition.startPosition, firstPoint, thirdPoint);
    const adjustedThirdPoint = this.adjustPointForCorner(firstPoint, thirdPoint);
    this.path += `L${adjustedThirdPoint.x},${adjustedThirdPoint.y}`;
    this.addCornerBasedOnDirection(firstPoint, thirdPoint, this.scaledPosition.endPosition);
    this.path += `L${this.scaledPosition.endPosition.x},${this.scaledPosition.endPosition.y}`;
  }
  addCornerBasedOnDirection(prevPoint, cornerPoint, nextPoint) {
    if (prevPoint.x !== cornerPoint.x && cornerPoint.y !== nextPoint.y) {
      if (prevPoint.x < cornerPoint.x) {
        if (cornerPoint.y < nextPoint.y) {
          this.path = this.path.concat(generateCornerFromLeftToBottom());
        } else {
          this.path = this.path.concat(generateCornerFromLeftToTop());
        }
      } else if (cornerPoint.y < nextPoint.y) {
        this.path = this.path.concat(generateCornerFromRightToBottom());
      } else {
        this.path = this.path.concat(generateCornerFromRightToTop());
      }
    } else if (prevPoint.y !== cornerPoint.y && cornerPoint.x !== nextPoint.x) {
      if (prevPoint.y < cornerPoint.y) {
        if (cornerPoint.x < nextPoint.x) {
          this.path = this.path.concat(generateCornerFromTopToRight());
        } else {
          this.path = this.path.concat(generateCornerFromTopToLeft());
        }
      } else if (cornerPoint.x < nextPoint.x) {
        this.path = this.path.concat(generateCornerFromBottomToRight());
      } else {
        this.path = this.path.concat(generateCornerFromBottomToLeft());
      }
    }
  }
  adjustPointForCorner(startPoint, endPoint) {
    const adjustedPoint = new Vec2(endPoint.x, endPoint.y);
    if (startPoint.x > endPoint.x) {
      adjustedPoint.x += CORNER_LENGTH;
    } else if (startPoint.x < endPoint.x) {
      adjustedPoint.x -= CORNER_LENGTH;
    }
    if (startPoint.y > endPoint.y) {
      adjustedPoint.y += CORNER_LENGTH;
    } else if (startPoint.y < endPoint.y) {
      adjustedPoint.y -= CORNER_LENGTH;
    }
    return adjustedPoint;
  }
  appendBondGraph(rootElement) {
    this.bodyElement = rootElement.append('path').attr('d', this.path).attr('fill', 'none').attr('stroke', this.polymerBond.finished ? '#333333' : '#0097A8').attr('stroke-width', 1).attr('class', 'selection-area').attr('pointer-events', this.polymerBond.finished ? 'stroke' : 'none').attr('data-testid', 'bond').attr('data-bondtype', 'covalent').attr('data-bondid', this.polymerBond.id).attr('data-frommonomerid', this.polymerBond.firstMonomer.id).attr('data-tomonomerid', this.polymerBond.secondMonomer?.id).attr('data-fromattachmentpoint', this.polymerBond.firstMonomer.getAttachmentPointByBond(this.polymerBond)).attr('data-toattachmentpoint', this.polymerBond.secondMonomer?.getAttachmentPointByBond(this.polymerBond));
    return this.bodyElement;
  }
  getExpandedBoundingBox(bbox) {
    const expansionFactor = this.polymerBond.isSideChainConnection ? MonomerSize - 0.1 : MonomerSize;
    let {
      left,
      top,
      width,
      height
    } = bbox;
    if (width < height) {
      left -= expansionFactor;
      width += 2 * expansionFactor;
    } else {
      top -= expansionFactor;
      height += 2 * expansionFactor;
    }
    return {
      left,
      top,
      width,
      height
    };
  }
  getPointOnBBox(position, bbox) {
    const {
      left,
      top,
      width,
      height
    } = bbox;
    const midX = left + width / 2;
    const midY = top + height / 2;
    let result;
    if (Math.abs(position.x - midX) < Math.abs(position.y - midY)) {
      result = new Vec2(position.x > midX ? left : left + width, position.y);
    } else {
      result = new Vec2(position.x, position.y > midY ? top + height : top);
    }
    return Coordinates.modelToCanvas(result);
  }
  appendRootElement() {
    return this.canvas.insert('g', `.monomer`).data([this]).on('mouseover', event => {
      this.editorEvents.mouseOverPolymerBond.dispatch(event);
      this.editorEvents.mouseOverDrawingEntity.dispatch(event);
    }).on('mousemove', event => {
      this.editorEvents.mouseOnMovePolymerBond.dispatch(event);
    }).on('mouseout', event => {
      this.editorEvents.mouseLeavePolymerBond.dispatch(event);
      this.editorEvents.mouseLeaveDrawingEntity.dispatch(event);
    }).attr('pointer-events', this.polymerBond.finished ? 'stroke' : 'none');
  }
  show() {
    this.rootElement = this.rootElement || this.appendRootElement();
    this.appendBond(this.rootElement);
    this.appendHoverAreaElement();
    this.drawSelection();
  }
  drawSelection() {
    if (this.polymerBond.selected) {
      this.selectionElement?.remove();
      this.selectionElement = this.rootElement?.insert('path', ':first-child').attr('d', this.path).attr('fill', 'none').attr('stroke', SELECTION_COLOR).attr('stroke-width', '5').attr('class', 'dynamic-element');
    } else {
      this.selectionElement?.remove();
    }
  }
  moveEnd() {
    this.moveGraphBondEnd();
  }
  moveGraphBondEnd() {
    assert(this.bodyElement);
    assert(this.hoverAreaElement);
    this.generateLinearBondPath();
    this.bodyElement.attr('d', this.path);
    this.hoverAreaElement.attr('d', this.path);
    this.selectionElement?.attr('d', this.path);
    this.hoverCircleAreaElement?.attr('cx', this.scaledPosition.endPosition.x).attr('cy', this.scaledPosition.endPosition.y);
  }
  moveStart() {
    this.moveGraphBondStart();
  }
  moveGraphBondStart() {
    assert(this.bodyElement);
    assert(this.hoverAreaElement);
    this.generateLinearBondPath();
    this.bodyElement.attr('d', this.path);
    this.hoverAreaElement.attr('d', this.path);
    this.selectionElement?.attr('d', this.path);
  }
  appendHoverAreaElement() {
    this.hoverAreaElement = this.rootElement?.append('path').attr('d', this.path).attr('fill', 'none').attr('stroke', 'transparent').attr('stroke-width', '10');
    this.hoverCircleAreaElement = this.rootElement?.append('circle').attr('cursor', 'pointer').attr('r', '1').attr('fill', 'transparent').attr('pointer-events', 'none').attr('stroke-width', '10').attr('cx', this.scaledPosition.endPosition.x).attr('cy', this.scaledPosition.endPosition.y);
  }
  appendHover() {
    assert(this.bodyElement);
    this.bodyElement.attr('stroke', '#0097A8').attr('pointer-events', 'none');
    if (this.polymerBond.selected && this.selectionElement) {
      this.selectionElement.attr('stroke', SELECTION_HOVERED_COLOR);
    }
  }
  removeHover() {
    assert(this.bodyElement);
    assert(this.hoverAreaElement);
    this.bodyElement.attr('stroke', '#333333').attr('pointer-events', this.polymerBond.finished ? 'stroke' : 'none');
    if (this.polymerBond.selected && this.selectionElement) {
      this.selectionElement.attr('stroke', SELECTION_COLOR);
    }
    return this.hoverAreaElement.attr('stroke', 'transparent');
  }
  remove() {
    super.remove();
    if (this.polymerBond.hovered) {
      this.editorEvents.mouseLeaveMonomer.dispatch();
    }
  }
}

export { FlexModePolymerBondRenderer };
//# sourceMappingURL=FlexModePolymerBondRenderer.modern.js.map
