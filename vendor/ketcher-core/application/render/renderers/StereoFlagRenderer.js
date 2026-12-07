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

var BaseRenderer = require('./BaseRenderer.js');
var coordinates = require('../../editor/shared/coordinates.js');
var editorEvents = require('../../editor/editorEvents.js');
var editorSingleton = require('../../editor/editorSingleton.js');
var ketcherProvider = require('../../ketcherProvider.js');
var fragment = require('../../../domain/entities/fragment.js');
require('../../../domain/entities/atom.js');
require('../../../domain/constants/elements.js');
require('../../../domain/constants/element.types.js');
require('../../../domain/constants/generics.js');
require('../../../domain/constants/chains.js');
require('../../../domain/constants/monomers.js');
require('../../../domain/entities/bond.js');
require('../../../utilities/runAsyncAction.js');
require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
require('../../../domain/entities/sgroup.js');
var vec2 = require('../../../domain/entities/vec2.js');
require('../../../domain/entities/rxnArrow.js');
require('../../../domain/entities/simpleObject.js');
require('lodash');
require('../../../domain/entities/text.js');
require('../../../domain/entities/Axis.js');
require('../../formatters/types/ket.js');
require('../../../domain/helpers/monomers.js');
require('../../../domain/entities/multitailArrow.js');
require('../../../domain/types/monomers.js');
require('../../../domain/types/entities.js');
require('../../../domain/entities/AmbiguousMonomer.js');
require('../../../domain/entities/monomer-chains/types.js');
require('../../editor/tools/types.js');
require('../../../domain/entities/CoreAtom.js');

class StereoFlagRenderer extends BaseRenderer.BaseRenderer {
  stereoFlag;
  selectionElement;
  textElement;
  constructor(stereoFlag) {
    super(stereoFlag);
    this.stereoFlag = stereoFlag;
    this.stereoFlag.setRenderer(this);
  }
  get scaledPosition() {
    return coordinates.Coordinates.modelToCanvas(this.stereoFlag.position);
  }
  get flagLabel() {
    switch (this.stereoFlag.flagType) {
      case fragment.StereoFlag.Abs:
        return 'ABS';
      case fragment.StereoFlag.And:
        return 'AND Enantiomer';
      case fragment.StereoFlag.Or:
        return 'OR Enantiomer';
      case fragment.StereoFlag.Mixed:
        return 'Mixed';
      default:
        return '';
    }
  }
  show() {
    if (!this.shouldDisplayStereoFlag()) {
      return;
    }
    this.rootElement = this.canvas.insert('g', `.monomer`).data([this]).attr('data-testid', 'stereo-flag').attr('pointer-events', 'all').attr('transform', `translate(${this.scaledPosition.x}, ${this.scaledPosition.y})`);
    this.textElement = this.rootElement.append('text').attr('font-family', 'Arial').attr('font-size', '13px').attr('fill', '#000').attr('y', 4).text(this.flagLabel);
    this.appendHoverAreaElement();
    this.drawSelection();
  }
  shouldDisplayStereoFlag() {
    const editor = editorSingleton.provideEditorInstance();
    const settings = ketcherProvider.ketcherProvider.getKetcher(editor.ketcherId).settingsService?.getSettings();
    return (settings?.showStereoFlags ?? true) && !settings?.ignoreChiralFlag;
  }
  getTextBBox() {
    const textNode = this.textElement?.node();
    if (!textNode) {
      const HOVER_PADDING = 4;
      return {
        x: -HOVER_PADDING,
        y: -10,
        width: 50,
        height: 16
      };
    }
    return textNode.getBBox();
  }
  setSelectionContourAttributes(selectionContourElement, position = new vec2.Vec2(0, 0)) {
    const bbox = this.getTextBBox();
    const HOVER_PADDING = 4;
    return selectionContourElement.attr('x', position.x + bbox.x - HOVER_PADDING).attr('y', position.y + bbox.y - HOVER_PADDING).attr('width', bbox.width + HOVER_PADDING * 2).attr('height', bbox.height + HOVER_PADDING * 2).attr('rx', 4);
  }
  appendHover() {
    if (!this.rootElement) {
      return;
    }
    if (this.hoverElement) {
      return;
    }
    this.hoverElement = this.rootElement.insert('rect', ':first-child').attr('fill', 'none').attr('stroke', '#0097A8').attr('stroke-width', 1.2).attr('pointer-events', 'none').attr('class', 'dynamic-element');
    this.setSelectionContourAttributes(this.hoverElement);
  }
  appendHoverAreaElement() {
    if (!this.rootElement) {
      return;
    }
    this.hoverAreaElement = this.rootElement.append('rect').attr('fill', 'none').attr('stroke', 'none').attr('pointer-events', 'all').attr('class', 'dynamic-element');
    this.setSelectionContourAttributes(this.hoverAreaElement);
    this.hoverAreaElement.each((_, index, nodes) => {
      const node = nodes[index];
      node.__data__ = this;
    });
    this.hoverAreaElement.on('mouseover', event => {
      editorEvents.editorEvents.mouseOverDrawingEntity.dispatch(event);
      this.appendHover();
    }).on('mouseleave', event => {
      editorEvents.editorEvents.mouseLeaveDrawingEntity.dispatch(event);
      this.removeHover();
    });
  }
  drawSelection() {
    if (!this.rootElement) {
      return;
    }
    if (this.stereoFlag.selected) {
      this.appendSelection();
    } else {
      this.removeSelection();
    }
  }
  appendSelection() {
    if (!this.rootElement || this.selectionElement) {
      return;
    }
    this.selectionElement = this.canvas?.insert('rect', ':first-child').attr('fill', '#57ff8f').attr('stroke', '#57ff8f').attr('class', 'dynamic-element');
    this.setSelectionContourAttributes(this.selectionElement, this.scaledPosition);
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
  remove() {
    super.remove();
    this.removeHover();
    this.removeSelection();
  }
  moveSelection() {}
}

exports.StereoFlagRenderer = StereoFlagRenderer;
//# sourceMappingURL=StereoFlagRenderer.js.map
