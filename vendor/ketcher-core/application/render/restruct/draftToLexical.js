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

const IS_BOLD = 1;
const IS_ITALIC = 2;
const IS_SUBSCRIPT = 32;
const IS_SUPERSCRIPT = 64;
function convertDraftToLexical(draftState) {
  if (!draftState.blocks || draftState.blocks.length === 0) {
    return {
      root: {
        type: 'root',
        children: []
      }
    };
  }
  const children = draftState.blocks.map(block => {
    const textChildren = [];
    if (block.text.length === 0) {
      textChildren.push({
        type: 'text',
        text: '',
        format: 0,
        style: '',
        version: 1
      });
    } else {
      const segments = buildTextSegments(block.text, block.inlineStyleRanges || []);
      segments.forEach(segment => {
        textChildren.push({
          type: 'text',
          text: segment.text,
          format: segment.format,
          style: segment.style,
          version: 1
        });
      });
    }
    return {
      type: 'paragraph',
      children: textChildren,
      version: 1
    };
  });
  return {
    root: {
      type: 'root',
      children,
      version: 1
    }
  };
}
function buildTextSegments(text, styleRanges) {
  const charStyles = Array.from({
    length: text.length
  }, () => ({
    format: 0,
    style: ''
  }));
  styleRanges.forEach(range => {
    const startIdx = range.offset;
    const endIdx = Math.min(range.offset + range.length, text.length);
    for (let i = startIdx; i < endIdx; i++) {
      applyStyleToChar(charStyles[i], range.style);
    }
  });
  const segments = [];
  let currentSegment = null;
  for (let i = 0; i < text.length; i++) {
    const charStyle = charStyles[i];
    const char = text[i];
    if (!currentSegment || currentSegment.format !== charStyle.format || currentSegment.style !== charStyle.style) {
      if (currentSegment) {
        segments.push(currentSegment);
      }
      currentSegment = {
        text: char,
        format: charStyle.format,
        style: charStyle.style
      };
    } else {
      currentSegment.text += char;
    }
  }
  if (currentSegment) {
    segments.push(currentSegment);
  }
  return segments;
}
function applyStyleToChar(charStyle, styleString) {
  switch (styleString) {
    case 'BOLD':
      charStyle.format |= IS_BOLD;
      break;
    case 'ITALIC':
      charStyle.format |= IS_ITALIC;
      break;
    case 'SUBSCRIPT':
      charStyle.format |= IS_SUBSCRIPT;
      break;
    case 'SUPERSCRIPT':
      charStyle.format |= IS_SUPERSCRIPT;
      break;
    default:
      {
        const match = /^CUSTOM_FONT_SIZE_(\d+)px$/.exec(styleString);
        if (match) {
          const size = match[1];
          charStyle.style += `font-size:${size}px;`;
        }
        break;
      }
  }
}

exports.convertDraftToLexical = convertDraftToLexical;
//# sourceMappingURL=draftToLexical.js.map
