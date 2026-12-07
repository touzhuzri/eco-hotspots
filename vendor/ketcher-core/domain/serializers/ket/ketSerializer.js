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

var editorSingleton = require('../../../application/editor/editorSingleton.js');
var atom = require('../../entities/atom.js');
require('../../constants/elements.js');
require('../../constants/element.types.js');
require('../../constants/generics.js');
var image = require('../../constants/image.js');
var multitailArrow = require('../../constants/multitailArrow.js');
require('../../constants/chains.js');
require('../../constants/monomers.js');
var bond = require('../../entities/bond.js');
require('../../entities/fragment.js');
require('../../../utilities/runAsyncAction.js');
var KetcherLogger = require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
var monomers$1 = require('../../../utilities/monomers.js');
var assert = require('../../../utilities/assert.js');
require('../../helpers/attachmentPointCalculations.js');
require('../../entities/sgroup.js');
var vec2 = require('../../entities/vec2.js');
var rxnArrow = require('../../entities/rxnArrow.js');
var rxnPlus = require('../../entities/rxnPlus.js');
require('../../entities/simpleObject.js');
var struct = require('../../entities/struct.js');
require('../../entities/text.js');
var helpers = require('./helpers.js');
var multitailArrow$1 = require('../../entities/multitailArrow.js');
var sGroupAttachmentPoint = require('../../entities/sGroupAttachmentPoint.js');
require('../../../application/editor/tools/Zoom.js');
var monomers = require('../../types/monomers.js');
require('../../types/entities.js');
var _ = require('lodash');
var HydrogenBond = require('../../entities/HydrogenBond.js');
var Chem = require('../../entities/Chem.js');
var monomers$2 = require('../../helpers/monomers.js');
require('../../entities/Axis.js');
var Command = require('../../entities/Command.js');
var AmbiguousMonomer = require('../../entities/AmbiguousMonomer.js');
require('../../entities/monomer-chains/types.js');
var types = require('../../../application/editor/tools/types.js');
require('../../entities/CoreAtom.js');
var rxnToKet = require('./toKet/rxnToKet.js');
var headerToKet = require('./toKet/headerToKet.js');
var moleculeToKet = require('./toKet/moleculeToKet.js');
var moleculeToStruct = require('./fromKet/moleculeToStruct.js');
var prepare = require('./toKet/prepare.js');
var rgroupToKet = require('./toKet/rgroupToKet.js');
var rgroupToStruct = require('./fromKet/rgroupToStruct.js');
var rxnToStruct = require('./fromKet/rxnToStruct.js');
var simpleObjectToKet = require('./toKet/simpleObjectToKet.js');
var simpleObjectToStruct = require('./fromKet/simpleObjectToStruct.js');
var textToKet = require('./toKet/textToKet.js');
var textToStruct = require('./fromKet/textToStruct.js');
var ket = require('../../../application/formatters/types/ket.js');
var monomerToDrawingEntity = require('./fromKet/monomerToDrawingEntity.js');
var polymerBondToDrawingEntity = require('./fromKet/polymerBondToDrawingEntity.js');
var monomerTemplateUtils = require('./fromKet/monomerTemplateUtils.js');
var DrawingEntitiesManager = require('../../entities/DrawingEntitiesManager.js');
var validate = require('./validate.js');
var MacromoleculesConverter = require('../../../application/editor/MacromoleculesConverter.js');
var imageToKet = require('./toKet/imageToKet.js');
var imageToStruct = require('./fromKet/imageToStruct.js');
var multitailArrowToKet = require('./toKet/multitailArrowToKet.js');
var multitailArrowToStruct = require('./fromKet/multitailArrowToStruct.js');

