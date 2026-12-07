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
import { Subscription as Subscription_1 } from '../node_modules/subscription/index.modern.js';
import { saveAs } from 'file-saver';
import './formatters/formatProperties.modern.js';
import { SupportedFormat } from './formatters/structFormatter.types.modern.js';
import { KetSerializer } from '../domain/serializers/ket/ketSerializer.modern.js';
import '../domain/entities/fragment.modern.js';
import { SGroup } from '../domain/entities/sgroup.modern.js';
import { runAsyncAction } from '../utilities/runAsyncAction.modern.js';
import { LogLevel, KetcherLogger } from '../utilities/KetcherLogger.modern.js';
import { SettingsManager } from '../utilities/SettingsManager.modern.js';
import '../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../utilities/clipboardUtils.modern.js';
import { getSvgFromDrawnStructures } from '../utilities/getSvgFromDrawnStructures.modern.js';
import { ensureString } from '../utilities/ensureString.modern.js';
import { assert } from '../utilities/assert.modern.js';
import '../domain/constants/elements.modern.js';
import '../domain/constants/element.types.modern.js';
import '../domain/constants/generics.modern.js';
import '../domain/constants/chains.modern.js';
import '../domain/constants/monomers.modern.js';
import '../domain/serializers/mol/common.modern.js';
import '../domain/serializers/mol/utils.modern.js';
import '../domain/entities/vec2.modern.js';
import { identifyStructFormat } from './formatters/identifyStructFormat.modern.js';
import './formatters/types/ket.modern.js';
import { uniqueId, isNumber } from 'lodash';
import './editor/operations/atom/index.modern.js';
import './editor/operations/bond/index.modern.js';
import './render/restruct/generalEnumTypes.modern.js';
import './editor/operations/OperationType.modern.js';
import './editor/operations/descriptors.modern.js';
import '../domain/entities/atom.modern.js';
import '../domain/entities/bond.modern.js';
import '../domain/helpers/attachmentPointCalculations.modern.js';
import '../domain/entities/rxnArrow.modern.js';
import '../domain/entities/simpleObject.modern.js';
import { Struct } from '../domain/entities/struct.modern.js';
import '../domain/entities/text.modern.js';
import '../domain/entities/Axis.modern.js';
import '../domain/helpers/monomers.modern.js';
import '../domain/entities/multitailArrow.modern.js';
import './editor/tools/Zoom.modern.js';
import '../domain/types/monomers.modern.js';
import '../domain/types/entities.modern.js';
import { provideEditorInstance } from './editor/editorSingleton.modern.js';
import '../domain/entities/AmbiguousMonomer.modern.js';
import '../domain/entities/monomer-chains/types.modern.js';
import './editor/tools/types.modern.js';
import '../domain/entities/CoreAtom.modern.js';
import './editor/operations/ifThen.modern.js';
import './editor/operations/fragment.modern.js';
import './editor/operations/fragmentStereoAtom.modern.js';
import './render/restruct/showHydrogenLabels.modern.js';
import './render/renderers/constants.modern.js';
import './render/raphael-ext.modern.js';
import 'svgpath';
import './render/render.constants.modern.js';
import './render/restruct/reatom.modern.js';
import './render/restruct/rergroup.modern.js';
import './editor/shared/constants.modern.js';
import 'paper';
import 'lodash/fp';
import './render/restruct/remultitailArrow.modern.js';
import './render/notifyRenderComplete.modern.js';
import 'd3';
import './editor/editorEvents.modern.js';
import '../domain/AttachmentPoint.modern.js';
import { ketcherProvider } from './ketcherProvider.modern.js';
import '../domain/entities/CoreBond.modern.js';
import './render/renderers/BondPathRenderer/constants.modern.js';
import './render/renderers/ChemRenderer.modern.js';
import './render/renderers/PeptideRenderer.modern.js';
import './render/renderers/PhosphateRenderer.modern.js';
import './render/renderers/SugarRenderer.modern.js';
import './render/renderers/RNABaseRenderer.modern.js';
import './render/renderers/UnsplitNucleotideRenderer.modern.js';
import './render/renderers/SGroupRenderer.modern.js';
import './render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.modern.js';
import './render/renderers/sequence/SequenceNodeRendererFactory.modern.js';
import './render/render.types.modern.js';
import './editor/operations/rgroupAttachmentPoint/index.modern.js';
import './editor/operations/sgroup/index.modern.js';
import { getSelectionFromStruct } from './editor/actions/utils.modern.js';
import './editor/actions/bond.modern.js';
import { EditorType } from './editor/editor.types.modern.js';
import { MonomerLibraryConvertError } from './editor/Editor.modern.js';
import './editor/modes/FlexMode.modern.js';
import './editor/modes/SequenceMode.modern.js';
import './editor/modes/SnakeMode.modern.js';
import './editor/tools/index.modern.js';
import { Indigo } from './indigo.modern.js';
import { EventEmitter } from 'events';
import { deleteAllEntitiesOnCanvas, parseAndAddMacromoleculesOnCanvas, prepareStructToRender } from './utils.modern.js';
import { ModeTypes, BlobTypes } from './ketcher.types.modern.js';
import { ChemicalMimeType } from '../domain/services/struct/structService.types.modern.js';
import { getStructure } from './getStructure.modern.js';

