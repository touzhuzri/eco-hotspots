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

var constants = require('./constants.js');
var editor_types = require('./editor.types.js');
var editorEvents = require('./editorEvents.js');
var MacromoleculesConverter = require('./MacromoleculesConverter.js');
var MonomerWizardCanvasOperation = require('./operations/monomerCreation/MonomerWizardCanvasOperation.js');
var index$3 = require('./modes/types/index.js');
var modesRegistry = require('./modes/modesRegistry.js');
var index$1 = require('./tools/index.js');
var Bond = require('./tools/Bond.js');
var Tool = require('./tools/Tool.js');
var ket = require('../formatters/types/ket.js');
var FlexModePolymerBondRenderer = require('../render/renderers/PolymerBondRenderer/FlexModePolymerBondRenderer.js');
var SnakeModePolymerBondRenderer = require('../render/renderers/PolymerBondRenderer/SnakeModePolymerBondRenderer.js');
var utils = require('../render/renderers/utils.js');
var BaseSequenceItemRenderer = require('../render/renderers/sequence/BaseSequenceItemRenderer.js');
var SequenceRenderer = require('../render/renderers/sequence/SequenceRenderer.js');
var ketcherProvider = require('../ketcherProvider.js');
require('../../domain/entities/atom.js');
require('../../domain/constants/elements.js');
require('../../domain/constants/element.types.js');
require('../../domain/constants/generics.js');
require('../../domain/constants/chains.js');
var monomers$4 = require('../../domain/constants/monomers.js');
var layout = require('../../domain/constants/layout.js');
require('../../domain/entities/bond.js');
require('../../domain/entities/fragment.js');
require('../../utilities/runAsyncAction.js');
var KetcherLogger = require('../../utilities/KetcherLogger.js');
var SettingsManager = require('../../utilities/SettingsManager.js');
var keynorm = require('../../utilities/keynorm.js');
require('react-device-detect');
require('../../utilities/clipboardUtils.js');
var monomers$2 = require('../../utilities/monomers.js');
var dom = require('../../utilities/dom.js');
require('../../domain/helpers/attachmentPointCalculations.js');
require('../../domain/entities/sgroup.js');
var vec2 = require('../../domain/entities/vec2.js');
require('../../domain/entities/rxnArrow.js');
require('../../domain/entities/simpleObject.js');
var struct = require('../../domain/entities/struct.js');
require('../../domain/entities/text.js');
var helpers$1 = require('../../domain/serializers/ket/helpers.js');
require('../../domain/entities/multitailArrow.js');
var BaseMonomer = require('../../domain/entities/BaseMonomer.js');
var monomers$3 = require('../../domain/types/monomers.js');
require('../../domain/types/entities.js');
var Sugar = require('../../domain/entities/Sugar.js');
var monomers$1 = require('../../domain/helpers/monomers.js');
var coordinates = require('./shared/coordinates.js');
var Phosphate = require('../../domain/entities/Phosphate.js');
require('../../domain/entities/Axis.js');
var editorSingleton = require('./editorSingleton.js');
var Command = require('../../domain/entities/Command.js');
require('../../domain/entities/AmbiguousMonomer.js');
var types = require('../../domain/entities/monomer-chains/types.js');
var ChainsCollection = require('../../domain/entities/monomer-chains/ChainsCollection.js');
var HydrogenBond = require('../../domain/entities/HydrogenBond.js');
require('./tools/types.js');
require('../../domain/entities/CoreAtom.js');
var DrawingEntitiesManager = require('../../domain/entities/DrawingEntitiesManager.js');
var structureBbox = require('../../domain/entities/structureBbox.js');
var index$2 = require('../../node_modules/subscription/index.js');
var monomers = require('./data/monomers.js');
var EditorHistory = require('./EditorHistory.js');
var EditorHistoryAction = require('./EditorHistoryAction.js');
var Zoom = require('./tools/Zoom.js');
var ViewModel = require('../render/view-model/ViewModel.js');
var Hand = require('./tools/Hand.js');
var _ = require('lodash');
require('../render/raphael-ext.js');
require('../render/restruct/generalEnumTypes.js');
require('../render/restruct/reatom.js');
require('../render/restruct/showHydrogenLabels.js');
require('../render/renderers/constants.js');
require('svgpath');
require('../render/render.constants.js');
require('../render/restruct/rergroup.js');
require('./shared/constants.js');
require('paper');
require('lodash/fp');
require('../render/restruct/remultitailArrow.js');
require('../render/notifyRenderComplete.js');
var editorSettings = require('./editorSettings.js');
require('d3');
var BaseMonomerRenderer = require('../render/renderers/BaseMonomerRenderer.js');
require('../../domain/entities/CoreBond.js');
require('../render/renderers/BondPathRenderer/constants.js');
require('../render/renderers/ChemRenderer.js');
require('../render/renderers/PeptideRenderer.js');
require('../render/renderers/PhosphateRenderer.js');
require('../render/renderers/SugarRenderer.js');
require('../render/renderers/RNABaseRenderer.js');
require('../render/renderers/UnsplitNucleotideRenderer.js');
require('../../domain/AttachmentPoint.js');
require('../render/renderers/SGroupRenderer.js');
var monomerFactory = require('../render/renderers/monomerFactory.js');
require('../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.js');
require('../render/renderers/sequence/SequenceNodeRendererFactory.js');
require('../render/render.types.js');
var helpers = require('./helpers.js');
var TransientDrawingView = require('../render/renderers/TransientView/TransientDrawingView.js');
var index = require('./operations/polymerBond/index.js');
require('./operations/atom/index.js');
require('./operations/bond/index.js');
require('./operations/OperationType.js');
require('./operations/descriptors.js');
require('./operations/ifThen.js');
require('./operations/fragment.js');
require('./operations/fragmentStereoAtom.js');
require('./operations/rgroupAttachmentPoint/index.js');
require('./operations/sgroup/index.js');
var index$4 = require('./operations/modes/index.js');
var LineLengthChangeOperation = require('./operations/editor/LineLengthChangeOperation.js');
var SelectBase = require('./tools/select/SelectBase.js');
var ketSerializer = require('../../domain/serializers/ket/ketSerializer.js');
require('../../domain/serializers/mol/common.js');
require('../../domain/serializers/mol/utils.js');
var LibraryItemDragDropHandler = require('./libraryItemDragDrop/LibraryItemDragDropHandler.js');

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
const debouncedTurnOffScrollAnimation = _.debounce(canvas => {
  canvas.style('transition', 'none');
}, SCROLL_SMOOTHNESS_IM_MS);
const EditorClassName = 'Ketcher-polymer-editor-root';
const KETCHER_MACROMOLECULES_ROOT_NODE_SELECTOR = `.${EditorClassName}`;
const NATURAL_AMINO_ACID_MODIFICATION_TYPE = 'Natural amino acid';
const hasBilnAliasUniquenessScope = monomerClass => monomerClass === monomers$4.KetMonomerClass.AminoAcid || monomerClass === monomers$4.KetMonomerClass.CHEM;
const getHelmAliasUniquenessScope = monomerClass => {
  switch (monomerClass) {
    case monomers$4.KetMonomerClass.AminoAcid:
      return 'peptide';
    case monomers$4.KetMonomerClass.Sugar:
    case monomers$4.KetMonomerClass.Base:
    case monomers$4.KetMonomerClass.Phosphate:
    case monomers$4.KetMonomerClass.RNA:
      return 'rna';
    case monomers$4.KetMonomerClass.CHEM:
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
  lastCursorPosition = new vec2.Vec2(0, 0);
  lastCursorPositionOfCanvas = new vec2.Vec2(0, 0);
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
  sequenceTypeEnterMode = types.SequenceType.RNA;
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
    const ketcher = ketcherProvider.ketcherProvider.getKetcher(ketcherId);
    this._type = editor_types.EditorType.Micromolecules;
    this.ketcherId = ketcherId;
    this.theme = theme;
    this.canvas = canvas;
    this.ketcherRootElement = this.canvas?.closest(KETCHER_MACROMOLECULES_ROOT_NODE_SELECTOR);
    this.drawnStructuresWrapperElement = canvas.querySelector(constants.drawnStructuresSelector);
    this.mode = mode ?? new (modesRegistry.getModeConstructor(index$3.DEFAULT_LAYOUT_MODE))();
    editorEvents.resetEditorEvents();
    this.events = editorEvents.editorEvents;
    ketSerializer.KetSerializer.setMonomerFactory(monomerFactory.monomerFactory);
    this.setMonomersLibrary(monomers["default"]);
    this.events.updateMonomersLibrary.dispatch();
    this.subscribeEvents();
    this.renderersContainer = renderersContainer;
    this.drawingEntitiesManager = new DrawingEntitiesManager.DrawingEntitiesManager();
    this.viewModel = new ViewModel.ViewModel();
    this.dragDropHandler = new LibraryItemDragDropHandler.LibraryItemDragDropHandler({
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
    this.zoomTool = Zoom.ZoomTool.initInstance(this.drawingEntitiesManager);
    this.transientDrawingView = new TransientDrawingView.TransientDrawingView();
    editorSingleton.setEditorInstance(this);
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
    if (this.tool instanceof SelectBase.SelectBase && this.tool.mode !== 'standby') {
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
    this._monomersLibraryParsedJson = helpers.getEmptyMonomersLibraryJson();
  }
  async initializeMonomersLibraryFromKetcher(monomersLibraryUpdate, monomersLibraryReplace, onError) {
    const monomersLibraryUpdateData = monomersLibraryUpdate || monomersLibraryReplace;
    if (!monomersLibraryUpdateData) {
      return;
    }
    try {
      const ketcher = ketcherProvider.ketcherProvider.getKetcher(this.ketcherId);
      if (monomersLibraryReplace) {
        this.clearMonomersLibrary();
      }
      const monomersLibraryUpdateInKetFormat = await ketcher.ensureMonomersLibraryDataInKetFormat(monomersLibraryUpdateData);
      this.updateMonomersLibrary(monomersLibraryUpdateInKetFormat);
    } catch (err) {
      KetcherLogger.KetcherLogger.error('Editor::initializeMonomersLibraryFromKetcher failed:', err);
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
    } = helpers.parseMonomersLibrary(monomersDataRaw);
    this._monomersLibrary = monomersLibrary;
    this._monomersLibraryParsedJson = monomersLibraryParsedJson;
    const storedMonomerLibraryUpdates = SettingsManager.SettingsManager.monomerLibraryUpdates;
    storedMonomerLibraryUpdates.forEach(update => {
      const parsedUpdate = JSON.parse(update);
      if (parsedUpdate.removedMonomerRef) {
        const monomer = this._monomersLibrary.find(item => !monomers$1.isAmbiguousMonomerLibraryItem(item) && helpers$1.getMonomerTemplateRefFromMonomerItem(item) === parsedUpdate.removedMonomerRef);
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
    } = helpers.parseMonomersLibrary(monomersDataRaw);
    const isEditedMonomer = monomer => !monomers$1.isAmbiguousMonomerLibraryItem(monomer) && helpers$1.getMonomerTemplateRefFromMonomerItem(monomer) === editedMonomerRef;
    const editedMonomer = editedMonomerRef ? this._monomersLibrary.find(isEditedMonomer) : undefined;
    if (editedMonomerRef && (newMonomersLibraryChunk.length !== 1 || !editedMonomer)) {
      throw new Error('The original monomer is no longer available for editing.');
    }
    const reportValidationError = (name, reason) => {
      KetcherLogger.KetcherLogger.error('Editor::updateMonomersLibrary', `${name}: ${reason}`);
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
      if (!monomers$2.isValidModificationTypes(newMonomer.props?.modificationTypes)) {
        reportValidationError(newMonomer.props.MonomerName, `Monomer definition contains invalid modificationTypes value. ${monomers$2.MODIFICATION_TYPES_EMPTY_ERROR_MESSAGE}`);
        return;
      }
      const disallowedModificationTypes = monomers$2.getDisallowedModificationTypes(newMonomer.props?.modificationTypes);
      if (disallowedModificationTypes.length > 0) {
        reportValidationError(newMonomer.props.MonomerName, `${monomers$2.DISALLOWED_MODIFICATION_TYPE_ERROR_MESSAGE} Offending modification type(s): ${disallowedModificationTypes.join(', ')}.`);
        return;
      }
      const newMonomerHasBilnAliasUniquenessScope = hasBilnAliasUniquenessScope(newMonomer.props?.MonomerClass);
      const newMonomerHelmAliasUniquenessScope = getHelmAliasUniquenessScope(newMonomer.props?.MonomerClass);
      if (newMonomer.props?.aliasHELM && !monomers$2.isValidHelmAlias(newMonomer.props.aliasHELM)) {
        reportValidationError(newMonomer.props.MonomerName, `${monomers$2.HELM_ALIAS_FORMAT_ERROR_MESSAGE}`);
        return;
      }
      if (newMonomer.props?.aliasBILN && !monomers$2.isValidBilnAlias(newMonomer.props.aliasBILN)) {
        reportValidationError(newMonomer.props.MonomerName, `${monomers$2.BILN_ALIAS_FORMAT_ERROR_MESSAGE}`);
        return;
      }
      if (newMonomer.props?.aliasHELM && !monomers$2.isValidHelmAliasLength(newMonomer.props.aliasHELM)) {
        reportValidationError(newMonomer.props.MonomerName, `${monomers$2.HELM_ALIAS_LENGTH_ERROR_MESSAGE}`);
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
        const hasInvalidSlash = aliasesToValidate.some(alias => !monomers$2.isValidIdtAlias(alias));
        if (hasInvalidSlash) {
          reportValidationError(newMonomer.props.MonomerName, `${monomers$2.IDT_ALIAS_SLASH_ERROR_MESSAGE} The monomer was not added to the library.`);
          return;
        }
        const tooLongEntries = monomers$2.getTooLongIdtAliasEntries(newMonomer.props.idtAliases);
        if (tooLongEntries.length > 0) {
          const offenders = tooLongEntries.map(({
            alias: field,
            value
          }) => `${field}="${value}"`).join(', ');
          reportValidationError(newMonomer.props.MonomerName, `${monomers$2.IDT_ALIAS_LENGTH_ERROR_MESSAGE} Offending field(s): ${offenders}.`);
          return;
        }
      }
      const existingMonomerIndex = this._monomersLibrary.findIndex(monomer => editedMonomerRef ? isEditedMonomer(monomer) : areSameMonomers(monomer, newMonomer));
      const newMonomerTemplateRef = helpers$1.getMonomerTemplateRefFromMonomerItem(newMonomer);
      if (existingMonomerIndex === -1) {
        this._monomersLibrary.push(newMonomer);
        monomersLibraryParsedJson.root.templates.push(helpers$1.getKetRef(newMonomerTemplateRef));
        monomersLibraryParsedJson[newMonomerTemplateRef] = newMonomersLibraryChunkParsedJson[newMonomerTemplateRef];
      } else {
        const existingMonomerTemplateRef = helpers$1.getMonomerTemplateRefFromMonomerItem(this._monomersLibrary[existingMonomerIndex]);
        const existingMonomerRefIndex = monomersLibraryParsedJson.root.templates.findIndex(template => template.$ref === existingMonomerTemplateRef);
        if (existingMonomerRefIndex === -1) {
          KetcherLogger.KetcherLogger.error('Editor::updateMonomersLibrary: A ref is missing for a monomer in library', existingMonomerTemplateRef);
        } else {
          const existingMonomer = this._monomersLibrary[existingMonomerIndex];
          const {
            id
          } = existingMonomer.props;
          const existingMonomerId = id ?? monomers$1.getMonomerUniqueKey(existingMonomer);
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
      if (templateDefinition.type !== ket.KetTemplateType.MONOMER_GROUP_TEMPLATE) {
        return;
      }
      if (templateDefinition.class !== ket.KetMonomerGroupTemplateClass.RNA) {
        reportValidationError(templateRef.$ref, `Monomer group template class must be "${ket.KetMonomerGroupTemplateClass.RNA}". The template was not added to the library.`);
        return;
      }
      const monomerNameValidationResult = helpers.validateMonomerName(templateDefinition.name);
      if (!monomerNameValidationResult.isValid) {
        switch (monomerNameValidationResult.error) {
          case helpers.MonomerNameValidationErrorType.Empty:
            reportValidationError(templateRef.$ref, `Monomer group template name cannot be empty or whitespace. The template was not added to the library.`);
            return;
          case helpers.MonomerNameValidationErrorType.TooLong:
            {
              const truncatedTemplateName = `${templateDefinition.name.slice(0, monomers$2.MONOMER_GROUP_TEMPLATE_NAME_MAX_LENGTH)}...`;
              KetcherLogger.KetcherLogger.error(`Editor::updateMonomersLibrary: Load of monomer group template "${truncatedTemplateName}" (length: ${templateDefinition.name.length}, template: ${templateRef.$ref}) has failed. ${monomers$2.MONOMER_GROUP_TEMPLATE_NAME_MAX_LENGTH_ERROR_MESSAGE} The template was not added to the library.`);
              return;
            }
          case helpers.MonomerNameValidationErrorType.InvalidCharacters:
            KetcherLogger.KetcherLogger.error(`Editor::updateMonomersLibrary: Load of monomer group template "${templateDefinition.name}" (template: ${templateRef.$ref}) has failed. Monomer group template name must consist only of letters, numbers, hyphens, underscores and asterisks. The template was not added to the library.`);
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
          if (existingTemplate?.type !== ket.KetTemplateType.MONOMER_GROUP_TEMPLATE) {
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
    const ref = helpers$1.getMonomerTemplateRefFromMonomerItem(monomer);
    return this._monomersLibraryParsedJson?.root.templates.some(({
      $ref
    }) => {
      const template = this._monomersLibraryParsedJson?.[$ref];
      if (template?.type === ket.KetTemplateType.AMBIGUOUS_MONOMER_TEMPLATE && 'options' in template) {
        return template.options.some(({
          templateId
        }) => templateId === ref || helpers$1.setMonomerTemplatePrefix(templateId) === ref);
      }
      return template?.type === ket.KetTemplateType.MONOMER_GROUP_TEMPLATE && template.templates.some(component => component.$ref === ref);
    }) ?? false;
  }
  removeMonomerFromLibrary(monomer, shouldPersist = true) {
    if (this.isMonomerReferencedInLibrary(monomer)) {
      throw new Error('A monomer used in an RNA preset or ambiguous monomer cannot be deleted.');
    }
    const ref = helpers$1.getMonomerTemplateRefFromMonomerItem(monomer);
    const index = this._monomersLibrary.findIndex(item => !monomers$1.isAmbiguousMonomerLibraryItem(item) && helpers$1.getMonomerTemplateRefFromMonomerItem(item) === ref);
    if (index === -1 || !this._monomersLibraryParsedJson) return;
    this._monomersLibrary.splice(index, 1);
    this._monomersLibraryParsedJson.root.templates = this._monomersLibraryParsedJson.root.templates.filter(({
      $ref
    }) => $ref !== ref);
    delete this._monomersLibraryParsedJson[ref];
    if (shouldPersist && SettingsManager.SettingsManager.persistMonomerLibraryUpdates) {
      SettingsManager.SettingsManager.addMonomerLibraryUpdate(JSON.stringify({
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
      if (monomers$1.isAmbiguousMonomerLibraryItem(monomerItem)) {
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
      if (monomers$1.isAmbiguousMonomerLibraryItem(monomerItem)) {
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
        KetcherLogger.KetcherLogger.error(`There is a ref for rna preset template ${templateRef.$ref}, but template definition is not found`);
        return false;
      }
      return template.type === ket.KetTemplateType.MONOMER_GROUP_TEMPLATE && template.class === ket.KetMonomerGroupTemplateClass.RNA;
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
    if (this._type === editor_types.EditorType.Micromolecules) return;
    if (!(event.target instanceof HTMLElement)) return;
    const keySettings = editorEvents.hotkeysConfiguration;
    const hotKeys = keynorm.initHotKeys(keySettings);
    const shortcutKey = keynorm.keyNorm.lookup(hotKeys, event)?.[0];
    if (shortcutKey && keySettings[shortcutKey]?.handler && !dom.isEditableInputTarget(event.target)) {
      if (shortcutKey === 'undo' || shortcutKey === 'redo') {
        event.stopImmediatePropagation();
      }
      keySettings[shortcutKey].handler(this);
      event.preventDefault();
    }
  }
  setupKeyboardEvents() {
    this.keydownEventHandler = event => {
      if (this._type === editor_types.EditorType.Micromolecules) {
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
          KetcherLogger.KetcherLogger.error('Editor.ts::keydownEventHandler', error);
        });
      }
    };
    document.addEventListener('keydown', this.keydownEventHandler);
  }
  setupCopyPasteEvent() {
    this.copyEventHandler = event => {
      if (this._type === editor_types.EditorType.Micromolecules) {
        return;
      }
      this.mode.onCopy(event);
      this.clearSelectionAfterCopy();
    };
    this.pasteEventHandler = event => {
      if (this._type === editor_types.EditorType.Micromolecules) {
        return;
      }
      this.mode.onPaste(event);
    };
    this.cutEventHandler = event => {
      if (this._type === editor_types.EditorType.Micromolecules) {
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
      const sequenceSelections = SequenceRenderer.SequenceRenderer.selections.map(selectionRange => selectionRange.flatMap(twoStrandedNodeSelection => {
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
      const selectedMonomers = this.drawingEntitiesManager.selectedEntities.filter(([, drawingEntity]) => drawingEntity instanceof BaseMonomer.BaseMonomer).map(([, drawingEntity]) => drawingEntity);
      const hasSelectedEntities = this.drawingEntitiesManager.selectedEntitiesArr.length > 0;
      if (eventData instanceof BaseSequenceItemRenderer.BaseSequenceItemRenderer) {
        this.events.rightClickSequence.dispatch([event, sequenceSelections]);
      } else if (eventData instanceof FlexModePolymerBondRenderer.FlexModePolymerBondRenderer || eventData instanceof SnakeModePolymerBondRenderer.SnakeModePolymerBondRenderer && !(eventData.polymerBond instanceof HydrogenBond.HydrogenBond)) {
        this.events.rightClickPolymerBond.dispatch([event, eventData]);
      } else if (eventData instanceof BaseMonomerRenderer.BaseMonomerRenderer && !eventData.monomer.selected) {
        const modelChanges = this.drawingEntitiesManager.selectDrawingEntity(eventData.monomer);
        this.renderersContainer.update(modelChanges);
        this.events.selectEntities.dispatch(this.drawingEntitiesManager.selectedEntities.map(entity => entity[1]));
        this.events.rightClickSelectedMonomers.dispatch([event, [eventData.monomer]]);
      } else if (eventData instanceof BaseMonomerRenderer.BaseMonomerRenderer && eventData.monomer.selected || hasSelectedEntities && eventData?.drawingEntity?.selected) {
        this.events.rightClickSelectedMonomers.dispatch([event]);
        this.events.rightClickSelectedMonomers.dispatch([event, selectedMonomers]);
      } else if (isClickOnCanvas) {
        if (typeof document.elementsFromPoint === 'function' && document.elementsFromPoint(event.clientX, event.clientY).some(el => el.__data__?.drawingEntity?.selected)) {
          this.events.rightClickSelectedMonomers.dispatch([event, selectedMonomers]);
          return false;
        }
        const modelChanges = this.drawingEntitiesManager.unselectAllDrawingEntities();
        if (this.mode.modeName === 'sequence-layout-mode') {
          modelChanges.merge(SequenceRenderer.SequenceRenderer.unselectEmptyAndBackboneSequenceNodes());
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
    const ketcher = ketcherProvider.ketcherProvider.getKetcher(this.ketcherId);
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
    editorEvents.renderersEvents.forEach(eventName => {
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
      const command = new Command.Command();
      const history = EditorHistory.EditorHistory.getInstance(this);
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
      const command = new Command.Command();
      const history = EditorHistory.EditorHistory.getInstance(this);
      command.addOperation(new LineLengthChangeOperation.LineLengthChangeOperation(lineLengthUpdate));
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
    const command = new Command.Command();
    const history = EditorHistory.EditorHistory.getInstance(this);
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
    const command = new Command.Command();
    const history = EditorHistory.EditorHistory.getInstance(this);
    command.merge(this.drawingEntitiesManager.flipSelectedDrawingEntities('vertical'));
    history.update(command);
    this.renderersContainer.update(command);
    this.drawingEntitiesManager.rerenderBondsOverlappedByMonomers();
    this.events.selectEntities.dispatch(this.drawingEntitiesManager.selectedEntities.map(entity => entity[1]));
  }
  getDataForAutochain() {
    const selectedMonomers = this.drawingEntitiesManager.selectedMonomers;
    const selectedMonomersWithFreeR2 = selectedMonomers.filter(monomer => {
      return monomer.isAttachmentPointExistAndFree(monomers$3.AttachmentPointName.R2);
    });
    const selectedMonomerToConnect = selectedMonomersWithFreeR2.length === 1 ? selectedMonomersWithFreeR2[0] : undefined;
    let newMonomerPosition;
    if (selectedMonomerToConnect) {
      newMonomerPosition = selectedMonomerToConnect.position.add(new vec2.Vec2(1.5, 0));
    } else if (this.drawingEntitiesManager.hasMonomers) {
      if (this.nextAutochainPosition && this.mode.modeName !== 'snake-layout-mode') {
        newMonomerPosition = this.nextAutochainPosition;
      } else {
        newMonomerPosition = this.drawingEntitiesManager.bottomLeftMonomerPosition.add(new vec2.Vec2(0, 1.5));
      }
    } else {
      newMonomerPosition = coordinates.Coordinates.canvasToModel(new vec2.Vec2(DrawingEntitiesManager.MONOMER_START_X_POSITION, DrawingEntitiesManager.MONOMER_START_Y_POSITION));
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
    this.invalidateNextAutochainPositionIfNeeded(monomers$1.isLibraryItemRnaPreset(monomerOrRnaItem));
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
    this.invalidateNextAutochainPositionIfNeeded(monomers$1.isLibraryItemRnaPreset(monomerOrRnaItem));
    const canvasWasEmptyBeforeAutochain = this.drawingEntitiesManager.allEntities.length === 0;
    const modelChanges = new Command.Command();
    const history = EditorHistory.EditorHistory.getInstance(this);
    const {
      selectedMonomerToConnect,
      newMonomerPosition
    } = this.getDataForAutochain();
    let monomersAddResult;
    if (monomers$1.isLibraryItemRnaPreset(monomerOrRnaItem)) {
      monomersAddResult = this.onPlaceRnaPresetOnCanvas(monomerOrRnaItem, newMonomerPosition);
    } else if (monomers$1.isAmbiguousMonomerLibraryItem(monomerOrRnaItem)) {
      monomersAddResult = this.onPlaceAmbiguousMonomerOnCanvas(monomerOrRnaItem, newMonomerPosition);
    } else {
      monomersAddResult = this.onPlaceMonomerOnCanvas(monomerOrRnaItem, newMonomerPosition);
    }
    if (!monomersAddResult) {
      return;
    }
    modelChanges.merge(monomersAddResult.modelChanges);
    if (selectedMonomerToConnect) {
      modelChanges.merge(this.drawingEntitiesManager.createPolymerBond(selectedMonomerToConnect, monomersAddResult.firstMonomer, monomers$3.AttachmentPointName.R2, monomers$3.AttachmentPointName.R1));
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
      const editorSettings$1 = editorSettings.provideEditorSettings();
      const oneLayoutCellInAngstroms = layout.SnakeLayoutCellWidth / editorSettings$1.macroModeScale;
      const chainsCollection = ChainsCollection.ChainsCollection.fromMonomers([monomersAddResult.lastMonomer]);
      const monomersInChainUsedForAutochain = chainsCollection.chains[0].monomers;
      const chainBbox = structureBbox.getStructureBbox(monomersInChainUsedForAutochain);
      const canvasWrapperSize = this.zoomTool.canvasWrapperSize;
      const MIN_OFFSET_FROM_RIGHT = oneLayoutCellInAngstroms * 5 * editorSettings$1.macroModeScale;
      const offsetFromRight = Math.min(MIN_OFFSET_FROM_RIGHT, canvasWrapperSize.width / 2);
      const chainLeftTopInViewCoordinates = coordinates.Coordinates.modelToView(new vec2.Vec2(chainBbox.left, chainBbox.top));
      const chainRightBottomInViewCoordinates = coordinates.Coordinates.modelToView(new vec2.Vec2(chainBbox.right, chainBbox.bottom));
      const chainWidthInViewCoordinates = chainRightBottomInViewCoordinates.x - chainLeftTopInViewCoordinates.x;
      const lastAddedMonomerPositionInViewCoordinates = coordinates.Coordinates.modelToView(monomersAddResult.lastMonomer.position);
      const isStructureWithAutochainOffsetFitCanvas = canvasWrapperSize.width - chainWidthInViewCoordinates > offsetFromRight;
      const isAddedMonomerHorizontallyOutOfCanvas = lastAddedMonomerPositionInViewCoordinates.x <= 0 || lastAddedMonomerPositionInViewCoordinates.x >= canvasWrapperSize.width;
      const isAddedMonomerOutAboveCanvas = lastAddedMonomerPositionInViewCoordinates.y <= 0;
      const isAddedMonomerOutBelowCanvas = lastAddedMonomerPositionInViewCoordinates.y >= canvasWrapperSize.height;
      const isAddedMonomerVerticallyOutOfCanvas = isAddedMonomerOutAboveCanvas || isAddedMonomerOutBelowCanvas;
      if (isAddedMonomerHorizontallyOutOfCanvas || isAddedMonomerVerticallyOutOfCanvas) {
        const needToScrollToBeginningOfChain = Boolean(selectedMonomerToConnect) && isStructureWithAutochainOffsetFitCanvas;
        turnOnScrollAnimation(this.zoomTool.canvas);
        this.zoomTool.scrollTo(needToScrollToBeginningOfChain ? coordinates.Coordinates.modelToCanvas(chainsCollection.firstNode.firstMonomerInNode.position) : coordinates.Coordinates.modelToCanvas(monomersAddResult.lastMonomer.position).sub(new vec2.Vec2(this.zoomTool.unzoomValue(canvasWrapperSize.width) - offsetFromRight, 0)), isAddedMonomerOutBelowCanvas, needToScrollToBeginningOfChain ? oneLayoutCellInAngstroms * editorSettings$1.macroModeScale : 0, isAddedMonomerOutBelowCanvas ? oneLayoutCellInAngstroms * 2 * editorSettings$1.macroModeScale : undefined, false, isAddedMonomerVerticallyOutOfCanvas);
        debouncedTurnOffScrollAnimation(this.zoomTool.canvas);
      }
    }
    this.onRemoveAutochainPreview();
    this.onPreviewAutochain(monomerOrRnaItem);
  }
  placeItemOnCanvasForHandler(item, position) {
    const modelPosition = coordinates.Coordinates.canvasToModel(position);
    if (monomers$1.isLibraryItemRnaPreset(item)) {
      if (!item.sugar) return undefined;
      return this.onPlaceRnaPresetOnCanvas(item, modelPosition);
    } else if (monomers$1.isAmbiguousMonomerLibraryItem(item)) {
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
    const modelChanges = new Command.Command();
    const {
      command: addPresetModelChanges,
      monomers
    } = this.drawingEntitiesManager.addRnaPreset({
      sugar: rnaPresetItem.sugar,
      sugarPosition: new vec2.Vec2(sugarPosition.x, sugarPosition.y),
      phosphate: rnaPresetItem.phosphate,
      phosphatePosition: rnaPresetItem.phosphate ? new vec2.Vec2(sugarPosition.x + 1.5, sugarPosition.y) : undefined,
      rnaBase: rnaPresetItem.base,
      rnaBasePosition: rnaPresetItem.base ? new vec2.Vec2(sugarPosition.x, sugarPosition.y + 1.5) : undefined,
      connections: rnaPresetItem.connections
    });
    const sugar = monomers.find(monomer => monomer instanceof Sugar.Sugar);
    const phosphate = monomers.find(monomer => monomer instanceof Phosphate.Phosphate);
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
    const modelChanges = new Command.Command();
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
    const modelChanges = new Command.Command();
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
    if (drawingEntitiesManagerOrMonomer instanceof DrawingEntitiesManager.DrawingEntitiesManager) {
      const chainsCollection = ChainsCollection.ChainsCollection.fromMonomers(drawingEntitiesManagerOrMonomer.monomersArray);
      if (chainsCollection.chains.length === 1) {
        const lastMonomerInChain = chainsCollection.lastNode.lastMonomerInNode;
        nextAutochainPosition = lastMonomerInChain.position.add(new vec2.Vec2(1.5, 0));
      } else {
        const bottomLeftMonomerPosition = drawingEntitiesManagerOrMonomer.bottomLeftMonomerPosition;
        nextAutochainPosition = bottomLeftMonomerPosition.add(new vec2.Vec2(0, 1.5));
      }
    } else {
      const monomer = drawingEntitiesManagerOrMonomer;
      nextAutochainPosition = monomer.position.add(new vec2.Vec2(1.5, 0));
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
    const history = EditorHistory.EditorHistory.getInstance(this);
    const modelChanges = this.drawingEntitiesManager.createAntisenseChain(isDnaAntisense);
    modelChanges.merge(this.drawingEntitiesManager.unselectAllDrawingEntities());
    modelChanges.setUndoOperationsByPriority();
    this.renderersContainer.update(modelChanges);
    history.update(modelChanges);
    this.scrollToTopLeftCorner();
    this.clearTransientViews();
  }
  onSelectMonomer(monomer) {
    if (this.mode.modeName === 'sequence-layout-mode' && !this.isSequenceEditMode && SequenceRenderer.SequenceRenderer.chainsCollection.length === 0) {
      this.sequenceMode.turnOnEditMode();
    }
    if (this.mode.modeName === 'sequence-layout-mode') {
      this.sequenceMode.insertMonomerFromLibrary(monomer);
    }
  }
  onSelectRNAPreset(preset) {
    if (this.mode.modeName === 'sequence-layout-mode' && !this.isSequenceEditMode && SequenceRenderer.SequenceRenderer.chainsCollection.length === 0) {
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
      const command = new Command.Command();
      const history = EditorHistory.EditorHistory.getInstance(this);
      if (!payload.initialFirstMonomerAttachmentPoint || !payload.initialSecondMonomerAttachmentPoint) {
        KetcherLogger.KetcherLogger.error('Attachment points are not found for the bond');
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
    if (this.tool instanceof Bond.PolymerBond) {
      this.tool.handleBondCreation(payload);
      return;
    }
    if (this.dragDropHandler.isModalOpen) {
      this.dragDropHandler.handleMonomerConnection(payload);
    }
  }
  onCancelBondCreation(secondMonomer) {
    if (this.tool instanceof Bond.PolymerBond) {
      this.tool.handleBondCreationCancellation(secondMonomer);
      return;
    }
    if (this.dragDropHandler.isModalOpen) {
      this.dragDropHandler.handleMonomerConnectionCancel();
    }
  }
  onSelectMode(data) {
    const command = new Command.Command();
    const mode = typeof data === 'object' ? data.mode : data;
    const ModeConstructor = modesRegistry.getModeConstructor(mode);
    const history = EditorHistory.EditorHistory.getInstance(this);
    const hasModeChanged = this.mode.modeName !== mode;
    this.undoLatestSnakeLayout();
    this.mode.destroy();
    this.previousModes.push(this.mode);
    this.mode = new ModeConstructor(this.mode.modeName);
    command.merge(this.mode.initialize(true, false, !hasModeChanged));
    history.update(command, typeof data === 'object' ? data?.mergeWithLatestHistoryCommand : false);
  }
  undoLatestSnakeLayout() {
    const history = EditorHistory.EditorHistory.getInstance(this);
    const isLatestCommandTurningOnSnakeMode = history.previousCommand?.operations.some(operation => {
      return operation instanceof index.SelectLayoutModeOperation && operation.mode === 'snake-layout-mode' && operation.prevMode !== 'snake-layout-mode';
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
    const modelChanges = new Command.Command();
    const editorHistory = EditorHistory.EditorHistory.getInstance(this);
    const aminoAcidsToModify = monomers$1.getAminoAcidsToModify(monomers, modificationType, this.monomersLibrary);
    const bondsToDelete = new Set();
    [...aminoAcidsToModify.entries()].forEach(([aminoAcidToModify, modifiedMonomerItem]) => {
      aminoAcidToModify.covalentBonds.forEach(polymerBond => {
        const attachmentPoint = aminoAcidToModify.getAttachmentPointByBond(polymerBond);
        if (!attachmentPoint) {
          KetcherLogger.KetcherLogger.error('Attachment point not found for the bond');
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
      modelChanges.addOperation(new index$4.ReinitializeModeOperation());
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
    const history = EditorHistory.EditorHistory.getInstance(this);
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
    const ToolConstructor = index$1.toolsMap[name];
    const oldTool = this.tool;
    this.clearTransientViews();
    this.tool = new ToolConstructor(this, options);
    if (Tool.isBaseTool(oldTool)) {
      oldTool?.destroy();
    }
  }
  get isHandToolSelected() {
    return this.selectedTool instanceof Hand.HandTool;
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
    this.canvas.removeEventListener('mousedown', dom.blurActiveElement);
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
    this.canvas.addEventListener('mousedown', dom.blurActiveElement);
    this.trackedDomEvents.forEach(({
      target,
      eventName,
      toolEventHandler
    }) => {
      this.events[eventName] = new index$2.DOMSubscription();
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
      this.lastCursorPosition = new vec2.Vec2({
        x: event.pageX - clientAreaBoundingBox.x,
        y: event.pageY - clientAreaBoundingBox.y
      });
      this.lastCursorPositionOfCanvas = coordinates.Coordinates.viewToCanvas(this.lastCursorPosition);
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
    const result = includeCanvas ? MacromoleculesConverter.MacromoleculesConverter.convertDrawingEntitiesToStruct(this.drawingEntitiesManager, new struct.Struct(), undefined, true) : {
      struct: new struct.Struct(),
      monomerToAtomIdMap: new Map(),
      conversionErrorMessage: ''
    };
    if (result.conversionErrorMessage) {
      throw new Error(result.conversionErrorMessage);
    }
    const scaleFactor = this.rescaleStructForModeTransition(result.struct, 'macroToMicro');
    result.struct.applyMonomersTransformations(scaleFactor);
    this.monomerWizardMode = this.mode;
    this._type = editor_types.EditorType.Micromolecules;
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
        const manager = new DrawingEntitiesManager.DrawingEntitiesManager();
        const {
          modelChanges
        } = MacromoleculesConverter.MacromoleculesConverter.convertStructToDrawingEntities(struct, manager);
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
        const command = new Command.Command();
        command.addOperation(new MonomerWizardCanvasOperation.MonomerWizardCanvasOperation(originalManager, manager, this.restoreMonomerWizardCanvas.bind(this)));
        EditorHistory.EditorHistory.getInstance(this).update(command);
      }
    } catch (error) {
      if (canvasChanged) {
        this.restoreMonomerWizardCanvas(originalManager);
      }
      throw error;
    } finally {
      this.monomerWizardMode = undefined;
      this._type = editor_types.EditorType.Macromolecules;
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
    const command = new Command.Command();
    let replacedAnyMonomer = false;
    monomers.forEach(monomer => {
      const monomerItem = monomer.monomerItem;
      if (monomers$1.isAmbiguousMonomerLibraryItem(monomerItem)) {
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
    EditorHistory.EditorHistory.getInstance(this).update(command);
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
    if (this._type === editor_types.EditorType.Micromolecules) {
      this.micromoleculesEditor?.update(true);
      return;
    }
    this.undoLatestSnakeLayout();
    const restorePreviousMode = this.captureModeState();
    const struct$1 = new struct.Struct();
    const zoomTool = Zoom.ZoomTool.instance;
    this.clearTransientViews();
    this.clearSelection();
    const hiddenEntities = this.drawingEntitiesManager.micromoleculesHiddenEntities;
    const {
      conversionErrorMessage
    } = MacromoleculesConverter.MacromoleculesConverter.convertDrawingEntitiesToStruct(this.drawingEntitiesManager, struct$1);
    this.drawingEntitiesManager.micromoleculesHiddenEntities = hiddenEntities;
    if (conversionErrorMessage) {
      const ketcher = ketcherProvider.ketcherProvider.getKetcher(this.ketcherId);
      ketcher.editor.setMacromoleculeConvertionError(conversionErrorMessage);
    }
    const scaleFactor = this.rescaleStructForModeTransition(struct$1, 'macroToMicro');
    this.drawingEntitiesManager.clearCanvas();
    zoomTool.resetZoom();
    struct$1.applyMonomersTransformations(scaleFactor);
    this.micromoleculesEditor.render.setMolecule(struct$1);
    this._type = editor_types.EditorType.Micromolecules;
    this.drawingEntitiesManager = new DrawingEntitiesManager.DrawingEntitiesManager();
    this.zoomTool.drawingEntitiesManager = this.drawingEntitiesManager;
    this.micromoleculesEditor.addHistoryAction(new EditorHistoryAction.EditorHistoryAction(restorePreviousMode, this.captureModeState()));
  }
  resetModeIfNeeded() {
    if (this.previousModes.length === 0) {
      const ketcher = ketcherProvider.ketcherProvider.getKetcher();
      const isBlank = ketcher?.editor?.struct().isBlank();
      const oldModeName = this.mode?.modeName;
      const newModeName = isBlank ? index$3.DEFAULT_LAYOUT_MODE : index$3.HAS_CONTENT_LAYOUT_MODE;
      if (oldModeName === newModeName) {
        return;
      }
      this.mode.destroy();
      this.previousModes.push(this.mode);
      this.mode = new (modesRegistry.getModeConstructor(newModeName))();
      this.events.layoutModeChange.dispatch(newModeName);
    }
  }
  switchToMacromolecules() {
    if (this.isMonomerWizardSessionActive) {
      return;
    }
    this.resetCanvasOffset();
    this.resetKetcherRootElementOffset();
    if (this._type === editor_types.EditorType.Macromolecules) {
      return;
    }
    this.micromoleculesEditor?.selection(null);
    const restorePreviousMode = this.captureModeState();
    this.drawingEntitiesManager = new DrawingEntitiesManager.DrawingEntitiesManager();
    this.zoomTool.drawingEntitiesManager = this.drawingEntitiesManager;
    this.resetModeIfNeeded();
    this.clearTransientViews();
    this.clearSelection();
    const struct$1 = this.micromoleculesEditor?.struct().clone() ?? new struct.Struct();
    this.rescaleStructForModeTransition(struct$1, 'microToMacro');
    const {
      modelChanges
    } = MacromoleculesConverter.MacromoleculesConverter.convertStructToDrawingEntities(struct$1, this.drawingEntitiesManager);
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
    this.micromoleculesEditor?.render.setMolecule(new struct.Struct());
    this.micromoleculesEditor?.zoom(1);
    this._type = editor_types.EditorType.Macromolecules;
    this.micromoleculesEditor?.addHistoryAction(new EditorHistoryAction.EditorHistoryAction(restorePreviousMode, this.captureModeState()));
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
      window.isPolymerEditorTurnedOn = type === editor_types.EditorType.Macromolecules;
      this.drawingEntitiesManager = drawingEntitiesManager;
      this.zoomTool.drawingEntitiesManager = drawingEntitiesManager;
      this.mode = new (modesRegistry.getModeConstructor(modeName))();
      this.previousModes.splice(0, this.previousModes.length, ...previousModes);
      this.resetCanvasOffset();
      this.resetKetcherRootElementOffset();
      this.zoomTool.resetZoom();
      if (type === editor_types.EditorType.Macromolecules) {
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
    const macroModeScale = editorSettings.provideEditorSettings().macroModeScale;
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
    const structureBbox = utils.getRenderedStructuresBbox();
    Zoom.ZoomTool.instance.zoomStructureToFitHalfOfCanvas(structureBbox);
  }
  scrollToTopLeftCorner() {
    const drawnEntitiesBoundingBox = utils.getRenderedStructuresBbox();
    Zoom.ZoomTool.instance.scrollTo(new vec2.Vec2(drawnEntitiesBoundingBox.left, drawnEntitiesBoundingBox.top), false, DrawingEntitiesManager.MONOMER_START_X_POSITION - layout.SnakeLayoutCellWidth / 4, DrawingEntitiesManager.MONOMER_START_Y_POSITION - layout.SnakeLayoutCellWidth / 4, false);
  }
  destroy() {
    if (Tool.isBaseTool(this.selectedTool)) {
      this.selectedTool.destroy();
    }
    EditorHistory.EditorHistory.getInstance(this).destroy();
    this.unsubscribeEvents();
    editorSingleton.resetEditorInstance();
  }
}

exports.CoreEditor = CoreEditor;
exports.EditorClassName = EditorClassName;
exports.KETCHER_MACROMOLECULES_ROOT_NODE_SELECTOR = KETCHER_MACROMOLECULES_ROOT_NODE_SELECTOR;
exports.MonomerLibraryConvertError = MonomerLibraryConvertError;
exports.NATURAL_AMINO_ACID_MODIFICATION_TYPE = NATURAL_AMINO_ACID_MODIFICATION_TYPE;
//# sourceMappingURL=Editor.js.map
