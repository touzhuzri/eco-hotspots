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

var editorSettings = require('../editorSettings.js');
var Zoom = require('../tools/Zoom.js');

class Coordinates {
  static canvasToModel(position) {
    const settings = editorSettings.provideEditorSettings();
    return position.scaled(1 / settings.macroModeScale);
  }
  static viewToModel(position) {
    const settings = editorSettings.provideEditorSettings();
    const pos = Zoom.ZoomTool.instance.invertZoom(position);
    return pos.scaled(1 / settings.macroModeScale);
  }
  static modelToView(position) {
    const settings = editorSettings.provideEditorSettings();
    return Zoom.ZoomTool.instance.scaleCoordinates(position.scaled(settings.macroModeScale));
  }
  static modelToCanvas(position) {
    const settings = editorSettings.provideEditorSettings();
    return position.scaled(settings.macroModeScale);
  }
  static canvasToView(position) {
    return Zoom.ZoomTool.instance.scaleCoordinates(position);
  }
  static viewToCanvas(position) {
    return Zoom.ZoomTool.instance.invertZoom(position);
  }
}

exports.Coordinates = Coordinates;
//# sourceMappingURL=coordinates.js.map
