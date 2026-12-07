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

var simpleObject = require('../../../domain/entities/simpleObject.js');
var vec2 = require('../../../domain/entities/vec2.js');
var BaseOperation = require('./BaseOperation.js');
var OperationType = require('./OperationType.js');
require('lodash');
var toFixed = require('../../../utilities/toFixed.js');
require('../../../utilities/runAsyncAction.js');
require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
var getOrThrow = require('../../../utilities/getOrThrow.js');
require('../../../domain/entities/atom.js');
require('../../../domain/entities/bond.js');
require('../../../domain/constants/elements.js');
require('../../../domain/constants/element.types.js');
require('../../../domain/constants/generics.js');
require('../../../domain/constants/chains.js');
require('../../../domain/constants/monomers.js');
require('../../../domain/entities/fragment.js');
var scale = require('../../../domain/helpers/scale.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
require('../../../domain/entities/sgroup.js');
require('../../render/raphael-ext.js');
require('../../render/restruct/generalEnumTypes.js');
require('../../render/restruct/reatom.js');
require('../../../domain/entities/rxnArrow.js');
require('../../render/restruct/showHydrogenLabels.js');
require('../../render/renderers/constants.js');
require('svgpath');
require('../../render/render.constants.js');
require('../tools/Zoom.js');
require('../../render/restruct/rergroup.js');
require('../shared/constants.js');
require('paper');
var resimpleObject = require('../../render/restruct/resimpleObject.js');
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

class SimpleObjectAdd extends BaseOperation.BaseOperation {
  data;
  constructor(pos = [], mode = simpleObject.SimpleObjectMode.line, toCircle = false, id) {
    super(OperationType.OperationType.SIMPLE_OBJECT_ADD);
    this.data = {
      pos,
      mode,
      toCircle,
      id
    };
  }
  execute(restruct) {
    const struct = restruct.molecule;
    const item = new simpleObject.SimpleObject({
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
    restruct.simpleObjects.set(itemId, new resimpleObject["default"](item));
    const positions = [...this.data.pos];
    if (this.data.toCircle) {
      positions[1] = makeCircleFromEllipse(positions[0], positions[1]);
    }
    struct.simpleObjectSetPos(itemId, positions.map(p => new vec2.Vec2(p)));
    BaseOperation.BaseOperation.invalidateItem(restruct, 'simpleObjects', itemId, 1);
  }
  invert() {
    if (this.data.id === undefined) {
      throw new Error('SimpleObjectAdd: cannot invert before execute');
    }
    return new SimpleObjectDelete(this.data.id);
  }
}
class SimpleObjectDelete extends BaseOperation.BaseOperation {
  data;
  performed;
  constructor(id) {
    super(OperationType.OperationType.SIMPLE_OBJECT_DELETE);
    this.data = {
      id,
      pos: [],
      mode: simpleObject.SimpleObjectMode.line,
      toCircle: false
    };
    this.performed = false;
  }
  execute(restruct) {
    const struct = restruct.molecule;
    const item = getOrThrow.getOrThrow(struct.simpleObjects, this.data.id, `Simple object with id ${this.data.id} not found`);
    this.data.pos = item.pos;
    this.data.mode = item.mode;
    this.performed = true;
    restruct.markItemRemoved();
    restruct.clearVisel(getOrThrow.getOrThrow(restruct.simpleObjects, this.data.id, `ReSimpleObject with id ${this.data.id} not found`).visel);
    restruct.simpleObjects.delete(this.data.id);
    struct.simpleObjects.delete(this.data.id);
  }
  invert() {
    return new SimpleObjectAdd(this.data.pos, this.data.mode, this.data.toCircle, this.data.id);
  }
}
class SimpleObjectMove extends BaseOperation.BaseOperation {
  data;
  constructor(id, d, noinvalidate) {
    super(OperationType.OperationType.SIMPLE_OBJECT_MOVE);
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
    const item = getOrThrow.getOrThrow(struct.simpleObjects, id, `Simple object with id ${id} not found`);
    item.pos.forEach(p => p.add_(d));
    getOrThrow.getOrThrow(restruct.simpleObjects, id, `ReSimpleObject with id ${id} not found`).visel.translate(scale.Scale.modelToCanvas(d, restruct.render.options));
    this.data.d = d.negated();
    if (!this.data.noinvalidate) {
      BaseOperation.BaseOperation.invalidateItem(restruct, 'simpleObjects', id, 1);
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
  if (toFixed.toFixed(anchor.x) === toFixed.toFixed(item.pos[1].x)) {
    item.pos[1].x = anchor.x = current.x;
    current.x = previousPos1.x;
  }
  if (toFixed.toFixed(anchor.y) === toFixed.toFixed(item.pos[1].y)) {
    item.pos[1].y = anchor.y = current.y;
    current.y = previousPos1.y;
  }
  if (toFixed.toFixed(anchor.x) === toFixed.toFixed(item.pos[0].x)) {
    item.pos[0].x = anchor.x = current.x;
    current.x = previousPos0.x;
  }
  if (toFixed.toFixed(anchor.y) === toFixed.toFixed(item.pos[0].y)) {
    item.pos[0].y = anchor.y = current.y;
    current.y = previousPos0.y;
  }
}
class SimpleObjectResize extends BaseOperation.BaseOperation {
  data;
  constructor(id, d, current, anchor, noinvalidate, toCircle) {
    super(OperationType.OperationType.SIMPLE_OBJECT_RESIZE);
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
    const item = getOrThrow.getOrThrow(struct.simpleObjects, id, `Simple object with id ${id} not found`);
    const anchor = this.data.anchor;
    if (item.mode === simpleObject.SimpleObjectMode.ellipse) {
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
    } else if (item.mode === simpleObject.SimpleObjectMode.line && anchor) {
      const previousPos0 = item.pos[0].get_xy0();
      const previousPos1 = item.pos[1].get_xy0();
      if (toFixed.toFixed(anchor.x) === toFixed.toFixed(item.pos[1].x) && toFixed.toFixed(anchor.y) === toFixed.toFixed(item.pos[1].y)) {
        item.pos[1].x = anchor.x = current.x;
        current.x = previousPos1.x;
        item.pos[1].y = anchor.y = current.y;
        current.y = previousPos1.y;
      }
      if (toFixed.toFixed(anchor.x) === toFixed.toFixed(item.pos[0].x) && toFixed.toFixed(anchor.y) === toFixed.toFixed(item.pos[0].y)) {
        item.pos[0].x = anchor.x = current.x;
        current.x = previousPos0.x;
        item.pos[0].y = anchor.y = current.y;
        current.y = previousPos0.y;
      }
    } else if (item.mode === simpleObject.SimpleObjectMode.rectangle && anchor) {
      handleRectangleChangeWithAnchor(item, anchor, current);
    } else item.pos[1].add_(d);
    getOrThrow.getOrThrow(restruct.simpleObjects, id, `ReSimpleObject with id ${id} not found`).visel.translate(scale.Scale.modelToCanvas(d, restruct.render.options));
    this.data.d = d.negated();
    if (!this.data.noinvalidate) {
      BaseOperation.BaseOperation.invalidateItem(restruct, 'simpleObjects', id, 1);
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
  const diff = vec2.Vec2.diff(position1, position0);
  const min = Math.abs(diff.x) < Math.abs(diff.y) ? diff.x : diff.y;
  return new vec2.Vec2(position0.x + (diff.x > 0 ? 1 : -1) * Math.abs(min), position0.y + (diff.y > 0 ? 1 : -1) * Math.abs(min), 0);
}

exports.SimpleObjectAdd = SimpleObjectAdd;
exports.SimpleObjectDelete = SimpleObjectDelete;
exports.SimpleObjectMove = SimpleObjectMove;
exports.SimpleObjectResize = SimpleObjectResize;
exports.makeCircleFromEllipse = makeCircleFromEllipse;
//# sourceMappingURL=simpleObject.js.map
