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
import { Text } from '../../../entities/text.modern.js';
import { getNodeWithInvertedYCoord } from '../helpers.modern.js';
import { convertDraftToLexical } from '../../../../application/render/restruct/draftToLexical.modern.js';

const IS_BOLD = 1;
const IS_ITALIC = 2;
const IS_SUBSCRIPT = 32;
const IS_SUPERSCRIPT = 64;
function convertKetV2ToInternal(ketText) {
  const {
    boundingBox,
    paragraphs
  } = ketText;
  const {
    x,
    y,
    z,
    width,
    height
  } = boundingBox;
  const pos = [{
    x,
    y,
    z
  }, {
    x,
    y: y + height,
    z
  }, {
    x: x + width,
    y: y + height,
    z
  }, {
    x: x + width,
    y,
    z
  }];
  const lexicalRoot = {
    root: {
      children: paragraphs.map(para => {
        const paragraphNode = {
          children: (para.parts || []).map(part => {
            let format = 0;
            if (part.bold) format |= IS_BOLD;
            if (part.italic) format |= IS_ITALIC;
            if (part.subscript) format |= IS_SUBSCRIPT;
            if (part.superscript) format |= IS_SUPERSCRIPT;
            const textNode = {
              detail: 0,
              format,
              mode: 'normal',
              style: '',
              text: part.text,
              type: 'text',
              version: 1
            };
            const styles = [];
            if (part.font?.size) {
              styles.push(`font-size: ${part.font.size}px`);
            }
            if (part.color) {
              styles.push(`color: ${part.color}`);
            }
            if (styles.length > 0) {
              textNode.style = styles.join('; ');
            }
            if (part.font?.family) {
              textNode.font = part.font.family;
            }
            return textNode;
          }),
          direction: 'ltr',
          format: '',
          indent: 0,
          type: 'paragraph',
          version: 1,
          textFormat: 0,
          textStyle: ''
        };
        if (para.alignment) {
          paragraphNode.format = para.alignment;
        }
        return paragraphNode;
      }),
      direction: 'ltr',
      format: '',
      indent: 0,
      type: 'root',
      version: 1
    }
  };
  return {
    position: {
      x,
      y,
      z
    },
    pos,
    content: JSON.stringify(lexicalRoot)
  };
}
function isKetV2Format(ketItem) {
  return ketItem?.boundingBox !== undefined && ketItem?.paragraphs !== undefined;
}
function textToStruct(ketItem, struct) {
  let node;
  if (isKetV2Format(ketItem)) {
    const internal = convertKetV2ToInternal(ketItem);
    node = getNodeWithInvertedYCoord(internal);
  } else {
    node = getNodeWithInvertedYCoord(ketItem.data);
    if (node?.content) {
      try {
        const parsed = typeof node.content === 'string' ? JSON.parse(node.content) : node.content;
        if (parsed && Array.isArray(parsed.blocks)) {
          const lexical = convertDraftToLexical(parsed);
          node.content = JSON.stringify(lexical);
        }
      } catch {
      }
    }
  }
  const text = new Text(node);
  text.setInitiallySelected(ketItem.selected);
  struct.texts.add(text);
  return struct;
}

export { textToStruct };
//# sourceMappingURL=textToStruct.modern.js.map
