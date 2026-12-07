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
import '../../../../utilities/runAsyncAction.modern.js';
import '../../../../utilities/KetcherLogger.modern.js';
import { SettingsManager } from '../../../../utilities/SettingsManager.modern.js';
import '../../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../../utilities/clipboardUtils.modern.js';

class LineLengthChangeOperation {
  lineLengthUpdate;
  previousLineLength;
  constructor(lineLengthUpdate) {
    this.lineLengthUpdate = lineLengthUpdate;
    this.previousLineLength = SettingsManager.editorLineLength;
    this.execute();
  }
  execute() {
    SettingsManager.editorLineLength = this.lineLengthUpdate;
    const editor = provideEditorInstance();
    editor.mode.initialize();
  }
  invert() {
    SettingsManager.editorLineLength = this.previousLineLength;
    const editor = provideEditorInstance();
    editor.mode.initialize();
  }
}

export { LineLengthChangeOperation };
//# sourceMappingURL=LineLengthChangeOperation.modern.js.map
