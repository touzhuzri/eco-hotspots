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

var action = require('./actions/action.js');

class EditorHistoryAction extends action.Action {
  undo;
  redo;
  command;
  constructor(undo, redo, command) {
    super();
    this.undo = undo;
    this.redo = redo;
    this.command = command;
  }
  perform() {
    this.undo();
    return new EditorHistoryAction(this.redo, this.undo, this.command);
  }
  isDummy() {
    return false;
  }
}

exports.EditorHistoryAction = EditorHistoryAction;
//# sourceMappingURL=EditorHistoryAction.js.map
