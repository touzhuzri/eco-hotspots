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

var helpers = require('../helpers.js');

const IS_BOLD = 1;
const IS_ITALIC = 2;
const IS_SUBSCRIPT = 32;
const IS_SUPERSCRIPT = 64;
function applyFontStyleOverrides(target, child) {
  const format = child.format ?? 0;
  if (format & IS_BOLD) target.bold = true;
  if (format & IS_ITALIC) target.italic = true;
  if (format & IS_SUPERSCRIPT) target.superscript = true;
  if (format & IS_SUBSCRIPT) target.subscript = true;
  const font = {};
  let hasFont = false;
  if (child.font !== undefined) {
    font.family = child.font;
    hasFont = true;
  }
  if (child.style) {
    const fontSizeMatch = /font-size:\s*(\d+(?:\.\d+)?)px/.exec(child.style);
    if (fontSizeMatch) {
      font.size = Number.parseFloat(fontSizeMatch[1]);
      hasFont = true;
    }
  }
  if (hasFont) {
    target.font = font;
  }
  if (child.style) {
    const colorMatch = /(?:^|;)\s*color:\s*(#[0-9A-Fa-f]+)/.exec(child.style);
    if (colorMatch) {
      target.color = colorMatch[1];
    }
  }
}
function textToKet(textNode) {
  const convertToKET20Text = source => {
    const pos = source.pos;
    const x = pos[0].x;
    const y = pos[0].y;
    const width = pos[2].x - pos[0].x;
    const height = Math.abs(pos[1].y - pos[0].y);
    const textContent = JSON.parse(source.content);
    const root = textContent.root;
    if (!root) {
      return {
        type: 'text',
        data: source
      };
    }
    const ketText = {
      type: 'text',
      boundingBox: {
        x,
        y,
        width,
        height
      },
      paragraphs: []
    };
    if (root.alignment !== undefined) ketText.alignment = root.alignment;
    if (root.indent !== undefined) ketText.indent = root.indent;
    if (root.font !== undefined) ketText.font = root.font;
    if (root.color !== undefined) ketText.color = root.color;
    if (root.bold !== undefined) ketText.bold = root.bold;
    if (root.italic !== undefined) ketText.italic = root.italic;
    if (root.superscript !== undefined) ketText.superscript = root.superscript;
    if (root.subscript !== undefined) ketText.subscript = root.subscript;
    ketText.paragraphs = (root.children || []).map(paragraph => {
      const paraObj = {
        parts: []
      };
      if (paragraph.alignment !== undefined) paraObj.alignment = paragraph.alignment;
      if (paragraph.indent !== undefined) paraObj.indent = paragraph.indent;
      if (paragraph.font !== undefined) paraObj.font = paragraph.font;
      if (paragraph.color !== undefined) paraObj.color = paragraph.color;
      if (paragraph.bold !== undefined) paraObj.bold = paragraph.bold;
      if (paragraph.italic !== undefined) paraObj.italic = paragraph.italic;
      if (paragraph.superscript !== undefined) paraObj.superscript = paragraph.superscript;
      if (paragraph.subscript !== undefined) paraObj.subscript = paragraph.subscript;
      paraObj.parts = (paragraph.children || []).map(child => {
        if (child.type !== 'text' || child.text === undefined) return null;
        const part = {
          text: child.text
        };
        applyFontStyleOverrides(part, child);
        return part;
      }).filter(Boolean);
      return paraObj;
    });
    return ketText;
  };
  return {
    ...convertToKET20Text(helpers.getNodeWithInvertedYCoord(textNode.data))
  };
}

exports.textToKet = textToKet;
//# sourceMappingURL=textToKet.js.map
