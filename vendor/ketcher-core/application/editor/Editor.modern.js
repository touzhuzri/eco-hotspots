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
import { drawnStructuresSelector } from './constants.modern.js';
import { EditorType } from './editor.types.modern.js';
import { resetEditorEvents, editorEvents, renderersEvents, hotkeysConfiguration } from './editorEvents.modern.js';
import { MacromoleculesConverter } from './MacromoleculesConverter.modern.js';
import { MonomerWizardCanvasOperation } from './operations/monomerCreation/MonomerWizardCanvasOperation.modern.js';
import { DEFAULT_LAYOUT_MODE, HAS_CONTENT_LAYOUT_MODE } from './modes/types/index.modern.js';
import { getModeConstructor } from './modes/modesRegistry.modern.js';
import { toolsMap } from './tools/index.modern.js';
import { PolymerBond } from './tools/Bond.modern.js';
import { isBaseTool } from './tools/Tool.modern.js';
import { KetTemplateType, KetMonomerGroupTemplateClass } from '../formatters/types/ket.modern.js';
import { FlexModePolymerBondRenderer } from '../render/renderers/PolymerBondRenderer/FlexModePolymerBondRenderer.modern.js';
import { SnakeModePolymerBondRenderer } from '../render/renderers/PolymerBondRenderer/SnakeModePolymerBondRenderer.modern.js';
import { getRenderedStructuresBbox } from '../render/renderers/utils.modern.js';
import { BaseSequenceItemRenderer } from '../render/renderers/sequence/BaseSequenceItemRenderer.modern.js';
import { SequenceRenderer } from '../render/renderers/sequence/SequenceRenderer.modern.js';
import { ketcherProvider } from '../ketcherProvider.modern.js';
import '../../domain/entities/atom.modern.js';
import '../../domain/constants/elements.modern.js';
import '../../domain/constants/element.types.modern.js';
import '../../domain/constants/generics.modern.js';
import '../../domain/constants/chains.modern.js';
import { KetMonomerClass } from '../../domain/constants/monomers.modern.js';
import { SnakeLayoutCellWidth } from '../../domain/constants/layout.modern.js';
import '../../domain/entities/bond.modern.js';
import '../../domain/entities/fragment.modern.js';
import '../../utilities/runAsyncAction.modern.js';
import { KetcherLogger } from '../../utilities/KetcherLogger.modern.js';
import { SettingsManager } from '../../utilities/SettingsManager.modern.js';
import { initHotKeys, keyNorm } from '../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../utilities/clipboardUtils.modern.js';
import { isValidModificationTypes, getDisallowedModificationTypes, DISALLOWED_MODIFICATION_TYPE_ERROR_MESSAGE, isValidHelmAlias, isValidBilnAlias, isValidHelmAliasLength, isValidIdtAlias, getTooLongIdtAliasEntries, MONOMER_GROUP_TEMPLATE_NAME_MAX_LENGTH, MONOMER_GROUP_TEMPLATE_NAME_MAX_LENGTH_ERROR_MESSAGE, MODIFICATION_TYPES_EMPTY_ERROR_MESSAGE, HELM_ALIAS_FORMAT_ERROR_MESSAGE, BILN_ALIAS_FORMAT_ERROR_MESSAGE, HELM_ALIAS_LENGTH_ERROR_MESSAGE, IDT_ALIAS_SLASH_ERROR_MESSAGE, IDT_ALIAS_LENGTH_ERROR_MESSAGE } from '../../utilities/monomers.modern.js';
import { isEditableInputTarget, blurActiveElement } from '../../utilities/dom.modern.js';
import '../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../domain/entities/sgroup.modern.js';
import { Vec2 } from '../../domain/entities/vec2.modern.js';
import '../../domain/entities/rxnArrow.modern.js';
import '../../domain/entities/simpleObject.modern.js';
import { Struct } from '../../domain/entities/struct.modern.js';
import '../../domain/entities/text.modern.js';
import { getMonomerTemplateRefFromMonomerItem, getKetRef, setMonomerTemplatePrefix } from '../../domain/serializers/ket/helpers.modern.js';
import '../../domain/entities/multitailArrow.modern.js';
import { BaseMonomer } from '../../domain/entities/BaseMonomer.modern.js';
import { AttachmentPointName } from '../../domain/types/monomers.modern.js';
import '../../domain/types/entities.modern.js';
import { Sugar } from '../../domain/entities/Sugar.modern.js';
import { isAmbiguousMonomerLibraryItem, getMonomerUniqueKey, isLibraryItemRnaPreset, getAminoAcidsToModify } from '../../domain/helpers/monomers.modern.js';
import { Coordinates } from './shared/coordinates.modern.js';
import { Phosphate } from '../../domain/entities/Phosphate.modern.js';
import '../../domain/entities/Axis.modern.js';
import { setEditorInstance, resetEditorInstance } from './editorSingleton.modern.js';
import { Command } from '../../domain/entities/Command.modern.js';
import '../../domain/entities/AmbiguousMonomer.modern.js';
import { SequenceType } from '../../domain/entities/monomer-chains/types.modern.js';
import { ChainsCollection } from '../../domain/entities/monomer-chains/ChainsCollection.modern.js';
import { HydrogenBond } from '../../domain/entities/HydrogenBond.modern.js';
import './tools/types.modern.js';
import '../../domain/entities/CoreAtom.modern.js';
import { DrawingEntitiesManager, MONOMER_START_X_POSITION, MONOMER_START_Y_POSITION } from '../../domain/entities/DrawingEntitiesManager.modern.js';
import { getStructureBbox } from '../../domain/entities/structureBbox.modern.js';
import { DOMSubscription as DOMSubscription_1 } from '../../node_modules/subscription/index.modern.js';
import monomersDataRaw from './data/monomers.modern.js';
import { EditorHistory } from './EditorHistory.modern.js';
import { EditorHistoryAction } from './EditorHistoryAction.modern.js';
import { ZoomTool } from './tools/Zoom.modern.js';
import { ViewModel } from '../render/view-model/ViewModel.modern.js';
import { HandTool } from './tools/Hand.modern.js';
import { debounce } from 'lodash';
import '../render/raphael-ext.modern.js';
import '../render/restruct/generalEnumTypes.modern.js';
import '../render/restruct/reatom.modern.js';
import '../render/restruct/showHydrogenLabels.modern.js';
import '../render/renderers/constants.modern.js';
import 'svgpath';
import '../render/render.constants.modern.js';
import '../render/restruct/rergroup.modern.js';
import './shared/constants.modern.js';
import 'paper';
import 'lodash/fp';
import '../render/restruct/remultitailArrow.modern.js';
import '../render/notifyRenderComplete.modern.js';
import { provideEditorSettings } from './editorSettings.modern.js';
import 'd3';
import { BaseMonomerRenderer } from '../render/renderers/BaseMonomerRenderer.modern.js';
import '../../domain/entities/CoreBond.modern.js';
import '../render/renderers/BondPathRenderer/constants.modern.js';
import '../render/renderers/ChemRenderer.modern.js';
import '../render/renderers/PeptideRenderer.modern.js';
import '../render/renderers/PhosphateRenderer.modern.js';
import '../render/renderers/SugarRenderer.modern.js';
import '../render/renderers/RNABaseRenderer.modern.js';
import '../render/renderers/UnsplitNucleotideRenderer.modern.js';
import '../../domain/AttachmentPoint.modern.js';
import '../render/renderers/SGroupRenderer.modern.js';
import { monomerFactory } from '../render/renderers/monomerFactory.modern.js';
import '../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.modern.js';
import '../render/renderers/sequence/SequenceNodeRendererFactory.modern.js';
import '../render/render.types.modern.js';
import { getEmptyMonomersLibraryJson, parseMonomersLibrary, validateMonomerName, MonomerNameValidationErrorType } from './helpers.modern.js';
import { TransientDrawingView } from '../render/renderers/TransientView/TransientDrawingView.modern.js';
import { SelectLayoutModeOperation } from './operations/polymerBond/index.modern.js';
import './operations/atom/index.modern.js';
import './operations/bond/index.modern.js';
import './operations/OperationType.modern.js';
import './operations/descriptors.modern.js';
import './operations/ifThen.modern.js';
import './operations/fragment.modern.js';
import './operations/fragmentStereoAtom.modern.js';
import './operations/rgroupAttachmentPoint/index.modern.js';
import './operations/sgroup/index.modern.js';
import { ReinitializeModeOperation } from './operations/modes/index.modern.js';
import { LineLengthChangeOperation } from './operations/editor/LineLengthChangeOperation.modern.js';
import { SelectBase } from './tools/select/SelectBase.modern.js';
import { KetSerializer } from '../../domain/serializers/ket/ketSerializer.modern.js';
import '../../domain/serializers/mol/common.modern.js';
import '../../domain/serializers/mol/utils.modern.js';
import { LibraryItemDragDropHandler } from './libraryItemDragDrop/LibraryItemDragDropHandler.modern.js';

