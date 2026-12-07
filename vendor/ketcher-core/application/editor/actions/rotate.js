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

require('../operations/atom/index.js');
require('../operations/bond/index.js');
require('../../render/restruct/generalEnumTypes.js');
require('../../../utilities/runAsyncAction.js');
require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
require('../operations/OperationType.js');
require('../operations/descriptors.js');
var EnhancedFlagMove = require('../operations/EnhancedFlagMove.js');
var EnhancedFlagClear = require('../operations/EnhancedFlagClear.js');
require('../operations/ifThen.js');
require('../operations/fragment.js');
require('../operations/fragmentStereoAtom.js');
require('../../../domain/constants/generics.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
var vec2 = require('../../../domain/entities/vec2.js');
require('../../../domain/constants/elements.js');
require('../../../domain/constants/element.types.js');
require('../../../domain/constants/chains.js');
require('../../../domain/constants/monomers.js');
require('../../../domain/entities/rxnArrow.js');
var utils$1 = require('../shared/utils.js');
require('../../render/restruct/showHydrogenLabels.js');
require('../../render/renderers/constants.js');
require('../../render/raphael-ext.js');
require('svgpath');
require('../../../domain/entities/atom.js');
require('../../render/render.constants.js');
require('lodash');
var bond = require('../../../domain/entities/bond.js');
var fragment = require('../../../domain/entities/fragment.js');
require('../../../domain/entities/sgroup.js');
var monomerMicromolecule = require('../../../domain/entities/monomerMicromolecule.js');
require('../../render/restruct/reatom.js');
require('../tools/Zoom.js');
require('../../render/restruct/rergroup.js');
require('../shared/constants.js');
require('paper');
require('../../../domain/entities/simpleObject.js');
require('lodash/fp');
require('../../render/restruct/remultitailArrow.js');
require('../../render/notifyRenderComplete.js');
require('d3');
require('../editorEvents.js');
require('../../../domain/AttachmentPoint.js');
require('../../../domain/entities/text.js');
require('../../../domain/entities/Axis.js');
require('../../formatters/types/ket.js');
require('../../../domain/helpers/monomers.js');
require('../../../domain/entities/multitailArrow.js');
require('../../../domain/types/monomers.js');
require('../../../domain/types/entities.js');
require('../../../domain/entities/AmbiguousMonomer.js');
require('../../../domain/entities/monomer-chains/types.js');
require('../tools/types.js');
require('../../../domain/entities/CoreAtom.js');
require('../../../domain/entities/CoreBond.js');
require('../../render/renderers/BondPathRenderer/constants.js');
require('../../render/renderers/ChemRenderer.js');
require('../../render/renderers/PeptideRenderer.js');
require('../../render/renderers/PhosphateRenderer.js');
require('../../render/renderers/SugarRenderer.js');
require('../../render/renderers/RNABaseRenderer.js');
require('../../render/renderers/UnsplitNucleotideRenderer.js');
require('../../render/renderers/SGroupRenderer.js');
require('../../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.js');
require('../../render/renderers/sequence/SequenceNodeRendererFactory.js');
require('../../render/render.types.js');
require('../operations/rgroupAttachmentPoint/index.js');
var RxnArrowMove = require('../operations/rxn/RxnArrowMove.js');
var RxnArrowRotate = require('../operations/rxn/RxnArrowRotate.js');
var RxnPlusMove = require('../operations/rxn/plus/RxnPlusMove.js');
require('../operations/sgroup/index.js');
var TextMove = require('../operations/Text/TextMove.js');
var FlipMonomerOperation = require('../operations/monomer/FlipMonomerOperation.js');
var utils = require('./utils.js');
var action = require('./action.js');
var BondAttr = require('../operations/bond/BondAttr.js');
var AtomMove = require('../operations/atom/AtomMove.js');
var SGroupDataMove = require('../operations/sgroup/SGroupDataMove.js');

function fromFlip(reStruct, selection, flipDirection, center) {
  const action$1 = new action.Action();
  const structToFlip = selection ?? utils.structSelection(reStruct.molecule);
  action$1.mergeWith(fromStructureFlip(reStruct, structToFlip, flipDirection, center));
  if (structToFlip.rxnArrows) {
    action$1.mergeWith(fromRxnArrowFlip(reStruct, structToFlip.rxnArrows, flipDirection, center));
  }
  if (structToFlip.rxnPluses) {
    action$1.mergeWith(fromRxnPlusFlip(reStruct, structToFlip.rxnPluses, flipDirection, center));
  }
  if (structToFlip.texts) {
    action$1.mergeWith(fromTextFlip(reStruct, structToFlip.texts, flipDirection, center));
  }
  if (structToFlip.enhancedFlags) {
    action$1.mergeWith(fromEnhancedFlagsFlip(reStruct, structToFlip.enhancedFlags));
  }
  return action$1;
}
function fromRxnArrowFlip(reStruct, rxnArrowIds, flipDirection, center) {
  const action$1 = new action.Action();
  rxnArrowIds.forEach(arrowId => {
    const rxnArrow = reStruct.molecule.rxnArrows.get(arrowId);
    if (!rxnArrow) {
      return;
    }
    const [start, end] = rxnArrow.pos;
    const oxAngle = end.sub(start).oxAngle();
    const oyAngle = oxAngle - Math.PI / 2;
    const rotateAngle = flipDirection === 'vertical' ? -2 * oxAngle : -2 * oyAngle;
    action$1.addOp(new RxnArrowRotate.RxnArrowRotate(arrowId, rotateAngle, rxnArrow.center()));
    const difference = utils$1.flipPointByCenter(rxnArrow.center(), center, flipDirection);
    action$1.addOp(new RxnArrowMove.RxnArrowMove(arrowId, difference));
  });
  return action$1.perform(reStruct);
}
function fromRxnPlusFlip(reStruct, rxnPlusIds, flipDirection, center) {
  const action$1 = new action.Action();
  rxnPlusIds.forEach(plusId => {
    const rxnPlus = reStruct.molecule.rxnPluses.get(plusId);
    if (!rxnPlus) {
      return;
    }
    const difference = utils$1.flipPointByCenter(rxnPlus.pp, center, flipDirection);
    action$1.addOp(new RxnPlusMove.RxnPlusMove(plusId, difference));
  });
  return action$1.perform(reStruct);
}
function fromTextFlip(reStruct, textIds, flipDirection, center) {
  const action$1 = new action.Action();
  textIds.forEach(textId => {
    const text = reStruct.molecule.texts.get(textId);
    if (!text) {
      return;
    }
    const textMiddleLeft = text.pos[0];
    const textMiddleRight = text.pos[2];
    const textCenter = vec2.Vec2.centre(textMiddleLeft, textMiddleRight);
    const difference = utils$1.flipPointByCenter(textCenter, center, flipDirection);
    action$1.addOp(new TextMove.TextMove(textId, difference));
  });
  return action$1.perform(reStruct);
}
function fromEnhancedFlagsFlip(reStruct, enhancedFlagIds, _flipDirection, _center) {
  const action$1 = new action.Action();
  enhancedFlagIds.forEach(flagId => {
    const frId = flagId;
    const frag = reStruct.molecule.frags.get(frId);
    if (!frag) {
      return;
    }
    action$1.addOp(new EnhancedFlagClear.EnhancedFlagClear(flagId));
  });
  return action$1.perform(reStruct);
}
const flipBonds = (bondIds, struct, action) => {
  bondIds.forEach(bondId => {
    const bond$1 = struct.bonds.get(bondId);
    if (!bond$1) {
      return;
    }
    if (bond$1.type !== bond.Bond.PATTERN.TYPE.SINGLE) {
      return;
    }
    if (bond$1.stereo === bond.Bond.PATTERN.STEREO.UP) {
      action.addOp(new BondAttr.BondAttr(bondId, 'stereo', bond.Bond.PATTERN.STEREO.DOWN));
      return;
    }
    if (bond$1.stereo === bond.Bond.PATTERN.STEREO.DOWN) {
      action.addOp(new BondAttr.BondAttr(bondId, 'stereo', bond.Bond.PATTERN.STEREO.UP));
    }
  });
};
function fromStructureFlip(reStruct, selection, flipDirection, center) {
  const struct = reStruct.molecule;
  const action$1 = new action.Action();
  const sGroups = utils.getRelSGroupsBySelection(struct, selection?.atoms ?? []);
  const monomerSGroups = [];
  sGroups.forEach(sg => {
    if (sg instanceof monomerMicromolecule.MonomerMicromolecule) {
      monomerSGroups.push(sg);
    }
  });
  const hasExpandedMonomer = monomerSGroups.some(sg => sg.isExpanded());
  const atomIdToMonomerSGroup = new Map();
  monomerSGroups.forEach(sg => {
    sg.atoms.forEach(aid => atomIdToMonomerSGroup.set(aid, sg));
  });
  selection?.atoms?.forEach(atomId => {
    const atom = struct.atoms.get(atomId);
    if (!atom) {
      return;
    }
    const monomerSGroup = atomIdToMonomerSGroup.get(atomId);
    if (monomerSGroup && !hasExpandedMonomer) {
      if (!monomerSGroup.pp) {
        return;
      }
      const difference = utils$1.flipPointByCenter(monomerSGroup.pp, center, flipDirection);
      action$1.addOp(new AtomMove.AtomMove(atomId, difference));
      return;
    }
    const difference = utils$1.flipPointByCenter(atom.pp, center, flipDirection);
    action$1.addOp(new AtomMove.AtomMove(atomId, difference));
  });
  sGroups.forEach(sGroup => {
    if (!sGroup.pp) {
      return;
    }
    const difference = utils$1.flipPointByCenter(sGroup.pp, center, flipDirection);
    action$1.addOp(new SGroupDataMove.SGroupDataMove(sGroup.id, difference));
    if (sGroup instanceof monomerMicromolecule.MonomerMicromolecule && hasExpandedMonomer) {
      action$1.addOp(new FlipMonomerOperation.FlipMonomerOperation({
        id: sGroup.id,
        value: flipDirection
      }));
    }
  });
  if (selection?.bonds) {
    flipBonds(selection.bonds, struct, action$1);
  }
  return action$1.perform(reStruct);
}
function fromRotate(restruct, selection, center, angle) {
  const struct = restruct.molecule;
  const action$1 = new action.Action();
  if (!selection) {
    selection = utils.structSelection(struct);
  }
  if (selection.atoms) {
    const sgroups = utils.getRelSGroupsBySelection(struct, selection.atoms);
    const monomerSGroups = [];
    sgroups.forEach(sg => {
      if (sg instanceof monomerMicromolecule.MonomerMicromolecule) {
        monomerSGroups.push(sg);
      }
    });
    const hasExpandedMonomer = monomerSGroups.some(sg => sg.isExpanded());
    const atomIdToMonomerSGroup = new Map();
    monomerSGroups.forEach(sg => {
      sg.atoms.forEach(aid => atomIdToMonomerSGroup.set(aid, sg));
    });
    selection.atoms.forEach(aid => {
      const atom = struct.atoms.get(aid);
      if (!atom) return;
      const monomerSGroup = atomIdToMonomerSGroup.get(aid);
      if (monomerSGroup && !hasExpandedMonomer) {
        if (!monomerSGroup.pp) return;
        action$1.addOp(new AtomMove.AtomMove(aid, utils$1.rotateDelta(monomerSGroup.pp, center, angle)));
        return;
      }
      action$1.addOp(new AtomMove.AtomMove(aid, utils$1.rotateDelta(atom.pp, center, angle)));
    });
    if (!selection.sgroupData) {
      sgroups.forEach(sg => {
        if (!sg.pp) {
          return;
        }
        action$1.addOp(new SGroupDataMove.SGroupDataMove(sg.id, utils$1.rotateDelta(sg.pp, center, angle)));
      });
    }
  }
  if (selection.rxnArrows) {
    selection.rxnArrows.forEach(arrowId => {
      action$1.addOp(new RxnArrowRotate.RxnArrowRotate(arrowId, angle, center));
    });
  }
  if (selection.rxnPluses) {
    selection.rxnPluses.forEach(pid => {
      const plus = struct.rxnPluses.get(pid);
      if (!plus) return;
      action$1.addOp(new RxnPlusMove.RxnPlusMove(pid, utils$1.rotateDelta(plus.pp, center, angle)));
    });
  }
  if (selection.texts) {
    selection.texts.forEach(textId => {
      const text = struct.texts.get(textId);
      if (!text) return;
      action$1.addOp(new TextMove.TextMove(textId, utils$1.rotateDelta(text.position, center, angle)));
    });
  }
  if (selection.sgroupData) {
    selection.sgroupData.forEach(did => {
      const data = struct.sgroups.get(did);
      if (!data?.pp) return;
      action$1.addOp(new SGroupDataMove.SGroupDataMove(did, utils$1.rotateDelta(data.pp, center, angle)));
    });
  }
  if (selection.enhancedFlags) {
    selection.enhancedFlags.forEach(flagId => {
      const frId = flagId;
      const frag = restruct.molecule.frags.get(frId);
      if (!frag) return;
      action$1.addOp(new EnhancedFlagMove.EnhancedFlagMove(flagId, utils$1.rotateDelta(frag.stereoFlagPosition || fragment.Fragment.getDefaultStereoFlagPosition(restruct.molecule, frId), center, angle)));
    });
  }
  return action$1.perform(restruct);
}

exports.flipBonds = flipBonds;
exports.fromFlip = fromFlip;
exports.fromRotate = fromRotate;
//# sourceMappingURL=rotate.js.map
