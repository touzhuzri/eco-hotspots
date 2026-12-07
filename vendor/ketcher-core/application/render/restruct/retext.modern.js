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
import { Box2Abs } from '../../../domain/entities/box2Abs.modern.js';
import { Vec2 } from '../../../domain/entities/vec2.modern.js';
import { flatten } from 'lodash/fp';
import { LayerMap } from './generalEnumTypes.modern.js';
import ReObject from './reobject.modern.js';
import { removeFirstLineVerticalShift } from './retext.utils.modern.js';
import { Scale } from '../../../domain/helpers/scale.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/helpers/attachmentPointCalculations.modern.js';

const IS_BOLD = 1;
const IS_ITALIC = 2;
const IS_SUBSCRIPT = 32;
const IS_SUPERSCRIPT = 64;
const SCALE = 40;
class ReText extends ReObject {
  item;
  paths = [];
  constructor(text) {
    super('text');
    this.item = text;
  }
  static isSelectable() {
    return true;
  }
  getReferencePoints() {
    if (!this.paths.length) return [];
    const {
      p0,
      p1
    } = this.getRelBox(this.paths);
    const p = this.item.position;
    const width = Math.abs(Vec2.diff(p0, p1).x) / SCALE;
    const height = Math.abs(Vec2.diff(p0, p1).y) / SCALE;
    const refPoints = [];
    refPoints.push(this.item.position, new Vec2(p.x, p.y + height), new Vec2(p.x + width, p.y + height), new Vec2(p.x + width, p.y));
    return refPoints;
  }
  getVBoxObj() {
    const [leftTopPoint, _, rightBottomPoint] = this.getReferencePoints();
    return new Box2Abs(leftTopPoint, rightBottomPoint);
  }
  hoverPath(render) {
    const {
      p0,
      p1
    } = this.getRelBox(this.paths);
    const topLeft = p0.sub(render.options.offset);
    const {
      x: width,
      y: height
    } = p1.sub(p0);
    return render.paper.rect(topLeft.x, topLeft.y, width, height, 5);
  }
  getRelBox(paths) {
    const firstElOfFirstRow = paths[0][0];
    const leftEdge = firstElOfFirstRow.getBBox().x;
    const firstRow = paths[0];
    const topEdge = Math.min(...firstRow.map(path => path.getBBox().y));
    const widestRow = paths.reduce((widestRow, nextRow) => this.getRowWidth(nextRow) > this.getRowWidth(widestRow) ? nextRow : widestRow, paths[0]);
    const lastElOfWidestRow = widestRow[widestRow.length - 1];
    const rightEdge = lastElOfWidestRow.getBBox().x + lastElOfWidestRow.getBBox().width;
    const lastRow = paths[paths.length - 1];
    const bottomEdge = Math.max(...lastRow.map(path => path.getBBox().y + path.getBBox().height));
    return {
      p0: new Vec2(leftEdge, topEdge),
      p1: new Vec2(rightEdge, bottomEdge)
    };
  }
  getRowWidth(row) {
    return row.reduce((rowWidth, nextRow) => {
      rowWidth += nextRow.getBBox().width;
      return rowWidth;
    }, 0);
  }
  drawHover(render) {
    if (!this.paths.length) return null;
    const ret = this.hoverPath(render).attr(render.options.hoverStyle);
    render.ctab.addReObjectPath(LayerMap.hovering, this.visel, ret);
    return ret;
  }
  makeSelectionPlate(restruct, paper, options) {
    if (!this.paths.length || !paper) return null;
    return this.hoverPath(restruct.render).attr(options.selectionStyle);
  }
  show(restruct, _id, options) {
    const render = restruct.render;
    const paper = render.paper;
    const paperScale = Scale.modelToCanvas(this.item.position, options);
    let shiftY = 0;
    this.paths = [];
    let editorState = null;
    try {
      if (this.item.content) {
        const parsed = JSON.parse(this.item.content);
        if (parsed?.root) {
          editorState = parsed;
        } else {
        }
      }
    } catch (error) {
    }
    if (!editorState?.root) {
      return;
    }
    const paragraphs = editorState.root.children.filter(child => child.type === 'paragraph');
    paragraphs.forEach(paragraph => {
      const textNodes = paragraph.children.filter(child => child.type === 'text');
      let shiftX = 0;
      const row = [];
      if (textNodes.length === 0) {
        const path = paper.text(paperScale.x, paperScale.y, '\u00a0').attr({
          font: options.font,
          'font-size': options.fontszInPx,
          'text-anchor': 'start',
          fill: '#000000'
        });
        path.node.setAttribute('data-testid', 'text-label');
        path.node.setAttribute('data-text-id', restruct.molecule.texts.keyOf(this.item));
        path.translateAbs(0, shiftY);
        row.push(path);
      } else {
        textNodes.forEach(textNode => {
          const styles = this.getStylesFromTextNode(textNode, options);
          const text = textNode.text.replace(/[^\S\r\n]/g, '\u00a0') || '\u00a0';
          const path = paper.text(paperScale.x, paperScale.y, text).attr({
            font: options.font,
            'font-size': options.fontszInPx,
            'text-anchor': 'start',
            fill: '#000000',
            ...styles
          });
          path.node.setAttribute('data-testid', 'text-label');
          path.node.setAttribute('data-text-id', restruct.molecule.texts.keyOf(this.item));
          path.translateAbs(shiftX, shiftY + (styles.shiftY || 0));
          removeFirstLineVerticalShift(path.node);
          row.push(path);
          shiftX += path.getBBox().width;
        });
      }
      this.paths.push(row);
      const {
        p0,
        p1
      } = this.getRelBox([row]);
      shiftY += Math.abs(Vec2.diff(p0, p1).y);
    });
    this.item.setPos(this.getReferencePoints());
    render.ctab.addReObjectPath(LayerMap.data, this.visel, flatten(this.paths), null, true);
  }
  getStylesFromTextNode(textNode, options) {
    const styles = {};
    const format = textNode.format || 0;
    let customFontSize = null;
    if (textNode.style) {
      const fontSizeMatch = /font-size:\s*(\d+(?:\.\d+)?)px/.exec(textNode.style);
      if (fontSizeMatch) {
        customFontSize = Number.parseFloat(fontSizeMatch[1]);
        styles['font-size'] = customFontSize + 'px';
      }
    }
    if (format & IS_BOLD) {
      styles['font-weight'] = 'bold';
    }
    if (format & IS_ITALIC) {
      styles['font-style'] = 'italic';
    }
    const fontsz = customFontSize ?? options.fontszInPx;
    const fontszsub = (customFontSize ?? options.fontszsubInPx) * 0.5;
    if (format & IS_SUBSCRIPT) {
      styles['font-size'] = fontszsub + 'px';
      styles.shiftY = fontsz / 4;
    }
    if (format & IS_SUPERSCRIPT) {
      styles['font-size'] = fontszsub + 'px';
      styles.shiftY = -fontsz / 3;
    }
    return styles;
  }
}

export { ReText as default };
//# sourceMappingURL=retext.modern.js.map