function parseNode(node, struct) {
  const type = node.type;
  switch (type) {
    case 'arrow':
    case 'plus':
      {
        rxnToStruct.rxnToStruct(node, struct);
        break;
      }
    case 'simpleObject':
      {
        simpleObjectToStruct.simpleObjectToStruct(node, struct);
        break;
      }
    case 'molecule':
      {
        const currentStruct = moleculeToStruct.moleculeToStruct(node);
        if (node.stereoFlagPosition) {
          const fragment = currentStruct.frags.get(0);
          if (fragment) {
            fragment.stereoFlagPosition = new vec2.Vec2(node.stereoFlagPosition);
          }
        }
        currentStruct.mergeInto(struct);
        break;
      }
    case 'rgroup':
      {
        rgroupToStruct.rgroupToStruct(node).mergeInto(struct);
        break;
      }
    case 'text':
      {
        textToStruct.textToStruct(node, struct);
        break;
      }
    case multitailArrow.MULTITAIL_ARROW_SERIALIZE_KEY:
      {
        multitailArrowToStruct.multitailArrowToStruct(node, struct);
        break;
      }
    case image.IMAGE_SERIALIZE_KEY:
      {
        imageToStruct.imageToStruct(node, struct);
        break;
      }
  }
}
class KetSerializer {
  static _monomerFactory = null;
  static setMonomerFactory(factory) {
    KetSerializer._monomerFactory = factory;
  }
  static getMonomerFactory() {
    if (!KetSerializer._monomerFactory) {
      throw new Error('KetSerializer: monomerFactory has not been initialized. Call KetSerializer.setMonomerFactory() before using serializer features that require it.');
    }
    return KetSerializer._monomerFactory;
  }
  deserializeMicromolecules(content) {
    const ket = JSON.parse(content);
    if (!validate.validate(ket)) {
      throw new Error('Cannot deserialize input JSON.');
    }
    return KetSerializer.fillStruct(ket);
  }
  static fillStruct(ket) {
    const resultingStruct = new struct.Struct();
    const nodes = ket.root.nodes;
    Object.keys(nodes).forEach(i => {
      if (nodes[i].type) parseNode(nodes[i], resultingStruct);else if (nodes[i].$ref) {
        parseNode(ket[nodes[i].$ref], resultingStruct);
      }
    });
    resultingStruct.name = ket.header?.moleculeName ?? '';
    return resultingStruct;
  }
  serializeMicromolecules(struct, monomer) {
    const result = {
      root: {
        nodes: []
      }
    };
    const header = headerToKet.headerToKet(struct);
    if (header) result.header = header;
    const ketNodes = prepare.prepareStructForKet(struct);
    let moleculeId = 0;
    ketNodes.forEach(item => {
      switch (item.type) {
        case 'molecule':
          {
            if (!item.fragment) break;
            result.root.nodes.push({
              $ref: `mol${moleculeId}`
            });
            result[`mol${moleculeId++}`] = moleculeToKet.moleculeToKet(item.fragment, monomer);
            break;
          }
        case 'rgroup':
          {
            if (!item.fragment) break;
            const {
              rgnumber
            } = item.data;
            result.root.nodes.push({
              $ref: `rg${rgnumber}`
            });
            result[`rg${rgnumber}`] = rgroupToKet.rgroupToKet(item.fragment, item.data);
            break;
          }
        case 'plus':
          {
            result.root.nodes.push(rxnToKet.plusToKet(item));
            break;
          }
        case 'arrow':
          {
            result.root.nodes.push(rxnToKet.arrowToKet(item));
            break;
          }
        case 'simpleObject':
          {
            result.root.nodes.push(simpleObjectToKet.simpleObjectToKet(item));
            break;
          }
        case 'text':
          {
            result.root.nodes.push(textToKet.textToKet(item));
            break;
          }
        case image.IMAGE_SERIALIZE_KEY:
          {
            result.root.nodes.push(imageToKet.imageToKet(item));
            break;
          }
        case multitailArrow.MULTITAIL_ARROW_SERIALIZE_KEY:
          result.root.nodes.push(multitailArrowToKet.multitailArrowToKet(item));
          break;
      }
    });
    return JSON.stringify({
      ket_version: '2.0.0',
      ...result
    }, null, 4);
  }
  validateMonomerNodeTemplate(node, parsedFileContent, editor) {
    const template = parsedFileContent[helpers.setMonomerTemplatePrefix(node.templateId)];
    if (!template) {
      editor.events.error.dispatch('Error during file parsing');
      return true;
    }
    return false;
  }
  validateConnectionTypeAndEndpoints(connection, editor) {
    if (connection.connectionType !== ket.KetConnectionType.SINGLE && connection.connectionType !== ket.KetConnectionType.HYDROGEN) {
      editor.events.error.dispatch('Error during file parsing');
      return true;
    }
    return false;
  }
  parseAndValidateMacromolecules(fileContent) {
    const editor = editorSingleton.provideEditorInstance();
    let parsedFileContent;
    try {
      parsedFileContent = JSON.parse(fileContent);
    } catch (e) {
      KetcherLogger.KetcherLogger.error('ketSerializer.ts::KetSerializer::parseAndValidateMacromolecules', e);
      return {
        error: true
      };
    }
    let error = false;
    parsedFileContent.root.nodes.forEach(node => {
      const nodeDefinition = parsedFileContent[node.$ref];
      if (nodeDefinition?.type === 'monomer') {
        error = this.validateMonomerNodeTemplate(nodeDefinition, parsedFileContent, editor);
      }
    });
    if (error) {
      return {
        error: true
      };
    }
    parsedFileContent.root.connections?.forEach(connection => {
      this.validateConnectionTypeAndEndpoints(connection, editor);
    });
    return {
      error,
      parsedFileContent
    };
  }
  deserializeToStruct(fileContent) {
    const struct$1 = new struct.Struct();
    const deserializedContent = this.deserializeToDrawingEntities(fileContent);
    assert.assert(deserializedContent);
    MacromoleculesConverter.MacromoleculesConverter.convertDrawingEntitiesToStruct(deserializedContent?.drawingEntitiesManager, struct$1);
    return struct$1;
  }
  filterMacromoleculesContent(parsedFileContent) {
    const fileContentForMicromolecules = {
      ...parsedFileContent,
      root: {
        nodes: parsedFileContent.root.nodes.filter(node => {
          const nodeDefinition = parsedFileContent[node.$ref];
          return nodeDefinition?.type !== ket.KetNodeType.MONOMER && nodeDefinition?.type !== ket.KetNodeType.AMBIGUOUS_MONOMER;
        })
      }
    };
    parsedFileContent.root.nodes.forEach(node => {
      const nodeDefinition = parsedFileContent[node.$ref];
      if (nodeDefinition?.type === ket.KetNodeType.MONOMER || nodeDefinition?.type === ket.KetNodeType.AMBIGUOUS_MONOMER) {
        fileContentForMicromolecules[node.$ref] = undefined;
      }
    });
    parsedFileContent.root.templates?.forEach(template => {
      fileContentForMicromolecules[template.$ref] = undefined;
    });
    Object.entries(fileContentForMicromolecules).forEach(([key, value]) => {
      if (value?.type === ket.KetTemplateType.AMBIGUOUS_MONOMER_TEMPLATE) {
        fileContentForMicromolecules[key] = undefined;
      }
    });
    return fileContentForMicromolecules;
  }
  static enrichTemplateWithLibraryData(template) {
    if (template.idtAliases && template.aliasAxoLabs && template.aliasBILN && template.modificationTypes) {
      return;
    }
    const library = editorSingleton.provideEditorInstance()?.monomersLibraryParsedJson;
    if (!library) return;
    const libraryTemplate = library[helpers.setMonomerTemplatePrefix(template.id)];
    if (!libraryTemplate) return;
    if (!template.idtAliases && libraryTemplate.idtAliases) {
      template.idtAliases = libraryTemplate.idtAliases;
    }
    if (!template.aliasAxoLabs && libraryTemplate.aliasAxoLabs) {
      template.aliasAxoLabs = libraryTemplate.aliasAxoLabs;
    }
    if (!template.aliasBILN && libraryTemplate.aliasBILN) {
      template.aliasBILN = libraryTemplate.aliasBILN;
    }
    if (!template.modificationTypes && libraryTemplate.modificationTypes) {
      template.modificationTypes = libraryTemplate.modificationTypes;
    }
  }
  convertMonomerTemplateToLibraryItem(template) {
    const monomerLibraryItem = {
      label: template.alias ?? template.id,
      struct: monomerTemplateUtils.convertMonomerTemplateToStruct(template),
      props: monomerToDrawingEntity.templateToMonomerProps(template),
      attachmentPoints: monomerTemplateUtils.getTemplateAttachmentPoints(template)
    };
    monomerTemplateUtils.fillStructRgLabelsByMonomerTemplate(template, monomerLibraryItem);
    return monomerLibraryItem;
  }
  deserializeToDrawingEntities(fileContent) {
    const {
      error: hasValidationErrors,
      parsedFileContent
    } = this.parseAndValidateMacromolecules(fileContent);
    if (hasValidationErrors || !parsedFileContent) return;
    const command = new Command.Command();
    const drawingEntitiesManager = new DrawingEntitiesManager.DrawingEntitiesManager();
    const monomerIdsMap = {};
    parsedFileContent.root.nodes.forEach(node => {
      const nodeDefinition = parsedFileContent[node.$ref];
      switch (nodeDefinition?.type) {
        case ket.KetNodeType.MONOMER:
          {
            const template = parsedFileContent[helpers.setMonomerTemplatePrefix(nodeDefinition.templateId)];
            assert.assert(template);
            KetSerializer.enrichTemplateWithLibraryData(template);
            const struct = monomerTemplateUtils.convertMonomerTemplateToStruct(template);
            const monomerAdditionCommand = monomerToDrawingEntity.monomerToDrawingEntity(nodeDefinition, template, struct, drawingEntitiesManager);
            const monomer = monomerAdditionCommand.operations[0].monomer;
            monomerIdsMap[node.$ref] = monomer?.id;
            monomerTemplateUtils.fillStructRgLabelsByMonomerTemplate(template, monomer.monomerItem);
            command.merge(monomerAdditionCommand);
            break;
          }
        case ket.KetNodeType.AMBIGUOUS_MONOMER:
          {
            const template = parsedFileContent[helpers.setAmbiguousMonomerTemplatePrefix(nodeDefinition.templateId)];
            assert.assert(template);
            const monomerAdditionCommand = monomerToDrawingEntity.variantMonomerToDrawingEntity(drawingEntitiesManager, nodeDefinition, template, parsedFileContent, KetSerializer.getMonomerFactory());
            const monomer = monomerAdditionCommand.operations[0].monomer;
            monomerIdsMap[node.$ref] = monomer?.id;
            command.merge(monomerAdditionCommand);
            break;
          }
      }
    });
    const fileContentForMicromolecules = this.filterMacromoleculesContent(parsedFileContent);
    const deserializedMicromolecules = this.deserializeMicromolecules(JSON.stringify(fileContentForMicromolecules));
    const structToDrawingEntitiesConversionResult = MacromoleculesConverter.MacromoleculesConverter.convertStructToDrawingEntities(deserializedMicromolecules, drawingEntitiesManager);
    const localAtomIdToGlobalAtomId = new Map();
    command.merge(structToDrawingEntitiesConversionResult.modelChanges);
    structToDrawingEntitiesConversionResult.fragmentIdToMonomer.forEach((monomer, fragmentId) => {
      monomerIdsMap[`mol${fragmentId}`] = monomer.id;
    });
    structToDrawingEntitiesConversionResult.fragmentIdToAtomIdMap.forEach(_atomIdsMap => {
      _atomIdsMap.forEach((globalAtomId, localAtomId) => {
        localAtomIdToGlobalAtomId.set(localAtomId, globalAtomId);
      });
    });
    const superatomMonomerToUsedAttachmentPoint = new Map();
    parsedFileContent.root.connections?.forEach(connection => {
      switch (connection.connectionType) {
        case ket.KetConnectionType.SINGLE:
          {
            const firstMonomer = drawingEntitiesManager.monomers.get(Number(monomerIdsMap[connection.endpoint1.monomerId ?? connection.endpoint1.moleculeId]));
            const secondMonomer = drawingEntitiesManager.monomers.get(Number(monomerIdsMap[connection.endpoint2.monomerId ?? connection.endpoint2.moleculeId]));
            if (!firstMonomer || !secondMonomer) {
              return;
            }
            if (!monomers$1.isMonomerSgroupWithAttachmentPoints(firstMonomer) && !monomers$1.isMonomerSgroupWithAttachmentPoints(secondMonomer) && (firstMonomer.monomerItem.props.isMicromoleculeFragment || secondMonomer.monomerItem.props.isMicromoleculeFragment)) {
              const atomId = Number(connection.endpoint1.atomId ?? connection.endpoint2.atomId);
              const atom = MacromoleculesConverter.MacromoleculesConverter.findAtomByMicromoleculeAtomId(drawingEntitiesManager, atomId, firstMonomer.monomerItem.props.isMicromoleculeFragment ? firstMonomer : secondMonomer);
              const attachmentPointName = connection.endpoint1.attachmentPointId ?? connection.endpoint2.attachmentPointId;
              if (!atom || !attachmentPointName) {
                return;
              }
              const bondAdditionCommand = drawingEntitiesManager.addMonomerToAtomBond(firstMonomer.monomerItem.props.isMicromoleculeFragment ? secondMonomer : firstMonomer, atom, attachmentPointName);
              command.merge(bondAdditionCommand);
            } else {
              const bondAdditionCommand = polymerBondToDrawingEntity.polymerBondToDrawingEntity(connection, drawingEntitiesManager, localAtomIdToGlobalAtomId, superatomMonomerToUsedAttachmentPoint, firstMonomer, secondMonomer);
              command.merge(bondAdditionCommand);
            }
            break;
          }
        case ket.KetConnectionType.HYDROGEN:
          {
            const firstMonomer = drawingEntitiesManager.monomers.get(Number(monomerIdsMap[connection.endpoint1.monomerId ?? connection.endpoint1.moleculeId]));
            const secondMonomer = drawingEntitiesManager.monomers.get(Number(monomerIdsMap[connection.endpoint2.monomerId ?? connection.endpoint2.moleculeId]));
            if (!firstMonomer || !secondMonomer) {
              return;
            }
            command.merge(drawingEntitiesManager.createPolymerBond(firstMonomer, secondMonomer, monomers.AttachmentPointName.HYDROGEN, monomers.AttachmentPointName.HYDROGEN, types.MACROMOLECULES_BOND_TYPES.HYDROGEN));
            break;
          }
      }
    });
    return {
      modelChanges: command,
      drawingEntitiesManager
    };
  }
  deserialize(fileContent) {
    return this.deserializeToStruct(fileContent);
  }
  getConnectionMonomerEndpoint(monomer, polymerBond, monomerIdMap) {
    const monomerId = monomerIdMap.get(monomer.id);
    return {
      monomerId: helpers.setMonomerPrefix(_.isNumber(monomerId) ? monomerId : monomer.id),
      attachmentPointId: polymerBond instanceof HydrogenBond.HydrogenBond ? undefined : monomer.getAttachmentPointByBond(polymerBond)
    };
  }
  getConnectionMoleculeEndpoint(monomer, polymerBond, monomerToAtomIdMap, struct) {
    const {
      attachmentAtomId,
      globalAttachmentAtomId
    } = MacromoleculesConverter.MacromoleculesConverter.findAttachmentPointAtom(polymerBond, monomer, monomerToAtomIdMap);
    return {
      moleculeId: `mol${struct.atoms.get(globalAttachmentAtomId)?.fragment}`,
      atomId: `${attachmentAtomId}`
    };
  }
  serializeMonomerTemplate(templateId, monomer, fileContent) {
    const [,, monomerClass] = KetSerializer.getMonomerFactory()(monomer.monomerItem);
    const templateNameWithPrefix = helpers.setMonomerTemplatePrefix(templateId);
    if (fileContent[templateNameWithPrefix]) {
      return;
    }
    fileContent[templateNameWithPrefix] = {
      ...JSON.parse(this.serializeMicromolecules(monomer.monomerItem.struct, monomer)).mol0,
      type: 'monomerTemplate',
      class: monomer.monomerItem.props.MonomerClass ?? monomerClass,
      classHELM: monomer.monomerItem.props.MonomerType,
      id: templateId,
      fullName: monomer.monomerItem.props.Name,
      alias: monomer.monomerItem.label,
      aliasHELM: monomer.monomerItem.props.aliasHELM,
      aliasBILN: monomer.monomerItem.props.aliasBILN,
      aliasAxoLabs: monomer.monomerItem.props.aliasAxoLabs,
      attachmentPoints: monomer.monomerItem.attachmentPoints,
      idtAliases: monomer.monomerItem.props.idtAliases,
      unresolved: monomer.monomerItem.props.unresolved ? true : undefined,
      modificationTypes: monomer.monomerItem.props.modificationTypes
    };
    if (monomer.monomerItem.props.MonomerType !== 'CHEM') {
      fileContent[templateNameWithPrefix].naturalAnalogShort = monomer.monomerItem.props.MonomerNaturalAnalogCode;
    }
    fileContent.root.templates.push(helpers.getKetRef(templateNameWithPrefix));
  }
  serializeVariantMonomerTemplate(templateId, variantMonomer, fileContent) {
    const templateNameWithPrefix = helpers.setAmbiguousMonomerTemplatePrefix(templateId);
    if (fileContent[templateNameWithPrefix]) {
      return;
    }
    fileContent[templateNameWithPrefix] = {
      type: 'ambiguousMonomerTemplate',
      id: templateId,
      alias: variantMonomer.label,
      idtAliases: variantMonomer.variantMonomerItem.idtAliases,
      subtype: variantMonomer.variantMonomerItem.subtype,
      options: variantMonomer.variantMonomerItem.options
    };
    fileContent.root.templates.push(helpers.getKetRef(templateNameWithPrefix));
    variantMonomer.monomers.forEach(monomer => {
      const monomerTemplateId = monomer.monomerItem.props.id ?? monomers$2.getMonomerUniqueKey(monomer.monomerItem);
      this.serializeMonomerTemplate(monomerTemplateId, monomer, fileContent);
    });
  }
  serializeMacromolecules(struct, drawingEntitiesManager, needSetSelection = false) {
    const fileContent = {
      root: {
        nodes: [],
        connections: [],
        templates: []
      }
    };
    const monomerToAtomIdMap = new Map();
    const monomerToBondIdMap = new Map();
    const moleculesSelection = {
      atoms: [],
      bonds: []
    };
    const monomerIdMap = new Map();
    let nextMonomerId = 0;
    drawingEntitiesManager.monomers.forEach(monomer => {
      const monomerItem = monomer.monomerItem;
      if (monomer instanceof Chem.Chem && monomerItem.props.isMicromoleculeFragment) {
        const atomIdMap = new Map();
        const bondIdMap = new Map();
        monomerItem.struct.mergeInto(struct, null, null, false, false, atomIdMap, null, null, null, null, null, bondIdMap);
        monomerToAtomIdMap.set(monomer, atomIdMap);
        monomerToBondIdMap.set(monomer, bondIdMap);
      } else {
        let templateId;
        const monomerKey = helpers.setMonomerPrefix(nextMonomerId);
        const position = helpers.switchIntoChemistryCoordSystem(new vec2.Vec2(monomer.position.x, monomer.position.y));
        monomerIdMap.set(monomer.id, nextMonomerId);
        if (monomer instanceof AmbiguousMonomer.AmbiguousMonomer) {
          const ambiguousMonomerItem = monomer.variantMonomerItem;
          templateId = ambiguousMonomerItem.subtype + '_' + ambiguousMonomerItem.options.reduce((templateId, option) => templateId + '_' + option.templateId + '_' + (option.probability ?? option.ratio ?? ''), '');
        } else {
          templateId = monomerItem.props.id ?? monomers$2.getMonomerUniqueKey(monomerItem);
        }
        const {
          seqId,
          expanded,
          transformation
        } = monomerItem;
        const isExpandedDefined = expanded !== undefined;
        const isTransformationDefined = transformation !== undefined && Object.keys(transformation).length > 0;
        fileContent[monomerKey] = {
          type: monomer instanceof AmbiguousMonomer.AmbiguousMonomer ? ket.KetNodeType.AMBIGUOUS_MONOMER : ket.KetNodeType.MONOMER,
          id: nextMonomerId.toString(),
          position: {
            x: position.x,
            y: position.y
          },
          alias: monomer.label,
          templateId,
          seqid: seqId,
          ...(isExpandedDefined && {
            expanded
          }),
          ...(isTransformationDefined && {
            transformation: helpers.modifyTransformation(transformation)
          }),
          selected: needSetSelection && monomer.selected || undefined
        };
        fileContent.root.nodes.push(helpers.getKetRef(monomerKey));
        nextMonomerId++;
        if (monomer instanceof AmbiguousMonomer.AmbiguousMonomer) {
          this.serializeVariantMonomerTemplate(templateId, monomer, fileContent);
        } else {
          this.serializeMonomerTemplate(templateId, monomer, fileContent);
        }
      }
    });
    drawingEntitiesManager.polymerBonds.forEach(polymerBond => {
      assert.assert(polymerBond.secondMonomer);
      fileContent.root.connections.push({
        connectionType: polymerBond instanceof HydrogenBond.HydrogenBond ? ket.KetConnectionType.HYDROGEN : ket.KetConnectionType.SINGLE,
        endpoint1: polymerBond.firstMonomer.monomerItem.props.isMicromoleculeFragment ? this.getConnectionMoleculeEndpoint(polymerBond.firstMonomer, polymerBond, monomerToAtomIdMap, struct) : this.getConnectionMonomerEndpoint(polymerBond.firstMonomer, polymerBond, monomerIdMap),
        endpoint2: polymerBond.secondMonomer.monomerItem.props.isMicromoleculeFragment ? this.getConnectionMoleculeEndpoint(polymerBond.secondMonomer, polymerBond, monomerToAtomIdMap, struct) : this.getConnectionMonomerEndpoint(polymerBond.secondMonomer, polymerBond, monomerIdMap),
        selected: needSetSelection && polymerBond.selected || undefined
      });
    });
    drawingEntitiesManager.monomerToAtomBonds.forEach(monomerToAtomBond => {
      const monomer = monomerToAtomBond.monomer;
      const atomIdMap = monomerToAtomIdMap.get(monomerToAtomBond.atom.monomer);
      const globalAtomId = atomIdMap?.get(monomerToAtomBond.atom.atomIdInMicroMode);
      const monomerId = monomerIdMap.get(monomer.id);
      if (!_.isNumber(globalAtomId) || !_.isNumber(monomerId)) {
        return;
      }
      fileContent.root.connections.push({
        connectionType: ket.KetConnectionType.SINGLE,
        endpoint1: {
          monomerId: helpers.setMonomerPrefix(monomerId),
          attachmentPointId: monomerToAtomBond.monomer.getAttachmentPointByBond(monomerToAtomBond)
        },
        endpoint2: {
          moleculeId: `mol${struct.atoms.get(globalAtomId)?.fragment}`,
          atomId: String(monomerToAtomBond.atom.atomIdInMicroMode)
        },
        selected: needSetSelection && monomerToAtomBond.selected || undefined
      });
    });
    if (needSetSelection) {
      drawingEntitiesManager.atoms.forEach(atom => {
        if (atom.selected) {
          const atomIdMap = monomerToAtomIdMap.get(atom.monomer);
          const globalAtomId = atomIdMap?.get(atom.atomIdInMicroMode);
          if (_.isNumber(globalAtomId)) {
            moleculesSelection.atoms.push(globalAtomId);
          }
        }
      });
      drawingEntitiesManager.bonds.forEach(bond => {
        if (bond.selected) {
          const bondIdMap = monomerToBondIdMap.get(bond.firstAtom.monomer);
          const globalBondId = bondIdMap?.get(bond.bondIdInMicroMode);
          if (_.isNumber(globalBondId)) {
            moleculesSelection.bonds.push(globalBondId);
          }
        }
      });
    }
    drawingEntitiesManager.rxnArrows.forEach(rxnArrow$1 => {
      const arrow = new rxnArrow.RxnArrow({
        mode: rxnArrow$1.type,
        pos: [rxnArrow$1.startPosition, rxnArrow$1.endPosition],
        height: rxnArrow$1.height,
        initiallySelected: rxnArrow$1.initiallySelected,
        arrowId: rxnArrow$1.arrowId
      });
      struct.addRxnArrow(arrow);
    });
    drawingEntitiesManager.multitailArrows.forEach(multitailArrow => {
      const arrow = multitailArrow$1.MultitailArrow.fromKetNode(multitailArrow.toKetNode());
      arrow.arrowId = multitailArrow.arrowId;
      struct.addMultitailArrow(arrow);
    });
    drawingEntitiesManager.rxnPluses.forEach(rxnPlus$1 => {
      const micromoleculeRxnPlus = new rxnPlus.RxnPlus({
        pp: rxnPlus$1.position,
        initiallySelected: rxnPlus$1.initiallySelected
      });
      struct.rxnPluses.add(micromoleculeRxnPlus);
    });
    drawingEntitiesManager.micromoleculesHiddenEntities.mergeInto(struct);
    return {
      serializedMacromolecules: fileContent,
      micromoleculesStruct: struct,
      moleculesSelection
    };
  }
  static removeLeavingGroupsFromConnectedAtoms(_struct) {
    const struct = _struct.clone();
    struct.atoms.forEach((_atom, atomId) => {
      if (atom.Atom.isHiddenLeavingGroupAtom(struct, atomId, false, true)) {
        struct.atoms.delete(atomId);
      }
    });
    struct.bonds.forEach((bond$1, bondId) => {
      if (bond.Bond.isBondToHiddenLeavingGroup(struct, bond$1)) {
        struct.bonds.delete(bondId);
      }
    });
    struct.sgroups.forEach(sgroup => {
      const attachmentPoints = sgroup.getAttachmentPoints();
      const attachmentPointsToReplace = new Map();
      attachmentPoints.forEach(attachmentPoint => {
        if (_.isNumber(attachmentPoint.leaveAtomId) && atom.Atom.isHiddenLeavingGroupAtom(struct, attachmentPoint.leaveAtomId, true, true)) {
          const attachmentPointClone = new sGroupAttachmentPoint.SGroupAttachmentPoint(attachmentPoint.atomId, undefined, attachmentPoint.attachmentId, attachmentPoint.attachmentPointNumber);
          attachmentPointsToReplace.set(attachmentPoint, attachmentPointClone);
          sgroup.atoms.splice(sgroup.atoms.indexOf(attachmentPoint.leaveAtomId), 1);
        }
      });
      attachmentPointsToReplace.forEach((attachmentPointToAdd, attachmentPointToDelete) => {
        sgroup.removeAttachmentPoint(attachmentPointToDelete);
        sgroup.addAttachmentPoint(attachmentPointToAdd, false);
      });
    });
    return struct;
  }
  serialize(_struct, drawingEntitiesManager = new DrawingEntitiesManager.DrawingEntitiesManager(), selection, isBeautified = true,
  needSetSelectionToMacromolecules = false) {
    const struct$1 = KetSerializer.removeLeavingGroupsFromConnectedAtoms(_struct);
    struct$1.enableInitiallySelected();
    const populatedStruct = helpers.populateStructWithSelection(struct$1, selection, true);
    MacromoleculesConverter.MacromoleculesConverter.convertStructToDrawingEntities(populatedStruct, drawingEntitiesManager);
    const {
      serializedMacromolecules,
      micromoleculesStruct,
      moleculesSelection
    } = this.serializeMacromolecules(new struct.Struct(), drawingEntitiesManager, needSetSelectionToMacromolecules);
    if (selection === undefined) {
      micromoleculesStruct.enableInitiallySelected();
    }
    if (needSetSelectionToMacromolecules) {
      helpers.populateStructWithSelection(micromoleculesStruct, moleculesSelection);
    }
    const serializedMicromoleculesStruct = JSON.parse(this.serializeMicromolecules(micromoleculesStruct));
    micromoleculesStruct.disableInitiallySelected();
    const fileContent = {
      ...serializedMicromoleculesStruct,
      ...serializedMacromolecules
    };
    fileContent.root.nodes = [...serializedMacromolecules.root.nodes, ...serializedMicromoleculesStruct.root.nodes];
    return JSON.stringify(fileContent, null, isBeautified ? 4 : undefined);
  }
  convertMonomersLibrary(monomersLibrary) {
    const library = [];
    monomersLibrary.root.templates.forEach(templateRef => {
      const template = monomersLibrary[templateRef.$ref];
      if (!template) {
        KetcherLogger.KetcherLogger.error(`There is a ref for monomer template ${templateRef.$ref}, but template definition is not found`);
        return;
      }
      switch (template.type) {
        case ket.KetTemplateType.MONOMER_TEMPLATE:
          {
            library.push(this.convertMonomerTemplateToLibraryItem(template));
            break;
          }
        case ket.KetTemplateType.AMBIGUOUS_MONOMER_TEMPLATE:
          {
            const variantMonomerTemplate = template;
            const variantMonomerLibraryItem = {
              id: variantMonomerTemplate.id,
              label: variantMonomerTemplate.alias ?? '%',
              idtAliases: variantMonomerTemplate.idtAliases,
              isAmbiguous: true,
              monomers: monomerToDrawingEntity.createMonomersForVariantMonomer(variantMonomerTemplate, monomersLibrary, KetSerializer.getMonomerFactory()),
              options: variantMonomerTemplate.options,
              subtype: variantMonomerTemplate.subtype
            };
            library.push(variantMonomerLibraryItem);
            break;
          }
      }
    });
    return library;
  }
}

exports.KetSerializer = KetSerializer;
//# sourceMappingURL=ketSerializer.js.map
