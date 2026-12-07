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
import { Command } from '../../../domain/entities/Command.modern.js';
import { SelectLayoutModeOperation } from '../operations/polymerBond/index.modern.js';
import { EditorHistory } from '../EditorHistory.modern.js';
import { provideEditorInstance } from '../editorSingleton.modern.js';
import { DEFAULT_LAYOUT_MODE } from './types/index.modern.js';
import { getModeConstructor } from './modesRegistry.modern.js';
import '../../../utilities/runAsyncAction.modern.js';
import { KetcherLogger } from '../../../utilities/KetcherLogger.modern.js';
import { initHotKeys, keyNorm } from '../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import { isClipboardAPIAvailable, legacyCopy, PLAIN_TEXT_MIME_TYPE, legacyPaste, getStructStringFromClipboardData } from '../../../utilities/clipboardUtils.modern.js';
import { normalizeError } from '../../../utilities/normalizeError.modern.js';
import { isSelectionOutsideElement } from '../../../utilities/dom.modern.js';
import '../../../domain/entities/atom.modern.js';
import '../../../domain/constants/elements.modern.js';
import '../../../domain/constants/element.types.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/constants/chains.modern.js';
import '../../../domain/constants/monomers.modern.js';
import '../../../domain/entities/bond.modern.js';
import '../../../domain/entities/fragment.modern.js';
import '../../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../../domain/entities/sgroup.modern.js';
import { Vec2 } from '../../../domain/entities/vec2.modern.js';
import '../../../domain/entities/rxnArrow.modern.js';
import '../../../domain/entities/simpleObject.modern.js';
import { Struct } from '../../../domain/entities/struct.modern.js';
import '../../../domain/entities/text.modern.js';
import '../../../domain/entities/Axis.modern.js';
import 'lodash';
import '../../formatters/types/ket.modern.js';
import '../../../domain/helpers/monomers.modern.js';
import '../../../domain/entities/multitailArrow.modern.js';
import '../tools/Zoom.modern.js';
import '../../../domain/types/monomers.modern.js';
import '../../../domain/types/entities.modern.js';
import '../../../domain/entities/AmbiguousMonomer.modern.js';
import '../../../domain/entities/monomer-chains/types.modern.js';
import '../tools/types.modern.js';
import '../../../domain/entities/CoreAtom.modern.js';
import { identifyStructFormat } from '../../formatters/identifyStructFormat.modern.js';
import { SupportedFormat } from '../../formatters/structFormatter.types.modern.js';
import { KetSerializer } from '../../../domain/serializers/ket/ketSerializer.modern.js';
import { ChemicalMimeType } from '../../../domain/services/struct/structService.types.modern.js';
import { ketcherProvider } from '../../ketcherProvider.modern.js';

