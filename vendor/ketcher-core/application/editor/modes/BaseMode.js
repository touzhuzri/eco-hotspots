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

var Command = require('../../../domain/entities/Command.js');
var index$1 = require('../operations/polymerBond/index.js');
var EditorHistory = require('../EditorHistory.js');
var editorSingleton = require('../editorSingleton.js');
var index = require('./types/index.js');
var modesRegistry = require('./modesRegistry.js');
require('../../../utilities/runAsyncAction.js');
var KetcherLogger = require('../../../utilities/KetcherLogger.js');
var keynorm = require('../../../utilities/keynorm.js');
require('react-device-detect');
var clipboardUtils = require('../../../utilities/clipboardUtils.js');
var normalizeError = require('../../../utilities/normalizeError.js');
var dom = require('../../../utilities/dom.js');
require('../../../domain/entities/atom.js');
require('../../../domain/constants/elements.js');
require('../../../domain/constants/element.types.js');
require('../../../domain/constants/generics.js');
require('../../../domain/constants/chains.js');
require('../../../domain/constants/monomers.js');
require('../../../domain/entities/bond.js');
require('../../../domain/entities/fragment.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
require('../../../domain/entities/sgroup.js');
var vec2 = require('../../../domain/entities/vec2.js');
require('../../../domain/entities/rxnArrow.js');
require('../../../domain/entities/simpleObject.js');
var struct = require('../../../domain/entities/struct.js');
require('../../../domain/entities/text.js');
require('../../../domain/entities/Axis.js');
require('lodash');
require('../../formatters/types/ket.js');
require('../../../domain/helpers/monomers.js');
require('../../../domain/entities/multitailArrow.js');
require('../tools/Zoom.js');
require('../../../domain/types/monomers.js');
require('../../../domain/types/entities.js');
require('../../../domain/entities/AmbiguousMonomer.js');
require('../../../domain/entities/monomer-chains/types.js');
require('../tools/types.js');
require('../../../domain/entities/CoreAtom.js');
var identifyStructFormat = require('../../formatters/identifyStructFormat.js');
var structFormatter_types = require('../../formatters/structFormatter.types.js');
var ketSerializer = require('../../../domain/serializers/ket/ketSerializer.js');
var structService_types = require('../../../domain/services/struct/structService.types.js');
var ketcherProvider = require('../../ketcherProvider.js');

class BaseMode {
  modeName;
  previousMode;
  _pasteIsInProgress = false;
  constructor(modeName, previousMode = index.DEFAULT_LAYOUT_MODE) {
    this.modeName = modeName;
    this.previousMode = previousMode;
  }
  get isAntisenseEditMode() {
    return false;
  }
  get isSyncEditMode() {
    return false;
  }
  changeMode(editor, modeName, isUndo = false) {
    editor.events.layoutModeChange.dispatch(modeName);
    const ModeConstructor = modesRegistry.getModeConstructor(modeName);
    editor.mode.destroy();
    editor.setMode(new ModeConstructor());
    editor.mode.initialize(true, isUndo, false);
  }
  initialize(needRemoveSelection = true, _isUndo = false, _needReArrangeChains = false, _forceRecalculateAntisense = false) {
    const command = new Command.Command();
    const editor = editorSingleton.provideEditorInstance();
    command.addOperation(new index$1.SelectLayoutModeOperation(this.changeMode.bind(this, editor, this.modeName), this.changeMode.bind(this, editor, this.previousMode, true), this.modeName, this.previousMode));
    if (needRemoveSelection) {
      editor.events.selectSelectionTool.dispatch();
    }
    return command;
  }
  async onKeyDown(event) {
    if (!this.checkIfTargetIsInput(event)) {
      const hotKeys = keynorm.initHotKeys(this.keyboardEventHandlers);
      const shortcutKey = keynorm.keyNorm.lookup(hotKeys, event)?.[0];
      if (shortcutKey && this.keyboardEventHandlers[shortcutKey]) {
        if (shortcutKey === 'start-new-sequence') {
          event.preventDefault();
        }
        event.stopImmediatePropagation();
      }
    }
    await new Promise(resolve => {
      setTimeout(() => {
        const editor = editorSingleton.provideEditorInstance();
        if (!this.checkIfTargetIsInput(event)) {
          const hotKeys = keynorm.initHotKeys(this.keyboardEventHandlers);
          const shortcutKey = keynorm.keyNorm.lookup(hotKeys, event)?.[0];
          if (shortcutKey) {
            this.keyboardEventHandlers[shortcutKey]?.handler(event);
          }
        }
        editor.events.mouseLeaveSequenceItem.dispatch();
        resolve();
      }, 0);
    });
  }
  get keyboardEventHandlers() {
    return {};
  }
  onCopy(event) {
    if (event && (this.checkIfTargetIsInput(event) || this.isSelectionOutsideCanvas())) {
      return;
    }
    const editor = editorSingleton.provideEditorInstance();
    const drawingEntitiesManager = editor.drawingEntitiesManager.filterSelection();
    const ketSerializer$1 = new ketSerializer.KetSerializer();
    const serializedKet = ketSerializer$1.serialize(new struct.Struct(), drawingEntitiesManager);
    if (clipboardUtils.isClipboardAPIAvailable()) {
      navigator.clipboard.writeText(serializedKet);
    } else if (event) {
      clipboardUtils.legacyCopy(event.clipboardData, {
        [clipboardUtils.PLAIN_TEXT_MIME_TYPE]: serializedKet
      });
      event.preventDefault();
    }
  }
  onCut(event) {
    if (event && (this.checkIfTargetIsInput(event) || this.isSelectionOutsideCanvas())) {
      return;
    }
    const editor = editorSingleton.provideEditorInstance();
    if (editor.drawingEntitiesManager.selectedEntities.length === 0) {
      return;
    }
    this.onCopy(event);
    editor.events.deleteSelectedStructure.dispatch();
    if (event) {
      event.preventDefault();
    }
  }
  async onPaste(event) {
    if (event && this.checkIfTargetIsInput(event)) {
      return;
    }
    const editor = editorSingleton.provideEditorInstance();
    const isCanvasEmptyBeforePaste = !editor.drawingEntitiesManager.hasDrawingEntities;
    if (clipboardUtils.isClipboardAPIAvailable()) {
      const isSequenceEditInRNABuilderMode = editorSingleton.provideEditorInstance().isSequenceEditInRNABuilderMode;
      if (isSequenceEditInRNABuilderMode || this._pasteIsInProgress) return;
      this._pasteIsInProgress = true;
      const clipboardData = await navigator.clipboard.read();
      this.pasteFromClipboard(clipboardData).finally(() => {
        this._pasteIsInProgress = false;
        if (!isCanvasEmptyBeforePaste) {
          return;
        }
        editor.zoomToStructuresIfNeeded();
      });
    } else if (event) {
      const clipboardData = clipboardUtils.legacyPaste(event.clipboardData, [clipboardUtils.PLAIN_TEXT_MIME_TYPE]);
      this.pasteFromClipboard(clipboardData);
      event.preventDefault();
      if (!isCanvasEmptyBeforePaste) {
        return;
      }
      editor.zoomToStructuresIfNeeded();
    } else {
      KetcherLogger.KetcherLogger.warn('Cannot paste because Clipboard API is not available and paste event does not contain clipboardData');
    }
  }
  async isPasteContentValid(pastedStr) {
    if (!pastedStr.trim()) {
      return false;
    }
    try {
      const editor = editorSingleton.provideEditorInstance();
      const format = identifyStructFormat.identifyStructFormat(pastedStr, true);
      let ketStruct = pastedStr;
      if (format !== structFormatter_types.SupportedFormat.ket) {
        const indigo = ketcherProvider.ketcherProvider.getKetcher(editor.ketcherId).indigo;
        const convertedStruct = await indigo.convert(pastedStr, {
          outputFormat: structService_types.ChemicalMimeType.KET,
          sequenceType: editor.sequenceTypeEnterMode
        });
        ketStruct = convertedStruct.struct;
      }
      const ketSerializer$1 = new ketSerializer.KetSerializer();
      const deserialisedKet = ketSerializer$1.deserializeToDrawingEntities(ketStruct);
      const drawingEntitiesManager = deserialisedKet?.drawingEntitiesManager;
      return Boolean(drawingEntitiesManager && this.isPasteAllowedByMode(drawingEntitiesManager));
    } catch (error) {
      KetcherLogger.KetcherLogger.error('BaseMode.ts::isPasteContentValid', error);
      return false;
    }
  }
  async pasteFromClipboard(clipboardData) {
    let pasteOperations;
    const editor = editorSingleton.provideEditorInstance();
    const pastedStr = await clipboardUtils.getStructStringFromClipboardData(clipboardData);
    if (!pastedStr?.trim()) {
      return;
    }
    const format = identifyStructFormat.identifyStructFormat(pastedStr, true);
    if (format === structFormatter_types.SupportedFormat.ket) {
      pasteOperations = this.pasteKetFormatFragment(pastedStr);
    } else {
      pasteOperations = await this.pasteWithIndigoConversion(pastedStr, editor.sequenceTypeEnterMode);
    }
    if (!pasteOperations || pasteOperations.operations.length === 0) {
      return;
    }
    editor.drawingEntitiesManager.detectBondsOverlappedByMonomers();
    editor.renderersContainer.update(pasteOperations);
    EditorHistory.EditorHistory.getInstance(editor).update(pasteOperations);
    editor.events.mouseLeaveSequenceItem.dispatch();
    await this.scrollForView();
  }
  pasteKetFormatFragment(pastedStr) {
    const editor = editorSingleton.provideEditorInstance();
    const ketSerializer$1 = new ketSerializer.KetSerializer();
    const deserialisedKet = ketSerializer$1.deserializeToDrawingEntities(pastedStr);
    if (!deserialisedKet) {
      throw new Error('Error during parsing file');
    }
    const drawingEntitiesManager = deserialisedKet?.drawingEntitiesManager;
    if (!drawingEntitiesManager || !this.isPasteAllowedByMode(drawingEntitiesManager)) {
      return;
    }
    if (!this.isPasteAvailable(drawingEntitiesManager)) {
      editor.events.openErrorModal.dispatch({
        errorTitle: 'Error Message',
        errorMessage: 'It is impossible to merge fragments. Attachment point to establish bonds are not available.'
      });
      return;
    }
    this.updateEntitiesPosition(drawingEntitiesManager);
    editor.calculateAndStoreNextAutochainPosition(drawingEntitiesManager);
    const {
      command: modelChanges,
      mergedDrawingEntities
    } = drawingEntitiesManager.mergeInto(editor.drawingEntitiesManager);
    modelChanges.merge(this.applyAdditionalPasteOperations(mergedDrawingEntities));
    return modelChanges;
  }
  async pasteWithIndigoConversion(pastedStr, sequenceType) {
    const editor = editorSingleton.provideEditorInstance();
    const indigo = ketcherProvider.ketcherProvider.getKetcher(editor.ketcherId).indigo;
    try {
      const ketStruct = await indigo.convert(pastedStr, {
        outputFormat: structService_types.ChemicalMimeType.KET,
        sequenceType
      });
      return this.pasteKetFormatFragment(ketStruct.struct);
    } catch (error) {
      const stringError = normalizeError.normalizeError(error).message;
      const errorMessage = 'Convert error! ' + stringError;
      this.unsupportedSymbolsError(errorMessage);
      return new Command.Command();
    }
  }
  updateEntitiesPosition(drawingEntitiesManager) {
    const newNodePosition = this.getNewNodePosition();
    const firstEntityPosition = drawingEntitiesManager.allEntities[0]?.[1].position;
    const offset = vec2.Vec2.diff(newNodePosition, new vec2.Vec2(firstEntityPosition));
    drawingEntitiesManager.allEntities.forEach(([, drawindEntity]) => {
      drawingEntitiesManager.moveDrawingEntityModelChange(drawindEntity, offset);
    });
  }
  unsupportedSymbolsError(errorMessage) {
    const editor = editorSingleton.provideEditorInstance();
    editor.events.openErrorModal.dispatch({
      errorTitle: 'Error',
      errorMessage
    });
  }
  checkIfTargetIsInput(event) {
    return event.target instanceof HTMLElement && (event.target?.nodeName === 'INPUT' || event.target?.nodeName === 'TEXTAREA' || event.target.contentEditable === 'true');
  }
  isSelectionOutsideCanvas() {
    return dom.isSelectionOutsideElement(editorSingleton.provideEditorInstance().canvas);
  }
  destroy() {
  }
}

exports.BaseMode = BaseMode;
//# sourceMappingURL=BaseMode.js.map
