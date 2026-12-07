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
import { Vec2 } from './vec2.modern.js';
import { BaseMicromoleculeEntity } from './BaseMicromoleculeEntity.modern.js';

var TextCommand;
(function (TextCommand) {
  TextCommand["Bold"] = "BOLD";
  TextCommand["Italic"] = "ITALIC";
  TextCommand["Subscript"] = "SUBSCRIPT";
  TextCommand["Superscript"] = "SUPERSCRIPT";
  TextCommand["FontSize"] = "CUSTOM_FONT_SIZE";
})(TextCommand || (TextCommand = {}));
function preparePositions(positions) {
  if (!positions?.length) {
    return [new Vec2(), new Vec2(), new Vec2(), new Vec2()];
  }
  return positions.map(position => new Vec2(position));
}
class Text extends BaseMicromoleculeEntity {
  content;
  position;
  pos;
  constructor(attributes) {
    super(attributes?.initiallySelected);
    this.pos = preparePositions(attributes?.pos);
    this.content = attributes?.content ?? '';
    this.position = attributes?.position ? new Vec2(attributes.position) : new Vec2();
  }
  setPos(coords) {
    this.pos = coords ?? [];
  }
  clone() {
    return new Text(this);
  }
}

export { Text, TextCommand };
//# sourceMappingURL=text.modern.js.map
