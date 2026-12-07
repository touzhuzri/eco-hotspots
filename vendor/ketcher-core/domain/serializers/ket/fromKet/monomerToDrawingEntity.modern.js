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
import '../../../entities/atom.modern.js';
import '../../../constants/elements.modern.js';
import '../../../constants/element.types.modern.js';
import '../../../constants/generics.modern.js';
import '../../../constants/chains.modern.js';
import '../../../constants/monomers.modern.js';
import '../../../entities/bond.modern.js';
import '../../../entities/fragment.modern.js';
import '../../../../utilities/runAsyncAction.modern.js';
import '../../../../utilities/KetcherLogger.modern.js';
import '../../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../../utilities/clipboardUtils.modern.js';
import '../../../helpers/attachmentPointCalculations.modern.js';
import '../../../entities/sgroup.modern.js';
import { Vec2 } from '../../../entities/vec2.modern.js';
import '../../../entities/rxnArrow.modern.js';
import '../../../entities/simpleObject.modern.js';
import 'lodash';
import '../../../entities/text.modern.js';
import { switchIntoChemistryCoordSystem, modifyTransformation, setMonomerTemplatePrefix } from '../helpers.modern.js';
import '../../../entities/multitailArrow.modern.js';
import '../../../../application/editor/tools/Zoom.modern.js';
import '../../../types/monomers.modern.js';
import '../../../types/entities.modern.js';
import '../../../helpers/monomers.modern.js';
import '../../../entities/Axis.modern.js';
import '../../../entities/AmbiguousMonomer.modern.js';
import '../../../entities/monomer-chains/types.modern.js';
import '../../../../application/editor/tools/types.modern.js';
import '../../../entities/CoreAtom.modern.js';
import { getTemplateAttachmentPoints, convertMonomerTemplateToStruct, fillStructRgLabelsByMonomerTemplate } from './monomerTemplateUtils.modern.js';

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
  const position = switchIntoChemistryCoordSystem(new Vec2(node.position.x, node.position.y));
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
    attachmentPoints: getTemplateAttachmentPoints(template),
    seqId: seqid,
    ...(expanded !== undefined && {
      expanded
    }),
    ...(transformation !== undefined && {
      transformation: modifyTransformation(transformation)
    })
  }, position);
}
function createMonomersForVariantMonomer(variantMonomerTemplate, parsedFileContent, monomerFactory) {
  const monomerTemplates = variantMonomerTemplate.options.map(option => {
    return parsedFileContent[setMonomerTemplatePrefix(option.templateId)];
  });
  const monomers = monomerTemplates.map(monomerTemplate => {
    const monomerItem = {
      label: monomerTemplate.alias,
      expanded: false,
      struct: convertMonomerTemplateToStruct(monomerTemplate),
      props: templateToMonomerProps(monomerTemplate),
      attachmentPoints: getTemplateAttachmentPoints(monomerTemplate)
    };
    const [MonomerConstructor] = monomerFactory(monomerItem);
    fillStructRgLabelsByMonomerTemplate(monomerTemplate, monomerItem);
    return new MonomerConstructor(monomerItem, undefined, {
      generateId: false
    });
  });
  return monomers;
}
function variantMonomerToDrawingEntity(drawingEntitiesManager, node, template, parsedFileContent, monomerFactory) {
  const position = switchIntoChemistryCoordSystem(new Vec2(node.position.x, node.position.y));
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

export { createMonomersForVariantMonomer, monomerToDrawingEntity, templateToMonomerProps, variantMonomerToDrawingEntity };
//# sourceMappingURL=monomerToDrawingEntity.modern.js.map
