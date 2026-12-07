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
var image = require('../../../constants/image.js');
var multitailArrow = require('../../../constants/multitailArrow.js');
require('../../../constants/chains.js');
require('../../../constants/monomers.js');
require('../../../entities/bond.js');
require('../../../entities/fragment.js');
require('../../../../utilities/runAsyncAction.js');
require('../../../../utilities/KetcherLogger.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');
var assert = require('../../../../utilities/assert.js');
var attachmentPointCalculations = require('../../../helpers/attachmentPointCalculations.js');
require('../../../entities/sgroup.js');
var vec2 = require('../../../entities/vec2.js');
require('../../../entities/rxnArrow.js');
require('../../../entities/simpleObject.js');
var struct = require('../../../entities/struct.js');
require('../../../entities/text.js');
require('../../../entities/Axis.js');
var _ = require('lodash');
require('../../../../application/formatters/types/ket.js');
require('../../../helpers/monomers.js');
require('../../../entities/multitailArrow.js');
var BaseMonomer = require('../../../entities/BaseMonomer.js');
var monomers = require('../../../types/monomers.js');
require('../../../types/entities.js');
require('../../../../application/editor/tools/Zoom.js');
require('../../../entities/AmbiguousMonomer.js');
require('../../../entities/monomer-chains/types.js');
require('../../../../application/editor/tools/types.js');
require('../../../entities/CoreAtom.js');
var moleculeToStruct = require('./moleculeToStruct.js');
var rxnToStruct = require('./rxnToStruct.js');
var simpleObjectToStruct = require('./simpleObjectToStruct.js');
var textToStruct = require('./textToStruct.js');
var imageToStruct = require('./imageToStruct.js');
var multitailArrowToStruct = require('./multitailArrowToStruct.js');
var rgroupToStruct = require('./rgroupToStruct.js');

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
function fillMonomerTemplateStruct(ket) {
  const resultingStruct = new struct.Struct();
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
      normalizedLabel = monomers.AttachmentPointName.R1;
    } else if (attachmentPoint.type === 'right') {
      normalizedLabel = monomers.AttachmentPointName.R2;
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
  assert.assert(atom);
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
  } = BaseMonomer.BaseMonomer.getAttachmentPointDictFromMonomerDefinition(attachmentPoints);
  monomerItem.struct.initHalfBonds();
  monomerItem.struct.initNeighbors();
  attachmentPoints?.forEach((attachmentPoint, attachmentPointIndex) => {
    const firstAtomInLeavingGroup = attachmentPoint.leavingGroup?.atoms[0];
    const leavingGroupAtomId = _.isNumber(firstAtomInLeavingGroup) ? firstAtomInLeavingGroup : attachmentPoint.attachmentAtom;
    const leavingGroupAtom = monomerItem.struct.atoms.get(leavingGroupAtomId);
    if (!leavingGroupAtom) {
      return;
    }
    leavingGroupAtom.rglabel = 0 | 1 << Number((attachmentPoint.label ? attachmentPoint.label : attachmentPointsList[attachmentPointIndex]).replace('R', '')) - 1;
    assert.assert(monomerItem.props.MonomerCaps);
    monomerItem.props.MonomerCaps[attachmentPointCalculations.getAttachmentPointLabelWithBinaryShift(Number(leavingGroupAtom.rglabel))] = getLeavingGroupLabelWithHydrogens(monomerItem.struct, leavingGroupAtomId);
  });
}

exports.convertMonomerTemplateToStruct = convertMonomerTemplateToStruct;
exports.fillMonomerTemplateStruct = fillMonomerTemplateStruct;
exports.fillStructRgLabelsByMonomerTemplate = fillStructRgLabelsByMonomerTemplate;
exports.getLeavingGroupLabelWithHydrogens = getLeavingGroupLabelWithHydrogens;
exports.getTemplateAttachmentPoints = getTemplateAttachmentPoints;
exports.normalizeTemplateAttachmentPoints = normalizeTemplateAttachmentPoints;
//# sourceMappingURL=monomerTemplateUtils.js.map