class BaseMode {
  modeName;
  previousMode;
  _pasteIsInProgress = false;
  constructor(modeName, previousMode = DEFAULT_LAYOUT_MODE) {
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
    const ModeConstructor = getModeConstructor(modeName);
    editor.mode.destroy();
    editor.setMode(new ModeConstructor());
    editor.mode.initialize(true, isUndo, false);
  }
  initialize(needRemoveSelection = true, _isUndo = false, _needReArrangeChains = false, _forceRecalculateAntisense = false) {
    const command = new Command();
    const editor = provideEditorInstance();
    command.addOperation(new SelectLayoutModeOperation(this.changeMode.bind(this, editor, this.modeName), this.changeMode.bind(this, editor, this.previousMode, true), this.modeName, this.previousMode));
    if (needRemoveSelection) {
      editor.events.selectSelectionTool.dispatch();
    }
    return command;
  }
  async onKeyDown(event) {
    if (!this.checkIfTargetIsInput(event)) {
      const hotKeys = initHotKeys(this.keyboardEventHandlers);
      const shortcutKey = keyNorm.lookup(hotKeys, event)?.[0];
      if (shortcutKey && this.keyboardEventHandlers[shortcutKey]) {
        if (shortcutKey === 'start-new-sequence') {
          event.preventDefault();
        }
        event.stopImmediatePropagation();
      }
    }
    await new Promise(resolve => {
      setTimeout(() => {
        const editor = provideEditorInstance();
        if (!this.checkIfTargetIsInput(event)) {
          const hotKeys = initHotKeys(this.keyboardEventHandlers);
          const shortcutKey = keyNorm.lookup(hotKeys, event)?.[0];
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
    const editor = provideEditorInstance();
    const drawingEntitiesManager = editor.drawingEntitiesManager.filterSelection();
    const ketSerializer = new KetSerializer();
    const serializedKet = ketSerializer.serialize(new Struct(), drawingEntitiesManager);
    if (isClipboardAPIAvailable()) {
      navigator.clipboard.writeText(serializedKet);
    } else if (event) {
      legacyCopy(event.clipboardData, {
        [PLAIN_TEXT_MIME_TYPE]: serializedKet
      });
      event.preventDefault();
    }
  }
  onCut(event) {
    if (event && (this.checkIfTargetIsInput(event) || this.isSelectionOutsideCanvas())) {
      return;
    }
    const editor = provideEditorInstance();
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
    const editor = provideEditorInstance();
    const isCanvasEmptyBeforePaste = !editor.drawingEntitiesManager.hasDrawingEntities;
    if (isClipboardAPIAvailable()) {
      const isSequenceEditInRNABuilderMode = provideEditorInstance().isSequenceEditInRNABuilderMode;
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
      const clipboardData = legacyPaste(event.clipboardData, [PLAIN_TEXT_MIME_TYPE]);
      this.pasteFromClipboard(clipboardData);
      event.preventDefault();
      if (!isCanvasEmptyBeforePaste) {
        return;
      }
      editor.zoomToStructuresIfNeeded();
    } else {
      KetcherLogger.warn('Cannot paste because Clipboard API is not available and paste event does not contain clipboardData');
    }
  }
  async isPasteContentValid(pastedStr) {
    if (!pastedStr.trim()) {
      return false;
    }
    try {
      const editor = provideEditorInstance();
      const format = identifyStructFormat(pastedStr, true);
      let ketStruct = pastedStr;
      if (format !== SupportedFormat.ket) {
        const indigo = ketcherProvider.getKetcher(editor.ketcherId).indigo;
        const convertedStruct = await indigo.convert(pastedStr, {
          outputFormat: ChemicalMimeType.KET,
          sequenceType: editor.sequenceTypeEnterMode
        });
        ketStruct = convertedStruct.struct;
      }
      const ketSerializer = new KetSerializer();
      const deserialisedKet = ketSerializer.deserializeToDrawingEntities(ketStruct);
      const drawingEntitiesManager = deserialisedKet?.drawingEntitiesManager;
      return Boolean(drawingEntitiesManager && this.isPasteAllowedByMode(drawingEntitiesManager));
    } catch (error) {
      KetcherLogger.error('BaseMode.ts::isPasteContentValid', error);
      return false;
    }
  }
  async pasteFromClipboard(clipboardData) {
    let pasteOperations;
    const editor = provideEditorInstance();
    const pastedStr = await getStructStringFromClipboardData(clipboardData);
    if (!pastedStr?.trim()) {
      return;
    }
    const format = identifyStructFormat(pastedStr, true);
    if (format === SupportedFormat.ket) {
      pasteOperations = this.pasteKetFormatFragment(pastedStr);
    } else {
      pasteOperations = await this.pasteWithIndigoConversion(pastedStr, editor.sequenceTypeEnterMode);
    }
    if (!pasteOperations || pasteOperations.operations.length === 0) {
      return;
    }
    editor.drawingEntitiesManager.detectBondsOverlappedByMonomers();
    editor.renderersContainer.update(pasteOperations);
    EditorHistory.getInstance(editor).update(pasteOperations);
    editor.events.mouseLeaveSequenceItem.dispatch();
    await this.scrollForView();
  }
  pasteKetFormatFragment(pastedStr) {
    const editor = provideEditorInstance();
    const ketSerializer = new KetSerializer();
    const deserialisedKet = ketSerializer.deserializeToDrawingEntities(pastedStr);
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
    const editor = provideEditorInstance();
    const indigo = ketcherProvider.getKetcher(editor.ketcherId).indigo;
    try {
      const ketStruct = await indigo.convert(pastedStr, {
        outputFormat: ChemicalMimeType.KET,
        sequenceType
      });
      return this.pasteKetFormatFragment(ketStruct.struct);
    } catch (error) {
      const stringError = normalizeError(error).message;
      const errorMessage = 'Convert error! ' + stringError;
      this.unsupportedSymbolsError(errorMessage);
      return new Command();
    }
  }
  updateEntitiesPosition(drawingEntitiesManager) {
    const newNodePosition = this.getNewNodePosition();
    const firstEntityPosition = drawingEntitiesManager.allEntities[0]?.[1].position;
    const offset = Vec2.diff(newNodePosition, new Vec2(firstEntityPosition));
    drawingEntitiesManager.allEntities.forEach(([, drawindEntity]) => {
      drawingEntitiesManager.moveDrawingEntityModelChange(drawindEntity, offset);
    });
  }
  unsupportedSymbolsError(errorMessage) {
    const editor = provideEditorInstance();
    editor.events.openErrorModal.dispatch({
      errorTitle: 'Error',
      errorMessage
    });
  }
  checkIfTargetIsInput(event) {
    return event.target instanceof HTMLElement && (event.target?.nodeName === 'INPUT' || event.target?.nodeName === 'TEXTAREA' || event.target.contentEditable === 'true');
  }
  isSelectionOutsideCanvas() {
    return isSelectionOutsideElement(provideEditorInstance().canvas);
  }
  destroy() {
  }
}

export { BaseMode };
//# sourceMappingURL=BaseMode.modern.js.map
