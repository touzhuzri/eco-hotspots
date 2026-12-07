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
import '../operations/atom/index.modern.js';
import '../operations/bond/index.modern.js';
import '../../render/restruct/generalEnumTypes.modern.js';
import '../../../utilities/runAsyncAction.modern.js';
import '../../../utilities/KetcherLogger.modern.js';
import '../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../utilities/clipboardUtils.modern.js';
import '../operations/OperationType.modern.js';
import '../operations/descriptors.modern.js';
import { EnhancedFlagMove } from '../operations/EnhancedFlagMove.modern.js';
import { EnhancedFlagClear } from '../operations/EnhancedFlagClear.modern.js';
import '../operations/ifThen.modern.js';
import '../operations/fragment.modern.js';
import '../operations/fragmentStereoAtom.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/helpers/attachmentPointCalculations.modern.js';
import { Vec2 } from '../../../domain/entities/vec2.modern.js';
import '../../../domain/constants/elements.modern.js';
import '../../../domain/constants/element.types.modern.js';
import '../../../domain/constants/chains.modern.js';
import '../../../domain/constants/monomers.modern.js';
import '../../../domain/entities/rxnArrow.modern.js';
import { flipPointByCenter, rotateDelta } from '../shared/utils.modern.js';
import '../../render/restruct/showHydrogenLabels.modern.js';
import '../../render/renderers/constants.modern.js';
import '../../render/raphael-ext.modern.js';
import 'svgpath';
import '../../../domain/entities/atom.modern.js';
import '../../render/render.constants.modern.js';
import 'lodash';
import { Bond } from '../../../domain/entities/bond.modern.js';
import { Fragment } from '../../../domain/entities/fragment.modern.js';
import '../../../domain/entities/sgroup.modern.js';
import { MonomerMicromolecule } from '../../../domain/entities/monomerMicromolecule.modern.js';
import '../../render/restruct/reatom.modern.js';
import '../tools/Zoom.modern.js';
import '../../render/restruct/rergroup.modern.js';
import '../shared/constants.modern.js';
import 'paper';
import '../../../domain/entities/simpleObject.modern.js';
import 'lodash/fp';
import '../../render/restruct/remultitailArrow.modern.js';
import '../../render/notifyRenderComplete.modern.js';
import 'd3';
import '../editorEvents.modern.js';
import '../../../domain/AttachmentPoint.modern.js';
import '../../../domain/entities/text.modern.js';
import '../../../domain/entities/Axis.modern.js';
import '../../formatters/types/ket.modern.js';
import '../../../domain/helpers/monomers.modern.js';
import '../../../domain/entities/multitailArrow.modern.js';
import '../../../domain/types/monomers.modern.js';
import '../../../domain/types/entities.modern.js';
import '../../../domain/entities/AmbiguousMonomer.modern.js';
import '../../../domain/entities/monomer-chains/types.modern.js';
import '../tools/types.modern.js';
import '../../../domain/entities/CoreAtom.modern.js';
import '../../../domain/entities/CoreBond.modern.js';
import '../../render/renderers/BondPathRenderer/constants.modern.js';
import '../../render/renderers/ChemRenderer.modern.js';
import '../../render/renderers/PeptideRenderer.modern.js';
import '../../render/renderers/PhosphateRenderer.modern.js';
import '../../render/renderers/SugarRenderer.modern.js';
import '../../render/renderers/RNABaseRenderer.modern.js';
import '../../render/renderers/UnsplitNucleotideRenderer.modern.js';
import '../../render/renderers/SGroupRenderer.modern.js';
import '../../render/renderers/PolymerBondRenderer/PolymerBondRendererFactory.modern.js';
import '../../render/renderers/sequence/SequenceNodeRendererFactory.modern.js';
import '../../render/render.types.modern.js';
import '../operations/rgroupAttachmentPoint/index.modern.js';
import { RxnArrowMove } from '../operations/rxn/RxnArrowMove.modern.js';
import { RxnArrowRotate } from '../operations/rxn/RxnArrowRotate.modern.js';
import { RxnPlusMove } from '../operations/rxn/plus/RxnPlusMove.modern.js';
import '../operations/sgroup/index.modern.js';
import { TextMove } from '../operations/Text/TextMove.modern.js';
import { FlipMonomerOperation } from '../operations/monomer/FlipMonomerOperation.modern.js';
import { structSelection, getRelSGroupsBySelection } from './utils.modern.js';
import { Action } from './action.modern.js';
import { BondAttr } from '../operations/bond/BondAttr.modern.js';
import { AtomMove } from '../operations/atom/AtomMove.modern.js';
import { SGroupDataMove } from '../operations/sgroup/SGroupDataMove.modern.js';

