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

var BaseOperation = require('./BaseOperation.js');
var OperationType = require('./OperationType.js');
require('../../../utilities/runAsyncAction.js');
var KetcherLogger = require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');

class CanvasLoad extends BaseOperation.BaseOperation {
  data;
  constructor(struct) {
    super(OperationType.OperationType.CANVAS_LOAD);
    this.data = {
      struct
    };
  }
  execute(restruct) {
    KetcherLogger.KetcherLogger.log('CanvasLoad.execute(), start');
    if (restruct.molecule === this.data.struct) throw new Error(`Unexpected data.struct loaded is equal to the restruct.molecule current`);
    restruct.clearVisels();
    const oldStruct = restruct.molecule;
    if (this.data.struct) {
      restruct.render.setMolecule(this.data.struct, true);
    }
    this.data.struct = oldStruct;
    KetcherLogger.KetcherLogger.log('CanvasLoad.execute(), end');
  }
  invert() {
    const inverted = new CanvasLoad();
    inverted.data = this.data;
    return inverted;
  }
}

exports.CanvasLoad = CanvasLoad;
//# sourceMappingURL=CanvasLoad.js.map
