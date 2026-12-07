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

class Command {
  operations = [];
  undoOperationReverse = false;
  setUndoOperationByPriority = false;
  addOperation(operation) {
    this.operations.push(operation);
  }
  merge(command) {
    this.operations.push(...command.operations);
    this.setUndoOperationByPriority = command.setUndoOperationByPriority;
  }
  setUndoOperationReverse() {
    this.undoOperationReverse = true;
  }
  setUndoOperationsByPriority() {
    this.setUndoOperationByPriority = true;
  }
  invert(renderersManagers) {
    const operations = this.undoOperationReverse ? this.operations.slice().reverse() : [...this.operations];
    if (this.setUndoOperationByPriority) {
      operations.sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0));
    }
    operations.forEach(operation => operation.invert(renderersManagers));
    renderersManagers.reinitializeViewModel();
    this.invertAfterAllOperations(renderersManagers, operations);
    renderersManagers.runPostRenderMethods();
  }
  execute(renderersManagers) {
    this.operations.forEach(operation => operation.execute(renderersManagers));
    renderersManagers.reinitializeViewModel();
    this.executeAfterAllOperations(renderersManagers);
    renderersManagers.runPostRenderMethods();
  }
  executeAfterAllOperations(renderersManagers, operations = this.operations) {
    operations.forEach(operation => {
      if (operation.executeAfterAllOperations) {
        operation.executeAfterAllOperations(renderersManagers);
      }
    });
  }
  invertAfterAllOperations(renderersManagers, operations = this.operations) {
    operations.forEach(operation => {
      if (operation.invertAfterAllOperations) {
        operation.invertAfterAllOperations(renderersManagers);
      }
    });
  }
  clear() {
    this.operations = [];
  }
}

exports.Command = Command;
//# sourceMappingURL=Command.js.map
