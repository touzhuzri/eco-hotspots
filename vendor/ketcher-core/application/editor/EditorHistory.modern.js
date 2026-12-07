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
import { Command } from '../../domain/entities/Command.modern.js';
import '../../utilities/runAsyncAction.modern.js';
import '../../utilities/KetcherLogger.modern.js';
import '../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../utilities/clipboardUtils.modern.js';
import { assert } from '../../utilities/assert.modern.js';
import { ketcherProvider } from '../ketcherProvider.modern.js';
import { EditorHistoryAction } from './EditorHistoryAction.modern.js';

const HISTORY_SIZE = 32;
class EditorHistory {
  commands = [];
  pointer = 0;
  editor;
  static instances = new WeakMap();
  constructor(editor) {
    this.editor = editor;
  }
  static getInstance(editor) {
    let instance = EditorHistory.instances.get(editor);
    if (!instance) {
      instance = new EditorHistory(editor);
      EditorHistory.instances.set(editor, instance);
    }
    return instance;
  }
  get moleculesEditor() {
    return ketcherProvider.getKetcher(this.editor.ketcherId)?.editor;
  }
  get historyStack() {
    return this.moleculesEditor?.historyStack ?? this.commands;
  }
  get historyPointer() {
    return this.moleculesEditor?.historyPtr ?? this.pointer;
  }
  update(command, megreWithLatestHistoryCommand) {
    const latestCommand = this.previousCommand;
    if (megreWithLatestHistoryCommand && latestCommand && this.historyPointer === this.historyStack.length) {
      latestCommand.merge(command);
    } else if (this.moleculesEditor) {
      this.moleculesEditor.addHistoryAction(new EditorHistoryAction(() => this.performCommand(command, 'undo'), () => this.performCommand(command, 'redo'), command));
    } else {
      this.commands.splice(this.pointer, HISTORY_SIZE + 1, command);
      if (this.commands.length > HISTORY_SIZE) {
        this.commands.shift();
      }
      this.pointer = this.commands.length;
    }
    if (!this.moleculesEditor || this.previousCommand !== command) {
      ketcherProvider.getKetcher(this.editor.ketcherId)?.changeEvent.dispatch();
    }
    if (command.operations.length > 0) {
      this.editor.events.modelChange.dispatch();
    }
  }
  undo() {
    if (this.historyPointer === 0) {
      return;
    }
    if (this.moleculesEditor) {
      this.moleculesEditor.undo();
      return;
    }
    ketcherProvider.getKetcher(this.editor.ketcherId)?.changeEvent.dispatch();
    assert(this.editor);
    this.pointer--;
    this.performCommand(this.commands[this.pointer], 'undo');
  }
  redo() {
    if (this.historyPointer === this.historyStack.length) {
      return;
    }
    if (this.moleculesEditor) {
      this.moleculesEditor.redo();
      return;
    }
    ketcherProvider.getKetcher(this.editor.ketcherId)?.changeEvent.dispatch();
    assert(this.editor);
    const lastCommand = this.commands[this.pointer];
    this.performCommand(lastCommand, 'redo');
    this.pointer++;
  }
  performCommand(command, operation) {
    if (operation === 'undo') {
      command.invert(this.editor.renderersContainer);
    } else {
      command.execute(this.editor.renderersContainer);
    }
    const turnOffSelectionCommand = this.editor?.drawingEntitiesManager.unselectAllDrawingEntities();
    this.editor?.renderersContainer.update(turnOffSelectionCommand);
    this.editor.events.modelChange.dispatch();
  }
  get previousCommand() {
    const entry = this.historyStack[this.historyPointer - 1];
    return entry instanceof EditorHistoryAction ? entry.command : entry instanceof Command ? entry : undefined;
  }
  destroy() {
    EditorHistory.instances.delete(this.editor);
  }
}

export { EditorHistory };
//# sourceMappingURL=EditorHistory.modern.js.map
