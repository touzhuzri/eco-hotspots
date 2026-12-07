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

var vec2 = require('../../domain/entities/vec2.js');
var _ = require('lodash');
require('../../utilities/runAsyncAction.js');
require('../../utilities/KetcherLogger.js');
require('../../utilities/keynorm.js');
require('react-device-detect');
require('../../utilities/clipboardUtils.js');
var getOrThrow = require('../../utilities/getOrThrow.js');
var raphaelRender = require('./raphaelRender.js');
var coordinates = require('../editor/shared/coordinates.js');

const renderCache = new Map();
let previousOptions;
const MIN_ATTACHMENT_POINT_SIZE = 8;
const attachmentPointRegExp = /^R[1-8]$/;
class RenderStruct {
  static prepareStruct(struct) {
    if (struct.sgroups.size > 0) {
      const newStruct = struct.clone();
      convertAllSGroupAttachmentPointsToRGroupAttachmentPoints(newStruct);
      if (!newStruct.sgroups.get(0)?.isSuperatomWithoutLabel) {
        newStruct.sgroups.delete(0);
      }
      return newStruct;
    }
    return struct;
  }
  static removeSmallAttachmentPointLabelsInModal(render, options = {}) {
    if (!options.labelInMonomerConnectionsModal) {
      return;
    }
    render.ctab.atoms.forEach(atom => {
      if (!atom.label) {
        return;
      }
      const isAttachmentPointAtom = attachmentPointRegExp.test(atom.label.text);
      if (!isAttachmentPointAtom) {
        return;
      }
      const isSmall = atom.label.path.node.getBoundingClientRect().width < MIN_ATTACHMENT_POINT_SIZE;
      if (isSmall) {
        atom.label.path.node.remove();
      }
    });
  }
  static render(wrapperElement, struct, options = {}) {
    if (wrapperElement && struct) {
      const {
        cachePrefix = '',
        needCache = true,
        wrapperDimensions,
        ...renderOptions
      } = options;
      const cacheKey = `${cachePrefix}${struct.name}`;
      if (!_.isEqual(previousOptions, options)) {
        renderCache.clear();
        previousOptions = options;
      }
      const cachedSvg = renderCache.get(cacheKey);
      if (needCache && cachedSvg !== undefined) {
        wrapperElement.innerHTML = cachedSvg;
        return;
      }
      const preparedStruct = this.prepareStruct(struct.clone());
      preparedStruct.initHalfBonds();
      preparedStruct.initNeighbors();
      preparedStruct.setImplicitHydrogen();
      preparedStruct.markFragments();
      const structureSize = preparedStruct.getCoordBoundingBox();
      const structureSizeInPixels = coordinates.Coordinates.modelToCanvas(new vec2.Vec2(structureSize.max.x - structureSize.min.x, structureSize.max.y - structureSize.min.y));
      const wrapperElementBoundingRect = wrapperDimensions || {
        width: wrapperElement.getBoundingClientRect().width,
        height: wrapperElement.getBoundingClientRect().height
      };
      const isStructureLessThanWrapper = structureSizeInPixels.x < wrapperElementBoundingRect.width && structureSizeInPixels.y < wrapperElementBoundingRect.height;
      const structureRectangleSize = Math.max(structureSizeInPixels.x, structureSizeInPixels.y);
      const svgSize = isStructureLessThanWrapper ? Math.min(structureRectangleSize, wrapperElementBoundingRect.width, wrapperElementBoundingRect.height) : undefined;
      const extendedOptions = {
        autoScale: true,
        ...renderOptions
      };
      if (window.isPolymerEditorTurnedOn) {
        extendedOptions.fontsz = 30;
        extendedOptions.fontszsub = 20;
        extendedOptions.width = svgSize;
        extendedOptions.height = svgSize;
      }
      const rnd = new raphaelRender.Render(wrapperElement, extendedOptions);
      if (!window.isPolymerEditorTurnedOn) {
        preparedStruct.rescale();
      }
      rnd.setMolecule(preparedStruct);
      if (window.isPolymerEditorTurnedOn) {
        rnd.paper.canvas.style.overflow = 'visible';
      }
      this.removeSmallAttachmentPointLabelsInModal(rnd, options);
      if (needCache) {
        renderCache.set(cacheKey, rnd.clientArea.innerHTML);
      }
    }
  }
}
function convertAllSGroupAttachmentPointsToRGroupAttachmentPoints(struct) {
  struct.sgroups.forEach(sgroup => {
    if (sgroup.isSuperatomWithoutLabel) {
      return;
    }
    sgroup.getAttachmentPoints().forEach(attachmentPoint => {
      const attachmentPointAtom = getOrThrow.getOrThrow(struct.atoms, attachmentPoint.atomId, `Atom with id ${attachmentPoint.atomId} not found in struct while converting sgroup attachment points`);
      attachmentPointAtom.setRGAttachmentPointForDisplayPurpose();
      const rgroupAttachmentPoint = attachmentPoint.convertToRGroupAttachmentPointForDisplayPurpose(attachmentPoint.atomId);
      struct.rgroupAttachmentPoints.add(rgroupAttachmentPoint);
    });
  });
}

exports.RenderStruct = RenderStruct;
//# sourceMappingURL=renderStruct.js.map