function fromFlip(reStruct, selection, flipDirection, center) {
  const action = new Action();
  const structToFlip = selection ?? structSelection(reStruct.molecule);
  action.mergeWith(fromStructureFlip(reStruct, structToFlip, flipDirection, center));
  if (structToFlip.rxnArrows) {
    action.mergeWith(fromRxnArrowFlip(reStruct, structToFlip.rxnArrows, flipDirection, center));
  }
  if (structToFlip.rxnPluses) {
    action.mergeWith(fromRxnPlusFlip(reStruct, structToFlip.rxnPluses, flipDirection, center));
  }
  if (structToFlip.texts) {
    action.mergeWith(fromTextFlip(reStruct, structToFlip.texts, flipDirection, center));
  }
  if (structToFlip.enhancedFlags) {
    action.mergeWith(fromEnhancedFlagsFlip(reStruct, structToFlip.enhancedFlags));
  }
  return action;
}
function fromRxnArrowFlip(reStruct, rxnArrowIds, flipDirection, center) {
  const action = new Action();
  rxnArrowIds.forEach(arrowId => {
    const rxnArrow = reStruct.molecule.rxnArrows.get(arrowId);
    if (!rxnArrow) {
      return;
    }
    const [start, end] = rxnArrow.pos;
    const oxAngle = end.sub(start).oxAngle();
    const oyAngle = oxAngle - Math.PI / 2;
    const rotateAngle = flipDirection === 'vertical' ? -2 * oxAngle : -2 * oyAngle;
    action.addOp(new RxnArrowRotate(arrowId, rotateAngle, rxnArrow.center()));
    const difference = flipPointByCenter(rxnArrow.center(), center, flipDirection);
    action.addOp(new RxnArrowMove(arrowId, difference));
  });
  return action.perform(reStruct);
}
function fromRxnPlusFlip(reStruct, rxnPlusIds, flipDirection, center) {
  const action = new Action();
  rxnPlusIds.forEach(plusId => {
    const rxnPlus = reStruct.molecule.rxnPluses.get(plusId);
    if (!rxnPlus) {
      return;
    }
    const difference = flipPointByCenter(rxnPlus.pp, center, flipDirection);
    action.addOp(new RxnPlusMove(plusId, difference));
  });
  return action.perform(reStruct);
}
function fromTextFlip(reStruct, textIds, flipDirection, center) {
  const action = new Action();
  textIds.forEach(textId => {
    const text = reStruct.molecule.texts.get(textId);
    if (!text) {
      return;
    }
    const textMiddleLeft = text.pos[0];
    const textMiddleRight = text.pos[2];
    const textCenter = Vec2.centre(textMiddleLeft, textMiddleRight);
    const difference = flipPointByCenter(textCenter, center, flipDirection);
    action.addOp(new TextMove(textId, difference));
  });
  return action.perform(reStruct);
}
function fromEnhancedFlagsFlip(reStruct, enhancedFlagIds, _flipDirection, _center) {
  const action = new Action();
  enhancedFlagIds.forEach(flagId => {
    const frId = flagId;
    const frag = reStruct.molecule.frags.get(frId);
    if (!frag) {
      return;
    }
    action.addOp(new EnhancedFlagClear(flagId));
  });
  return action.perform(reStruct);
}
const flipBonds = (bondIds, struct, action) => {
  bondIds.forEach(bondId => {
    const bond = struct.bonds.get(bondId);
    if (!bond) {
      return;
    }
    if (bond.type !== Bond.PATTERN.TYPE.SINGLE) {
      return;
    }
    if (bond.stereo === Bond.PATTERN.STEREO.UP) {
      action.addOp(new BondAttr(bondId, 'stereo', Bond.PATTERN.STEREO.DOWN));
      return;
    }
    if (bond.stereo === Bond.PATTERN.STEREO.DOWN) {
      action.addOp(new BondAttr(bondId, 'stereo', Bond.PATTERN.STEREO.UP));
    }
  });
};
function fromStructureFlip(reStruct, selection, flipDirection, center) {
  const struct = reStruct.molecule;
  const action = new Action();
  const sGroups = getRelSGroupsBySelection(struct, selection?.atoms ?? []);
  const monomerSGroups = [];
  sGroups.forEach(sg => {
    if (sg instanceof MonomerMicromolecule) {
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
      const difference = flipPointByCenter(monomerSGroup.pp, center, flipDirection);
      action.addOp(new AtomMove(atomId, difference));
      return;
    }
    const difference = flipPointByCenter(atom.pp, center, flipDirection);
    action.addOp(new AtomMove(atomId, difference));
  });
  sGroups.forEach(sGroup => {
    if (!sGroup.pp) {
      return;
    }
    const difference = flipPointByCenter(sGroup.pp, center, flipDirection);
    action.addOp(new SGroupDataMove(sGroup.id, difference));
    if (sGroup instanceof MonomerMicromolecule && hasExpandedMonomer) {
      action.addOp(new FlipMonomerOperation({
        id: sGroup.id,
        value: flipDirection
      }));
    }
  });
  if (selection?.bonds) {
    flipBonds(selection.bonds, struct, action);
  }
  return action.perform(reStruct);
}
function fromRotate(restruct, selection, center, angle) {
  const struct = restruct.molecule;
  const action = new Action();
  if (!selection) {
    selection = structSelection(struct);
  }
  if (selection.atoms) {
    const sgroups = getRelSGroupsBySelection(struct, selection.atoms);
    const monomerSGroups = [];
    sgroups.forEach(sg => {
      if (sg instanceof MonomerMicromolecule) {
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
        action.addOp(new AtomMove(aid, rotateDelta(monomerSGroup.pp, center, angle)));
        return;
      }
      action.addOp(new AtomMove(aid, rotateDelta(atom.pp, center, angle)));
    });
    if (!selection.sgroupData) {
      sgroups.forEach(sg => {
        if (!sg.pp) {
          return;
        }
        action.addOp(new SGroupDataMove(sg.id, rotateDelta(sg.pp, center, angle)));
      });
    }
  }
  if (selection.rxnArrows) {
    selection.rxnArrows.forEach(arrowId => {
      action.addOp(new RxnArrowRotate(arrowId, angle, center));
    });
  }
  if (selection.rxnPluses) {
    selection.rxnPluses.forEach(pid => {
      const plus = struct.rxnPluses.get(pid);
      if (!plus) return;
      action.addOp(new RxnPlusMove(pid, rotateDelta(plus.pp, center, angle)));
    });
  }
  if (selection.texts) {
    selection.texts.forEach(textId => {
      const text = struct.texts.get(textId);
      if (!text) return;
      action.addOp(new TextMove(textId, rotateDelta(text.position, center, angle)));
    });
  }
  if (selection.sgroupData) {
    selection.sgroupData.forEach(did => {
      const data = struct.sgroups.get(did);
      if (!data?.pp) return;
      action.addOp(new SGroupDataMove(did, rotateDelta(data.pp, center, angle)));
    });
  }
  if (selection.enhancedFlags) {
    selection.enhancedFlags.forEach(flagId => {
      const frId = flagId;
      const frag = restruct.molecule.frags.get(frId);
      if (!frag) return;
      action.addOp(new EnhancedFlagMove(flagId, rotateDelta(frag.stereoFlagPosition || Fragment.getDefaultStereoFlagPosition(restruct.molecule, frId), center, angle)));
    });
  }
  return action.perform(restruct);
}

export { flipBonds, fromFlip, fromRotate };
//# sourceMappingURL=rotate.modern.js.map
