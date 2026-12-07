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
import { provideEditorInstance } from '../../../application/editor/editorSingleton.modern.js';
import { Atom } from '../../entities/atom.modern.js';
import '../../constants/elements.modern.js';
import '../../constants/element.types.modern.js';
import '../../constants/generics.modern.js';
import { IMAGE_SERIALIZE_KEY } from '../../constants/image.modern.js';
import { MULTITAIL_ARROW_SERIALIZE_KEY } from '../../constants/multitailArrow.modern.js';
import '../../constants/chains.modern.js';
import '../../constants/monomers.modern.js';
import { Bond } from '../../entities/bond.modern.js';
import '../../entities/fragment.modern.js';
import '../../../utilities/runAsyncAction.modern.js';
import { KetcherLogger } from '../../../utilities/KetcherLogger.modern.js';
import '../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../utilities/clipboardUtils.modern.js';
import { isMonomerSgroupWithAttachmentPoints } from '../../../utilities/monomers.modern.js';
import { assert } from '../../../utilities/assert.modern.js';
import '../../helpers/attachmentPointCalculations.modern.js';
import '../../entities/sgroup.modern.js';
import { Vec2 } from '../../entities/vec2.modern.js';
import { RxnArrow } from '../../entities/rxnArrow.modern.js';
import { RxnPlus } from '../../entities/rxnPlus.modern.js';
import '../../entities/simpleObject.modern.js';
import { Struct } from '../../entities/struct.modern.js';
import '../../entities/text.modern.js';
import { setMonomerTemplatePrefix, setAmbiguousMonomerTemplatePrefix, setMonomerPrefix, getKetRef, switchIntoChemistryCoordSystem, modifyTransformation, populateStructWithSelection } from './helpers.modern.js';
import { MultitailArrow } from '../../entities/multitailArrow.modern.js';
import { SGroupAttachmentPoint } from '../../entities/sGroupAttachmentPoint.modern.js';
import '../../../application/editor/tools/Zoom.modern.js';
import { AttachmentPointName } from '../../types/monomers.modern.js';
import '../../types/entities.modern.js';
import { isNumber } from 'lodash';
import { HydrogenBond } from '../../entities/HydrogenBond.modern.js';
import { Chem } from '../../entities/Chem.modern.js';
import { getMonomerUniqueKey } from '../../helpers/monomers.modern.js';
import '../../entities/Axis.modern.js';
import { Command } from '../../entities/Command.modern.js';
import { AmbiguousMonomer } from '../../entities/AmbiguousMonomer.modern.js';
import '../../entities/monomer-chains/types.modern.js';
import { MACROMOLECULES_BOND_TYPES } from '../../../application/editor/tools/types.modern.js';
import '../../entities/CoreAtom.modern.js';
import { arrowToKet, plusToKet } from './toKet/rxnToKet.modern.js';
import { headerToKet } from './toKet/headerToKet.modern.js';
import { moleculeToKet } from './toKet/moleculeToKet.modern.js';
import { moleculeToStruct } from './fromKet/moleculeToStruct.modern.js';
import { prepareStructForKet } from './toKet/prepare.modern.js';
import { rgroupToKet } from './toKet/rgroupToKet.modern.js';
import { rgroupToStruct } from './fromKet/rgroupToStruct.modern.js';
import { rxnToStruct } from './fromKet/rxnToStruct.modern.js';
import { simpleObjectToKet } from './toKet/simpleObjectToKet.modern.js';
import { simpleObjectToStruct } from './fromKet/simpleObjectToStruct.modern.js';
import { textToKet } from './toKet/textToKet.modern.js';
import { textToStruct } from './fromKet/textToStruct.modern.js';
import { KetConnectionType, KetNodeType, KetTemplateType } from '../../../application/formatters/types/ket.modern.js';
import { templateToMonomerProps, variantMonomerToDrawingEntity, monomerToDrawingEntity, createMonomersForVariantMonomer } from './fromKet/monomerToDrawingEntity.modern.js';
import { polymerBondToDrawingEntity } from './fromKet/polymerBondToDrawingEntity.modern.js';
import { convertMonomerTemplateToStruct, getTemplateAttachmentPoints, fillStructRgLabelsByMonomerTemplate } from './fromKet/monomerTemplateUtils.modern.js';
import { DrawingEntitiesManager } from '../../entities/DrawingEntitiesManager.modern.js';
import { validate } from './validate.modern.js';
import { MacromoleculesConverter } from '../../../application/editor/MacromoleculesConverter.modern.js';
import { imageToKet } from './toKet/imageToKet.modern.js';
import { imageToStruct } from './fromKet/imageToStruct.modern.js';
import { multitailArrowToKet } from './toKet/multitailArrowToKet.modern.js';
import { multitailArrowToStruct } from './fromKet/multitailArrowToStruct.modern.js';

