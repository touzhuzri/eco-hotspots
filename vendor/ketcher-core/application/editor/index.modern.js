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
import utils from './shared/utils.modern.js';
import './operations/atom/index.modern.js';
import './operations/bond/index.modern.js';
import '../render/restruct/generalEnumTypes.modern.js';
import '../../utilities/runAsyncAction.modern.js';
import '../../utilities/KetcherLogger.modern.js';
import '../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../utilities/clipboardUtils.modern.js';
export { OperationPriority, OperationType } from './operations/OperationType.modern.js';
import './operations/descriptors.modern.js';
import '../../domain/entities/fragment.modern.js';
import '../../domain/entities/vec2.modern.js';
import '../../domain/entities/atom.modern.js';
import '../../domain/constants/elements.modern.js';
import '../../domain/constants/element.types.modern.js';
import '../../domain/constants/generics.modern.js';
import '../../domain/constants/chains.modern.js';
import '../../domain/constants/monomers.modern.js';
import '../../domain/entities/bond.modern.js';
import '../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../domain/entities/sgroup.modern.js';
import '../../domain/entities/rxnArrow.modern.js';
import '../../domain/entities/simpleObject.modern.js';
import 'lodash';
import '../../domain/entities/text.modern.js';
import '../../domain/entities/Axis.modern.js';
import '../formatters/types/ket.modern.js';
import '../../domain/helpers/monomers.modern.js';
import '../../domain/entities/multitailArrow.modern.js';
export { SCROLL_POSITION, ZoomTool } from './tools/Zoom.modern.js';
import '../../domain/types/monomers.modern.js';
import '../../domain/types/entities.modern.js';
import '../../domain/entities/AmbiguousMonomer.modern.js';
import '../../domain/entities/monomer-chains/types.modern.js';
export { MACROMOLECULES_BOND_TYPES, ToolName } from './tools/types.modern.js';
import '../../domain/entities/CoreAtom.modern.js';
import './operations/ifThen.modern.js';
import './operations/fragment.modern.js';
import './operations/fragmentStereoAtom.modern.js';
import '../render/restruct/showHydrogenLabels.modern.js';
import '../render/renderers/constants.modern.js';
import '../render/raphael-ext.modern.js';
import 'svgpath';
import '../render/render.constants.modern.js';
import '../render/restruct/reatom.modern.js';
import '../render/restruct/rergroup.modern.js';
export { MonomerCodeToGroup, MonomerGroupCodes, MonomerGroups, SgContexts, defaultBondThickness, selectionKeys } from './shared/constants.modern.js';
import 'paper';
import 'lodash/fp';
import '../render/restruct/remultitailArrow.modern.js';
import '../render/notifyRenderComplete.modern.js';
import 'd3';
export { editorEvents, hotkeysConfiguration, renderersEvents, resetEditorEvents } from './editorEvents.modern.js';
import '../../domain/AttachmentPoint.modern.js';
import '../../domain/entities/CoreBond.modern.js';
import '../render/renderers/BondPathRenderer/constants.modern.js';
import '../render/renderers/ChemRenderer.modern.js';
import '../render/renderers/PeptideRenderer.modern.js';
import '../render/renderers/PhosphateRenderer.modern.js';
import '../render/renderers/SugarRenderer.modern.js';
import '../render/renderers/RNABaseRenderer.modern.js';
import '../render/renderers/UnsplitNucleotideRenderer.modern.js';
import '../render/renderers/SGroupRenderer.modern.js';
import '../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.modern.js';
import '../render/renderers/sequence/SequenceNodeRendererFactory.modern.js';
import '../render/render.types.modern.js';
import './operations/rgroupAttachmentPoint/index.modern.js';
export { SGroupCreate, SGroupDelete } from './operations/sgroup/index.modern.js';
export { atomForNewBond, atomGetAttr, atomGetDegree, atomGetPos, atomGetSGroups, findStereoAtoms, formatSelection, getRelSGroupsBySelection, getSelectionFromStruct, isAttachmentBond, structSelection } from './actions/utils.modern.js';
export { bondChangingAction, fromBondAddition, fromBondFlipping, fromBondsAttrs, fromBondsMerge, removeAttachmentPointFromSuperatom } from './actions/bond.modern.js';
export { EditorType } from './editor.types.modern.js';
export { CoreEditor, EditorClassName, KETCHER_MACROMOLECULES_ROOT_NODE_SELECTOR, MonomerLibraryConvertError, NATURAL_AMINO_ACID_MODIFICATION_TYPE } from './Editor.modern.js';
export { FlexMode } from './modes/FlexMode.modern.js';
export { SequenceMode } from './modes/SequenceMode.modern.js';
export { SnakeMode } from './modes/SnakeMode.modern.js';
export { toolsMap } from './tools/index.modern.js';

const vectorUtils = {
  fracAngle: utils.fracAngle,
  calcAngle: utils.calcAngle,
  degrees: utils.degrees,
  calcNewAtomPos: utils.calcNewAtomPos
};

export { vectorUtils };
//# sourceMappingURL=index.modern.js.map
