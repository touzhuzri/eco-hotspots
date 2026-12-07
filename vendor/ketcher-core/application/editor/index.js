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

var utils$1 = require('./shared/utils.js');
require('./operations/atom/index.js');
require('./operations/bond/index.js');
require('../render/restruct/generalEnumTypes.js');
require('../../utilities/runAsyncAction.js');
require('../../utilities/KetcherLogger.js');
require('../../utilities/keynorm.js');
require('react-device-detect');
require('../../utilities/clipboardUtils.js');
var OperationType = require('./operations/OperationType.js');
require('./operations/descriptors.js');
require('../../domain/entities/fragment.js');
require('../../domain/entities/vec2.js');
require('../../domain/entities/atom.js');
require('../../domain/constants/elements.js');
require('../../domain/constants/element.types.js');
require('../../domain/constants/generics.js');
require('../../domain/constants/chains.js');
require('../../domain/constants/monomers.js');
require('../../domain/entities/bond.js');
require('../../domain/helpers/attachmentPointCalculations.js');
require('../../domain/entities/sgroup.js');
require('../../domain/entities/rxnArrow.js');
require('../../domain/entities/simpleObject.js');
require('lodash');
require('../../domain/entities/text.js');
require('../../domain/entities/Axis.js');
require('../formatters/types/ket.js');
require('../../domain/helpers/monomers.js');
require('../../domain/entities/multitailArrow.js');
var Zoom = require('./tools/Zoom.js');
require('../../domain/types/monomers.js');
require('../../domain/types/entities.js');
require('../../domain/entities/AmbiguousMonomer.js');
require('../../domain/entities/monomer-chains/types.js');
var types = require('./tools/types.js');
require('../../domain/entities/CoreAtom.js');
require('./operations/ifThen.js');
require('./operations/fragment.js');
require('./operations/fragmentStereoAtom.js');
require('../render/restruct/showHydrogenLabels.js');
require('../render/renderers/constants.js');
require('../render/raphael-ext.js');
require('svgpath');
require('../render/render.constants.js');
require('../render/restruct/reatom.js');
require('../render/restruct/rergroup.js');
var constants = require('./shared/constants.js');
require('paper');
require('lodash/fp');
require('../render/restruct/remultitailArrow.js');
require('../render/notifyRenderComplete.js');
require('d3');
var editorEvents = require('./editorEvents.js');
require('../../domain/AttachmentPoint.js');
require('../../domain/entities/CoreBond.js');
require('../render/renderers/BondPathRenderer/constants.js');
require('../render/renderers/ChemRenderer.js');
require('../render/renderers/PeptideRenderer.js');
require('../render/renderers/PhosphateRenderer.js');
require('../render/renderers/SugarRenderer.js');
require('../render/renderers/RNABaseRenderer.js');
require('../render/renderers/UnsplitNucleotideRenderer.js');
require('../render/renderers/SGroupRenderer.js');
require('../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.js');
require('../render/renderers/sequence/SequenceNodeRendererFactory.js');
require('../render/render.types.js');
require('./operations/rgroupAttachmentPoint/index.js');
var index$2 = require('./operations/sgroup/index.js');
var utils = require('./actions/utils.js');
var bond = require('./actions/bond.js');
var editor_types = require('./editor.types.js');
var Editor = require('./Editor.js');
var FlexMode = require('./modes/FlexMode.js');
var SequenceMode = require('./modes/SequenceMode.js');
var SnakeMode = require('./modes/SnakeMode.js');
var index$5 = require('./tools/index.js');

const vectorUtils = {
  fracAngle: utils$1["default"].fracAngle,
  calcAngle: utils$1["default"].calcAngle,
  degrees: utils$1["default"].degrees,
  calcNewAtomPos: utils$1["default"].calcNewAtomPos
};

Object.defineProperty(exports, 'OperationPriority', {
    enumerable: true,
    get: function () { return OperationType.OperationPriority; }
});
exports.OperationType = OperationType.OperationType;
Object.defineProperty(exports, 'SCROLL_POSITION', {
    enumerable: true,
    get: function () { return Zoom.SCROLL_POSITION; }
});
exports.ZoomTool = Zoom.ZoomTool;
Object.defineProperty(exports, 'MACROMOLECULES_BOND_TYPES', {
    enumerable: true,
    get: function () { return types.MACROMOLECULES_BOND_TYPES; }
});
Object.defineProperty(exports, 'ToolName', {
    enumerable: true,
    get: function () { return types.ToolName; }
});
exports.MonomerCodeToGroup = constants.MonomerCodeToGroup;
Object.defineProperty(exports, 'MonomerGroupCodes', {
    enumerable: true,
    get: function () { return constants.MonomerGroupCodes; }
});
Object.defineProperty(exports, 'MonomerGroups', {
    enumerable: true,
    get: function () { return constants.MonomerGroups; }
});
exports.SgContexts = constants.SgContexts;
exports.defaultBondThickness = constants.defaultBondThickness;
exports.selectionKeys = constants.selectionKeys;
exports.editorEvents = editorEvents.editorEvents;
exports.hotkeysConfiguration = editorEvents.hotkeysConfiguration;
exports.renderersEvents = editorEvents.renderersEvents;
exports.resetEditorEvents = editorEvents.resetEditorEvents;
exports.SGroupCreate = index$2.SGroupCreate;
exports.SGroupDelete = index$2.SGroupDelete;
exports.atomForNewBond = utils.atomForNewBond;
exports.atomGetAttr = utils.atomGetAttr;
exports.atomGetDegree = utils.atomGetDegree;
exports.atomGetPos = utils.atomGetPos;
exports.atomGetSGroups = utils.atomGetSGroups;
exports.findStereoAtoms = utils.findStereoAtoms;
exports.formatSelection = utils.formatSelection;
exports.getRelSGroupsBySelection = utils.getRelSGroupsBySelection;
exports.getSelectionFromStruct = utils.getSelectionFromStruct;
exports.isAttachmentBond = utils.isAttachmentBond;
exports.structSelection = utils.structSelection;
exports.bondChangingAction = bond.bondChangingAction;
exports.fromBondAddition = bond.fromBondAddition;
exports.fromBondFlipping = bond.fromBondFlipping;
exports.fromBondsAttrs = bond.fromBondsAttrs;
exports.fromBondsMerge = bond.fromBondsMerge;
exports.removeAttachmentPointFromSuperatom = bond.removeAttachmentPointFromSuperatom;
Object.defineProperty(exports, 'EditorType', {
    enumerable: true,
    get: function () { return editor_types.EditorType; }
});
exports.CoreEditor = Editor.CoreEditor;
exports.EditorClassName = Editor.EditorClassName;
exports.KETCHER_MACROMOLECULES_ROOT_NODE_SELECTOR = Editor.KETCHER_MACROMOLECULES_ROOT_NODE_SELECTOR;
exports.MonomerLibraryConvertError = Editor.MonomerLibraryConvertError;
exports.NATURAL_AMINO_ACID_MODIFICATION_TYPE = Editor.NATURAL_AMINO_ACID_MODIFICATION_TYPE;
exports.FlexMode = FlexMode.FlexMode;
exports.SequenceMode = SequenceMode.SequenceMode;
exports.SnakeMode = SnakeMode.SnakeMode;
exports.toolsMap = index$5.toolsMap;
exports.vectorUtils = vectorUtils;
//# sourceMappingURL=index.js.map