function parseNode(node, struct) {
  const type = node.type;
  switch (type) {
    case 'arrow':
    case 'plus':
      {
        rxnToStruct(node, struct);
        break;
      }
    case 'simpleObject':
      {
        simpleObjectToStruct(node, struct);
        break;
      }
    case 'molecule':
      {
        const currentStruct = moleculeToStruct(node);
        if (node.stereoFlagPosition) {
          const fragment = currentStruct.frags.get(0);
          if (fragment) {
            fragment.stereoFlagPosition = new Vec2(node.stereoFlagPosition);
          }
        }
        currentStruct.mergeInto(struct);
        break;
      }
    case 'rgroup':
      {
        rgroupToStruct(node).mergeInto(struct);
        break;
      }
    case 'text':
      {
        textToStruct(node, struct);
        break;
      }
    case MULTITAIL_ARROW_SERIALIZE_KEY:
      {
        multitailArrowToStruct(node, struct);
        break;
      }
    case IMAGE_SERIALIZE_KEY:
      {
        imageToStruct(node, struct);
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
    if (!validate(ket)) {
      throw new Error('Cannot deserialize input JSON.');
    }
    return KetSerializer.fillStruct(ket);
  }
  static fillStruct(ket) {
    const resultingStruct = new Struct();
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
    const header = headerToKet(struct);
    if (header) result.header = header;
    const ketNodes = prepareStructForKet(struct);
    let moleculeId = 0;
    ketNodes.forEach(item => {
      switch (item.type) {
        case 'molecule':
          {
            if (!item.fragment) break;
            result.root.nodes.push({
              $ref: `mol${moleculeId}`
            });
            result[`mol${moleculeId++}`] = moleculeToKet(item.fragment, monomer);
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
            result[`rg${rgnumber}`] = rgroupToKet(item.fragment, item.data);
            break;
          }
        case 'plus':
          {
            result.root.nodes.push(plusToKet(item));
            break;
          }
        case 'arrow':
          {
            result.root.nodes.push(arrowToKet(item));
            break;
          }
        case 'simpleObject':
          {
            result.root.nodes.push(simpleObjectToKet(item));
            break;
          }
        case 'text':
          {
            result.root.nodes.push(textToKet(item));
            break;
          }
        case IMAGE_SERIALIZE_KEY:
          {
            result.root.nodes.push(imageToKet(item));
            break;
          }
        case MULTITAIL_ARROW_SERIALIZE_KEY:
          result.root.nodes.push(multitailArrowToKet(item));
          break;
      }
    });
    return JSON.stringify({
      ket_version: '2.0.0',
      ...result
    }, null, 4);
  }
  validateMonomerNodeTemplate(node, parsedFileContent, editor) {
    const template = parsedFileContent[setMonomerTemplatePrefix(node.templateId)];
    if (!template) {
      editor.events.error.dispatch('Error during file parsing');
      return true;
    }
    return false;
  }
  validateConnectionTypeAndEndpoints(connection, editor) {
    if (connection.connectionType !== KetConnectionType.SINGLE && connection.connectionType !== KetConnectionType.HYDROGEN) {
      editor.events.error.dispatch('Error during file parsing');
      return true;
    }
    return false;
  }
  parseAndValidateMacromolecules(fileContent) {
    const editor = provideEditorInstance();
    let parsedFileContent;
    try {
      parsedFileContent = JSON.parse(fileContent);
    } catch (e) {
      KetcherLogger.error('ketSerializer.ts::KetSerializer::parseAndValidateMacromolecules', e);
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
    const struct = new Struct();
    const deserializedContent = this.deserializeToDrawingEntities(fileContent);
    assert(deserializedContent);
    MacromoleculesConverter.convertDrawingEntitiesToStruct(deserializedContent?.drawingEntitiesManager, struct);
    return struct;
  }
  filterMacromoleculesContent(parsedFileContent) {
    const fileContentForMicromolecules = {
      ...parsedFileContent,
      root: {
        nodes: parsedFileContent.root.nodes.filter(node => {
          const nodeDefinition = parsedFileContent[node.$ref];
          return nodeDefinition?.type !== KetNodeType.MONOMER && nodeDefinition?.type !== KetNodeType.AMBIGUOUS_MONOMER;
        })
      }
    };
    parsedFileContent.root.nodes.forEach(node => {
      const nodeDefinition = parsedFileContent[node.$ref];
      if (nodeDefinition?.type === KetNodeType.MONOMER || nodeDefinition?.type === KetNodeType.AMBIGUOUS_MONOMER) {
        fileContentForMicromolecules[node.$ref] = undefined;
      }
    });
    parsedFileContent.root.templates?.forEach(template => {
      fileContentForMicromolecules[template.$ref] = undefined;
    });
    Object.entries(fileContentForMicromolecules).forEach(([key, value]) => {
      if (value?.type === KetTemplateType.AMBIGUOUS_MONOMER_TEMPLATE) {
        fileContentForMicromolecules[key] = undefined;
      }
    });
    return fileContentForMicromolecules;
  }
  static enrichTemplateWithLibraryData(template) {
    if (template.idtAliases && template.aliasAxoLabs && template.aliasBILN && template.modificationTypes) {
      return;
    }
    const library = provideEditorInstance()?.monomersLibraryParsedJson;
    if (!library) return;
    const libraryTemplate = library[setMonomerTemplatePrefix(template.id)];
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
      struct: convertMonomerTemplateToStruct(template),
      props: templateToMonomerProps(template),
      attachmentPoints: getTemplateAttachmentPoints(template)
    };
    fillStructRgLabelsByMonomerTemplate(template, monomerLibraryItem);
    return monomerLibraryItem;
  }
  deserializeToDrawingEntities(fileContent) {
    const {
      error: hasValidationErrors,
      parsedFileContent
    } = this.parseAndValidateMacromolecules(fileContent);
    if (hasValidationErrors || !parsedFileContent) return;
    const command = new Command();
    const drawingEntitiesManager = new DrawingEntitiesManager();
    const monomerIdsMap = {};
    parsedFileContent.root.nodes.forEach(node => {
      const nodeDefinition = parsedFileContent[node.$ref];
      switch (nodeDefinition?.type) {
        case KetNodeType.MONOMER:
          {
            const template = parsedFileContent[setMonomerTemplatePrefix(nodeDefinition.templateId)];
            assert(template);
            KetSerializer.enrichTemplateWithLibraryData(template);
            const struct = convertMonomerTemplateToStruct(template);
            const monomerAdditionCommand = monomerToDrawingEntity(nodeDefinition, template, struct, drawingEntitiesManager);
            const monomer = monomerAdditionCommand.operations[0].monomer;
            monomerIdsMap[node.$ref] = monomer?.id;
            fillStructRgLabelsByMonomerTemplate(template, monomer.monomerItem);
            command.merge(monomerAdditionCommand);
            break;
          }
        case KetNodeType.AMBIGUOUS_MONOMER:
          {
            const template = parsedFileContent[setAmbiguousMonomerTemplatePrefix(nodeDefinition.templateId)];
            assert(template);
            const monomerAdditionCommand = variantMonomerToDrawingEntity(drawingEntitiesManager, nodeDefinition, template, parsedFileContent, KetSerializer.getMonomerFactory());
            const monomer = monomerAdditionCommand.operations[0].monomer;
            monomerIdsMap[node.$ref] = monomer?.id;
            command.merge(monomerAdditionCommand);
            break;
          }
      }
    });
    const fileContentForMicromolecules = this.filterMacromoleculesContent(parsedFileContent);
    const deserializedMicromolecules = this.deserializeMicromolecules(JSON.stringify(fileContentForMicromolecules));
    const structToDrawingEntitiesConversionResult = MacromoleculesConverter.convertStructToDrawingEntities(deserializedMicromolecules, drawingEntitiesManager);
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
        case KetConnectionType.SINGLE:
          {
            const firstMonomer = drawingEntitiesManager.monomers.get(Number(monomerIdsMap[connection.endpoint1.monomerId ?? connection.endpoint1.moleculeId]));
            const secondMonomer = drawingEntitiesManager.monomers.get(Number(monomerIdsMap[connection.endpoint2.monomerId ?? connection.endpoint2.moleculeId]));
            if (!firstMonomer || !secondMonomer) {
              return;
            }
            if (!isMonomerSgroupWithAttachmentPoints(firstMonomer) && !isMonomerSgroupWithAttachmentPoints(secondMonomer) && (firstMonomer.monomerItem.props.isMicromoleculeFragment || secondMonomer.monomerItem.props.isMicromoleculeFragment)) {
              const atomId = Number(connection.endpoint1.atomId ?? connection.endpoint2.atomId);
              const atom = MacromoleculesConverter.findAtomByMicromoleculeAtomId(drawingEntitiesManager, atomId, firstMonomer.monomerItem.props.isMicromoleculeFragment ? firstMonomer : secondMonomer);
              const attachmentPointName = connection.endpoint1.attachmentPointId ?? connection.endpoint2.attachmentPointId;
              if (!atom || !attachmentPointName) {
                return;
              }
              const bondAdditionCommand = drawingEntitiesManager.addMonomerToAtomBond(firstMonomer.monomerItem.props.isMicromoleculeFragment ? secondMonomer : firstMonomer, atom, attachmentPointName);
              command.merge(bondAdditionCommand);
            } else {
              const bondAdditionCommand = polymerBondToDrawingEntity(connection, drawingEntitiesManager, localAtomIdToGlobalAtomId, superatomMonomerToUsedAttachmentPoint, firstMonomer, secondMonomer);
              command.merge(bondAdditionCommand);
            }
            break;
          }
        case KetConnectionType.HYDROGEN:
          {
            const firstMonomer = drawingEntitiesManager.monomers.get(Number(monomerIdsMap[connection.endpoint1.monomerId ?? connection.endpoint1.moleculeId]));
            const secondMonomer = drawingEntitiesManager.monomers.get(Number(monomerIdsMap[connection.endpoint2.monomerId ?? connection.endpoint2.moleculeId]));
            if (!firstMonomer || !secondMonomer) {
              return;
            }
            command.merge(drawingEntitiesManager.createPolymerBond(firstMonomer, secondMonomer, AttachmentPointName.HYDROGEN, AttachmentPointName.HYDROGEN, MACROMOLECULES_BOND_TYPES.HYDROGEN));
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
      monomerId: setMonomerPrefix(isNumber(monomerId) ? monomerId : monomer.id),
      attachmentPointId: polymerBond instanceof HydrogenBond ? undefined : monomer.getAttachmentPointByBond(polymerBond)
    };
  }
  getConnectionMoleculeEndpoint(monomer, polymerBond, monomerToAtomIdMap, struct) {
    const {
      attachmentAtomId,
      globalAttachmentAtomId
    } = MacromoleculesConverter.findAttachmentPointAtom(polymerBond, monomer, monomerToAtomIdMap);
    return {
      moleculeId: `mol${struct.atoms.get(globalAttachmentAtomId)?.fragment}`,
      atomId: `${attachmentAtomId}`
    };
  }
  serializeMonomerTemplate(templateId, monomer, fileContent) {
    const [,, monomerClass] = KetSerializer.getMonomerFactory()(monomer.monomerItem);
    const templateNameWithPrefix = setMonomerTemplatePrefix(templateId);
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
    fileContent.root.templates.push(getKetRef(templateNameWithPrefix));
  }
  serializeVariantMonomerTemplate(templateId, variantMonomer, fileContent) {
    const templateNameWithPrefix = setAmbiguousMonomerTemplatePrefix(templateId);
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
    fileContent.root.templates.push(getKetRef(templateNameWithPrefix));
    variantMonomer.monomers.forEach(monomer => {
      const monomerTemplateId = monomer.monomerItem.props.id ?? getMonomerUniqueKey(monomer.monomerItem);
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
      if (monomer instanceof Chem && monomerItem.props.isMicromoleculeFragment) {
        const atomIdMap = new Map();
        const bondIdMap = new Map();
        monomerItem.struct.mergeInto(struct, null, null, false, false, atomIdMap, null, null, null, null, null, bondIdMap);
        monomerToAtomIdMap.set(monomer, atomIdMap);
        monomerToBondIdMap.set(monomer, bondIdMap);
      } else {
        let templateId;
        const monomerKey = setMonomerPrefix(nextMonomerId);
        const position = switchIntoChemistryCoordSystem(new Vec2(monomer.position.x, monomer.position.y));
        monomerIdMap.set(monomer.id, nextMonomerId);
        if (monomer instanceof AmbiguousMonomer) {
          const ambiguousMonomerItem = monomer.variantMonomerItem;
          templateId = ambiguousMonomerItem.subtype + '_' + ambiguousMonomerItem.options.reduce((templateId, option) => templateId + '_' + option.templateId + '_' + (option.probability ?? option.ratio ?? ''), '');
        } else {
          templateId = monomerItem.props.id ?? getMonomerUniqueKey(monomerItem);
        }
        const {
          seqId,
          expanded,
          transformation
        } = monomerItem;
        const isExpandedDefined = expanded !== undefined;
        const isTransformationDefined = transformation !== undefined && Object.keys(transformation).length > 0;
        fileContent[monomerKey] = {
          type: monomer instanceof AmbiguousMonomer ? KetNodeType.AMBIGUOUS_MONOMER : KetNodeType.MONOMER,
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
            transformation: modifyTransformation(transformation)
          }),
          selected: needSetSelection && monomer.selected || undefined
        };
        fileContent.root.nodes.push(getKetRef(monomerKey));
        nextMonomerId++;
        if (monomer instanceof AmbiguousMonomer) {
          this.serializeVariantMonomerTemplate(templateId, monomer, fileContent);
        } else {
          this.serializeMonomerTemplate(templateId, monomer, fileContent);
        }
      }
    });
    drawingEntitiesManager.polymerBonds.forEach(polymerBond => {
      assert(polymerBond.secondMonomer);
      fileContent.root.connections.push({
        connectionType: polymerBond instanceof HydrogenBond ? KetConnectionType.HYDROGEN : KetConnectionType.SINGLE,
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
      if (!isNumber(globalAtomId) || !isNumber(monomerId)) {
        return;
      }
      fileContent.root.connections.push({
        connectionType: KetConnectionType.SINGLE,
        endpoint1: {
          monomerId: setMonomerPrefix(monomerId),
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
          if (isNumber(globalAtomId)) {
            moleculesSelection.atoms.push(globalAtomId);
          }
        }
      });
      drawingEntitiesManager.bonds.forEach(bond => {
        if (bond.selected) {
          const bondIdMap = monomerToBondIdMap.get(bond.firstAtom.monomer);
          const globalBondId = bondIdMap?.get(bond.bondIdInMicroMode);
          if (isNumber(globalBondId)) {
            moleculesSelection.bonds.push(globalBondId);
          }
        }
      });
    }
    drawingEntitiesManager.rxnArrows.forEach(rxnArrow => {
      const arrow = new RxnArrow({
        mode: rxnArrow.type,
        pos: [rxnArrow.startPosition, rxnArrow.endPosition],
        height: rxnArrow.height,
        initiallySelected: rxnArrow.initiallySelected,
        arrowId: rxnArrow.arrowId
      });
      struct.addRxnArrow(arrow);
    });
    drawingEntitiesManager.multitailArrows.forEach(multitailArrow => {
      const arrow = MultitailArrow.fromKetNode(multitailArrow.toKetNode());
      arrow.arrowId = multitailArrow.arrowId;
      struct.addMultitailArrow(arrow);
    });
    drawingEntitiesManager.rxnPluses.forEach(rxnPlus => {
      const micromoleculeRxnPlus = new RxnPlus({
        pp: rxnPlus.position,
        initiallySelected: rxnPlus.initiallySelected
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
      if (Atom.isHiddenLeavingGroupAtom(struct, atomId, false, true)) {
        struct.atoms.delete(atomId);
      }
    });
    struct.bonds.forEach((bond, bondId) => {
      if (Bond.isBondToHiddenLeavingGroup(struct, bond)) {
        struct.bonds.delete(bondId);
      }
    });
    struct.sgroups.forEach(sgroup => {
      const attachmentPoints = sgroup.getAttachmentPoints();
      const attachmentPointsToReplace = new Map();
      attachmentPoints.forEach(attachmentPoint => {
        if (isNumber(attachmentPoint.leaveAtomId) && Atom.isHiddenLeavingGroupAtom(struct, attachmentPoint.leaveAtomId, true, true)) {
          const attachmentPointClone = new SGroupAttachmentPoint(attachmentPoint.atomId, undefined, attachmentPoint.attachmentId, attachmentPoint.attachmentPointNumber);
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
  serialize(_struct, drawingEntitiesManager = new DrawingEntitiesManager(), selection, isBeautified = true,
  needSetSelectionToMacromolecules = false) {
    const struct = KetSerializer.removeLeavingGroupsFromConnectedAtoms(_struct);
    struct.enableInitiallySelected();
    const populatedStruct = populateStructWithSelection(struct, selection, true);
    MacromoleculesConverter.convertStructToDrawingEntities(populatedStruct, drawingEntitiesManager);
    const {
      serializedMacromolecules,
      micromoleculesStruct,
      moleculesSelection
    } = this.serializeMacromolecules(new Struct(), drawingEntitiesManager, needSetSelectionToMacromolecules);
    if (selection === undefined) {
      micromoleculesStruct.enableInitiallySelected();
    }
    if (needSetSelectionToMacromolecules) {
      populateStructWithSelection(micromoleculesStruct, moleculesSelection);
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
        KetcherLogger.error(`There is a ref for monomer template ${templateRef.$ref}, but template definition is not found`);
        return;
      }
      switch (template.type) {
        case KetTemplateType.MONOMER_TEMPLATE:
          {
            library.push(this.convertMonomerTemplateToLibraryItem(template));
            break;
          }
        case KetTemplateType.AMBIGUOUS_MONOMER_TEMPLATE:
          {
            const variantMonomerTemplate = template;
            const variantMonomerLibraryItem = {
              id: variantMonomerTemplate.id,
              label: variantMonomerTemplate.alias ?? '%',
              idtAliases: variantMonomerTemplate.idtAliases,
              isAmbiguous: true,
              monomers: createMonomersForVariantMonomer(variantMonomerTemplate, monomersLibrary, KetSerializer.getMonomerFactory()),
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

export { KetSerializer };
//# sourceMappingURL=ketSerializer.modern.js.map
