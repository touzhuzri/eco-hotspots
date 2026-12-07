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
import { SimpleObjectMode, SimpleObject } from '../../../domain/entities/simpleObject.modern.js';
import { Vec2 } from '../../../domain/entities/vec2.modern.js';
import { BaseOperation } from './BaseOperation.modern.js';
import { OperationType } from './OperationType.modern.js';
import 'lodash';
import { toFixed } from '../../../utilities/toFixed.modern.js';
import '../../../utilities/runAsyncAction.modern.js';
import '../../../utilities/KetcherLogger.modern.js';
import '../../../utilities/keynorm.modern.js';
import 'react-device-detect';
import '../../../utilities/clipboardUtils.modern.js';
import { getOrThrow } from '../../../utilities/getOrThrow.modern.js';
import '../../../domain/entities/atom.modern.js';
import '../../../domain/entities/bond.modern.js';
import '../../../domain/constants/elements.modern.js';
import '../../../domain/constants/element.types.modern.js';
import '../../../domain/constants/generics.modern.js';
import '../../../domain/constants/chains.modern.js';
import '../../../domain/constants/monomers.modern.js';
import '../../../domain/entities/fragment.modern.js';
import { Scale } from '../../../domain/helpers/scale.modern.js';
import '../../../domain/helpers/attachmentPointCalculations.modern.js';
import '../../../domain/entities/sgroup.modern.js';
import '../../render/raphael-ext.modern.js';
import '../../render/restruct/generalEnumTypes.modern.js';
import '../../render/restruct/reatom.modern.js';
import '../../../domain/entities/rxnArrow.modern.js';
import '../../render/restruct/showHydrogenLabels.modern.js';
import '../../render/renderers/constants.modern.js';
import 'svgpath';
import '../../render/render.constants.modern.js';
import '../tools/Zoom.modern.js';
import '../../render/restruct/rergroup.modern.js';
import '../shared/constants.modern.js';
import 'paper';
import ReSimpleObject from '../../render/restruct/resimpleObject.modern.js';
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

