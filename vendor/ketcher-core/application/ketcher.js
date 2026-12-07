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

var index = require('../node_modules/subscription/index.js');
var fileSaver = require('file-saver');
require('./formatters/formatProperties.js');
var structFormatter_types = require('./formatters/structFormatter.types.js');
var ketSerializer = require('../domain/serializers/ket/ketSerializer.js');
require('../domain/entities/fragment.js');
var sgroup = require('../domain/entities/sgroup.js');
var runAsyncAction = require('../utilities/runAsyncAction.js');
var KetcherLogger = require('../utilities/KetcherLogger.js');
var SettingsManager = require('../utilities/SettingsManager.js');
require('../utilities/keynorm.js');
require('react-device-detect');
require('../utilities/clipboardUtils.js');
var getSvgFromDrawnStructures = require('../utilities/getSvgFromDrawnStructures.js');
var ensureString = require('../utilities/ensureString.js');
var assert = require('../utilities/assert.js');
require('../domain/constants/elements.js');
require('../domain/constants/element.types.js');
require('../domain/constants/generics.js');
require('../domain/constants/chains.js');
require('../domain/constants/monomers.js');
require('../domain/serializers/mol/common.js');
require('../domain/serializers/mol/utils.js');
require('../domain/entities/vec2.js');
var identifyStructFormat = require('./formatters/identifyStructFormat.js');
require('./formatters/types/ket.js');
var _ = require('lodash');
require('./editor/operations/atom/index.js');
require('./editor/operations/bond/index.js');
require('./render/restruct/generalEnumTypes.js');
require('./editor/operations/OperationType.js');
require('./editor/operations/descriptors.js');
require('../domain/entities/atom.js');
require('../domain/entities/bond.js');
require('../domain/helpers/attachmentPointCalculations.js');
require('../domain/entities/rxnArrow.js');
require('../domain/entities/simpleObject.js');
var struct = require('../domain/entities/struct.js');
require('../domain/entities/text.js');
require('../domain/entities/Axis.js');
require('../domain/helpers/monomers.js');
require('../domain/entities/multitailArrow.js');
require('./editor/tools/Zoom.js');
require('../domain/types/monomers.js');
require('../domain/types/entities.js');
var editorSingleton = require('./editor/editorSingleton.js');
require('../domain/entities/AmbiguousMonomer.js');
require('../domain/entities/monomer-chains/types.js');
require('./editor/tools/types.js');
require('../domain/entities/CoreAtom.js');
require('./editor/operations/ifThen.js');
require('./editor/operations/fragment.js');
require('./editor/operations/fragmentStereoAtom.js');
require('./render/restruct/showHydrogenLabels.js');
require('./render/renderers/constants.js');
require('./render/raphael-ext.js');
require('svgpath');
require('./render/render.constants.js');
require('./render/restruct/reatom.js');
require('./render/restruct/rergroup.js');
require('./editor/shared/constants.js');
require('paper');
require('lodash/fp');
require('./render/restruct/remultitailArrow.js');
require('./render/notifyRenderComplete.js');
require('d3');
require('./editor/editorEvents.js');
require('../domain/AttachmentPoint.js');
var ketcherProvider = require('./ketcherProvider.js');
require('../domain/entities/CoreBond.js');
require('./render/renderers/BondPathRenderer/constants.js');
require('./render/renderers/ChemRenderer.js');
require('./render/renderers/PeptideRenderer.js');
require('./render/renderers/PhosphateRenderer.js');
require('./render/renderers/SugarRenderer.js');
require('./render/renderers/RNABaseRenderer.js');
require('./render/renderers/UnsplitNucleotideRenderer.js');
require('./render/renderers/SGroupRenderer.js');
require('./render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.js');
require('./render/renderers/sequence/SequenceNodeRendererFactory.js');
require('./render/render.types.js');
require('./editor/operations/rgroupAttachmentPoint/index.js');
require('./editor/operations/sgroup/index.js');
var utils$1 = require('./editor/actions/utils.js');
require('./editor/actions/bond.js');
var editor_types = require('./editor/editor.types.js');
var Editor = require('./editor/Editor.js');
require('./editor/modes/FlexMode.js');
require('./editor/modes/SequenceMode.js');
require('./editor/modes/SnakeMode.js');
require('./editor/tools/index.js');
var indigo = require('./indigo.js');
var events = require('events');
var utils = require('./utils.js');
var ketcher_types = require('./ketcher.types.js');
var structService_types = require('../domain/services/struct/structService.types.js');
var getStructure = require('./getStructure.js');

