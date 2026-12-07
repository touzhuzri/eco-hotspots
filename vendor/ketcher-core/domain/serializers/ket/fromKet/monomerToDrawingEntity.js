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

require('../../../entities/atom.js');
require('../../../constants/elements.js');
require('../../../constants/element.types.js');
require('../../../constants/generics.js');
require('../../../constants/chains.js');
require('../../../constants/monomers.js');
require('../../../entities/bond.js');
require('../../../entities/fragment.js');
require('../../../../utilities/runAsyncAction.js');
require('../../../../utilities/KetcherLogger.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');
require('../../../helpers/attachmentPointCalculations.js');
require('../../../entities/sgroup.js');
var vec2 = require('../../../entities/vec2.js');
require('../../../entities/rxnArrow.js');
require('../../../entities/simpleObject.js');
require('lodash');
require('../../../entities/text.js');
var helpers = require('../helpers.js');
require('../../../entities/multitailArrow.js');
require('../../../../application/editor/tools/Zoom.js');
require('../../../types/monomers.js');
require('../../../types/entities.js');
require('../../../helpers/monomers.js');
require('../../../entities/Axis.js');
require('../../../entities/AmbiguousMonomer.js');
require('../../../entities/monomer-chains/types.js');
require('../../../../application/editor/tools/types.js');
require('../../../entities/CoreAtom.js');
var monomerTemplateUtils = require('./monomerTemplateUtils.js');

function templateToMonomerProps(template) {
  return {
    id: template.id,
    Name: template.fullName ?? template.name ?? template.alias ?? template.id,
    MonomerNaturalAnalogCode: template.naturalAnalogShort ?? '',
    MonomerNaturalAnalogThreeLettersCode: template.naturalAnalog ?? '',
    MonomerName: template.name ?? template.alias ?? template.id,
    MonomerFullName: template.fullName,
    MonomerType: template.classHELM,
    MonomerClass: template.class,
    MonomerCaps: {},
    idtAliases: template.idtAliases,
    unresolved: template.unresolved,
    modificationTypes: template.modificationTypes,
    ...(template.aliasHELM ? {
      aliasHELM: template.aliasHELM
    } : {}),
    ...(template.aliasBILN ? {
      aliasBILN: template.aliasBILN
    } : {}),
    ...(template.aliasAxoLabs ? {
      aliasAxoLabs: template.aliasAxoLabs
    } : {}),
    ...(template.aliasBILN ? {
      aliasBILN: template.aliasBILN
    } : {}),
    ...(template.hidden ? {
      hidden: template.hidden
    } : {})
  };
}
function monomerToDrawingEntity(node, template, struct, drawingEntitiesManager) {
  const position = helpers.switchIntoChemistryCoordSystem(new vec2.Vec2(node.position.x, node.position.y));
  const {
    alias,
    id
  } = template;
  const {
    seqid,
    expanded,
    transformation
  } = node;
  return drawingEntitiesManager.addMonomer({
    struct,
    label: alias ?? id,
    colorScheme: undefined,
    favorite: false,
    props: templateToMonomerProps(template),
    attachmentPoints: monomerTemplateUtils.getTemplateAttachmentPoints(template),
    seqId: seqid,
    ...(expanded !== undefined && {
      expanded
    }),
    ...(transformation !== undefined && {
      transformation: helpers.modifyTransformation(transformation)
    })
  }, position);
}
function createMonomersForVariantMonomer(variantMonomerTemplate, parsedFileContent, monomerFactory) {
  const monomerTemplates = variantMonomerTemplate.options.map(option => {
    return parsedFileContent[helpers.setMonomerTemplatePrefix(option.templateId)];
  });
  const monomers = monomerTemplates.map(monomerTemplate => {
    const monomerItem = {
      label: monomerTemplate.alias,
      expanded: false,
      struct: monomerTemplateUtils.convertMonomerTemplateToStruct(monomerTemplate),
      props: templateToMonomerProps(monomerTemplate),
      attachmentPoints: monomerTemplateUtils.getTemplateAttachmentPoints(monomerTemplate)
    };
    const [MonomerConstructor] = monomerFactory(monomerItem);
    monomerTemplateUtils.fillStructRgLabelsByMonomerTemplate(monomerTemplate, monomerItem);
    return new MonomerConstructor(monomerItem, undefined, {
      generateId: false
    });
  });
  return monomers;
}
function variantMonomerToDrawingEntity(drawingEntitiesManager, node, template, parsedFileContent, monomerFactory) {
  const position = helpers.switchIntoChemistryCoordSystem(new vec2.Vec2(node.position.x, node.position.y));
  const monomers = createMonomersForVariantMonomer(template, parsedFileContent, monomerFactory);
  return drawingEntitiesManager.addAmbiguousMonomer({
    monomers,
    id: template.id,
    subtype: template.subtype,
    label: node.alias,
    options: template.options,
    idtAliases: template.idtAliases,
    isAmbiguous: true,
    transformation: node.transformation
  }, position);
}

exports.createMonomersForVariantMonomer = createMonomersForVariantMonomer;
exports.monomerToDrawingEntity = monomerToDrawingEntity;
exports.templateToMonomerProps = templateToMonomerProps;
exports.variantMonomerToDrawingEntity = variantMonomerToDrawingEntity;
//# sourceMappingURL=monomerToDrawingEntity.js.map
