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

var structService_types = require('../domain/services/struct/structService.types.js');

const PLAIN_TEXT_MIME_TYPE = 'text/plain';
const clipboardDataTypes = [structService_types.ChemicalMimeType.KET, structService_types.ChemicalMimeType.Mol, structService_types.ChemicalMimeType.Rxn, PLAIN_TEXT_MIME_TYPE];
function isClipboardAPIAvailable() {
  return typeof navigator?.clipboard?.writeText === 'function' && typeof navigator?.clipboard?.read === 'function';
}
function legacyCopy(clipboardData, data) {
  if (!clipboardData) {
    return;
  }
  let curFmt = null;
  clipboardData.setData(PLAIN_TEXT_MIME_TYPE, data[PLAIN_TEXT_MIME_TYPE] || '');
  try {
    Object.entries(data).forEach(([fmt, value]) => {
      curFmt = fmt;
      if (typeof value === 'string') {
        clipboardData.setData(fmt, value);
      }
    });
  } catch (e) {
  }
}
function legacyPaste(cb, formats) {
  const data = {
    [PLAIN_TEXT_MIME_TYPE]: ''
  };
  if (!cb) {
    return data;
  }
  data[PLAIN_TEXT_MIME_TYPE] = cb.getData(PLAIN_TEXT_MIME_TYPE);
  return formats.reduce((res, fmt) => {
    const d = cb.getData(fmt);
    if (d) res[fmt] = d;
    return res;
  }, data);
}
function notifyCopyCut() {
  const event = new Event('copyOrCutComplete');
  window.dispatchEvent(event);
}
function hasClipboardItemAPI(item) {
  return Boolean(item && typeof item.getType === 'function');
}
async function getStructStringFromClipboardData(data) {
  if (Array.isArray(data)) {
    const clipboardItem = data[0];
    if (!hasClipboardItemAPI(clipboardItem)) {
      return '';
    }
    for (const clipboardDataType of clipboardDataTypes) {
      const mimeType = clipboardDataType === PLAIN_TEXT_MIME_TYPE ? clipboardDataType : `web ${clipboardDataType}`;
      const structStr = await safelyGetMimeType(clipboardItem, mimeType);
      if (structStr) {
        return structStr.text();
      }
    }
    return '';
  }
  for (const clipboardDataType of clipboardDataTypes) {
    const structStr = data[clipboardDataType];
    if (structStr) {
      return structStr;
    }
  }
  return '';
}
async function isPasteContentAvailable(validateContent) {
  if (!isClipboardAPIAvailable()) {
    return true;
  }
  try {
    const clipboardData = await navigator.clipboard.read();
    const structStr = await getStructStringFromClipboardData(clipboardData);
    return structStr?.trim() ? validateContent(structStr) : false;
  } catch (error) {
    return error instanceof DOMException && error.name === 'NotAllowedError';
  }
}
async function safelyGetMimeType(clipboardItem, mimeType) {
  try {
    const result = await clipboardItem.getType(mimeType);
    return result?.size > 0 ? result : '';
  } catch {
    return '';
  }
}

exports.PLAIN_TEXT_MIME_TYPE = PLAIN_TEXT_MIME_TYPE;
exports.getStructStringFromClipboardData = getStructStringFromClipboardData;
exports.isClipboardAPIAvailable = isClipboardAPIAvailable;
exports.isPasteContentAvailable = isPasteContentAvailable;
exports.legacyCopy = legacyCopy;
exports.legacyPaste = legacyPaste;
exports.notifyCopyCut = notifyCopyCut;
exports.safelyGetMimeType = safelyGetMimeType;
//# sourceMappingURL=clipboardUtils.js.map