class SimpleObjectAdd extends BaseOperation {
  data;
  constructor(pos = [], mode = SimpleObjectMode.line, toCircle = false, id) {
    super(OperationType.SIMPLE_OBJECT_ADD);
    this.data = {
      pos,
      mode,
      toCircle,
      id
    };
  }
  execute(restruct) {
    const struct = restruct.molecule;
    const item = new SimpleObject({
      mode: this.data.mode
    });
    let itemId;
    if (this.data.id == null) {
      itemId = struct.simpleObjects.add(item);
      this.data.id = itemId;
    } else {
      itemId = this.data.id;
      struct.simpleObjects.set(itemId, item);
    }
    restruct.simpleObjects.set(itemId, new ReSimpleObject(item));
    const positions = [...this.data.pos];
    if (this.data.toCircle) {
      positions[1] = makeCircleFromEllipse(positions[0], positions[1]);
    }
    struct.simpleObjectSetPos(itemId, positions.map(p => new Vec2(p)));
    BaseOperation.invalidateItem(restruct, 'simpleObjects', itemId, 1);
  }
  invert() {
    if (this.data.id === undefined) {
      throw new Error('SimpleObjectAdd: cannot invert before execute');
    }
    return new SimpleObjectDelete(this.data.id);
  }
}
class SimpleObjectDelete extends BaseOperation {
  data;
  performed;
  constructor(id) {
    super(OperationType.SIMPLE_OBJECT_DELETE);
    this.data = {
      id,
      pos: [],
      mode: SimpleObjectMode.line,
      toCircle: false
    };
    this.performed = false;
  }
  execute(restruct) {
    const struct = restruct.molecule;
    const item = getOrThrow(struct.simpleObjects, this.data.id, `Simple object with id ${this.data.id} not found`);
    this.data.pos = item.pos;
    this.data.mode = item.mode;
    this.performed = true;
    restruct.markItemRemoved();
    restruct.clearVisel(getOrThrow(restruct.simpleObjects, this.data.id, `ReSimpleObject with id ${this.data.id} not found`).visel);
    restruct.simpleObjects.delete(this.data.id);
    struct.simpleObjects.delete(this.data.id);
  }
  invert() {
    return new SimpleObjectAdd(this.data.pos, this.data.mode, this.data.toCircle, this.data.id);
  }
}
class SimpleObjectMove extends BaseOperation {
  data;
  constructor(id, d, noinvalidate) {
    super(OperationType.SIMPLE_OBJECT_MOVE);
    this.data = {
      id,
      d,
      noinvalidate
    };
  }
  execute(restruct) {
    const struct = restruct.molecule;
    const id = this.data.id;
    const d = this.data.d;
    const item = getOrThrow(struct.simpleObjects, id, `Simple object with id ${id} not found`);
    item.pos.forEach(p => p.add_(d));
    getOrThrow(restruct.simpleObjects, id, `ReSimpleObject with id ${id} not found`).visel.translate(Scale.modelToCanvas(d, restruct.render.options));
    this.data.d = d.negated();
    if (!this.data.noinvalidate) {
      BaseOperation.invalidateItem(restruct, 'simpleObjects', id, 1);
    }
  }
  invert() {
    const move = new SimpleObjectMove(this.data.id, this.data.d, this.data.noinvalidate);
    move.data = this.data;
    return move;
  }
  isDummy() {
    const {
      d
    } = this.data;
    return d.x === 0 && d.y === 0;
  }
}
function handleRectangleChangeWithAnchor(item, anchor, current) {
  const previousPos0 = item.pos[0].get_xy0();
  const previousPos1 = item.pos[1].get_xy0();
  if (toFixed(anchor.x) === toFixed(item.pos[1].x)) {
    item.pos[1].x = anchor.x = current.x;
    current.x = previousPos1.x;
  }
  if (toFixed(anchor.y) === toFixed(item.pos[1].y)) {
    item.pos[1].y = anchor.y = current.y;
    current.y = previousPos1.y;
  }
  if (toFixed(anchor.x) === toFixed(item.pos[0].x)) {
    item.pos[0].x = anchor.x = current.x;
    current.x = previousPos0.x;
  }
  if (toFixed(anchor.y) === toFixed(item.pos[0].y)) {
    item.pos[0].y = anchor.y = current.y;
    current.y = previousPos0.y;
  }
}
class SimpleObjectResize extends BaseOperation {
  data;
  constructor(id, d, current, anchor, noinvalidate, toCircle) {
    super(OperationType.SIMPLE_OBJECT_RESIZE);
    this.data = {
      id,
      d,
      current,
      anchor,
      noinvalidate,
      toCircle
    };
  }
  execute(restruct) {
    const struct = restruct.molecule;
    const id = this.data.id;
    const d = this.data.d;
    const current = this.data.current;
    const item = getOrThrow(struct.simpleObjects, id, `Simple object with id ${id} not found`);
    const anchor = this.data.anchor;
    if (item.mode === SimpleObjectMode.ellipse) {
      if (anchor) {
        handleRectangleChangeWithAnchor(item, anchor, current);
      } else if (this.data.toCircle) {
        const previousPos1 = item.pos[1].get_xy0();
        const circlePoint = makeCircleFromEllipse(item.pos[0], current);
        item.pos[1].x = circlePoint.x;
        item.pos[1].y = circlePoint.y;
        this.data.current = previousPos1;
      } else {
        const previousPos1 = item.pos[1].get_xy0();
        item.pos[1].x = current.x;
        item.pos[1].y = current.y;
        this.data.current = previousPos1;
      }
    } else if (item.mode === SimpleObjectMode.line && anchor) {
      const previousPos0 = item.pos[0].get_xy0();
      const previousPos1 = item.pos[1].get_xy0();
      if (toFixed(anchor.x) === toFixed(item.pos[1].x) && toFixed(anchor.y) === toFixed(item.pos[1].y)) {
        item.pos[1].x = anchor.x = current.x;
        current.x = previousPos1.x;
        item.pos[1].y = anchor.y = current.y;
        current.y = previousPos1.y;
      }
      if (toFixed(anchor.x) === toFixed(item.pos[0].x) && toFixed(anchor.y) === toFixed(item.pos[0].y)) {
        item.pos[0].x = anchor.x = current.x;
        current.x = previousPos0.x;
        item.pos[0].y = anchor.y = current.y;
        current.y = previousPos0.y;
      }
    } else if (item.mode === SimpleObjectMode.rectangle && anchor) {
      handleRectangleChangeWithAnchor(item, anchor, current);
    } else item.pos[1].add_(d);
    getOrThrow(restruct.simpleObjects, id, `ReSimpleObject with id ${id} not found`).visel.translate(Scale.modelToCanvas(d, restruct.render.options));
    this.data.d = d.negated();
    if (!this.data.noinvalidate) {
      BaseOperation.invalidateItem(restruct, 'simpleObjects', id, 1);
    }
  }
  invert() {
    return new SimpleObjectResize(this.data.id, this.data.d, this.data.current, this.data.anchor, this.data.noinvalidate, this.data.toCircle);
  }
  isDummy() {
    const {
      d
    } = this.data;
    return d.x === 0 && d.y === 0;
  }
}
function makeCircleFromEllipse(position0, position1) {
  const diff = Vec2.diff(position1, position0);
  const min = Math.abs(diff.x) < Math.abs(diff.y) ? diff.x : diff.y;
  return new Vec2(position0.x + (diff.x > 0 ? 1 : -1) * Math.abs(min), position0.y + (diff.y > 0 ? 1 : -1) * Math.abs(min), 0);
}

export { SimpleObjectAdd, SimpleObjectDelete, SimpleObjectMove, SimpleObjectResize, makeCircleFromEllipse };
//# sourceMappingURL=simpleObject.modern.js.map