const allowedApiSettings = [['general.dearomatize-on-load', 'dearomatize-on-load'], ['ignoreChiralFlag', 'ignoreChiralFlag'], ['disableQueryElements', 'disableQueryElements'], ['bondThickness', 'bondThickness']];
const MONOMER_LIBRARY_FORMAT_OPTIONS = {
  inputFormat: structService_types.ChemicalMimeType.MonomerLibrary,
  outputFormat: structService_types.ChemicalMimeType.MonomerLibrary,
  outputContentType: structService_types.ChemicalMimeType.MonomerLibrary
};
class Ketcher {
  _id;
  logging;
  structService;
  #formatterFactory;
  #editor = null;
  _indigo;
  #eventBus;
  #settingsService;
  #disabledFunctionality;
  changeEvent;
  libraryUpdateEvent;
  get editor() {
    if (!this.#editor) {
      throw new Error('Editor is not initialized yet. It should be assigned right after Ketcher creation.');
    }
    return this.#editor;
  }
  get eventBus() {
    return this.#eventBus;
  }
  get settingsService() {
    return this.#settingsService;
  }
  isFunctionalityDisabled(functionality) {
    return this.#disabledFunctionality.has(functionality);
  }
  constructor(structService, formatterFactory, settingsService, disabledFunctionality) {
    assert.assert(structService != null);
    assert.assert(formatterFactory != null);
    this._id = _.uniqueId();
    this.changeEvent = new index.Subscription();
    this.libraryUpdateEvent = new index.Subscription();
    this.structService = structService;
    this.#formatterFactory = formatterFactory;
    this.#settingsService = settingsService;
    this.#disabledFunctionality = new Set(disabledFunctionality ?? []);
    this._indigo = new indigo.Indigo(this.structService);
    this.#eventBus = new events.EventEmitter();
    this.logging = {
      enabled: false,
      level: KetcherLogger.LogLevel.ERROR,
      showTrace: false
    };
    if (this.#settingsService) {
      this.#settingsService.subscribe(newSettings => {
        this.#onSettingsChanged(newSettings);
      });
    }
  }
  #onSettingsChanged(settings) {
    KetcherLogger.KetcherLogger.info('Settings changed', settings);
  }
  get id() {
    return this._id;
  }
  get formatterFactory() {
    return this.#formatterFactory;
  }
  get indigo() {
    return this._indigo;
  }
  get settings() {
    const options = this.editor.options();
    const result = {};
    for (const [apiSetting, clientSetting] of allowedApiSettings) {
      const value = options[clientSetting];
      if (value !== undefined) {
        result[apiSetting] = value;
      }
    }
    if (!Object.keys(result).length) {
      throw new Error('Allowed options are not provided');
    }
    return result;
  }
  addEditor(editor) {
    this.#editor = editor;
  }
  setSettings(settings) {
    if (!settings) {
      throw new Error('Please provide settings');
    }
    const options = {};
    for (const [apiSetting, clientSetting] of allowedApiSettings) {
      const value = settings[apiSetting];
      if (value !== undefined) {
        options[clientSetting] = value;
      }
    }
    if (Object.hasOwn(settings, 'disableCustomQuery')) {
      SettingsManager.SettingsManager.disableCustomQuery = !!settings.disableCustomQuery;
    }
    if (Object.hasOwn(settings, 'persistMonomerLibraryUpdates')) {
      SettingsManager.SettingsManager.persistMonomerLibraryUpdates = !!settings.persistMonomerLibraryUpdates;
    }
    return this.editor.setOptions(JSON.stringify(options));
  }
  getSmiles(isExtended = false) {
    if (window.isPolymerEditorTurnedOn) {
      throw new Error('SMILES format is not available in macro mode');
    }
    const format = isExtended ? structFormatter_types.SupportedFormat.smilesExt : structFormatter_types.SupportedFormat.smiles;
    return getStructure.getStructure(this.id, this.#formatterFactory, this.editor.struct(), format);
  }
  getExtendedSmiles() {
    return this.getSmiles(true);
  }
  async getMolfile(molfileFormat) {
    if (this.containsReaction()) {
      throw new Error('The structure cannot be saved as *.MOL due to reaction arrows.');
    }
    const formatPassed = molfileFormat === 'v3000' ? structFormatter_types.SupportedFormat.molV3000 : structFormatter_types.SupportedFormat.mol;
    const format = molfileFormat ? formatPassed : structFormatter_types.SupportedFormat.molAuto;
    const molfile = await getStructure.getStructure(this.id, this.#formatterFactory, this.editor.struct(), format, editorSingleton.provideEditorInstance()?.drawingEntitiesManager);
    return molfile;
  }
  getIdt() {
    return getStructure.getStructure(this.id, this.#formatterFactory, this.editor.struct(), structFormatter_types.SupportedFormat.idt, editorSingleton.provideEditorInstance()?.drawingEntitiesManager);
  }
  getAxoLabs() {
    return getStructure.getStructure(this.id, this.#formatterFactory, this.editor.struct(), structFormatter_types.SupportedFormat.axoLabs, editorSingleton.provideEditorInstance()?.drawingEntitiesManager);
  }
  async getRxn(molfileFormat = 'v2000') {
    if (window.isPolymerEditorTurnedOn) {
      throw new Error('RXN format is not available in macro mode');
    }
    if (!this.containsReaction()) {
      throw new Error('The structure cannot be saved as *.RXN: there is no reaction arrows.');
    }
    const format = molfileFormat === 'v3000' ? structFormatter_types.SupportedFormat.rxnV3000 : structFormatter_types.SupportedFormat.rxn;
    const rxnfile = await getStructure.getStructure(this.id, this.#formatterFactory, this.editor.struct(), format);
    return rxnfile;
  }
  getKet() {
    return getStructure.getStructure(this.id, this.#formatterFactory, (editorSingleton.provideEditorInstance()?._type ?? editor_types.EditorType.Micromolecules) === editor_types.EditorType.Micromolecules ? this.editor.struct() : editorSingleton.provideEditorInstance()?.drawingEntitiesManager.micromoleculesHiddenEntities?.clone(), structFormatter_types.SupportedFormat.ket, (editorSingleton.provideEditorInstance()?._type ?? editor_types.EditorType.Micromolecules) === editor_types.EditorType.Micromolecules ? undefined : editorSingleton.provideEditorInstance()?.drawingEntitiesManager, this.editor.selection());
  }
  getFasta() {
    return getStructure.getStructure(this.id, this.#formatterFactory, this.editor.struct(), structFormatter_types.SupportedFormat.fasta, editorSingleton.provideEditorInstance()?.drawingEntitiesManager);
  }
  async getSequence(format = '1-letter') {
    if (format === '1-letter' || format === '3-letter') {
      const editor = editorSingleton.provideEditorInstance();
      const indigo = this.indigo;
      const ketSerializer$1 = new ketSerializer.KetSerializer();
      const serializedKet = ketSerializer$1.serialize(editor.drawingEntitiesManager.micromoleculesHiddenEntities.clone(), editor.drawingEntitiesManager);
      const formatToUse = format === '1-letter' ? structService_types.ChemicalMimeType.SEQUENCE : structService_types.ChemicalMimeType.PeptideSequenceThreeLetter;
      try {
        const result = await indigo.convert(serializedKet, {
          outputFormat: formatToUse
        });
        return result.struct;
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        throw new Error(`Failed to convert structure to ${format} format: ${errorMessage}`, {
          cause: error
        });
      }
    }
    return getStructure.getStructure(this.id, this.#formatterFactory, this.editor.struct(), format === '3-letter' ? structFormatter_types.SupportedFormat.sequence3Letter : structFormatter_types.SupportedFormat.sequence, editorSingleton.provideEditorInstance()?.drawingEntitiesManager);
  }
  getSmarts() {
    if (window.isPolymerEditorTurnedOn) {
      throw new Error('SMARTS format is not available in macro mode');
    }
    return getStructure.getStructure(this.id, this.#formatterFactory, this.editor.struct(), structFormatter_types.SupportedFormat.smarts);
  }
  getCml() {
    if (window.isPolymerEditorTurnedOn) {
      throw new Error('CML format is not available in macro mode');
    }
    return getStructure.getStructure(this.id, this.#formatterFactory, this.editor.struct(), structFormatter_types.SupportedFormat.cml);
  }
  getSdf(molfileFormat = 'v2000') {
    if (window.isPolymerEditorTurnedOn) {
      throw new Error('SDF format is not available in macro mode');
    }
    const format = molfileFormat === 'v2000' ? structFormatter_types.SupportedFormat.sdf : structFormatter_types.SupportedFormat.sdfV3000;
    return getStructure.getStructure(this.id, this.#formatterFactory, this.editor.struct(), format);
  }
  getRdf(molfileFormat = 'v2000') {
    if (window.isPolymerEditorTurnedOn) {
      throw new Error('RDF format is not available in macro mode');
    }
    const format = molfileFormat === 'v2000' ? structFormatter_types.SupportedFormat.rdf : structFormatter_types.SupportedFormat.rdfV3000;
    return getStructure.getStructure(this.id, this.#formatterFactory, this.editor.struct(), format);
  }
  getCDXml() {
    if (window.isPolymerEditorTurnedOn) {
      throw new Error('CDXML format is not available in macro mode');
    }
    return getStructure.getStructure(this.id, this.#formatterFactory, this.editor.struct(), structFormatter_types.SupportedFormat.cdxml);
  }
  getCDX() {
    if (window.isPolymerEditorTurnedOn) {
      throw new Error('CDX format is not available in macro mode');
    }
    return getStructure.getStructure(this.id, this.#formatterFactory, this.editor.struct(), structFormatter_types.SupportedFormat.cdx);
  }
  getInchi(withAuxInfo = false) {
    return getStructure.getStructure(this.id, this.#formatterFactory, this.editor.struct(), withAuxInfo ? structFormatter_types.SupportedFormat.inChIAuxInfo : structFormatter_types.SupportedFormat.inChI);
  }
  async getInChIKey() {
    const struct = await getStructure.getStructure(this.id, this.#formatterFactory, this.editor.struct(), structFormatter_types.SupportedFormat.ket);
    return this.structService.getInChIKey(struct);
  }
  containsReaction() {
    const editor = editorSingleton.provideEditorInstance();
    return this.editor.struct().hasRxnArrow() || editor?.drawingEntitiesManager?.micromoleculesHiddenEntities.hasRxnArrow();
  }
  isQueryStructureSelected() {
    const structure = this.editor.struct();
    const selection = this.editor.selection();
    if (!selection) {
      return false;
    }
    let hasQueryAtoms = false;
    if (selection.atoms) {
      hasQueryAtoms = selection.atoms.some(atomId => {
        const atom = structure.atoms.get(atomId);
        assert.assert(atom);
        const sGroupIds = Array.from(atom.sgs.values());
        const isQueryComponentSGroup = sGroupIds.some(sGroupId => {
          const sGroup = structure.sgroups.get(sGroupId);
          assert.assert(sGroup);
          return sgroup.SGroup.isQuerySGroup(sGroup);
        });
        return atom.isQuery() || isQueryComponentSGroup;
      });
    }
    let hasQueryBonds = false;
    if (selection.bonds) {
      hasQueryBonds = selection.bonds.some(bondId => {
        const bond = structure.bonds.get(bondId);
        assert.assert(bond);
        return bond.isQuery();
      });
    }
    return hasQueryAtoms || hasQueryBonds;
  }
  async setMolecule(structStr, options) {
    const macromoleculesEditor = editorSingleton.provideEditorInstance();
    if (macromoleculesEditor?.isSequenceEditInRNABuilderMode) return;
    await runAsyncAction.runAsyncAction(async () => {
      assert.assert(typeof structStr === 'string');
      if (window.isPolymerEditorTurnedOn) {
        utils.deleteAllEntitiesOnCanvas();
        await utils.parseAndAddMacromoleculesOnCanvas(structStr, this.structService);
        if (options?.needZoom !== false) {
          macromoleculesEditor?.zoomToStructuresIfNeeded();
          macromoleculesEditor.mode.initialize();
        }
      } else {
        const struct = await utils.prepareStructToRender(structStr, this.structService, this);
        const preserveCanvasPosition = options?.preserveCanvasPosition === true;
        if (!preserveCanvasPosition) {
          struct.rescale();
        }
        const {
          x,
          y
        } = options?.position ?? {};
        this.editor.struct(struct, false, x, _.isNumber(y) ? -y : y);
        this.editor.selection(utils$1.getSelectionFromStruct(this.editor.struct()));
        this.editor.struct().disableInitiallySelected();
        if (!preserveCanvasPosition) {
          this.editor.zoomAccordingContent(struct);
        }
        if (x == null && y == null && !preserveCanvasPosition) {
          this.editor.centerStruct();
        }
      }
    }, this.eventBus);
  }
  async setHelm(helmStr) {
    await runAsyncAction.runAsyncAction(async () => {
      assert.assert(typeof helmStr === 'string');
      const struct = await utils.prepareStructToRender(helmStr, this.structService, this);
      struct.rescale();
      this.editor.struct(struct);
      this.editor.zoomAccordingContent(struct);
      this.editor.centerStruct();
    }, this.eventBus);
  }
  async addFragment(structStr, options) {
    const macromoleculesEditor = editorSingleton.provideEditorInstance();
    if (macromoleculesEditor?.isSequenceEditInRNABuilderMode) return;
    await runAsyncAction.runAsyncAction(async () => {
      assert.assert(typeof structStr === 'string');
      if (window.isPolymerEditorTurnedOn) {
        const isCanvasEmptyBeforeOpenStructure = !macromoleculesEditor.drawingEntitiesManager.hasDrawingEntities;
        await utils.parseAndAddMacromoleculesOnCanvas(structStr, this.structService);
        if (isCanvasEmptyBeforeOpenStructure) {
          macromoleculesEditor?.zoomToStructuresIfNeeded();
        }
      } else {
        const struct = await utils.prepareStructToRender(structStr, this.structService, this);
        struct.rescale();
        const {
          x,
          y
        } = options?.position ?? {};
        this.editor.structToAddFragment(struct, x, _.isNumber(y) ? -y : y);
        this.editor.selection(utils$1.getSelectionFromStruct(this.editor.struct()));
        this.editor.struct().disableInitiallySelected();
      }
    }, this.eventBus);
  }
  async circularLayoutMonomers() {
    const editor = editorSingleton.provideEditorInstance();
    await runAsyncAction.runAsyncAction(async () => {
      if (window.isPolymerEditorTurnedOn) {
        const ketSerializer$1 = new ketSerializer.KetSerializer();
        const serializedKet = ketSerializer$1.serialize(new struct.Struct(), editor.drawingEntitiesManager, undefined, false, true);
        const result = await this.structService.layout({
          struct: serializedKet,
          output_format: structService_types.ChemicalMimeType.KET
        }, {
          'smart-layout': false
        });
        utils.deleteAllEntitiesOnCanvas();
        await utils.parseAndAddMacromoleculesOnCanvas(result.struct, this.structService, true);
      }
    }, this.eventBus);
  }
  async layout() {
    if (window.isPolymerEditorTurnedOn) {
      throw new Error('Layout is not available in macro mode');
    }
    await runAsyncAction.runAsyncAction(async () => {
      const struct = await this._indigo.layout(this.editor.struct(), this.editor.serverSettings);
      const ketSerializer$1 = new ketSerializer.KetSerializer();
      await this.setMolecule(ketSerializer$1.serialize(struct));
    }, this.eventBus);
  }
  async aromatize() {
    if (window.isPolymerEditorTurnedOn) {
      throw new Error('Aromatize is not available in macro mode');
    }
    await runAsyncAction.runAsyncAction(async () => {
      const struct = await this._indigo.aromatize(this.editor.struct());
      const ketSerializer$1 = new ketSerializer.KetSerializer();
      await this.setMolecule(ketSerializer$1.serialize(struct), {
        preserveCanvasPosition: true
      });
    }, this.eventBus);
  }
  async dearomatize() {
    if (window.isPolymerEditorTurnedOn) {
      throw new Error('Dearomatize is not available in macro mode');
    }
    await runAsyncAction.runAsyncAction(async () => {
      const struct = await this._indigo.dearomatize(this.editor.struct());
      const ketSerializer$1 = new ketSerializer.KetSerializer();
      await this.setMolecule(ketSerializer$1.serialize(struct), {
        preserveCanvasPosition: true
      });
    }, this.eventBus);
  }
  async calculate(options) {
    if (window.isPolymerEditorTurnedOn) {
      throw new Error('Calculate is not available in macro mode');
    }
    return await this._indigo.calculate(this.editor.struct(), options);
  }
  setZoom(value) {
    const editor = editorSingleton.provideEditorInstance();
    if (editor && value) editor.zoomTool.zoomTo(value);
  }
  setMode(mode) {
    const editor = editorSingleton.provideEditorInstance();
    if (editor && mode) {
      editor.events.selectMode.dispatch(ketcher_types.ModeTypes[mode]);
      editor.events.layoutModeChange.dispatch(ketcher_types.ModeTypes[mode]);
    }
  }
  exportImage(format, params) {
    const editor = editorSingleton.provideEditorInstance();
    const fileName = 'ketcher';
    let blobPart;
    if (format === 'svg' && editor?.canvas) {
      blobPart = getSvgFromDrawnStructures.getSvgFromDrawnStructures(editor.canvas, 'file', params?.margin);
    }
    if (!blobPart) {
      throw new Error('Cannot export image');
    }
    const blob = new Blob([blobPart], {
      type: ketcher_types.BlobTypes[format]
    });
    fileSaver.saveAs(blob, `${fileName}.${format}`);
  }
  recognize(image, version) {
    if (window.isPolymerEditorTurnedOn) {
      throw new Error('Recognize is not available in macro mode');
    }
    return this._indigo.recognize(image, {
      version
    });
  }
  async generateImage(data, options = {
    outputFormat: 'png'
  }) {
    let meta;
    switch (options.outputFormat) {
      case 'svg':
        meta = 'image/svg+xml';
        break;
      case 'png':
      default:
        meta = 'image/png';
        options.outputFormat = 'png';
    }
    const serverSettings = this.editor.serverSettings;
    const base64 = await this.structService.generateImageAsBase64(data, {
      ...serverSettings,
      ...options
    });
    const byteCharacters = atob(base64);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], {
      type: meta
    });
    return blob;
  }
  reinitializeIndigo(structService) {
    this.structService = structService;
    this._indigo = new indigo.Indigo(structService);
  }
  sendCustomAction(name) {
    this.eventBus.emit('CUSTOM_BUTTON_PRESSED', name);
  }
  async ensureMonomersLibraryDataInKetFormat(rawMonomersData, params) {
    const serverSettings = this.editor.serverSettings;
    const rawMonomersDataString = ensureString.ensureString(rawMonomersData);
    const format = params?.format ?? identifyStructFormat.identifyStructFormat(rawMonomersDataString);
    let dataInKetFormat;
    if (format === structFormatter_types.SupportedFormat.ket) {
      dataInKetFormat = rawMonomersDataString;
    } else {
      try {
        const convertResult = await this.structService.convert({
          struct: rawMonomersDataString,
          input_format: MONOMER_LIBRARY_FORMAT_OPTIONS.inputFormat,
          output_format: MONOMER_LIBRARY_FORMAT_OPTIONS.outputFormat
        }, {
          ...serverSettings,
          outputContentType: MONOMER_LIBRARY_FORMAT_OPTIONS.outputContentType
        });
        dataInKetFormat = convertResult.struct;
      } catch (error) {
        const originalMessage = error instanceof Error ? error.message : String(error);
        throw new Editor.MonomerLibraryConvertError(`Monomer item could not be loaded because of an error: ${originalMessage}`, error instanceof Error ? error : undefined);
      }
    }
    return dataInKetFormat;
  }
  async ensureMonomersLibraryDataInSdfFormat(rawMonomersData, params) {
    const rawMonomersDataString = ensureString.ensureString(rawMonomersData);
    const format = params?.format ?? identifyStructFormat.identifyStructFormat(rawMonomersDataString);
    if (format === structFormatter_types.SupportedFormat.sdf || format === structFormatter_types.SupportedFormat.sdfV3000) {
      return rawMonomersDataString;
    }
    const convertResult = await this.indigo.convert(rawMonomersDataString, {
      ...MONOMER_LIBRARY_FORMAT_OPTIONS,
      monomerLibrarySavingMode: 'sdf',
      molfileSavingSkipDate: 'true'
    });
    return convertResult.struct;
  }
  async updateMonomersLibrary(rawMonomersData, params) {
    const editor = editorSingleton.provideEditorInstance();
    ketcherProvider.ketcherProvider.getKetcher(this.id);
    if (!editor) {
      throw new Error('Updating monomer library in small molecules mode is not allowed, please switch to macromolecules mode');
    }
    const dataInKetFormat = await this.ensureMonomersLibraryDataInKetFormat(rawMonomersData, params);
    const dataInSdfFormat = await this.ensureMonomersLibraryDataInSdfFormat(rawMonomersData, params);
    editor.updateMonomersLibrary(dataInKetFormat);
    if (SettingsManager.SettingsManager.persistMonomerLibraryUpdates && params?.shouldPersist) {
      const updateString = ensureString.ensureString(dataInKetFormat);
      SettingsManager.SettingsManager.addMonomerLibraryUpdate(updateString);
    }
    if (params?.needDispatchLibraryUpdateEvent) {
      this.libraryUpdateEvent.dispatch(dataInSdfFormat);
    }
  }
  async replaceMonomersLibrary(rawMonomersData, params) {
    const editor = editorSingleton.provideEditorInstance();
    ketcherProvider.ketcherProvider.getKetcher(this.id);
    if (!editor) {
      throw new Error('Updating monomer library in small molecules mode is not allowed, please switch to macromolecules mode');
    }
    const dataInKetFormat = await this.ensureMonomersLibraryDataInKetFormat(rawMonomersData, params);
    const dataInSdfFormat = await this.ensureMonomersLibraryDataInSdfFormat(rawMonomersData, params);
    editor.clearMonomersLibrary();
    editor.updateMonomersLibrary(dataInKetFormat);
    if (params?.needDispatchLibraryUpdateEvent) {
      this.libraryUpdateEvent.dispatch(dataInSdfFormat);
    }
    editor.events.updateMonomersLibrary.dispatch();
  }
  switchToMacromoleculesMode() {
    const editor = editorSingleton.provideEditorInstance();
    if (!editor) {
      KetcherLogger.KetcherLogger.error('Editor instance is not available');
      return;
    }
    editor.events.switchToMacromoleculesMode.dispatch();
  }
  switchToMoleculesMode() {
    const editor = editorSingleton.provideEditorInstance();
    if (!editor) {
      KetcherLogger.KetcherLogger.error('Editor instance is not available');
      return;
    }
    editor.events.switchToMoleculesMode.dispatch();
  }
}

exports.Ketcher = Ketcher;
//# sourceMappingURL=ketcher.js.map
