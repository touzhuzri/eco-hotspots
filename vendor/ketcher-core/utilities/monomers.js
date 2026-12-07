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

const HELM_ALIAS_FORMAT_ERROR_MESSAGE = 'The HELM alias must consist only of uppercase and lowercase letters, numbers, underscores (_), asterisks (*), square brackets ([]), parentheses (()), dots (.), and hyphens (-), spaces prohibited.';
const BILN_ALIAS_FORMAT_ERROR_MESSAGE = 'The BILN alias must consist only of uppercase and lowercase letters, numbers, hyphens (`-`), underscores (`_`), and asterisks (`*`).';
const HELM_ALIAS_MAX_LENGTH = 23;
const HELM_ALIAS_LENGTH_ERROR_MESSAGE = `The HELM alias must be no more than ${HELM_ALIAS_MAX_LENGTH} symbols long.`;
const IDT_ALIAS_SLASH_ERROR_MESSAGE = 'The slashes (`/`) can only be the first and last character of an IDT alias.';
const IDT_ALIAS_LENGTH_MAX = 10;
const IDT_ALIAS_LENGTH_ERROR_MESSAGE = `The maximum number of characters of an IDT alias without slashes (/) is ${IDT_ALIAS_LENGTH_MAX}.`;
const MONOMER_GROUP_TEMPLATE_NAME_MAX_LENGTH = 200;
const MONOMER_GROUP_TEMPLATE_NAME_MAX_LENGTH_ERROR_MESSAGE = `The monomer group template name must not exceed ${MONOMER_GROUP_TEMPLATE_NAME_MAX_LENGTH} characters.`;
const MODIFICATION_TYPES_MAX_LENGTH = 200;
const MODIFICATION_TYPES_EMPTY_ERROR_MESSAGE = "The modificationTypes couldn't be empty";
const DISALLOWED_MONOMER_MODIFICATION_TYPES = ['Ambiguous mixed peptide', 'Unknown peptide', 'Ambiguous alternative sugar', 'Ambiguous mixed sugar', 'Unknown sugar', 'Ambiguous mixed DNA base', 'Ambiguous mixed RNA base', 'Ambiguous mixed base', 'Unknown base', 'Ambiguous alternative phosphate', 'Ambiguous mixed phosphate', 'Unknown phosphate', 'Unknown unsplit nucleotide', 'Ambiguous alternative CHEM', 'Ambiguous mixed CHEM', 'Unknown CHEM', 'Unknown monomer', 'Molecule', 'Micromolecule'];
const DISALLOWED_MODIFICATION_TYPE_ERROR_MESSAGE = 'Monomers with an unknown, ambiguous, or molecule modification type cannot be added to the library.';
const disallowedModificationTypesSet = new Set(DISALLOWED_MONOMER_MODIFICATION_TYPES);
function getDisallowedModificationTypes(modificationTypes) {
  if (!Array.isArray(modificationTypes)) {
    return [];
  }
  return modificationTypes.filter(type => disallowedModificationTypesSet.has(type));
}
const HELM_ALIAS_REGEX = /^(?!.*\s)[A-Za-z0-9_*.[\]()-]+$/;
const BILN_ALIAS_REGEX = /^[A-Za-z0-9_*-]+$/;
function isValidIdtAlias(alias) {
  if (!alias) return true;
  const inner = alias.slice(1, -1);
  return !inner.includes('/');
}
function isValidIdtAliasLength(alias) {
  if (!alias) return true;
  const withoutSlashes = alias.replace(/^\//, '').replace(/\/$/, '');
  return withoutSlashes.length <= IDT_ALIAS_LENGTH_MAX;
}
function getTooLongIdtAliasEntries(idtAliases) {
  const {
    base,
    modifications
  } = idtAliases;
  return [{
    alias: 'base',
    value: base
  }, {
    alias: 'endpoint3',
    value: modifications?.endpoint3
  }, {
    alias: 'endpoint5',
    value: modifications?.endpoint5
  }, {
    alias: 'internal',
    value: modifications?.internal
  }].filter(entry => Boolean(entry.value)).filter(({
    value
  }) => !isValidIdtAliasLength(value));
}
function isValidHelmAlias(alias) {
  return HELM_ALIAS_REGEX.test(alias);
}
function isValidBilnAlias(alias) {
  return BILN_ALIAS_REGEX.test(alias);
}
function isValidHelmAliasLength(alias) {
  return alias.length <= HELM_ALIAS_MAX_LENGTH;
}
function isMonomerSgroupWithAttachmentPoints(monomer) {
  const sgroups = monomer.monomerItem.struct.sgroups;
  return monomer.monomerItem.props.isMicromoleculeFragment && sgroups.some(sgroup => sgroup.isSuperatomWithoutLabel);
}
function isValidModificationTypes(modificationTypes) {
  if (!modificationTypes || !Array.isArray(modificationTypes)) {
    return true;
  }
  if (modificationTypes.length === 0) {
    return true;
  }
  const trimmedTypes = modificationTypes.map(type => type.trim());
  const hasNonEmptyContent = trimmedTypes.some(type => type.length > 0);
  if (!hasNonEmptyContent) {
    return false;
  }
  const totalLength = trimmedTypes.reduce((sum, type) => sum + type.length, 0);
  if (totalLength > MODIFICATION_TYPES_MAX_LENGTH) {
    return false;
  }
  return true;
}

exports.BILN_ALIAS_FORMAT_ERROR_MESSAGE = BILN_ALIAS_FORMAT_ERROR_MESSAGE;
exports.DISALLOWED_MODIFICATION_TYPE_ERROR_MESSAGE = DISALLOWED_MODIFICATION_TYPE_ERROR_MESSAGE;
exports.DISALLOWED_MONOMER_MODIFICATION_TYPES = DISALLOWED_MONOMER_MODIFICATION_TYPES;
exports.HELM_ALIAS_FORMAT_ERROR_MESSAGE = HELM_ALIAS_FORMAT_ERROR_MESSAGE;
exports.HELM_ALIAS_LENGTH_ERROR_MESSAGE = HELM_ALIAS_LENGTH_ERROR_MESSAGE;
exports.HELM_ALIAS_MAX_LENGTH = HELM_ALIAS_MAX_LENGTH;
exports.IDT_ALIAS_LENGTH_ERROR_MESSAGE = IDT_ALIAS_LENGTH_ERROR_MESSAGE;
exports.IDT_ALIAS_LENGTH_MAX = IDT_ALIAS_LENGTH_MAX;
exports.IDT_ALIAS_SLASH_ERROR_MESSAGE = IDT_ALIAS_SLASH_ERROR_MESSAGE;
exports.MODIFICATION_TYPES_EMPTY_ERROR_MESSAGE = MODIFICATION_TYPES_EMPTY_ERROR_MESSAGE;
exports.MODIFICATION_TYPES_MAX_LENGTH = MODIFICATION_TYPES_MAX_LENGTH;
exports.MONOMER_GROUP_TEMPLATE_NAME_MAX_LENGTH = MONOMER_GROUP_TEMPLATE_NAME_MAX_LENGTH;
exports.MONOMER_GROUP_TEMPLATE_NAME_MAX_LENGTH_ERROR_MESSAGE = MONOMER_GROUP_TEMPLATE_NAME_MAX_LENGTH_ERROR_MESSAGE;
exports.getDisallowedModificationTypes = getDisallowedModificationTypes;
exports.getTooLongIdtAliasEntries = getTooLongIdtAliasEntries;
exports.isMonomerSgroupWithAttachmentPoints = isMonomerSgroupWithAttachmentPoints;
exports.isValidBilnAlias = isValidBilnAlias;
exports.isValidHelmAlias = isValidHelmAlias;
exports.isValidHelmAliasLength = isValidHelmAliasLength;
exports.isValidIdtAlias = isValidIdtAlias;
exports.isValidIdtAliasLength = isValidIdtAliasLength;
exports.isValidModificationTypes = isValidModificationTypes;
//# sourceMappingURL=monomers.js.map
