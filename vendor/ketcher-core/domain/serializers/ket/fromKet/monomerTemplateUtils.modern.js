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
import { IMAGE_SERIALIZE_KEY } from '../../../constants/image.modern.js';
import { MULTITAIL_ARROW_SERIALIZE_KEY } from '../../../constants/multitailArrow.modern.js';
import '../../../constants/chains.modern.js';
import '../../../constants/monomers.modern.js';
import '../../../entities/bond.modern.js';
import '../../../entities/fragment.modern.js';
import '../../../../utilities/runAsyncAction.modern.js';
import '../../../../utilities/KetcherLogger.modern.js';
import '../../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../../utilities/clipboardUtils.modern.js';
import { assert } from '../../../../utilities/assert.modern.js';
import { getAttachmentPointLabelWithBinaryShift } from '../../../helpers/attachmentPointCalculations.modern.js';
import '../../../entities/sgroup.modern.js';
import { Vec2 } from '../../../entities/vec2.modern.js';
import '../../../entities/rxnArrow.modern.js';
import '../../../entities/simpleObject.modern.js';
import { Struct } from '../../../entities/struct.modern.js';
import '../../../entities/text.modern.js';
import '../../../entities/Axis.modern.js';
import { isNumber } from 'lodash';
import '../../../../application/formatters/types/ket.modern.js';
import '../../../helpers/monomers.modern.js';
import '../../../entities/multitailArrow.modern.js';
import { BaseMonomer } from '../../../entities/BaseMonomer.modern.js';
import { AttachmentPointName } from '../../../types/monomers.modern.js';
import '../../../types/entities.modern.js';
import '../../../../application/editor/tools/Zoom.modern.js';
import '../../../entities/AmbiguousMonomer.modern.js';
import '../../../entities/monomer-chains/types.modern.js';
import '../../../../application/editor/tools/types.modern.js';
import '../../../entities/CoreAtom.modern.js';
import { moleculeToStruct } from './moleculeToStruct.modern.js';
import { rxnToStruct } from './rxnToStruct.modern.js';
import { simpleObjectToStruct } from './simpleObjectToStruct.modern.js';
import { textToStruct } from './textToStruct.modern.js';
import { imageToStruct } from './imageToStruct.modern.js';
import { multitailArrowToStruct } from './multitailArrowToStruct.modern.js';
import { rgroupToStruct } from './rgroupToStruct.modern.js';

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
function fillMonomerTemplateStruct(ket) {
  const resultingStruct = new Struct();
  const nodes = ket.root.nodes;
  Object.keys(nodes).forEach(i => {
    if (nodes[i].type) parseNode(nodes[i], resultingStruct);else if (nodes[i].$ref) parseNode(ket[nodes[i].$ref], resultingStruct);
  });
  resultingStruct.name = ket.header?.moleculeName ?? '';
  return resultingStruct;
}
function normalizeTemplateAttachmentPoints(template) {
  const attachmentPointsDict = template.attachmentPointsDict;
  if (!attachmentPointsDict) {
    return template.attachmentPoints;
  }
  return Object.entries(attachmentPointsDict).map(([key, attachmentPoint]) => {
    let normalizedLabel;
    if (attachmentPoint.type === 'left') {
      normalizedLabel = AttachmentPointName.R1;
    } else if (attachmentPoint.type === 'right') {
      normalizedLabel = AttachmentPointName.R2;
    } else {
      normalizedLabel = undefined;
    }
    return {
      ...attachmentPoint,
      label: attachmentPoint.label ?? key,
      ...(normalizedLabel ? {
        type: attachmentPoint.type
      } : {})
    };
  });
}
function getTemplateAttachmentPoints(template) {
  const attachmentPoints = normalizeTemplateAttachmentPoints(template) ?? [];
  return template.unresolved ? attachmentPoints.map((_, index) => {
    return {
      attachmentAtom: index,
      leavingGroup: {
        atoms: []
      }
    };
  }) : attachmentPoints;
}
function convertMonomerTemplateToStruct(template) {
  const attachmentPoints = getTemplateAttachmentPoints(template) ?? [];
  return fillMonomerTemplateStruct({
    root: {
      nodes: [{
        $ref: 'mol0'
      }]
    },
    mol0: {
      ...template,
      type: 'molecule',
      atoms: template.unresolved ? attachmentPoints?.map((_, index) => {
        return {
          label: 'C',
          location: [index, index, index]
        };
      }) : template.atoms,
      bonds: template.unresolved ? attachmentPoints?.map((_, index) => {
        if (index === attachmentPoints.length - 1) {
          return {
            type: 1,
            atoms: [0, attachmentPoints.length - 1]
          };
        }
        return {
          type: 1,
          atoms: [index, index + 1]
        };
      }) : template.bonds,
      attachmentPoints
    },
    header: {
      moleculeName: template.fullName
    }
  });
}
function getLeavingGroupLabelWithHydrogens(struct, atomId) {
  const atom = struct.atoms.get(atomId);
  assert(atom);
  struct.calcImplicitHydrogen(atomId);
  const implicitHydrogenCount = atom.implicitH;
  if (implicitHydrogenCount <= 0) {
    return atom.label;
  }
  const hydrogenCountSuffix = implicitHydrogenCount > 1 ? String(implicitHydrogenCount) : '';
  return `${atom.label}H${hydrogenCountSuffix}`;
}
function fillStructRgLabelsByMonomerTemplate(template, monomerItem) {
  if (monomerItem.props.unresolved) {
    return;
  }
  const attachmentPoints = getTemplateAttachmentPoints(template);
  const {
    attachmentPointsList
  } = BaseMonomer.getAttachmentPointDictFromMonomerDefinition(attachmentPoints);
  monomerItem.struct.initHalfBonds();
  monomerItem.struct.initNeighbors();
  attachmentPoints?.forEach((attachmentPoint, attachmentPointIndex) => {
    const firstAtomInLeavingGroup = attachmentPoint.leavingGroup?.atoms[0];
    const leavingGroupAtomId = isNumber(firstAtomInLeavingGroup) ? firstAtomInLeavingGroup : attachmentPoint.attachmentAtom;
    const leavingGroupAtom = monomerItem.struct.atoms.get(leavingGroupAtomId);
    if (!leavingGroupAtom) {
      return;
    }
    leavingGroupAtom.rglabel = 0 | 1 << Number((attachmentPoint.label ? attachmentPoint.label : attachmentPointsList[attachmentPointIndex]).replace('R', '')) - 1;
    assert(monomerItem.props.MonomerCaps);
    monomerItem.props.MonomerCaps[getAttachmentPointLabelWithBinaryShift(Number(leavingGroupAtom.rglabel))] = getLeavingGroupLabelWithHydrogens(monomerItem.struct, leavingGroupAtomId);
  });
}

export { convertMonomerTemplateToStruct, fillMonomerTemplateStruct, fillStructRgLabelsByMonomerTemplate, getLeavingGroupLabelWithHydrogens, getTemplateAttachmentPoints, normalizeTemplateAttachmentPoints };
//# sourceMappingURL=monomerTemplateUtils.modern.js.map
