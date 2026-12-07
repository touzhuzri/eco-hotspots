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

var sgroup = require('../../../entities/sgroup.js');
var vec2 = require('../../../entities/vec2.js');
var helpers = require('../helpers.js');
var customQuery = require('../../../constants/customQuery.js');
require('../../../constants/elements.js');
require('../../../constants/element.types.js');
require('../../../constants/generics.js');
require('../../../constants/chains.js');
require('../../../constants/monomers.js');
var attachmentPointCalculations = require('../../../helpers/attachmentPointCalculations.js');
var _ = require('lodash');
var ifDef = require('../../../../utilities/ifDef.js');
require('../../../../utilities/runAsyncAction.js');
require('../../../../utilities/KetcherLogger.js');
require('../../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../../utilities/clipboardUtils.js');

function assertCustomQueryLength(customQuery$1, context) {
  if (customQuery$1.length > customQuery.CUSTOM_QUERY_MAX_LENGTH) {
    throw new Error(`${context} custom query exceeds the maximum allowed length of ${customQuery.CUSTOM_QUERY_MAX_LENGTH} characters (got ${customQuery$1.length})`);
  }
}
function fromRlabel(rg) {
  const res = [];
  let rgi;
  let val;
  for (rgi = 0; rgi < 32; rgi++) {
    if (rg & 1 << rgi) {
      val = rgi + 1;
      res.push(val);
    }
  }
  return res;
}
function moleculeToKet(struct, monomer) {
  const body = {
    atoms: Array.from(struct.atoms.values()).map(atom => {
      if (atom.label === 'R#' && !monomer) return rglabelToKet(atom);
      return atomToKet(atom, monomer);
    })
  };
  if (struct.bonds.size !== 0) {
    body.bonds = Array.from(struct.bonds.values()).map(bondToKet);
  }
  if (struct.sgroups.size !== 0) {
    body.sgroups = Array.from(struct.sgroups.values()).map(sGroup => sgroupToKet(struct, sGroup));
  }
  const fragment = struct.frags.get(0);
  if (fragment) {
    ifDef.ifDef(body, 'stereoFlagPosition', fragment.stereoFlagPosition, null);
    if (fragment.properties) {
      body.properties = fragment.properties;
    }
  }
  return {
    type: 'molecule',
    ...body
  };
}
function atomToKet(source, monomer) {
  const result = {};
  if (source.label !== 'L#') {
    ifDef.ifDef(result, 'label', source.label === 'R#' && monomer ? monomer.monomerItem.props.MonomerCaps?.[attachmentPointCalculations.getAttachmentPointLabelWithBinaryShift(source.rglabel ?? 0)] : source.label);
    ifDef.ifDef(result, 'mapping', source.aam, 0);
  } else if (source.atomList) {
    result.type = 'atom-list';
    ifDef.ifDef(result, 'elements', source.atomList.labelList());
    ifDef.ifDef(result, 'notList', source.atomList.notList, false);
  }
  ifDef.ifDef(result, 'alias', source.alias);
  const position = helpers.switchIntoChemistryCoordSystem(new vec2.Vec2(source.pp.x, source.pp.y, source.pp.z));
  ifDef.ifDef(result, 'location', [position.x, position.y, position.z]);
  ifDef.ifDef(result, 'charge', source.charge);
  ifDef.ifDef(result, 'explicitValence', source.explicitValence, -1);
  ifDef.ifDef(result, 'isotope', source.isotope);
  ifDef.ifDef(result, 'radical', source.radical, 0);
  ifDef.ifDef(result, 'attachmentPoints', source.attachmentPoints, 0);
  ifDef.ifDef(result, 'cip', source.cip, '');
  ifDef.ifDef(result, 'selected', source.getInitiallySelected());
  ifDef.ifDef(result, 'stereoLabel', source.stereoLabel, null);
  ifDef.ifDef(result, 'stereoParity', source.stereoParity, 0);
  ifDef.ifDef(result, 'ringBondCount', source.ringBondCount, 0);
  ifDef.ifDef(result, 'substitutionCount', source.substitutionCount, 0);
  ifDef.ifDef(result, 'unsaturatedAtom', !!source.unsaturatedAtom, false);
  ifDef.ifDef(result, 'hCount', source.hCount, 0);
  if (Object.values(source.queryProperties).some(property => property !== null)) {
    if (typeof source.queryProperties.customQuery === 'string') {
      assertCustomQueryLength(source.queryProperties.customQuery, 'Atom');
    }
    result.queryProperties = {};
    const queryProperties = result.queryProperties;
    Object.keys(source.queryProperties).forEach(name => {
      ifDef.ifDef(queryProperties, name, source.queryProperties[name]);
    });
  }
  ifDef.ifDef(result, 'invRet', source.invRet, 0);
  ifDef.ifDef(result, 'exactChangeFlag', !!source.exactChangeFlag, false);
  ifDef.ifDef(result, 'implicitHCount', source.implicitHCount);
  return result;
}
function rglabelToKet(source) {
  const result = {
    type: 'rg-label'
  };
  const position = helpers.switchIntoChemistryCoordSystem(new vec2.Vec2(source.pp.x, source.pp.y, source.pp.z));
  ifDef.ifDef(result, 'location', [position.x, position.y, position.z]);
  ifDef.ifDef(result, 'attachmentPoints', source.attachmentPoints, 0);
  const refsToRGroups = fromRlabel(source.rglabel ?? 0).map(rgnumber => `rg-${rgnumber}`);
  ifDef.ifDef(result, '$refs', refsToRGroups);
  ifDef.ifDef(result, 'selected', source.getInitiallySelected());
  return result;
}
function bondToKet(source) {
  const result = {};
  if (source.customQuery) {
    assertCustomQueryLength(source.customQuery, 'Bond');
    ifDef.ifDef(result, 'atoms', [source.begin, source.end]);
    ifDef.ifDef(result, 'customQuery', source.customQuery);
  } else {
    ifDef.ifDef(result, 'type', source.type);
    ifDef.ifDef(result, 'atoms', [source.begin, source.end]);
    ifDef.ifDef(result, 'stereo', source.stereo, 0);
    ifDef.ifDef(result, 'topology', source.topology, 0);
    ifDef.ifDef(result, 'center', source.reactingCenterStatus, 0);
    ifDef.ifDef(result, 'cip', source.cip, '');
  }
  ifDef.ifDef(result, 'selected', source.getInitiallySelected());
  return result;
}
function sgroupToKet(struct, source) {
  const result = {};
  ifDef.ifDef(result, 'type', source.type);
  ifDef.ifDef(result, 'atoms', source.atoms);
  switch (source.type) {
    case 'MUL':
      {
        ifDef.ifDef(result, 'mul', source.data.mul || 1);
        break;
      }
    case 'SRU':
      {
        ifDef.ifDef(result, 'subscript', source.data.subscript || 'n');
        ifDef.ifDef(result, 'connectivity', source.data.connectivity.toUpperCase() || 'HT');
        break;
      }
    case 'COP':
      {
        ifDef.ifDef(result, 'subtype', source.data.subtype ? source.data.subtype.toUpperCase() : null);
        ifDef.ifDef(result, 'connectivity', source.data.connectivity.toUpperCase() || 'HT');
        break;
      }
    case 'SUP':
      {
        ifDef.ifDef(result, 'name', source.data.name || '');
        ifDef.ifDef(result, 'expanded', source.data.expanded);
        ifDef.ifDef(result, 'id', source.id);
        ifDef.ifDef(result, 'class', source.data.class);
        ifDef.ifDef(result, 'attachmentPoints', source.getAttachmentPoints().map(sgroupAttachmentPointToKet), []);
        break;
      }
    case 'DAT':
      {
        const data = source.data;
        ifDef.ifDef(result, 'placement', data.absolute, true);
        ifDef.ifDef(result, 'display', data.attached, false);
        ifDef.ifDef(result, 'context', data.context);
        ifDef.ifDef(result, 'fieldName', data.fieldName);
        ifDef.ifDef(result, 'fieldData', data.fieldValue);
        ifDef.ifDef(result, 'bonds', sgroup.SGroup.getBonds(struct, source));
        break;
      }
  }
  return result;
}
function sgroupAttachmentPointToKet(source) {
  const result = {};
  ifDef.ifDef(result, 'attachmentAtom', source.atomId);
  ifDef.ifDef(result, 'leavingAtom', source.leaveAtomId);
  ifDef.ifDef(result, 'attachmentId', _.isNumber(source.attachmentPointNumber) ? source.attachmentPointNumber.toString() : source.attachmentId);
  return result;
}

exports.moleculeToKet = moleculeToKet;
//# sourceMappingURL=moleculeToKet.js.map
