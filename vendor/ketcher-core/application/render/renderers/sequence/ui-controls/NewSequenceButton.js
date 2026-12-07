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

var editorSingleton = require('../../../../editor/editorSingleton.js');
var BaseSequenceItemRenderer = require('../BaseSequenceItemRenderer.js');
var SequenceRendererStore = require('../SequenceRendererStore.js');
var Zoom = require('../../../../editor/tools/Zoom.js');
var d3 = require('d3');
var constants = require('../../../../editor/constants.js');

const TEXT_COLOR = '#333333';
const HOVER_COLOR = '#167782';
const BUTTON_OFFSET_FROM_CANVAS = 20;
const BUTTON_Y_OFFSET_FROM_SENSE_ROW = 12;
const BUTTON_Y_OFFSET_FROM_ANTISENSE_ROW = 30;
const RECT_MAX_WIDTH = 620;
class NewSequenceButton {
  indexOfRowBefore;
  buttonElement;
  canvas;
  rootElement;
  bodyElement;
  constructor(indexOfRowBefore) {
    this.indexOfRowBefore = indexOfRowBefore;
    this.canvas = Zoom.ZoomTool.instance?.canvas || d3.select(constants.drawnStructuresSelector);
  }
  show() {
    const editor = editorSingleton.provideEditorInstance();
    const chain = SequenceRendererStore.sequenceRendererStore.sequenceViewModel.chains[this.indexOfRowBefore];
    const lastNodeRendererInChain = chain.lastNode?.antisenseNode?.renderer || chain.lastNode?.senseNode?.renderer;
    if (!(lastNodeRendererInChain instanceof BaseSequenceItemRenderer.BaseSequenceItemRenderer)) {
      return;
    }
    this.rootElement = this.canvas.append('g').data([this]).attr('class', 'dynamic-element').attr('transform', `translate(${BUTTON_OFFSET_FROM_CANVAS}, ${lastNodeRendererInChain.scaledMonomerPositionForSequence.y + (chain.hasAntisense ? BUTTON_Y_OFFSET_FROM_ANTISENSE_ROW : BUTTON_Y_OFFSET_FROM_SENSE_ROW)})`).attr('cursor', 'pointer');
    this.rootElement.append('title').text('Add sequence here');
    this.rootElement.attr('opacity', '0');
    this.rootElement.append('title').text('Add sequence here');
    this.rootElement.append('rect').attr('x', '16').attr('y', '22').attr('width', '0').attr('height', '4').attr('stroke', '#B4B9D6').attr('stroke-width', '1').attr('fill', '#fff').attr('pointer-events', 'none');
    this.bodyElement = this.rootElement.append('foreignObject').attr('x', 0).attr('y', 0).attr('height', '48').attr('width', '48').attr('data-testid', 'NewSequencePlusButton');
    this.buttonElement = this.bodyElement.append('xhtml:div').attr('data-testid', 'NewSequencePlusButtonIcon').attr('style', `
        width: 32px;
        margin: 8px;
        padding:  8px;
        font-size: 12px;
        color: ${TEXT_COLOR};
        border-radius: 20px;
        box-shadow: 0px 2px 5px 0px #67688426;
        background-color: #ffffff;
        font-weight: 400;
        border: none;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: space-between;
      `);
    NewSequenceButton.appendPlusIcon(this.buttonElement);
    this.rootElement.on('mouseover', () => {
      this.appendHover();
      this.rootElement?.attr('opacity', '1');
    }).on('mouseout', () => {
      this.removeHover();
      this.rootElement?.attr('opacity', '0');
    }).on('click', event => {
      event.stopPropagation();
      editor.events.startNewSequence.dispatch({
        indexOfRowBefore: this.indexOfRowBefore
      });
    });
  }
  static appendPlusIcon(element) {
    element.append('svg').attr('width', '16').attr('height', '16').attr('fill', 'currentColor').append('path').attr('d', 'M16 7.00095V9.00095H9V16.002H7V9.00095H0V7.00095H7V0.00195312H9V7.00095H16Z');
  }
  appendHover() {
    this.buttonElement?.style('color', HOVER_COLOR);
  }
  appendHoverAreaElement() {
  }
  drawSelection() {
  }
  moveSelection() {
  }
  removeHover() {
    this.buttonElement?.style('color', TEXT_COLOR);
  }
  remove() {
    this.rootElement?.remove();
    this.rootElement = undefined;
  }
  setWidth(width) {
    const rectElement = this.rootElement?.select('rect');
    const computedWidthPx = Math.min((width - 1) * 20 + width / 10 * 10, RECT_MAX_WIDTH);
    rectElement?.attr('width', computedWidthPx);
  }
}

exports.NewSequenceButton = NewSequenceButton;
//# sourceMappingURL=NewSequenceButton.js.map