const allowedApiSettings = [['general.dearomatize-on-load', 'dearomatize-on-load'], ['ignoreChiralFlag', 'ignoreChiralFlag'], ['disableQueryElements', 'disableQueryElements'], ['bondThickness', 'bondThickness']];
const MONOMER_LIBRARY_FORMAT_OPTIONS = {
  inputFormat: ChemicalMimeType.MonomerLibrary,
  outputFormat: ChemicalMimeType.MonomerLibrary,
  outputContentType: ChemicalMimeType.MonomerLibrary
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
    assert(structService != null);
    assert(formatterFactory != null);
    this._id = uniqueId();
    this.changeEvent = new Subscription_1();
    this.libraryUpdateEvent = new Subscription_1();
    this.structService = structService;
    this.#formatterFactory = formatterFactory;
    this.#settingsService = settingsService;
    this.#disabledFunctionality = new Set(disabledFunctionality ?? []);
    this._indigo = new Indigo(this.structService);
    this.#eventBus = new EventEmitter();
    this.logging = {
      enabled: false,
      level: LogLevel.ERROR,
      showTrace: false
    };
    if (this.#settingsService) {
      this.#settingsService.subscribe(newSettings => {
        this.#onSettingsChanged(newSettings);
      });
    }
  }
  #onSettingsChanged(settings) {
    KetcherLogger.info('Settings changed', settings);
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
      SettingsManager.disableCustomQuery = !!settings.disableCustomQuery;
    }
    if (Object.hasOwn(settings, 'persistMonomerLibraryUpdates')) {
      SettingsManager.persistMonomerLibraryUpdates = !!settings.persistMonomerLibraryUpdates;
    }
    return this.editor.setOptions(JSON.stringify(options));
  }
  getSmiles(isExtended = false) {
    if (window.isPolymerEditorTurnedOn) {
      throw new Error('SMILES format is not available in macro mode');
    }
    const format = isExtended ? SupportedFormat.smilesExt : SupportedFormat.smiles;
    return getStructure(this.id, this.#formatterFactory, this.editor.struct(), format);
  }
  getExtendedSmiles() {
    return this.getSmiles(true);
  }
  async getMolfile(molfileFormat) {
    if (this.containsReaction()) {
      throw new Error('The structure cannot be saved as *.MOL due to reaction arrows.');
    }
    const formatPassed = molfileFormat === 'v3000' ? SupportedFormat.molV3000 : SupportedFormat.mol;
    const format = molfileFormat ? formatPassed : SupportedFormat.molAuto;
    const molfile = await getStructure(this.id, this.#formatterFactory, this.editor.struct(), format, provideEditorInstance()?.drawingEntitiesManager);
    return molfile;
  }
  getIdt() {
    return getStructure(this.id, this.#formatterFactory, this.editor.struct(), SupportedFormat.idt, provideEditorInstance()?.drawingEntitiesManager);
  }
  getAxoLabs() {
    return getStructure(this.id, this.#formatterFactory, this.editor.struct(), SupportedFormat.axoLabs, provideEditorInstance()?.drawingEntitiesManager);
  }
  async getRxn(molfileFormat = 'v2000') {
    if (window.isPolymerEditorTurnedOn) {
      throw new Error('RXN format is not available in macro mode');
    }
    if (!this.containsReaction()) {
      throw new Error('The structure cannot be saved as *.RXN: there is no reaction arrows.');
    }
    const format = molfileFormat === 'v3000' ? SupportedFormat.rxnV3000 : SupportedFormat.rxn;
    const rxnfile = await getStructure(this.id, this.#formatterFactory, this.editor.struct(), format);
    return rxnfile;
  }
  getKet() {
    return getStructure(this.id, this.#formatterFactory, (provideEditorInstance()?._type ?? EditorType.Micromolecules) === EditorType.Micromolecules ? this.editor.struct() : provideEditorInstance()?.drawingEntitiesManager.micromoleculesHiddenEntities?.clone(), SupportedFormat.ket, (provideEditorInstance()?._type ?? EditorType.Micromolecules) === EditorType.Micromolecules ? undefined : provideEditorInstance()?.drawingEntitiesManager, this.editor.selection());
  }
  getFasta() {
    return getStructure(this.id, this.#formatterFactory, this.editor.struct(), SupportedFormat.fasta, provideEditorInstance()?.drawingEntitiesManager);
  }
  async getSequence(format = '1-letter') {
    if (format === '1-letter' || format === '3-letter') {
      const editor = provideEditorInstance();
      const indigo = this.indigo;
      const ketSerializer = new KetSerializer();
      const serializedKet = ketSerializer.serialize(editor.drawingEntitiesManager.micromoleculesHiddenEntities.clone(), editor.drawingEntitiesManager);
      const formatToUse = format === '1-letter' ? ChemicalMimeType.SEQUENCE : ChemicalMimeType.PeptideSequenceThreeLetter;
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
    return getStructure(this.id, this.#formatterFactory, this.editor.struct(), format === '3-letter' ? SupportedFormat.sequence3Letter : SupportedFormat.sequence, provideEditorInstance()?.drawingEntitiesManager);
  }
  getSmarts() {
    if (window.isPolymerEditorTurnedOn) {
      throw new Error('SMARTS format is not available in macro mode');
    }
    return getStructure(this.id, this.#formatterFactory, this.editor.struct(), SupportedFormat.smarts);
  }
  getCml() {
    if (window.isPolymerEditorTurnedOn) {
      throw new Error('CML format is not available in macro mode');
    }
    return getStructure(this.id, this.#formatterFactory, this.editor.struct(), SupportedFormat.cml);
  }
  getSdf(molfileFormat = 'v2000') {
    if (window.isPolymerEditorTurnedOn) {
      throw new Error('SDF format is not available in macro mode');
    }
    const format = molfileFormat === 'v2000' ? SupportedFormat.sdf : SupportedFormat.sdfV3000;
    return getStructure(this.id, this.#formatterFactory, this.editor.struct(), format);
  }
  getRdf(molfileFormat = 'v2000') {
    if (window.isPolymerEditorTurnedOn) {
      throw new Error('RDF format is not available in macro mode');
    }
    const format = molfileFormat === 'v2000' ? SupportedFormat.rdf : SupportedFormat.rdfV3000;
    return getStructure(this.id, this.#formatterFactory, this.editor.struct(), format);
  }
  getCDXml() {
    if (window.isPolymerEditorTurnedOn) {
      throw new Error('CDXML format is not available in macro mode');
    }
    return getStructure(this.id, this.#formatterFactory, this.editor.struct(), SupportedFormat.cdxml);
  }
  getCDX() {
    if (window.isPolymerEditorTurnedOn) {
      throw new Error('CDX format is not available in macro mode');
    }
    return getStructure(this.id, this.#formatterFactory, this.editor.struct(), SupportedFormat.cdx);
  }
  getInchi(withAuxInfo = false) {
    return getStructure(this.id, this.#formatterFactory, this.editor.struct(), withAuxInfo ? SupportedFormat.inChIAuxInfo : SupportedFormat.inChI);
  }
  async getInChIKey() {
    const struct = await getStructure(this.id, this.#formatterFactory, this.editor.struct(), SupportedFormat.ket);
    return this.structService.getInChIKey(struct);
  }
  containsReaction() {
    const editor = provideEditorInstance();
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
        assert(atom);
        const sGroupIds = Array.from(atom.sgs.values());
        const isQueryComponentSGroup = sGroupIds.some(sGroupId => {
          const sGroup = structure.sgroups.get(sGroupId);
          assert(sGroup);
          return SGroup.isQuerySGroup(sGroup);
        });
        return atom.isQuery() || isQueryComponentSGroup;
      });
    }
    let hasQueryBonds = false;
    if (selection.bonds) {
      hasQueryBonds = selection.bonds.some(bondId => {
        const bond = structure.bonds.get(bondId);
        assert(bond);
        return bond.isQuery();
      });
    }
    return hasQueryAtoms || hasQueryBonds;
  }
  async setMolecule(structStr, options) {
    const macromoleculesEditor = provideEditorInstance();
    if (macromoleculesEditor?.isSequenceEditInRNABuilderMode) return;
    await runAsyncAction(async () => {
      assert(typeof structStr === 'string');
      if (window.isPolymerEditorTurnedOn) {
        deleteAllEntitiesOnCanvas();
        await parseAndAddMacromoleculesOnCanvas(structStr, this.structService);
        if (options?.needZoom !== false) {
          macromoleculesEditor?.zoomToStructuresIfNeeded();
          macromoleculesEditor.mode.initialize();
        }
      } else {
        const struct = await prepareStructToRender(structStr, this.structService, this);
        const preserveCanvasPosition = options?.preserveCanvasPosition === true;
        if (!preserveCanvasPosition) {
          struct.rescale();
        }
        const {
          x,
          y
        } = options?.position ?? {};
        this.editor.struct(struct, false, x, isNumber(y) ? -y : y);
        this.editor.selection(getSelectionFromStruct(this.editor.struct()));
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
    await runAsyncAction(async () => {
      assert(typeof helmStr === 'string');
      const struct = await prepareStructToRender(helmStr, this.structService, this);
      struct.rescale();
      this.editor.struct(struct);
      this.editor.zoomAccordingContent(struct);
      this.editor.centerStruct();
    }, this.eventBus);
  }
  async addFragment(structStr, options) {
    const macromoleculesEditor = provideEditorInstance();
    if (macromoleculesEditor?.isSequenceEditInRNABuilderMode) return;
    await runAsyncAction(async () => {
      assert(typeof structStr === 'string');
      if (window.isPolymerEditorTurnedOn) {
        const isCanvasEmptyBeforeOpenStructure = !macromoleculesEditor.drawingEntitiesManager.hasDrawingEntities;
        await parseAndAddMacromoleculesOnCanvas(structStr, this.structService);
        if (isCanvasEmptyBeforeOpenStructure) {
          macromoleculesEditor?.zoomToStructuresIfNeeded();
        }
      } else {
        const struct = await prepareStructToRender(structStr, this.structService, this);
        struct.rescale();
        const {
          x,
          y
        } = options?.position ?? {};
        this.editor.structToAddFragment(struct, x, isNumber(y) ? -y : y);
        this.editor.selection(getSelectionFromStruct(this.editor.struct()));
        this.editor.struct().disableInitiallySelected();
      }
    }, this.eventBus);
  }
  async circularLayoutMonomers() {
    const editor = provideEditorInstance();
    await runAsyncAction(async () => {
      if (window.isPolymerEditorTurnedOn) {
        const ketSerializer = new KetSerializer();
        const serializedKet = ketSerializer.serialize(new Struct(), editor.drawingEntitiesManager, undefined, false, true);
        const result = await this.structService.layout({
          struct: serializedKet,
          output_format: ChemicalMimeType.KET
        }, {
          'smart-layout': false
        });
        deleteAllEntitiesOnCanvas();
        await parseAndAddMacromoleculesOnCanvas(result.struct, this.structService, true);
      }
    }, this.eventBus);
  }
  async layout() {
    if (window.isPolymerEditorTurnedOn) {
      throw new Error('Layout is not available in macro mode');
    }
    await runAsyncAction(async () => {
      const struct = await this._indigo.layout(this.editor.struct(), this.editor.serverSettings);
      const ketSerializer = new KetSerializer();
      await this.setMolecule(ketSerializer.serialize(struct));
    }, this.eventBus);
  }
  async aromatize() {
    if (window.isPolymerEditorTurnedOn) {
      throw new Error('Aromatize is not available in macro mode');
    }
    await runAsyncAction(async () => {
      const struct = await this._indigo.aromatize(this.editor.struct());
      const ketSerializer = new KetSerializer();
      await this.setMolecule(ketSerializer.serialize(struct), {
        preserveCanvasPosition: true
      });
    }, this.eventBus);
  }
  async dearomatize() {
    if (window.isPolymerEditorTurnedOn) {
      throw new Error('Dearomatize is not available in macro mode');
    }
    await runAsyncAction(async () => {
      const struct = await this._indigo.dearomatize(this.editor.struct());
      const ketSerializer = new KetSerializer();
      await this.setMolecule(ketSerializer.serialize(struct), {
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
    const editor = provideEditorInstance();
    if (editor && value) editor.zoomTool.zoomTo(value);
  }
  setMode(mode) {
    const editor = provideEditorInstance();
    if (editor && mode) {
      editor.events.selectMode.dispatch(ModeTypes[mode]);
      editor.events.layoutModeChange.dispatch(ModeTypes[mode]);
    }
  }
  exportImage(format, params) {
    const editor = provideEditorInstance();
    const fileName = 'ketcher';
    let blobPart;
    if (format === 'svg' && editor?.canvas) {
      blobPart = getSvgFromDrawnStructures(editor.canvas, 'file', params?.margin);
    }
    if (!blobPart) {
      throw new Error('Cannot export image');
    }
    const blob = new Blob([blobPart], {
      type: BlobTypes[format]
    });
    saveAs(blob, `${fileName}.${format}`);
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
    this._indigo = new Indigo(structService);
  }
  sendCustomAction(name) {
    this.eventBus.emit('CUSTOM_BUTTON_PRESSED', name);
  }
  async ensureMonomersLibraryDataInKetFormat(rawMonomersData, params) {
    const serverSettings = this.editor.serverSettings;
    const rawMonomersDataString = ensureString(rawMonomersData);
    const format = params?.format ?? identifyStructFormat(rawMonomersDataString);
    let dataInKetFormat;
    if (format === SupportedFormat.ket) {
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
        throw new MonomerLibraryConvertError(`Monomer item could not be loaded because of an error: ${originalMessage}`, error instanceof Error ? error : undefined);
      }
    }
    return dataInKetFormat;
  }
  async ensureMonomersLibraryDataInSdfFormat(rawMonomersData, params) {
    const rawMonomersDataString = ensureString(rawMonomersData);
    const format = params?.format ?? identifyStructFormat(rawMonomersDataString);
    if (format === SupportedFormat.sdf || format === SupportedFormat.sdfV3000) {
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
    const editor = provideEditorInstance();
    ketcherProvider.getKetcher(this.id);
    if (!editor) {
      throw new Error('Updating monomer library in small molecules mode is not allowed, please switch to macromolecules mode');
    }
    const dataInKetFormat = await this.ensureMonomersLibraryDataInKetFormat(rawMonomersData, params);
    const dataInSdfFormat = await this.ensureMonomersLibraryDataInSdfFormat(rawMonomersData, params);
    editor.updateMonomersLibrary(dataInKetFormat);
    if (SettingsManager.persistMonomerLibraryUpdates && params?.shouldPersist) {
      const updateString = ensureString(dataInKetFormat);
      SettingsManager.addMonomerLibraryUpdate(updateString);
    }
    if (params?.needDispatchLibraryUpdateEvent) {
      this.libraryUpdateEvent.dispatch(dataInSdfFormat);
    }
  }
  async replaceMonomersLibrary(rawMonomersData, params) {
    const editor = provideEditorInstance();
    ketcherProvider.getKetcher(this.id);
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
    const editor = provideEditorInstance();
    if (!editor) {
      KetcherLogger.error('Editor instance is not available');
      return;
    }
    editor.events.switchToMacromoleculesMode.dispatch();
  }
  switchToMoleculesMode() {
    const editor = provideEditorInstance();
    if (!editor) {
      KetcherLogger.error('Editor instance is not available');
      return;
    }
    editor.events.switchToMoleculesMode.dispatch();
  }
}

export { Ketcher };
//# sourceMappingURL=ketcher.modern.js.map
