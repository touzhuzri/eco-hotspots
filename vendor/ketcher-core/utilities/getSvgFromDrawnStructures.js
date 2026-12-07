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

var KetcherLogger = require('./KetcherLogger.js');

const SVG_NAMESPACE_URI = 'http://www.w3.org/2000/svg';
const DEFAULT_MARGIN = 10;
const getSvgFromDrawnStructures = (canvas, type, margin = DEFAULT_MARGIN) => {
  let svgInnerHTML = canvas?.innerHTML || '';
  const wrapper = document.createElementNS(SVG_NAMESPACE_URI, 'svg');
  wrapper.innerHTML = svgInnerHTML;
  wrapper.querySelector('#rectangle-selection-area')?.remove();
  wrapper.querySelectorAll('.dynamic-element')?.forEach(el => el.remove());
  wrapper.querySelectorAll('text')?.forEach(el => el.setAttribute('cursor', 'default'));
  wrapper.querySelectorAll('rect')?.forEach(el => {
    if (el.getAttribute('cursor') === 'text') el.removeAttribute('cursor');
  });
  wrapper.querySelectorAll('g')?.forEach(el => {
    if (el.hasAttribute('opacity')) el.removeAttribute('opacity');
  });
  svgInnerHTML = wrapper.innerHTML;
  svgInnerHTML = svgInnerHTML?.replace(/\bcursor:\s*pointer;\s*/g, '');
  const drawStructureClientRect = canvas?.getElementsByClassName('drawn-structures')[0]?.getBoundingClientRect();
  if (!drawStructureClientRect || !svgInnerHTML) {
    const errorMessage = 'Cannot get drawn structures!';
    KetcherLogger.KetcherLogger.error(errorMessage);
    return;
  }
  const canvasClientRect = canvas.getBoundingClientRect();
  const viewBoxX = drawStructureClientRect.x - canvasClientRect.x - margin;
  const viewBoxY = drawStructureClientRect.y - canvasClientRect.y - margin;
  const viewBoxWidth = drawStructureClientRect.width + margin * 2;
  const viewBoxHeight = drawStructureClientRect.height + margin * 2;
  const viewBox = `${viewBoxX} ${viewBoxY} ${viewBoxWidth} ${viewBoxHeight}`;
  if (type === 'preview') return `<svg width='100%' height='100%' style='position: absolute' viewBox='${viewBox}'>${svgInnerHTML}</svg>`;else if (type === 'file') return `<svg width='${viewBoxWidth}' height='${viewBoxHeight}' viewBox='${viewBox}' xmlns='${SVG_NAMESPACE_URI}'>${svgInnerHTML}</svg>`;else return `<svg xmlns='${SVG_NAMESPACE_URI}' />`;
};

exports.getSvgFromDrawnStructures = getSvgFromDrawnStructures;
//# sourceMappingURL=getSvgFromDrawnStructures.js.map
