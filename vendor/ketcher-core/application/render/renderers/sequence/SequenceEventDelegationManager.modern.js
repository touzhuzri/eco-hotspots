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
import { select } from 'd3';

class SequenceEventDelegationManager {
  static _instance = null;
  canvas = null;
  boundHandlers = new Map();
  static get instance() {
    SequenceEventDelegationManager._instance ??= new SequenceEventDelegationManager();
    return SequenceEventDelegationManager._instance;
  }
  attachDelegatedEvents(canvas) {
    if (this.canvas) {
      this.removeDelegatedEvents();
    }
    this.canvas = canvas;
    this.attachHandler('mouseover', this.handleMouseOver.bind(this));
    this.attachHandler('mousemove', this.handleMouseMove.bind(this));
    this.attachHandler('mouseout', this.handleMouseOut.bind(this));
    this.attachHandler('mousedown', this.handleMouseDown.bind(this));
    this.attachHandler('click', this.handleClick.bind(this));
    this.attachHandler('dblclick', this.handleDblClick.bind(this));
  }
  removeDelegatedEvents() {
    if (!this.canvas) return;
    this.boundHandlers.forEach((_, eventType) => {
      this.canvas?.on(eventType, null);
    });
    this.boundHandlers.clear();
    this.canvas = null;
  }
  attachHandler(eventType, handler) {
    this.boundHandlers.set(eventType, handler);
    this.canvas?.on(eventType, handler);
  }
  findSequenceItemRenderer(target) {
    if (!target || !(target instanceof SVGElement)) return null;
    const sequenceItemElement = target.closest('.sequence-item');
    if (!sequenceItemElement) return null;
    const renderer = select(sequenceItemElement).datum();
    if (!renderer) return null;
    const elementType = this.getElementType(target);
    if (!elementType) return null;
    return {
      renderer,
      elementType
    };
  }
  getElementType(target) {
    const dataType = target.getAttribute('data-element-type');
    if (dataType === 'text' || dataType === 'background' || dataType === 'spacer') {
      return dataType;
    }
    const tagName = target.tagName.toLowerCase();
    if (tagName === 'text') return 'text';
    if (tagName === 'rect') {
      const parentGroup = target.closest('g[data-element-type="spacer"]');
      if (parentGroup) return 'spacer';
      return 'background';
    }
    if (tagName === 'g' && target.hasAttribute('data-element-type')) {
      return target.getAttribute('data-element-type');
    }
    return null;
  }
  handleMouseOver(event) {
    const result = this.findSequenceItemRenderer(event.target);
    if (!result) return;
    const {
      renderer,
      elementType
    } = result;
    if (elementType === 'text' || elementType === 'background') {
      renderer.drawBackgroundElementHover();
      if (elementType === 'text') {
        editorEvents.mouseOverSequenceItem.dispatch(event);
      }
    }
  }
  handleMouseMove(event) {
    const result = this.findSequenceItemRenderer(event.target);
    if (!result) return;
    const {
      elementType
    } = result;
    if (elementType === 'text') {
      editorEvents.mouseOnMoveSequenceItem.dispatch(event);
    }
  }
  handleMouseOut(event) {
    const result = this.findSequenceItemRenderer(event.target);
    if (!result) {
      return;
    }
    const {
      renderer,
      elementType
    } = result;
    renderer.removeBackgroundElementHover();
    if (elementType === 'text') {
      editorEvents.mouseLeaveSequenceItem.dispatch(event);
    }
  }
  handleMouseDown(event) {
    const result = this.findSequenceItemRenderer(event.target);
    if (!result) return;
    const {
      elementType
    } = result;
    if (elementType === 'spacer') {
      editorEvents.mousedownBetweenSequenceItems.dispatch(event);
    } else if (elementType === 'background') {
      editorEvents.mouseDownOnSequenceItem.dispatch(event);
    }
  }
  handleClick(event) {
    const result = this.findSequenceItemRenderer(event.target);
    if (!result) return;
    const {
      elementType
    } = result;
    if (elementType === 'background') {
      editorEvents.clickOnSequenceItem.dispatch(event);
    }
  }
  handleDblClick(event) {
    const result = this.findSequenceItemRenderer(event.target);
    if (!result) return;
    const {
      elementType
    } = result;
    if (elementType === 'text' || elementType === 'background') {
      editorEvents.doubleClickOnSequenceItem.dispatch(event);
    }
  }
}

export { SequenceEventDelegationManager };
//# sourceMappingURL=SequenceEventDelegationManager.modern.js.map
