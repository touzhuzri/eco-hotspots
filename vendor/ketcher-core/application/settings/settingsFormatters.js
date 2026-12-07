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

const CORE_ONLY_SETTING_FIELDS = ['selectionTool', 'editorLineLength', 'disableCustomQuery', 'monomerLibraryUpdates'];
function ensureFontSizePrefix(font) {
  return font && !font.match(/^\d+px\s/) ? `30px ${font}` : font;
}
function normalizeStereoLabelStyleForCore(stereoLabelStyle) {
  if (!stereoLabelStyle) {
    return undefined;
  }
  const style = stereoLabelStyle.toLowerCase();
  if (style === 'iupac') {
    return 'IUPAC';
  }
  if (style === 'classic') {
    return 'classic';
  }
  if (style === 'on' || style === 'on-atoms') {
    return 'On-Atoms';
  }
  if (style === 'off') {
    return 'off';
  }
  return undefined;
}
function normalizeStereoLabelStyleForForm(stereoLabelStyle) {
  if (stereoLabelStyle === 'IUPAC') {
    return 'Iupac';
  }
  if (stereoLabelStyle === 'classic') {
    return 'Classic';
  }
  if (stereoLabelStyle === 'On-Atoms') {
    return 'On';
  }
  if (stereoLabelStyle === 'off') {
    return 'Off';
  }
  return stereoLabelStyle;
}
function normalizeSettingsForCore(settings) {
  const transformed = {
    ...settings
  };
  delete transformed.init;
  const normalizedStereoLabelStyle = normalizeStereoLabelStyleForCore(settings.stereoLabelStyle);
  if (normalizedStereoLabelStyle) {
    transformed.stereoLabelStyle = normalizedStereoLabelStyle;
  }
  const normalizedFont = ensureFontSizePrefix(settings.font);
  if (normalizedFont) {
    transformed.font = normalizedFont;
  }
  if (typeof settings.imageResolution === 'string') {
    transformed.imageResolution = Number.parseInt(settings.imageResolution, 10);
  }
  if (settings.showHydrogenLabels === 'all') {
    transformed.showHydrogenLabels = 'On';
  }
  return transformed;
}
function normalizeSettingsForForm(settings, options = {}) {
  const transformed = {
    ...settings
  };
  const normalizedStereoLabelStyle = normalizeStereoLabelStyleForForm(settings.stereoLabelStyle);
  if (normalizedStereoLabelStyle) {
    transformed.stereoLabelStyle = normalizedStereoLabelStyle;
  }
  const normalizedFont = ensureFontSizePrefix(settings.font);
  if (normalizedFont) {
    transformed.font = normalizedFont;
  }
  if (typeof settings.imageResolution === 'number') {
    transformed.imageResolution = settings.imageResolution.toString();
  }
  if (options.removeCoreOnlyFields) {
    CORE_ONLY_SETTING_FIELDS.forEach(field => {
      delete transformed[field];
    });
  }
  return transformed;
}

exports.normalizeSettingsForCore = normalizeSettingsForCore;
exports.normalizeSettingsForForm = normalizeSettingsForForm;
//# sourceMappingURL=settingsFormatters.js.map
