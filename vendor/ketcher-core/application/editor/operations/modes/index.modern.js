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
import { provideEditorInstance } from '../../editorSingleton.modern.js';

class ReinitializeModeOperation {
  forceRecalculateAntisense;
  priority = 2;
  constructor(forceRecalculateAntisense = false) {
    this.forceRecalculateAntisense = forceRecalculateAntisense;
  }
  execute(_renderersManager) {
    const editor = provideEditorInstance();
    editor.mode.initialize(false, undefined, true, this.forceRecalculateAntisense);
  }
  invert(renderersManager) {
    this.execute(renderersManager);
  }
}
class RestoreSequenceCaretPositionOperation {
  previousPosition;
  nextPosition;
  setCaretPosition;
  constructor(previousPosition, nextPosition, setCaretPosition) {
    this.previousPosition = previousPosition;
    this.nextPosition = nextPosition;
    this.setCaretPosition = setCaretPosition;
    this.execute();
  }
  execute() {
    this.setCaretPosition(this.nextPosition);
  }
  invert(_renderersManager) {
    this.setCaretPosition(this.previousPosition);
  }
}

export { ReinitializeModeOperation, RestoreSequenceCaretPositionOperation };
//# sourceMappingURL=index.modern.js.map
