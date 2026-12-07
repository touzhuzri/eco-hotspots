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

const MULTITAIL_ARROW_KEY = 'multitailArrows';
const MULTITAIL_ARROW_TOOL_NAME = 'reaction-arrow-multitail';
const MULTITAIL_ARROW_SERIALIZE_KEY = 'multi-tailed-arrow';
const MOVE = 'move';
const CURSOR_RESIZE_VERTICAL = 'ns-resize';
const CURSOR_RESIZE_HORIZONTAL = 'ew-resize';
const multitailReferencePositionToCursor = {
  topTail: CURSOR_RESIZE_HORIZONTAL,
  tails: CURSOR_RESIZE_HORIZONTAL,
  bottomTail: CURSOR_RESIZE_HORIZONTAL,
  topSpine: MOVE,
  bottomSpine: MOVE,
  head: CURSOR_RESIZE_HORIZONTAL
};
const multitailArrowReferenceLinesToCursor = {
  topTail: CURSOR_RESIZE_VERTICAL,
  bottomTail: CURSOR_RESIZE_VERTICAL,
  tails: CURSOR_RESIZE_VERTICAL,
  head: CURSOR_RESIZE_VERTICAL,
  spine: MOVE
};

exports.MULTITAIL_ARROW_KEY = MULTITAIL_ARROW_KEY;
exports.MULTITAIL_ARROW_SERIALIZE_KEY = MULTITAIL_ARROW_SERIALIZE_KEY;
exports.MULTITAIL_ARROW_TOOL_NAME = MULTITAIL_ARROW_TOOL_NAME;
exports.multitailArrowReferenceLinesToCursor = multitailArrowReferenceLinesToCursor;
exports.multitailReferencePositionToCursor = multitailReferencePositionToCursor;
//# sourceMappingURL=multitailArrow.js.map