const SCROLL_SMOOTHNESS_IM_MS = 300;
const turnOnScrollAnimation = canvas => {
  canvas.style('transition', `transform ${SCROLL_SMOOTHNESS_IM_MS}ms ease`);
};
class MonomerLibraryConvertError extends Error {
  constructor(message, cause) {
    super(message, {
      cause
    });
    this.name = 'MonomerLibraryConvertError';
  }
}
const debouncedTurnOffScrollAnimation = debounce(canvas => {
  canvas.style('transition', 'none');
}, SCROLL_SMOOTHNESS_IM_MS);
const EditorClassName = 'Ketcher-polymer-editor-root';
const KETCHER_MACROMOLECULES_ROOT_NODE_SELECTOR = `.${EditorClassName}`;
const NATURAL_AMINO_ACID_MODIFICATION_TYPE = 'Natural amino acid';
const hasBilnAliasUniquenessScope = monomerClass => monomerClass === KetMonomerClass.AminoAcid || monomerClass === KetMonomerClass.CHEM;
const getHelmAliasUniquenessScope = monomerClass => {
  switch (monomerClass) {
    case KetMonomerClass.AminoAcid:
      return 'peptide';
    case KetMonomerClass.Sugar:
    case KetMonomerClass.Base:
    case KetMonomerClass.Phosphate:
    case KetMonomerClass.RNA:
      return 'rna';
    case KetMonomerClass.CHEM:
      return 'chem';
    default:
      return monomerClass;
  }
};
let persistentMonomersLibrary = [];
let persistentMonomersLibraryParsedJson = null;
class CoreEditor {
  events;
  ketcherId;
  _type;
  renderersContainer;
  transientDrawingView;
  drawingEntitiesManager;
  viewModel;
  lastCursorPosition = new Vec2(0, 0);
  lastCursorPositionOfCanvas = new Vec2(0, 0);
  _monomersLibraryParsedJson = null;
  _monomersLibrary = [];
  canvas;
  ketcherRootElement;
  drawnStructuresWrapperElement;
  canvasOffset = {
    width: 0,
    height: 0,
    x: 0,
    y: 0
  };
  ketcherRootElementBoundingClientRect;
  nextAutochainPosition = undefined;
  libraryItemDragCancelled = false;
  theme;
  dragDropHandler;
  zoomTool;
  tool;
  get selectedTool() {
    return this.tool;
  }
  mode;
  previousModes = [];
  sequenceTypeEnterMode = SequenceType.RNA;
  micromoleculesEditor;
  monomerWizardMode;
  pendingMonomerWizardInstanceReplacement;
  get isMonomerWizardSessionActive() {
    return Boolean(this.monomerWizardMode);
  }
  hotKeyEventHandler = () => {};
  copyEventHandler = () => {};
  pasteEventHandler = () => {};
  cutEventHandler = () => {};
  keydownEventHandler = () => {};
  contextMenuEventHandler = () => {};
  cleanupsForDomEvents = [];
  constructor({
    ketcherId,
    theme,
    canvas,
    renderersContainer,
    mode
  }) {
    const ketcher = ketcherProvider.getKetcher(ketcherId);
    this._type = EditorType.Micromolecules;
    this.ketcherId = ketcherId;
    this.theme = theme;
    this.canvas = canvas;
    this.ketcherRootElement = this.canvas?.closest(KETCHER_MACROMOLECULES_ROOT_NODE_SELECTOR);
    this.drawnStructuresWrapperElement = canvas.querySelector(drawnStructuresSelector);
    this.mode = mode ?? new (getModeConstructor(DEFAULT_LAYOUT_MODE))();
    resetEditorEvents();
    this.events = editorEvents;
    KetSerializer.setMonomerFactory(monomerFactory);
    this.setMonomersLibrary(monomersDataRaw);
    this.events.updateMonomersLibrary.dispatch();
    this.subscribeEvents();
    this.renderersContainer = renderersContainer;
    this.drawingEntitiesManager = new DrawingEntitiesManager();
    this.viewModel = new ViewModel();
    this.dragDropHandler = new LibraryItemDragDropHandler({
      get drawingEntitiesManager() {
        return this.getEditor().drawingEntitiesManager;
      },
      renderersContainer: this.renderersContainer,
      events: this.events,
      getCanvasOffset: () => this.canvasOffset,
      getKetcherRootRect: () => this.ketcherRootElementBoundingClientRect,
      getModeName: () => this.mode.modeName,
      getEditor: () => this,
      getTransientDrawingView: () => this.transientDrawingView,
      placeItemOnCanvas: (item, position) => this.placeItemOnCanvasForHandler(item, position),
      calculateAndStoreNextAutochainPosition: lastMonomer => this.calculateAndStoreNextAutochainPosition(lastMonomer)
    });
    this.dragDropHandler.subscribe();
    this.domEventSetup();
    this.setupContextMenuEvents();
    this.setupKeyboardEvents();
    this.setupHotKeysEvents();
    this.setupCopyPasteEvent();
    this.resetCanvasOffset();
    this.resetKetcherRootElementOffset();
    this.zoomTool = ZoomTool.initInstance(this.drawingEntitiesManager);
    this.transientDrawingView = new TransientDrawingView();
    setEditorInstance(this);
    this.micromoleculesEditor = ketcher?.editor;
    this.initializeGlobalEventListeners();
  }
  resetCanvasOffset() {
    this.canvasOffset = this.canvas.getBoundingClientRect();
  }
  resetKetcherRootElementOffset() {
    this.ketcherRootElementBoundingClientRect = this.ketcherRootElement?.getBoundingClientRect();
  }
  initializeGlobalEventListeners() {
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    window.addEventListener('blur', this.handleWindowBlur);
    window.addEventListener('resize', this.handleWindowResize);
  }
  handleVisibilityChange = () => {
    if (document.hidden) {
      this.cancelActiveDrag();
    }
  };
  handleWindowBlur = () => {
    this.cancelActiveDrag();
  };
  handleWindowResize = () => {
    this.resetCanvasOffset();
    this.resetKetcherRootElementOffset();
  };
  cancelActiveDrag() {
    if (this.tool instanceof SelectBase && this.tool.mode !== 'standby') {
      this.tool.stopMovement();
    }
  }
  clearSelectionAfterCopy() {
    const hasSelectedEntities = this.drawingEntitiesManager.selectedEntitiesArr.length > 0;
    if (!hasSelectedEntities) {
      return;
    }
    const modelChanges = this.drawingEntitiesManager.unselectAllDrawingEntities();
    this.renderersContainer.update(modelChanges);
  }
  clearMonomersLibrary() {
    this._monomersLibrary = [];
    this._monomersLibraryParsedJson = getEmptyMonomersLibraryJson();
  }
  async initializeMonomersLibraryFromKetcher(monomersLibraryUpdate, monomersLibraryReplace, onError) {
    const monomersLibraryUpdateData = monomersLibraryUpdate || monomersLibraryReplace;
    if (!monomersLibraryUpdateData) {
      return;
    }
    try {
      const ketcher = ketcherProvider.getKetcher(this.ketcherId);
      if (monomersLibraryReplace) {
        this.clearMonomersLibrary();
      }
      const monomersLibraryUpdateInKetFormat = await ketcher.ensureMonomersLibraryDataInKetFormat(monomersLibraryUpdateData);
      this.updateMonomersLibrary(monomersLibraryUpdateInKetFormat);
    } catch (err) {
      KetcherLogger.error('Editor::initializeMonomersLibraryFromKetcher failed:', err);
      let errorMessage;
      if (err instanceof Error) {
        errorMessage = err.message;
      } else if (typeof err === 'string') {
        errorMessage = err;
      } else {
        errorMessage = 'Failed to load monomers library';
      }
      const errorTitle = err instanceof MonomerLibraryConvertError ? 'Monomer library conversion failed' : 'Monomer library update failed';
      this.events.openErrorModal.dispatch({
        errorMessage,
        errorTitle
      });
      onError?.(err);
    }
  }
  setMonomersLibrary(monomersDataRaw) {
    if (persistentMonomersLibrary.length !== 0 && persistentMonomersLibraryParsedJson !== undefined) {
      this._monomersLibrary = persistentMonomersLibrary;
      this._monomersLibraryParsedJson = persistentMonomersLibraryParsedJson;
      return;
    }
    const {
      monomersLibraryParsedJson,
      monomersLibrary
    } = parseMonomersLibrary(monomersDataRaw);
    this._monomersLibrary = monomersLibrary;
    this._monomersLibraryParsedJson = monomersLibraryParsedJson;
    const storedMonomerLibraryUpdates = SettingsManager.monomerLibraryUpdates;
    storedMonomerLibraryUpdates.forEach(update => {
      const parsedUpdate = JSON.parse(update);
      if (parsedUpdate.removedMonomerRef) {
        const monomer = this._monomersLibrary.find(item => !isAmbiguousMonomerLibraryItem(item) && getMonomerTemplateRefFromMonomerItem(item) === parsedUpdate.removedMonomerRef);
        if (monomer) this.removeMonomerFromLibrary(monomer, false);
      } else if (parsedUpdate.replacement) {
        this.clearMonomersLibrary();
        this.updateMonomersLibrary(parsedUpdate.data);
      } else {
        this.updateMonomersLibrary(parsedUpdate.data || update, parsedUpdate.editedMonomerRef);
      }
    });
    persistentMonomersLibrary = this._monomersLibrary;
    persistentMonomersLibraryParsedJson = this._monomersLibraryParsedJson;
  }
  updateMonomersLibrary(monomersDataRaw, editedMonomerRef) {
    const monomersLibraryParsedJson = this._monomersLibraryParsedJson;
    if (!monomersLibraryParsedJson) {
      throw new Error('Editor::updateMonomersLibrary: monomers library parsed JSON is not initialized');
    }
    const {
      monomersLibraryParsedJson: newMonomersLibraryChunkParsedJson,
      monomersLibrary: newMonomersLibraryChunk
    } = parseMonomersLibrary(monomersDataRaw);
    const isEditedMonomer = monomer => !isAmbiguousMonomerLibraryItem(monomer) && getMonomerTemplateRefFromMonomerItem(monomer) === editedMonomerRef;
    const editedMonomer = editedMonomerRef ? this._monomersLibrary.find(isEditedMonomer) : undefined;
    if (editedMonomerRef && (newMonomersLibraryChunk.length !== 1 || !editedMonomer)) {
      throw new Error('The original monomer is no longer available for editing.');
    }
    const reportValidationError = (name, reason) => {
      KetcherLogger.error('Editor::updateMonomersLibrary', `${name}: ${reason}`);
    };
    const areSameMonomers = (firstMonomer, secondMonomer) => {
      if (!firstMonomer?.props || !secondMonomer?.props) {
        return false;
      }
      return firstMonomer.props.MonomerName === secondMonomer.props.MonomerName && firstMonomer.props.MonomerClass === secondMonomer.props.MonomerClass && firstMonomer.props.hidden === secondMonomer.props.hidden;
    };
    const getIdtAliasesList = idtAliases => {
      const base = idtAliases?.base;
      const mods = idtAliases?.modifications;
      return [base, mods?.internal, mods?.endpoint3, mods?.endpoint5].filter(v => typeof v === 'string' && v.length > 0);
    };
    const getIdtModificationAliases = monomer => getIdtAliasesList(monomer?.props?.idtAliases);
    const formatIdtAliasDetails = idtAliases => [idtAliases?.base ? `IDT base alias "${idtAliases.base}"` : null, idtAliases?.modifications?.endpoint3 ? `IDT 3' alias "${idtAliases.modifications.endpoint3}"` : null, idtAliases?.modifications?.endpoint5 ? `IDT 5' alias "${idtAliases.modifications.endpoint5}"` : null, idtAliases?.modifications?.internal ? `IDT internal alias "${idtAliases.modifications.internal}"` : null].filter(Boolean);
    const formatAliasDetails = monomer => [monomer.props?.aliasHELM ? `HELM alias "${monomer.props.aliasHELM}"` : null, monomer.props?.aliasBILN ? `BILN alias "${monomer.props.aliasBILN}"` : null, ...formatIdtAliasDetails(monomer.props?.idtAliases)].filter(Boolean).join(', ');
    const getCollisionErrorMessage = (incoming, conflicting, aliasDetails) => {
      const detail = aliasDetails ? ` (${aliasDetails})` : '';
      const isHelmCollision = Boolean(incoming.props?.aliasHELM) && conflicting.props?.aliasHELM === incoming.props?.aliasHELM;
      const isBilnCollision = Boolean(incoming.props?.aliasBILN) && conflicting.props?.aliasBILN === incoming.props?.aliasBILN;
      if (isHelmCollision || isBilnCollision) {
        return `Alias collision detected${detail}.`;
      }
      return `Duplicate IDT aliases detected${detail}. IDT aliases for 5', 3', internal and base positions must be unique.`;
    };
    newMonomersLibraryChunk.forEach(newMonomer => {
      if (!isValidModificationTypes(newMonomer.props?.modificationTypes)) {
        reportValidationError(newMonomer.props.MonomerName, `Monomer definition contains invalid modificationTypes value. ${MODIFICATION_TYPES_EMPTY_ERROR_MESSAGE}`);
        return;
      }
      const disallowedModificationTypes = getDisallowedModificationTypes(newMonomer.props?.modificationTypes);
      if (disallowedModificationTypes.length > 0) {
        reportValidationError(newMonomer.props.MonomerName, `${DISALLOWED_MODIFICATION_TYPE_ERROR_MESSAGE} Offending modification type(s): ${disallowedModificationTypes.join(', ')}.`);
        return;
      }
      const newMonomerHasBilnAliasUniquenessScope = hasBilnAliasUniquenessScope(newMonomer.props?.MonomerClass);
      const newMonomerHelmAliasUniquenessScope = getHelmAliasUniquenessScope(newMonomer.props?.MonomerClass);
      if (newMonomer.props?.aliasHELM && !isValidHelmAlias(newMonomer.props.aliasHELM)) {
        reportValidationError(newMonomer.props.MonomerName, `${HELM_ALIAS_FORMAT_ERROR_MESSAGE}`);
        return;
      }
      if (newMonomer.props?.aliasBILN && !isValidBilnAlias(newMonomer.props.aliasBILN)) {
        reportValidationError(newMonomer.props.MonomerName, `${BILN_ALIAS_FORMAT_ERROR_MESSAGE}`);
        return;
      }
      if (newMonomer.props?.aliasHELM && !isValidHelmAliasLength(newMonomer.props.aliasHELM)) {
        reportValidationError(newMonomer.props.MonomerName, `${HELM_ALIAS_LENGTH_ERROR_MESSAGE}`);
        return;
      }
      const newMonomerModificationAliases = getIdtModificationAliases(newMonomer);
      const originalModificationAliases = editedMonomer ? getIdtModificationAliases(editedMonomer) : [];
      const hasOriginalSymbol = editedMonomer?.props.MonomerName === newMonomer.props.MonomerName && editedMonomer?.props.MonomerClass === newMonomer.props.MonomerClass;
      const hasChangedHelmAlias = editedMonomer?.props.aliasHELM !== newMonomer.props.aliasHELM;
      const hasChangedBilnAlias = editedMonomer?.props.aliasBILN !== newMonomer.props.aliasBILN;
      const conflictingMonomer = this._monomersLibrary.find(monomer => {
        if (editedMonomerRef ? isEditedMonomer(monomer) : areSameMonomers(monomer, newMonomer)) {
          return false;
        }
        const existingMonomerModificationAliases = getIdtModificationAliases(monomer);
        return Boolean(editedMonomerRef) && !hasOriginalSymbol && areSameMonomers(monomer, newMonomer) || Boolean(editedMonomerRef) && monomer.props?.MonomerClass === newMonomer.props.MonomerClass && (!hasOriginalSymbol && monomer.props.aliasHELM === newMonomer.props.MonomerName || hasChangedHelmAlias && monomer.props.MonomerName === newMonomer.props.aliasHELM) || Boolean(newMonomer.props?.aliasHELM) && hasChangedHelmAlias && getHelmAliasUniquenessScope(monomer.props?.MonomerClass) === newMonomerHelmAliasUniquenessScope && monomer.props?.aliasHELM === newMonomer.props?.aliasHELM || newMonomerHasBilnAliasUniquenessScope && Boolean(newMonomer.props?.aliasBILN) && hasChangedBilnAlias && hasBilnAliasUniquenessScope(monomer.props?.MonomerClass) && monomer.props?.aliasBILN === newMonomer.props?.aliasBILN || newMonomerModificationAliases.some(alias => !originalModificationAliases.includes(alias) && existingMonomerModificationAliases.includes(alias));
      });
      if (conflictingMonomer) {
        reportValidationError(newMonomer.props.MonomerName, getCollisionErrorMessage(newMonomer, conflictingMonomer, formatAliasDetails(newMonomer)));
        return;
      }
      if (newMonomer.props?.idtAliases && !newMonomer.props.idtAliases.base) {
        reportValidationError(newMonomer.props.MonomerName, `Base IDT alias is required when idtAliases is defined.`);
        return;
      }
      if (newMonomer.props?.idtAliases) {
        const {
          base,
          modifications
        } = newMonomer.props.idtAliases;
        const aliasesToValidate = [base, modifications?.endpoint3, modifications?.endpoint5, modifications?.internal].filter(Boolean);
        const hasInvalidSlash = aliasesToValidate.some(alias => !isValidIdtAlias(alias));
        if (hasInvalidSlash) {
          reportValidationError(newMonomer.props.MonomerName, `${IDT_ALIAS_SLASH_ERROR_MESSAGE} The monomer was not added to the library.`);
          return;
        }
        const tooLongEntries = getTooLongIdtAliasEntries(newMonomer.props.idtAliases);
        if (tooLongEntries.length > 0) {
          const offenders = tooLongEntries.map(({
            alias: field,
            value
          }) => `${field}="${value}"`).join(', ');
          reportValidationError(newMonomer.props.MonomerName, `${IDT_ALIAS_LENGTH_ERROR_MESSAGE} Offending field(s): ${offenders}.`);
          return;
        }
      }
      const existingMonomerIndex = this._monomersLibrary.findIndex(monomer => editedMonomerRef ? isEditedMonomer(monomer) : areSameMonomers(monomer, newMonomer));
      const newMonomerTemplateRef = getMonomerTemplateRefFromMonomerItem(newMonomer);
      if (existingMonomerIndex === -1) {
        this._monomersLibrary.push(newMonomer);
        monomersLibraryParsedJson.root.templates.push(getKetRef(newMonomerTemplateRef));
        monomersLibraryParsedJson[newMonomerTemplateRef] = newMonomersLibraryChunkParsedJson[newMonomerTemplateRef];
      } else {
        const existingMonomerTemplateRef = getMonomerTemplateRefFromMonomerItem(this._monomersLibrary[existingMonomerIndex]);
        const existingMonomerRefIndex = monomersLibraryParsedJson.root.templates.findIndex(template => template.$ref === existingMonomerTemplateRef);
        if (existingMonomerRefIndex === -1) {
          KetcherLogger.error('Editor::updateMonomersLibrary: A ref is missing for a monomer in library', existingMonomerTemplateRef);
        } else {
          const existingMonomer = this._monomersLibrary[existingMonomerIndex];
          const {
            id
          } = existingMonomer.props;
          const existingMonomerId = id ?? getMonomerUniqueKey(existingMonomer);
          this._monomersLibrary[existingMonomerIndex] = newMonomer;
          this._monomersLibrary[existingMonomerIndex].props.id = existingMonomerId;
          monomersLibraryParsedJson[existingMonomerTemplateRef] = {
            ...newMonomersLibraryChunkParsedJson[newMonomerTemplateRef],
            id: existingMonomerId
          };
        }
      }
    });
    newMonomersLibraryChunkParsedJson.root.templates.forEach(templateRef => {
      const templateDefinition = newMonomersLibraryChunkParsedJson[templateRef.$ref];
      if (templateDefinition.type !== KetTemplateType.MONOMER_GROUP_TEMPLATE) {
        return;
      }
      if (templateDefinition.class !== KetMonomerGroupTemplateClass.RNA) {
        reportValidationError(templateRef.$ref, `Monomer group template class must be "${KetMonomerGroupTemplateClass.RNA}". The template was not added to the library.`);
        return;
      }
      const monomerNameValidationResult = validateMonomerName(templateDefinition.name);
      if (!monomerNameValidationResult.isValid) {
        switch (monomerNameValidationResult.error) {
          case MonomerNameValidationErrorType.Empty:
            reportValidationError(templateRef.$ref, `Monomer group template name cannot be empty or whitespace. The template was not added to the library.`);
            return;
          case MonomerNameValidationErrorType.TooLong:
            {
              const truncatedTemplateName = `${templateDefinition.name.slice(0, MONOMER_GROUP_TEMPLATE_NAME_MAX_LENGTH)}...`;
              KetcherLogger.error(`Editor::updateMonomersLibrary: Load of monomer group template "${truncatedTemplateName}" (length: ${templateDefinition.name.length}, template: ${templateRef.$ref}) has failed. ${MONOMER_GROUP_TEMPLATE_NAME_MAX_LENGTH_ERROR_MESSAGE} The template was not added to the library.`);
              return;
            }
          case MonomerNameValidationErrorType.InvalidCharacters:
            KetcherLogger.error(`Editor::updateMonomersLibrary: Load of monomer group template "${templateDefinition.name}" (template: ${templateRef.$ref}) has failed. Monomer group template name must consist only of letters, numbers, hyphens, underscores and asterisks. The template was not added to the library.`);
            return;
        }
      }
      const newTemplateIdtAliases = getIdtAliasesList(templateDefinition.idtAliases);
      if (newTemplateIdtAliases.length > 0) {
        const conflictingMonomer = this._monomersLibrary.find(monomer => getIdtModificationAliases(monomer).some(alias => newTemplateIdtAliases.includes(alias)));
        const conflictingTemplateRef = monomersLibraryParsedJson.root.templates.find(existingTemplateRef => {
          if (existingTemplateRef.$ref === templateRef.$ref) {
            return false;
          }
          const existingTemplate = monomersLibraryParsedJson[existingTemplateRef.$ref];
          if (existingTemplate?.type !== KetTemplateType.MONOMER_GROUP_TEMPLATE) {
            return false;
          }
          return getIdtAliasesList(existingTemplate.idtAliases).some(alias => newTemplateIdtAliases.includes(alias));
        });
        if (conflictingMonomer || conflictingTemplateRef) {
          const detail = formatIdtAliasDetails(templateDefinition.idtAliases).join(', ');
          reportValidationError(templateDefinition.name, `Duplicate IDT aliases detected${detail ? ` (${detail})` : ''}. IDT aliases for 5', 3', internal and base positions must be unique.`);
          return;
        }
      }
      monomersLibraryParsedJson[templateRef.$ref] = templateDefinition;
      if (!monomersLibraryParsedJson.root.templates.find(existingTemplateRef => existingTemplateRef.$ref === templateRef.$ref)) {
        monomersLibraryParsedJson.root.templates.push(templateRef);
      }
    });
    this.events.updateMonomersLibrary.dispatch();
  }
  get monomersLibraryParsedJson() {
    return this._monomersLibraryParsedJson;
  }
  get monomersLibrary() {
    return this._monomersLibrary;
  }
  isMonomerReferencedInLibrary(monomer) {
    const ref = getMonomerTemplateRefFromMonomerItem(monomer);
    return this._monomersLibraryParsedJson?.root.templates.some(({
      $ref
    }) => {
      const template = this._monomersLibraryParsedJson?.[$ref];
      if (template?.type === KetTemplateType.AMBIGUOUS_MONOMER_TEMPLATE && 'options' in template) {
        return template.options.some(({
          templateId
        }) => templateId === ref || setMonomerTemplatePrefix(templateId) === ref);
      }
      return template?.type === KetTemplateType.MONOMER_GROUP_TEMPLATE && template.templates.some(component => component.$ref === ref);
    }) ?? false;
  }
  removeMonomerFromLibrary(monomer, shouldPersist = true) {
    if (this.isMonomerReferencedInLibrary(monomer)) {
      throw new Error('A monomer used in an RNA preset or ambiguous monomer cannot be deleted.');
    }
    const ref = getMonomerTemplateRefFromMonomerItem(monomer);
    const index = this._monomersLibrary.findIndex(item => !isAmbiguousMonomerLibraryItem(item) && getMonomerTemplateRefFromMonomerItem(item) === ref);
    if (index === -1 || !this._monomersLibraryParsedJson) return;
    this._monomersLibrary.splice(index, 1);
    this._monomersLibraryParsedJson.root.templates = this._monomersLibraryParsedJson.root.templates.filter(({
      $ref
    }) => $ref !== ref);
    delete this._monomersLibraryParsedJson[ref];
    if (shouldPersist && SettingsManager.persistMonomerLibraryUpdates) {
      SettingsManager.addMonomerLibraryUpdate(JSON.stringify({
        removedMonomerRef: ref
      }));
    }
    this.events.updateMonomersLibrary.dispatch();
  }
  checkIfMonomerSymbolClassPairExists(symbol, monomerClass) {
    if (!monomerClass) {
      return true;
    }
    return this._monomersLibrary.some(monomerItem => {
      if (isAmbiguousMonomerLibraryItem(monomerItem)) {
        return false;
      }
      const {
        props
      } = monomerItem;
      return props.MonomerClass === monomerClass && (props.aliasHELM === symbol || props.MonomerName === symbol);
    });
  }
  checkIfBilnAliasExists(alias) {
    return this._monomersLibrary.some(monomerItem => {
      if (isAmbiguousMonomerLibraryItem(monomerItem)) {
        return false;
      }
      return hasBilnAliasUniquenessScope(monomerItem.props.MonomerClass) && monomerItem.props.aliasBILN === alias;
    });
  }
  checkIfPresetCodeExists(code) {
    const rnaPresets = this.defaultRnaPresetsLibraryItems;
    return rnaPresets.some(preset => preset.name === code);
  }
  get defaultRnaPresetsLibraryItems() {
    const monomersLibraryJson = this.monomersLibraryParsedJson;
    if (!monomersLibraryJson) {
      return [];
    }
    return monomersLibraryJson.root.templates.filter(templateRef => {
      const template = monomersLibraryJson[templateRef.$ref];
      if (!template) {
        KetcherLogger.error(`There is a ref for rna preset template ${templateRef.$ref}, but template definition is not found`);
        return false;
      }
      return template.type === KetTemplateType.MONOMER_GROUP_TEMPLATE && template.class === KetMonomerGroupTemplateClass.RNA;
    }).map(templateRef => monomersLibraryJson[templateRef.$ref]);
  }
  get isLibraryItemDragCancelled() {
    return this.libraryItemDragCancelled;
  }
  set isLibraryItemDragCancelled(value) {
    this.libraryItemDragCancelled = value;
  }
  cancelLibraryItemDrag() {
    if (this.dragDropHandler.isDragging) {
      this.libraryItemDragCancelled = true;
      this.events.setLibraryItemDragState.dispatch(null);
    }
  }
  handleHotKeyEvents(event) {
    if (this._type === EditorType.Micromolecules) return;
    if (!(event.target instanceof HTMLElement)) return;
    const keySettings = hotkeysConfiguration;
    const hotKeys = initHotKeys(keySettings);
    const shortcutKey = keyNorm.lookup(hotKeys, event)?.[0];
    if (shortcutKey && keySettings[shortcutKey]?.handler && !isEditableInputTarget(event.target)) {
      if (shortcutKey === 'undo' || shortcutKey === 'redo') {
        event.stopImmediatePropagation();
      }
      keySettings[shortcutKey].handler(this);
      event.preventDefault();
    }
  }
  setupKeyboardEvents() {
    this.keydownEventHandler = event => {
      if (this._type === EditorType.Micromolecules) {
        return;
      }
      let isPropagationStopped = false;
      const originalStopPropagation = event.stopPropagation.bind(event);
      event.stopPropagation = () => {
        isPropagationStopped = true;
        originalStopPropagation();
      };
      this.events.keyDown.dispatch(event);
      if (!isPropagationStopped) {
        this.mode.onKeyDown(event).catch(error => {
          KetcherLogger.error('Editor.ts::keydownEventHandler', error);
        });
      }
    };
    document.addEventListener('keydown', this.keydownEventHandler);
  }
  setupCopyPasteEvent() {
    this.copyEventHandler = event => {
      if (this._type === EditorType.Micromolecules) {
        return;
      }
      this.mode.onCopy(event);
      this.clearSelectionAfterCopy();
    };
    this.pasteEventHandler = event => {
      if (this._type === EditorType.Micromolecules) {
        return;
      }
      this.mode.onPaste(event);
    };
    this.cutEventHandler = event => {
      if (this._type === EditorType.Micromolecules) {
        return;
      }
      this.mode.onCut(event);
    };
    document.addEventListener('copy', this.copyEventHandler);
    document.addEventListener('paste', this.pasteEventHandler);
    document.addEventListener('cut', this.cutEventHandler);
  }
  setupHotKeysEvents() {
    this.hotKeyEventHandler = event => this.handleHotKeyEvents(event);
    document.addEventListener('keydown', this.hotKeyEventHandler);
  }
  setupContextMenuEvents() {
    this.contextMenuEventHandler = event => {
      const target = event.target;
      if (!this.ketcherRootElement || !target || !this.ketcherRootElement.contains(target)) {
        return;
      }
      event.preventDefault();
      if (this.dragDropHandler.isDragging) {
        this.cancelLibraryItemDrag();
        return;
      }
      if (event.target?.closest('.contexify')) {
        return;
      }
      const eventData = event.target?.__data__;
      const canvasBoundingClientRect = this.canvas.getBoundingClientRect();
      const isClickOnCanvas = event.clientX >= canvasBoundingClientRect.left && event.clientX <= canvasBoundingClientRect.right && event.clientY >= canvasBoundingClientRect.top && event.clientY <= canvasBoundingClientRect.bottom;
      const sequenceSelections = SequenceRenderer.selections.map(selectionRange => selectionRange.flatMap(twoStrandedNodeSelection => {
        const result = [];
        const {
          senseNode,
          antisenseNode
        } = twoStrandedNodeSelection.node;
        if (senseNode?.monomer.selected && senseNode) {
          result.push({
            ...twoStrandedNodeSelection,
            node: senseNode,
            twoStrandedNode: twoStrandedNodeSelection.node
          });
        }
        if (antisenseNode?.monomer.selected && antisenseNode) {
          result.push({
            ...twoStrandedNodeSelection,
            node: antisenseNode,
            twoStrandedNode: twoStrandedNodeSelection.node
          });
        }
        return result;
      }));
      const selectedMonomers = this.drawingEntitiesManager.selectedEntities.filter(([, drawingEntity]) => drawingEntity instanceof BaseMonomer).map(([, drawingEntity]) => drawingEntity);
      const hasSelectedEntities = this.drawingEntitiesManager.selectedEntitiesArr.length > 0;
      if (eventData instanceof BaseSequenceItemRenderer) {
        this.events.rightClickSequence.dispatch([event, sequenceSelections]);
      } else if (eventData instanceof FlexModePolymerBondRenderer || eventData instanceof SnakeModePolymerBondRenderer && !(eventData.polymerBond instanceof HydrogenBond)) {
        this.events.rightClickPolymerBond.dispatch([event, eventData]);
      } else if (eventData instanceof BaseMonomerRenderer && !eventData.monomer.selected) {
        const modelChanges = this.drawingEntitiesManager.selectDrawingEntity(eventData.monomer);
        this.renderersContainer.update(modelChanges);
        this.events.selectEntities.dispatch(this.drawingEntitiesManager.selectedEntities.map(entity => entity[1]));
        this.events.rightClickSelectedMonomers.dispatch([event, [eventData.monomer]]);
      } else if (eventData instanceof BaseMonomerRenderer && eventData.monomer.selected || hasSelectedEntities && eventData?.drawingEntity?.selected) {
        this.events.rightClickSelectedMonomers.dispatch([event]);
        this.events.rightClickSelectedMonomers.dispatch([event, selectedMonomers]);
      } else if (isClickOnCanvas) {
        if (typeof document.elementsFromPoint === 'function' && document.elementsFromPoint(event.clientX, event.clientY).some(el => el.__data__?.drawingEntity?.selected)) {
          this.events.rightClickSelectedMonomers.dispatch([event, selectedMonomers]);
          return false;
        }
        const modelChanges = this.drawingEntitiesManager.unselectAllDrawingEntities();
        if (this.mode.modeName === 'sequence-layout-mode') {
          modelChanges.merge(SequenceRenderer.unselectEmptyAndBackboneSequenceNodes());
        }
        this.renderersContainer.update(modelChanges);
        if (this.mode.modeName === 'sequence-layout-mode') {
          this.events.rightClickCanvasSequence.dispatch([event, []]);
        } else {
          this.events.rightClickCanvas.dispatch([event, []]);
        }
      }
      return false;
    };
    document.addEventListener('contextmenu', this.contextMenuEventHandler);
  }
  async onLayoutCircular() {
    const ketcher = ketcherProvider.getKetcher(this.ketcherId);
    await ketcher.circularLayoutMonomers();
    this.clearTransientViews();
    this.clearSelection();
  }
  subscribeEvents() {
    this.events.layoutCircular.add(() => this.onLayoutCircular());
    this.events.selectMonomer.add(monomer => this.onSelectMonomer(monomer));
    this.events.selectPreset.add(preset => this.onSelectRNAPreset(preset));
    this.events.selectTool.add(([tool, options]) => this.onSelectTool(tool, options));
    this.events.createBondViaModal.add(payload => this.onCreateBond(payload));
    this.events.cancelBondCreationViaModal.add(secondMonomer => this.onCancelBondCreation(secondMonomer));
    this.events.selectMode.add(isSnakeMode => this.onSelectMode(isSnakeMode));
    this.events.selectHistory.add(name => this.onSelectHistory(name));
    renderersEvents.forEach(eventName => {
      this.events[eventName].add(event => {
        this.useModeIfNeeded(eventName, event);
        this.useToolIfNeeded(eventName, event);
      });
    });
    this.events.editSequence.add(sequenceItemRenderer => this.onEditSequence(sequenceItemRenderer));
    this.events.establishHydrogenBond.add(sequenceItemRenderer => this.onEstablishHydrogenBondSequenceMode(sequenceItemRenderer));
    this.events.deleteHydrogenBond.add(sequenceItemRenderer => this.onDeleteHydrogenBondSequenceMode(sequenceItemRenderer));
    this.events.turnOnSequenceEditInRNABuilderMode.add(() => this.onTurnOnSequenceEditInRNABuilderMode());
    this.events.turnOffSequenceEditInRNABuilderMode.add(needToRemoveSelection => this.onTurnOffSequenceEditInRNABuilderMode(needToRemoveSelection));
    this.events.changeSequenceTypeEnterMode.add(mode => this.onChangeSequenceTypeEnterMode(mode));
    this.events.toggleIsSequenceSyncEditMode.add(isSequenceSyncEditMode => this.onChangeToggleIsSequenceSyncEditMode(isSequenceSyncEditMode));
    this.events.resetSequenceEditMode.add(() => this.onResetSequenceSyncEditMode());
    this.events.createAntisenseChain.add(isDnaAntisense => {
      this.onCreateAntisenseChain(isDnaAntisense);
    });
    this.events.copySelectedStructure.add(() => {
      this.mode.onCopy();
      this.clearSelectionAfterCopy();
    });
    this.events.pasteFromClipboard.add(() => {
      this.mode.onPaste();
    });
    this.events.deleteSelectedStructure.add(() => {
      if (this.mode.modeName === 'sequence-layout-mode') {
        this.sequenceMode.deleteSelection();
        return;
      }
      const command = new Command();
      const history = EditorHistory.getInstance(this);
      command.merge(this.drawingEntitiesManager.deleteSelectedEntities());
      history.update(command);
      this.renderersContainer.update(command);
      this.events.selectEntities.dispatch(this.drawingEntitiesManager.selectedEntities.map(entity => entity[1]));
      this.clearTransientViews();
    });
    this.events.modifyAminoAcids.add(({
      monomers,
      modificationType
    }) => {
      this.onModifyAminoAcids(monomers, modificationType);
    });
    this.events.setEditorLineLength.add(lineLengthUpdate => {
      if (window._ketcher_isChainLengthRulerDisabled) {
        return;
      }
      this.transientDrawingView.hideLineLengthHighlight();
      this.transientDrawingView.update();
      const command = new Command();
      const history = EditorHistory.getInstance(this);
      command.addOperation(new LineLengthChangeOperation(lineLengthUpdate));
      history.update(command);
    });
    this.events.toggleLineLengthHighlighting.add((value, currentPosition = 0) => {
      if (window._ketcher_isChainLengthRulerDisabled) {
        return;
      }
      if (value) {
        this.transientDrawingView.showLineLengthHighlight({
          currentPosition
        });
      } else {
        this.transientDrawingView.hideLineLengthHighlight();
      }
      this.transientDrawingView.update();
    });
    this.events.autochain.add(monomerItem => this.onAutochain(monomerItem));
    this.events.previewAutochain.add(monomerItem => this.onPreviewAutochain(monomerItem));
    this.events.removeAutochainPreview.add(() => this.onRemoveAutochainPreview());
    this.events.flipHorizontal.add(() => this.onFlipHorizontal());
    this.events.flipVertical.add(() => this.onFlipVertical());
  }
  onFlipHorizontal() {
    if (this.mode.modeName === 'sequence-layout-mode') {
      return;
    }
    const command = new Command();
    const history = EditorHistory.getInstance(this);
    command.merge(this.drawingEntitiesManager.flipSelectedDrawingEntities('horizontal'));
    history.update(command);
    this.renderersContainer.update(command);
    this.drawingEntitiesManager.rerenderBondsOverlappedByMonomers();
    this.events.selectEntities.dispatch(this.drawingEntitiesManager.selectedEntities.map(entity => entity[1]));
  }
  onFlipVertical() {
    if (this.mode.modeName === 'sequence-layout-mode') {
      return;
    }
    const command = new Command();
    const history = EditorHistory.getInstance(this);
    command.merge(this.drawingEntitiesManager.flipSelectedDrawingEntities('vertical'));
    history.update(command);
    this.renderersContainer.update(command);
    this.drawingEntitiesManager.rerenderBondsOverlappedByMonomers();
    this.events.selectEntities.dispatch(this.drawingEntitiesManager.selectedEntities.map(entity => entity[1]));
  }
  getDataForAutochain() {
    const selectedMonomers = this.drawingEntitiesManager.selectedMonomers;
    const selectedMonomersWithFreeR2 = selectedMonomers.filter(monomer => {
      return monomer.isAttachmentPointExistAndFree(AttachmentPointName.R2);
    });
    const selectedMonomerToConnect = selectedMonomersWithFreeR2.length === 1 ? selectedMonomersWithFreeR2[0] : undefined;
    let newMonomerPosition;
    if (selectedMonomerToConnect) {
      newMonomerPosition = selectedMonomerToConnect.position.add(new Vec2(1.5, 0));
    } else if (this.drawingEntitiesManager.hasMonomers) {
      if (this.nextAutochainPosition && this.mode.modeName !== 'snake-layout-mode') {
        newMonomerPosition = this.nextAutochainPosition;
      } else {
        newMonomerPosition = this.drawingEntitiesManager.bottomLeftMonomerPosition.add(new Vec2(0, 1.5));
      }
    } else {
      newMonomerPosition = Coordinates.canvasToModel(new Vec2(MONOMER_START_X_POSITION, MONOMER_START_Y_POSITION));
    }
    return {
      selectedMonomerToConnect,
      newMonomerPosition,
      selectedMonomersWithFreeR2,
      selectedMonomers
    };
  }
  onRemoveAutochainPreview() {
    this.transientDrawingView.hideAutochainPreview();
    this.transientDrawingView.update();
  }
  onPreviewAutochain(monomerOrRnaItem) {
    if (this.mode.modeName === 'sequence-layout-mode') {
      return;
    }
    this.invalidateNextAutochainPositionIfNeeded(isLibraryItemRnaPreset(monomerOrRnaItem));
    const {
      selectedMonomerToConnect,
      newMonomerPosition
    } = this.getDataForAutochain();
    this.transientDrawingView.showAutochainPreview(monomerOrRnaItem, newMonomerPosition, selectedMonomerToConnect);
    this.transientDrawingView.update();
  }
  onAutochain(monomerOrRnaItem) {
    if (this.mode.modeName === 'sequence-layout-mode') {
      return;
    }
    this.invalidateNextAutochainPositionIfNeeded(isLibraryItemRnaPreset(monomerOrRnaItem));
    const canvasWasEmptyBeforeAutochain = this.drawingEntitiesManager.allEntities.length === 0;
    const modelChanges = new Command();
    const history = EditorHistory.getInstance(this);
    const {
      selectedMonomerToConnect,
      newMonomerPosition
    } = this.getDataForAutochain();
    let monomersAddResult;
    if (isLibraryItemRnaPreset(monomerOrRnaItem)) {
      monomersAddResult = this.onPlaceRnaPresetOnCanvas(monomerOrRnaItem, newMonomerPosition);
    } else if (isAmbiguousMonomerLibraryItem(monomerOrRnaItem)) {
      monomersAddResult = this.onPlaceAmbiguousMonomerOnCanvas(monomerOrRnaItem, newMonomerPosition);
    } else {
      monomersAddResult = this.onPlaceMonomerOnCanvas(monomerOrRnaItem, newMonomerPosition);
    }
    if (!monomersAddResult) {
      return;
    }
    modelChanges.merge(monomersAddResult.modelChanges);
    if (selectedMonomerToConnect) {
      modelChanges.merge(this.drawingEntitiesManager.createPolymerBond(selectedMonomerToConnect, monomersAddResult.firstMonomer, AttachmentPointName.R2, AttachmentPointName.R1));
      modelChanges.merge(this.drawingEntitiesManager.unselectDrawingEntity(selectedMonomerToConnect));
      modelChanges.merge(this.drawingEntitiesManager.selectDrawingEntity(monomersAddResult.lastMonomer));
    }
    if (this.mode.modeName === 'snake-layout-mode') {
      modelChanges.merge(this.drawingEntitiesManager.applySnakeLayout(true));
    }
    if (canvasWasEmptyBeforeAutochain) {
      modelChanges.merge(this.drawingEntitiesManager.selectDrawingEntities(monomersAddResult.drawingEntities));
    }
    modelChanges.setUndoOperationsByPriority();
    this.renderersContainer.update(modelChanges);
    history.update(modelChanges);
    this.calculateAndStoreNextAutochainPosition(monomersAddResult.lastMonomer);
    if (this.mode.modeName === 'snake-layout-mode') {
      this.zoomTool.scrollToVerticalBottom();
    } else if (this.mode.modeName === 'flex-layout-mode') {
      const editorSettings = provideEditorSettings();
      const oneLayoutCellInAngstroms = SnakeLayoutCellWidth / editorSettings.macroModeScale;
      const chainsCollection = ChainsCollection.fromMonomers([monomersAddResult.lastMonomer]);
      const monomersInChainUsedForAutochain = chainsCollection.chains[0].monomers;
      const chainBbox = getStructureBbox(monomersInChainUsedForAutochain);
      const canvasWrapperSize = this.zoomTool.canvasWrapperSize;
      const MIN_OFFSET_FROM_RIGHT = oneLayoutCellInAngstroms * 5 * editorSettings.macroModeScale;
      const offsetFromRight = Math.min(MIN_OFFSET_FROM_RIGHT, canvasWrapperSize.width / 2);
      const chainLeftTopInViewCoordinates = Coordinates.modelToView(new Vec2(chainBbox.left, chainBbox.top));
      const chainRightBottomInViewCoordinates = Coordinates.modelToView(new Vec2(chainBbox.right, chainBbox.bottom));
      const chainWidthInViewCoordinates = chainRightBottomInViewCoordinates.x - chainLeftTopInViewCoordinates.x;
      const lastAddedMonomerPositionInViewCoordinates = Coordinates.modelToView(monomersAddResult.lastMonomer.position);
      const isStructureWithAutochainOffsetFitCanvas = canvasWrapperSize.width - chainWidthInViewCoordinates > offsetFromRight;
      const isAddedMonomerHorizontallyOutOfCanvas = lastAddedMonomerPositionInViewCoordinates.x <= 0 || lastAddedMonomerPositionInViewCoordinates.x >= canvasWrapperSize.width;
      const isAddedMonomerOutAboveCanvas = lastAddedMonomerPositionInViewCoordinates.y <= 0;
      const isAddedMonomerOutBelowCanvas = lastAddedMonomerPositionInViewCoordinates.y >= canvasWrapperSize.height;
      const isAddedMonomerVerticallyOutOfCanvas = isAddedMonomerOutAboveCanvas || isAddedMonomerOutBelowCanvas;
      if (isAddedMonomerHorizontallyOutOfCanvas || isAddedMonomerVerticallyOutOfCanvas) {
        const needToScrollToBeginningOfChain = Boolean(selectedMonomerToConnect) && isStructureWithAutochainOffsetFitCanvas;
        turnOnScrollAnimation(this.zoomTool.canvas);
        this.zoomTool.scrollTo(needToScrollToBeginningOfChain ? Coordinates.modelToCanvas(chainsCollection.firstNode.firstMonomerInNode.position) : Coordinates.modelToCanvas(monomersAddResult.lastMonomer.position).sub(new Vec2(this.zoomTool.unzoomValue(canvasWrapperSize.width) - offsetFromRight, 0)), isAddedMonomerOutBelowCanvas, needToScrollToBeginningOfChain ? oneLayoutCellInAngstroms * editorSettings.macroModeScale : 0, isAddedMonomerOutBelowCanvas ? oneLayoutCellInAngstroms * 2 * editorSettings.macroModeScale : undefined, false, isAddedMonomerVerticallyOutOfCanvas);
        debouncedTurnOffScrollAnimation(this.zoomTool.canvas);
      }
    }
    this.onRemoveAutochainPreview();
    this.onPreviewAutochain(monomerOrRnaItem);
  }
  placeItemOnCanvasForHandler(item, position) {
    const modelPosition = Coordinates.canvasToModel(position);
    if (isLibraryItemRnaPreset(item)) {
      if (!item.sugar) return undefined;
      return this.onPlaceRnaPresetOnCanvas(item, modelPosition);
    } else if (isAmbiguousMonomerLibraryItem(item)) {
      return this.onPlaceAmbiguousMonomerOnCanvas(item, modelPosition);
    } else {
      return this.onPlaceMonomerOnCanvas(item, modelPosition);
    }
  }
  onPlaceRnaPresetOnCanvas(rnaPresetItem, sugarPosition) {
    if (this.mode.modeName === 'sequence-layout-mode') {
      return;
    }
    if (!rnaPresetItem.sugar) {
      this.events.error.dispatch('No sugar in RNA preset found');
      return;
    }
    const modelChanges = new Command();
    const {
      command: addPresetModelChanges,
      monomers
    } = this.drawingEntitiesManager.addRnaPreset({
      sugar: rnaPresetItem.sugar,
      sugarPosition: new Vec2(sugarPosition.x, sugarPosition.y),
      phosphate: rnaPresetItem.phosphate,
      phosphatePosition: rnaPresetItem.phosphate ? new Vec2(sugarPosition.x + 1.5, sugarPosition.y) : undefined,
      rnaBase: rnaPresetItem.base,
      rnaBasePosition: rnaPresetItem.base ? new Vec2(sugarPosition.x, sugarPosition.y + 1.5) : undefined,
      connections: rnaPresetItem.connections
    });
    const sugar = monomers.find(monomer => monomer instanceof Sugar);
    const phosphate = monomers.find(monomer => monomer instanceof Phosphate);
    const isFivePrimePhosphate = phosphate && sugar.attachmentPointsToBonds.R1?.getAnotherEntity(sugar) === phosphate && phosphate.attachmentPointsToBonds.R2?.getAnotherEntity(phosphate) === sugar;
    modelChanges.merge(addPresetModelChanges);
    return {
      modelChanges,
      firstMonomer: isFivePrimePhosphate ? phosphate : sugar,
      lastMonomer: isFivePrimePhosphate ? sugar : phosphate ?? sugar,
      drawingEntities: [...monomers, ...(sugar.attachmentPointsToBonds.R2 ? [sugar.attachmentPointsToBonds.R2] : []), ...(sugar.attachmentPointsToBonds.R3 ? [sugar.attachmentPointsToBonds.R3] : [])]
    };
  }
  onPlaceMonomerOnCanvas(monomerItem, position) {
    if (this.mode.modeName === 'sequence-layout-mode') {
      return;
    }
    const modelChanges = new Command();
    const monomerAddModelChanges = this.drawingEntitiesManager.addMonomer(monomerItem, position);
    const monomer = monomerAddModelChanges.operations[0].monomer;
    modelChanges.merge(monomerAddModelChanges);
    return {
      modelChanges,
      firstMonomer: monomer,
      lastMonomer: monomer,
      drawingEntities: [monomer]
    };
  }
  onPlaceAmbiguousMonomerOnCanvas(monomerItem, position) {
    if (this.mode.modeName === 'sequence-layout-mode') {
      return;
    }
    const modelChanges = new Command();
    const monomerAddModelChanges = this.drawingEntitiesManager.addAmbiguousMonomer(monomerItem, position);
    const monomer = monomerAddModelChanges.operations[0].monomer;
    modelChanges.merge(monomerAddModelChanges);
    return {
      modelChanges,
      firstMonomer: monomer,
      lastMonomer: monomer,
      drawingEntities: [monomer]
    };
  }
  clearTransientViews() {
    this.transientDrawingView.clear();
    this.transientDrawingView.update();
  }
  clearSelection() {
    const turnOffSelectionCommand = this.drawingEntitiesManager.unselectAllDrawingEntities();
    this.renderersContainer.update(turnOffSelectionCommand);
  }
  calculateAndStoreNextAutochainPosition(drawingEntitiesManagerOrMonomer) {
    let nextAutochainPosition;
    if (drawingEntitiesManagerOrMonomer instanceof DrawingEntitiesManager) {
      const chainsCollection = ChainsCollection.fromMonomers(drawingEntitiesManagerOrMonomer.monomersArray);
      if (chainsCollection.chains.length === 1) {
        const lastMonomerInChain = chainsCollection.lastNode.lastMonomerInNode;
        nextAutochainPosition = lastMonomerInChain.position.add(new Vec2(1.5, 0));
      } else {
        const bottomLeftMonomerPosition = drawingEntitiesManagerOrMonomer.bottomLeftMonomerPosition;
        nextAutochainPosition = bottomLeftMonomerPosition.add(new Vec2(0, 1.5));
      }
    } else {
      const monomer = drawingEntitiesManagerOrMonomer;
      nextAutochainPosition = monomer.position.add(new Vec2(1.5, 0));
    }
    this.nextAutochainPosition = nextAutochainPosition;
  }
  invalidateNextAutochainPositionIfNeeded(isRnaPreset = false) {
    const nextAutochainPosition = this.nextAutochainPosition;
    if (!nextAutochainPosition) {
      return;
    }
    const areaToCheck = {
      width: 1.5,
      height: 1.5
    };
    const additionalAreaToCheck = isRnaPreset ? 1.5 : 0;
    const monomerIntersection = this.drawingEntitiesManager.monomersArray.find(monomer => {
      return nextAutochainPosition.x + areaToCheck.width / 2 + additionalAreaToCheck > monomer.position.x && nextAutochainPosition.x < monomer.position.x + areaToCheck.width / 2 && nextAutochainPosition.y + areaToCheck.height / 2 + additionalAreaToCheck > monomer.position.y && nextAutochainPosition.y < monomer.position.y + areaToCheck.height / 2;
    });
    if (monomerIntersection) {
      this.nextAutochainPosition = undefined;
    }
  }
  onEditSequence(sequenceItemRenderer) {
    if (this.mode.modeName !== 'sequence-layout-mode') {
      return;
    }
    this.sequenceMode.turnOnEditMode(sequenceItemRenderer);
  }
  onEstablishHydrogenBondSequenceMode(sequenceItemRenderer) {
    if (this.mode.modeName !== 'sequence-layout-mode') {
      return;
    }
    this.sequenceMode.establishHydrogenBond(sequenceItemRenderer);
  }
  onDeleteHydrogenBondSequenceMode(sequenceItemRenderer) {
    if (this.mode.modeName !== 'sequence-layout-mode') {
      return;
    }
    this.sequenceMode.deleteHydrogenBond(sequenceItemRenderer);
  }
  onTurnOnSequenceEditInRNABuilderMode() {
    if (this.mode.modeName !== 'sequence-layout-mode') {
      return;
    }
    this.sequenceMode.turnOnSequenceEditInRNABuilderMode();
  }
  onTurnOffSequenceEditInRNABuilderMode(needToRemoveSelection = true) {
    if (this.mode.modeName !== 'sequence-layout-mode') {
      return;
    }
    this.sequenceMode.turnOffSequenceEditInRNABuilderMode(needToRemoveSelection);
  }
  onChangeSequenceTypeEnterMode(mode) {
    this.sequenceTypeEnterMode = mode;
  }
  onChangeToggleIsSequenceSyncEditMode(isSequenceSyncEditMode) {
    if (this.mode.modeName !== 'sequence-layout-mode') {
      return;
    }
    const sequenceMode = this.sequenceMode;
    if (isSequenceSyncEditMode) {
      sequenceMode.turnOnSyncEditMode();
    } else {
      sequenceMode.turnOffSyncEditMode();
    }
  }
  onResetSequenceSyncEditMode() {
    if (this.mode.modeName !== 'sequence-layout-mode') {
      return;
    }
    this.sequenceMode.resetEditMode();
  }
  onCreateAntisenseChain(isDnaAntisense) {
    const history = EditorHistory.getInstance(this);
    const modelChanges = this.drawingEntitiesManager.createAntisenseChain(isDnaAntisense);
    modelChanges.merge(this.drawingEntitiesManager.unselectAllDrawingEntities());
    modelChanges.setUndoOperationsByPriority();
    this.renderersContainer.update(modelChanges);
    history.update(modelChanges);
    this.scrollToTopLeftCorner();
    this.clearTransientViews();
  }
  onSelectMonomer(monomer) {
    if (this.mode.modeName === 'sequence-layout-mode' && !this.isSequenceEditMode && SequenceRenderer.chainsCollection.length === 0) {
      this.sequenceMode.turnOnEditMode();
    }
    if (this.mode.modeName === 'sequence-layout-mode') {
      this.sequenceMode.insertMonomerFromLibrary(monomer);
    }
  }
  onSelectRNAPreset(preset) {
    if (this.mode.modeName === 'sequence-layout-mode' && !this.isSequenceEditMode && SequenceRenderer.chainsCollection.length === 0) {
      this.sequenceMode.turnOnEditMode();
    }
    if (this.mode.modeName === 'sequence-layout-mode') {
      this.sequenceMode.insertPresetFromLibrary(preset);
    }
  }
  onSelectTool(tool, options) {
    this.selectTool(tool, options);
  }
  onCreateBond(payload) {
    if (payload.isReconnection && payload.polymerBond) {
      const command = new Command();
      const history = EditorHistory.getInstance(this);
      if (!payload.initialFirstMonomerAttachmentPoint || !payload.initialSecondMonomerAttachmentPoint) {
        KetcherLogger.error('Attachment points are not found for the bond');
        return;
      }
      command.merge(this.drawingEntitiesManager.reconnectPolymerBond(payload.polymerBond, payload.firstSelectedAttachmentPoint, payload.secondSelectedAttachmentPoint, payload.initialFirstMonomerAttachmentPoint, payload.initialSecondMonomerAttachmentPoint));
      if (this.mode.modeName === 'snake-layout-mode') {
        command.merge(this.drawingEntitiesManager.recalculateCanvasMatrix(this.drawingEntitiesManager.canvasMatrix?.chainsCollection, this.drawingEntitiesManager.snakeLayoutMatrix));
      }
      history.update(command);
      this.renderersContainer.update(command);
      return;
    }
    if (this.tool instanceof PolymerBond) {
      this.tool.handleBondCreation(payload);
      return;
    }
    if (this.dragDropHandler.isModalOpen) {
      this.dragDropHandler.handleMonomerConnection(payload);
    }
  }
  onCancelBondCreation(secondMonomer) {
    if (this.tool instanceof PolymerBond) {
      this.tool.handleBondCreationCancellation(secondMonomer);
      return;
    }
    if (this.dragDropHandler.isModalOpen) {
      this.dragDropHandler.handleMonomerConnectionCancel();
    }
  }
  onSelectMode(data) {
    const command = new Command();
    const mode = typeof data === 'object' ? data.mode : data;
    const ModeConstructor = getModeConstructor(mode);
    const history = EditorHistory.getInstance(this);
    const hasModeChanged = this.mode.modeName !== mode;
    this.undoLatestSnakeLayout();
    this.mode.destroy();
    this.previousModes.push(this.mode);
    this.mode = new ModeConstructor(this.mode.modeName);
    command.merge(this.mode.initialize(true, false, !hasModeChanged));
    history.update(command, typeof data === 'object' ? data?.mergeWithLatestHistoryCommand : false);
  }
  undoLatestSnakeLayout() {
    const history = EditorHistory.getInstance(this);
    const isLatestCommandTurningOnSnakeMode = history.previousCommand?.operations.some(operation => {
      return operation instanceof SelectLayoutModeOperation && operation.mode === 'snake-layout-mode' && operation.prevMode !== 'snake-layout-mode';
    });
    if (isLatestCommandTurningOnSnakeMode) {
      history.undo();
    }
  }
  setMode(mode) {
    this.mode = mode;
  }
  getAllAminoAcidsModificationTypesGroupedByNaturalAnalogue() {
    const grouped = {};
    this.monomersLibrary.forEach(monomerItem => {
      const naturalAnalogue = monomerItem.props?.MonomerNaturalAnalogCode;
      if (monomerItem.props?.modificationTypes) {
        if (!grouped[naturalAnalogue]) {
          grouped[naturalAnalogue] = new Set();
        }
        monomerItem.props.modificationTypes.forEach(modificationType => {
          grouped[naturalAnalogue].add(modificationType);
        });
      }
    });
    const result = {};
    Object.entries(grouped).forEach(([analogue, typesSet]) => {
      const types = Array.from(typesSet).sort((a, b) => {
        const aTitle = a.toLowerCase();
        const bTitle = b.toLowerCase();
        const naturalType = NATURAL_AMINO_ACID_MODIFICATION_TYPE.toLowerCase();
        if (aTitle === naturalType) return -1;
        if (bTitle === naturalType) return 1;
        return aTitle.localeCompare(bTitle);
      });
      result[analogue] = types;
    });
    return result;
  }
  onModifyAminoAcids(monomers, modificationType) {
    const modelChanges = new Command();
    const editorHistory = EditorHistory.getInstance(this);
    const aminoAcidsToModify = getAminoAcidsToModify(monomers, modificationType, this.monomersLibrary);
    const bondsToDelete = new Set();
    [...aminoAcidsToModify.entries()].forEach(([aminoAcidToModify, modifiedMonomerItem]) => {
      aminoAcidToModify.covalentBonds.forEach(polymerBond => {
        const attachmentPoint = aminoAcidToModify.getAttachmentPointByBond(polymerBond);
        if (!attachmentPoint) {
          KetcherLogger.error('Attachment point not found for the bond');
          return;
        }
        const modificationHasAttachmentPointForBond = modifiedMonomerItem.props.MonomerCaps?.[attachmentPoint];
        if (!modificationHasAttachmentPointForBond) {
          bondsToDelete.add(polymerBond);
        }
      });
    });
    const modificationFunction = () => {
      aminoAcidsToModify.forEach((modifiedMonomerItem, aminoAcidToModify) => {
        modelChanges.merge(this.drawingEntitiesManager.modifyMonomerItem(aminoAcidToModify, modifiedMonomerItem));
      });
      modelChanges.addOperation(new ReinitializeModeOperation());
      this.renderersContainer.update(modelChanges);
      editorHistory.update(modelChanges);
      this.transientDrawingView.hideModifyAminoAcidsView();
      this.transientDrawingView.update();
    };
    if (bondsToDelete.size > 0) {
      this.events.openConfirmationDialog.dispatch({
        confirmationText: 'Some side chain connections will be deleted during replacement. Do you want to proceed?',
        onConfirm: () => {
          bondsToDelete.forEach(bond => {
            modelChanges.merge(this.drawingEntitiesManager.deleteDrawingEntity(bond));
          });
          modificationFunction();
        }
      });
    } else {
      modificationFunction();
    }
  }
  get sequenceMode() {
    return this.mode;
  }
  get isSequenceMode() {
    return this.mode.modeName === 'sequence-layout-mode';
  }
  get isSequenceEditMode() {
    return this.mode.modeName === 'sequence-layout-mode' && this.sequenceMode.isEditMode;
  }
  get isSequenceEditInRNABuilderMode() {
    return this.mode.modeName === 'sequence-layout-mode' && this.sequenceMode.isEditInRNABuilderMode;
  }
  get isSequenceAnyEditMode() {
    const sequenceMode = this.sequenceMode;
    return this.mode.modeName === 'sequence-layout-mode' && (sequenceMode.isEditMode || sequenceMode.isEditInRNABuilderMode);
  }
  onSelectHistory(name) {
    const history = EditorHistory.getInstance(this);
    if (name === 'undo') {
      history.undo();
      this.clearTransientViews();
    } else if (name === 'redo') {
      history.redo();
      this.clearTransientViews();
    }
    this.calculateAndStoreNextAutochainPosition(this.drawingEntitiesManager);
  }
  selectTool(name, options) {
    const ToolConstructor = toolsMap[name];
    const oldTool = this.tool;
    this.clearTransientViews();
    this.tool = new ToolConstructor(this, options);
    if (isBaseTool(oldTool)) {
      oldTool?.destroy();
    }
  }
  get isHandToolSelected() {
    return this.selectedTool instanceof HandTool;
  }
  unsubscribeEvents() {
    for (const eventName in this.events) {
      this.events[eventName].handlers.forEach(handler => {
        this.events[eventName].remove(handler);
      });
      this.events[eventName].handlers = [];
    }
    document.removeEventListener('keydown', this.hotKeyEventHandler);
    document.removeEventListener('copy', this.copyEventHandler);
    document.removeEventListener('paste', this.pasteEventHandler);
    document.removeEventListener('cut', this.cutEventHandler);
    document.removeEventListener('keydown', this.keydownEventHandler);
    document.removeEventListener('contextmenu', this.contextMenuEventHandler);
    this.canvas.removeEventListener('mousedown', blurActiveElement);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('blur', this.handleWindowBlur);
    window.removeEventListener('resize', this.handleWindowResize);
    this.cleanupsForDomEvents.forEach(cleanupFunction => {
      cleanupFunction();
    });
  }
  get trackedDomEvents() {
    const trackedDomEvents = [{
      target: this.canvas,
      eventName: 'click',
      toolEventHandler: 'click'
    }, {
      target: this.canvas,
      eventName: 'dblclick',
      toolEventHandler: 'dblclick'
    }, {
      target: this.canvas,
      eventName: 'mousedown',
      toolEventHandler: 'mousedown'
    }, {
      target: document,
      eventName: 'mousemove',
      toolEventHandler: 'mousemove'
    }, {
      target: document,
      eventName: 'mouseup',
      toolEventHandler: 'mouseup'
    }, {
      target: document,
      eventName: 'mouseleave',
      toolEventHandler: 'mouseleave'
    }, {
      target: this.canvas,
      eventName: 'mouseleave',
      toolEventHandler: 'mouseLeaveClientArea'
    }, {
      target: this.canvas,
      eventName: 'mouseover',
      toolEventHandler: 'mouseover'
    }];
    return trackedDomEvents;
  }
  isMouseMainButtonPressed(event) {
    return event?.button === 0;
  }
  domEventSetup() {
    this.canvas.addEventListener('mousedown', blurActiveElement);
    this.trackedDomEvents.forEach(({
      target,
      eventName,
      toolEventHandler
    }) => {
      this.events[eventName] = new DOMSubscription_1();
      const subs = this.events[eventName];
      const handler = subs.dispatch.bind(subs);
      target.addEventListener(eventName, handler);
      this.cleanupsForDomEvents.push(() => {
        target.removeEventListener(eventName, handler);
      });
      subs.add(event => {
        this.updateLastCursorPosition(event);
        if (!['mouseup', 'mousedown', 'click', 'dbclick'].includes(event.type) || this.isMouseMainButtonPressed(event)) {
          this.useModeIfNeeded(toolEventHandler, event);
          this.useToolIfNeeded(toolEventHandler, event);
        }
        return true;
      }, -1);
    });
  }
  updateLastCursorPosition(event) {
    const events = ['mousemove', 'click', 'mousedown', 'mouseup', 'mouseover'];
    if (events.includes(event.type)) {
      const clientAreaBoundingBox = this.canvasOffset;
      this.lastCursorPosition = new Vec2({
        x: event.pageX - clientAreaBoundingBox.x,
        y: event.pageY - clientAreaBoundingBox.y
      });
      this.lastCursorPositionOfCanvas = Coordinates.viewToCanvas(this.lastCursorPosition);
    }
  }
  useToolIfNeeded(eventHandlerName, event) {
    const editorTool = this.tool;
    if (!editorTool) {
      return false;
    }
    const conditions = [eventHandlerName in editorTool, this.canvas.contains(event?.target) || editorTool.isSelectionRunning?.()];
    if (conditions.every(Boolean)) {
      editorTool[eventHandlerName]?.(event);
      return true;
    }
    return false;
  }
  useModeIfNeeded(eventHandlerName, event) {
    if (this.isHandToolSelected) {
      return;
    }
    this.mode?.[eventHandlerName]?.(event);
  }
  beginMonomerWizardSession(includeCanvas = true) {
    if (this.isMonomerWizardSessionActive) {
      throw new Error('A monomer wizard session is already active.');
    }
    const result = includeCanvas ? MacromoleculesConverter.convertDrawingEntitiesToStruct(this.drawingEntitiesManager, new Struct(), undefined, true) : {
      struct: new Struct(),
      monomerToAtomIdMap: new Map(),
      conversionErrorMessage: ''
    };
    if (result.conversionErrorMessage) {
      throw new Error(result.conversionErrorMessage);
    }
    const scaleFactor = this.rescaleStructForModeTransition(result.struct, 'macroToMicro');
    result.struct.applyMonomersTransformations(scaleFactor);
    this.monomerWizardMode = this.mode;
    this._type = EditorType.Micromolecules;
    return result;
  }
  finishMonomerWizardSession(savedCanvas) {
    if (!this.monomerWizardMode) {
      return;
    }
    const originalManager = this.drawingEntitiesManager;
    let canvasChanged = false;
    this.mode = this.monomerWizardMode;
    const instanceReplacement = this.pendingMonomerWizardInstanceReplacement;
    this.pendingMonomerWizardInstanceReplacement = undefined;
    try {
      if (savedCanvas) {
        const struct = this.micromoleculesEditor.struct();
        this.rescaleStructForModeTransition(struct, 'microToMacro');
        const manager = new DrawingEntitiesManager();
        const {
          modelChanges
        } = MacromoleculesConverter.convertStructToDrawingEntities(struct, manager);
        canvasChanged = true;
        originalManager.clearCanvas();
        this.drawingEntitiesManager = manager;
        this.viewModel.initialize([...manager.bonds.values()]);
        if (this.mode.modeName === 'snake-layout-mode') {
          modelChanges.merge(manager.applySnakeLayout(true, true, true));
        } else if (this.mode.modeName === 'flex-layout-mode') {
          modelChanges.merge(manager.recalculateAntisenseChains());
        }
        if (this.mode.modeName === 'sequence-layout-mode') {
          this.mode.initialize(false, false, false);
        } else {
          this.renderersContainer.update(modelChanges);
        }
        this.resetCanvasInteractionState();
        const command = new Command();
        command.addOperation(new MonomerWizardCanvasOperation(originalManager, manager, this.restoreMonomerWizardCanvas.bind(this)));
        EditorHistory.getInstance(this).update(command);
      }
    } catch (error) {
      if (canvasChanged) {
        this.restoreMonomerWizardCanvas(originalManager);
      }
      throw error;
    } finally {
      this.monomerWizardMode = undefined;
      this._type = EditorType.Macromolecules;
      this.micromoleculesEditor.clear();
      this.micromoleculesEditor.clearHistory();
    }
    if (instanceReplacement) {
      this.replaceMonomerInstances(instanceReplacement);
    }
  }
  scheduleMonomerWizardInstanceReplacement(replacement) {
    this.pendingMonomerWizardInstanceReplacement = replacement;
  }
  replaceMonomerInstances({
    monomerClass,
    symbol,
    newMonomerItem
  }) {
    const monomers = [...this.drawingEntitiesManager.monomers.values()];
    const command = new Command();
    let replacedAnyMonomer = false;
    monomers.forEach(monomer => {
      const monomerItem = monomer.monomerItem;
      if (isAmbiguousMonomerLibraryItem(monomerItem)) {
        return;
      }
      const {
        props,
        label
      } = monomerItem;
      if (props.MonomerClass !== monomerClass || (props.MonomerCode ?? label) !== symbol) {
        return;
      }
      command.merge(this.drawingEntitiesManager.replaceMonomer(monomer, newMonomerItem).command);
      replacedAnyMonomer = true;
    });
    if (!replacedAnyMonomer) {
      return;
    }
    command.setUndoOperationsByPriority();
    EditorHistory.getInstance(this).update(command);
    this.renderersContainer.update(command);
    if (this.mode.modeName === 'sequence-layout-mode') {
      this.mode.initialize(false, false, false);
    }
  }
  restoreMonomerWizardCanvas(manager) {
    const previousManager = this.drawingEntitiesManager;
    this.drawingEntitiesManager = manager;
    previousManager.clearCanvas();
    this.viewModel.initialize([...manager.bonds.values()]);
    if (this.mode.modeName === 'sequence-layout-mode') {
      this.mode.initialize(false, false, false);
    } else {
      this.renderersContainer.update(manager.applyFlexLayoutMode());
    }
    manager.sgroups.forEach(group => this.renderersContainer.addSGroup(group));
    manager.stereoFlags.forEach(flag => this.renderersContainer.addStereoFlag(flag));
    this.resetCanvasInteractionState();
  }
  resetCanvasInteractionState() {
    this.clearTransientViews();
    this.clearSelection();
  }
  switchToMicromolecules() {
    if (this.isMonomerWizardSessionActive) {
      return;
    }
    if (this._type === EditorType.Micromolecules) {
      this.micromoleculesEditor?.update(true);
      return;
    }
    this.undoLatestSnakeLayout();
    const restorePreviousMode = this.captureModeState();
    const struct = new Struct();
    const zoomTool = ZoomTool.instance;
    this.clearTransientViews();
    this.clearSelection();
    const hiddenEntities = this.drawingEntitiesManager.micromoleculesHiddenEntities;
    const {
      conversionErrorMessage
    } = MacromoleculesConverter.convertDrawingEntitiesToStruct(this.drawingEntitiesManager, struct);
    this.drawingEntitiesManager.micromoleculesHiddenEntities = hiddenEntities;
    if (conversionErrorMessage) {
      const ketcher = ketcherProvider.getKetcher(this.ketcherId);
      ketcher.editor.setMacromoleculeConvertionError(conversionErrorMessage);
    }
    const scaleFactor = this.rescaleStructForModeTransition(struct, 'macroToMicro');
    this.drawingEntitiesManager.clearCanvas();
    zoomTool.resetZoom();
    struct.applyMonomersTransformations(scaleFactor);
    this.micromoleculesEditor.render.setMolecule(struct);
    this._type = EditorType.Micromolecules;
    this.drawingEntitiesManager = new DrawingEntitiesManager();
    this.zoomTool.drawingEntitiesManager = this.drawingEntitiesManager;
    this.micromoleculesEditor.addHistoryAction(new EditorHistoryAction(restorePreviousMode, this.captureModeState()));
  }
  resetModeIfNeeded() {
    if (this.previousModes.length === 0) {
      const ketcher = ketcherProvider.getKetcher();
      const isBlank = ketcher?.editor?.struct().isBlank();
      const oldModeName = this.mode?.modeName;
      const newModeName = isBlank ? DEFAULT_LAYOUT_MODE : HAS_CONTENT_LAYOUT_MODE;
      if (oldModeName === newModeName) {
        return;
      }
      this.mode.destroy();
      this.previousModes.push(this.mode);
      this.mode = new (getModeConstructor(newModeName))();
      this.events.layoutModeChange.dispatch(newModeName);
    }
  }
  switchToMacromolecules() {
    if (this.isMonomerWizardSessionActive) {
      return;
    }
    this.resetCanvasOffset();
    this.resetKetcherRootElementOffset();
    if (this._type === EditorType.Macromolecules) {
      return;
    }
    this.micromoleculesEditor?.selection(null);
    const restorePreviousMode = this.captureModeState();
    this.drawingEntitiesManager = new DrawingEntitiesManager();
    this.zoomTool.drawingEntitiesManager = this.drawingEntitiesManager;
    this.resetModeIfNeeded();
    this.clearTransientViews();
    this.clearSelection();
    const struct = this.micromoleculesEditor?.struct().clone() ?? new Struct();
    this.rescaleStructForModeTransition(struct, 'microToMacro');
    const {
      modelChanges
    } = MacromoleculesConverter.convertStructToDrawingEntities(struct, this.drawingEntitiesManager);
    this.viewModel.initialize([...this.drawingEntitiesManager.bonds.values()]);
    if (this.mode.modeName === 'snake-layout-mode') {
      modelChanges.merge(this.drawingEntitiesManager.applySnakeLayout(true, true, false));
    }
    if (this.mode.modeName === 'flex-layout-mode') {
      modelChanges.merge(this.drawingEntitiesManager.recalculateAntisenseChains());
    }
    if (this.mode.modeName === 'sequence-layout-mode') {
      this.mode.initialize(false, false, false);
    } else {
      this.renderersContainer.update(modelChanges);
    }
    this.micromoleculesEditor?.render.setMolecule(new Struct());
    this.micromoleculesEditor?.zoom(1);
    this._type = EditorType.Macromolecules;
    this.micromoleculesEditor?.addHistoryAction(new EditorHistoryAction(restorePreviousMode, this.captureModeState()));
  }
  captureModeState() {
    const type = this._type;
    const struct = this.micromoleculesEditor?.struct();
    const drawingEntitiesManager = this.drawingEntitiesManager;
    const modeName = this.mode.modeName;
    const previousModes = [...this.previousModes];
    const conversionError = this.micromoleculesEditor?.macromoleculeConvertionError;
    return () => {
      this.clearTransientViews();
      this.clearSelection();
      this.drawingEntitiesManager.clearCanvas();
      this.mode.destroy();
      this._type = type;
      window.isPolymerEditorTurnedOn = type === EditorType.Macromolecules;
      this.drawingEntitiesManager = drawingEntitiesManager;
      this.zoomTool.drawingEntitiesManager = drawingEntitiesManager;
      this.mode = new (getModeConstructor(modeName))();
      this.previousModes.splice(0, this.previousModes.length, ...previousModes);
      this.resetCanvasOffset();
      this.resetKetcherRootElementOffset();
      this.zoomTool.resetZoom();
      if (type === EditorType.Macromolecules) {
        this.events.switchToMacromoleculesMode.dispatch();
        setTimeout(() => {
          this.viewModel.initialize([...drawingEntitiesManager.bonds.values()]);
          this.mode.initialize(false, false, false);
        }, 0);
      } else {
        this.events.switchToMoleculesMode.dispatch();
        if (!struct) {
          return;
        }
        this.micromoleculesEditor.render.setMolecule(struct);
        this.micromoleculesEditor.macromoleculeConvertionError = conversionError;
      }
      this.events.layoutModeChange.dispatch(modeName);
      this.events.modelChange.dispatch();
    };
  }
  rescaleStructForModeTransition(struct, direction) {
    const microModeScale = this.micromoleculesEditor?.render?.options?.microModeScale;
    const macroModeScale = provideEditorSettings().macroModeScale;
    if (microModeScale == null || microModeScale === macroModeScale) {
      return 1;
    }
    const sourceScale = direction === 'microToMacro' ? microModeScale : macroModeScale;
    const targetScale = direction === 'microToMacro' ? macroModeScale : microModeScale;
    const scaleFactor = sourceScale / targetScale;
    struct.scale(scaleFactor);
    if (direction === 'microToMacro') {
      struct.scaleMonomerMicromoleculeSgroups(scaleFactor);
    }
    return scaleFactor;
  }
  isCurrentModeWithAutozoom() {
    return this.mode.modeName === 'flex-layout-mode' || this.mode.modeName === 'snake-layout-mode';
  }
  zoomToStructuresIfNeeded() {
    if (
    window._ketcher_isAutozoomDisabled || !this.isCurrentModeWithAutozoom() || !this.drawingEntitiesManager.hasMonomers) {
      return;
    }
    const structureBbox = getRenderedStructuresBbox();
    ZoomTool.instance.zoomStructureToFitHalfOfCanvas(structureBbox);
  }
  scrollToTopLeftCorner() {
    const drawnEntitiesBoundingBox = getRenderedStructuresBbox();
    ZoomTool.instance.scrollTo(new Vec2(drawnEntitiesBoundingBox.left, drawnEntitiesBoundingBox.top), false, MONOMER_START_X_POSITION - SnakeLayoutCellWidth / 4, MONOMER_START_Y_POSITION - SnakeLayoutCellWidth / 4, false);
  }
  destroy() {
    if (isBaseTool(this.selectedTool)) {
      this.selectedTool.destroy();
    }
    EditorHistory.getInstance(this).destroy();
    this.unsubscribeEvents();
    resetEditorInstance();
  }
}

export { CoreEditor, EditorClassName, KETCHER_MACROMOLECULES_ROOT_NODE_SELECTOR, MonomerLibraryConvertError, NATURAL_AMINO_ACID_MODIFICATION_TYPE };
//# sourceMappingURL=Editor.modern.js.map
