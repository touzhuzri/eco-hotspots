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
import { Vec2 } from '../../domain/entities/vec2.modern.js';
import { Scale } from '../../domain/helpers/scale.modern.js';
import '../../domain/constants/generics.modern.js';
import '../../domain/helpers/attachmentPointCalculations.modern.js';

const canvasToView = (point, render) => {
  const offset = new Vec2(render.viewBox.minX, render.viewBox.minY);
  return point.sub(offset).scaled(render.options.zoom);
};
const modelToView = (vector, render) => {
  const pointInCanvas = Scale.modelToCanvas(vector, render.options);
  return canvasToView(pointInCanvas, render);
};
const viewToCanvas = (point, render) => {
  const offset = new Vec2(render.viewBox.minX, render.viewBox.minY);
  return point.scaled(1 / render.options.zoom).add(offset);
};
const pageToView = (event, renderClientArea) => {
  const {
    top: offsetTop,
    left: offsetLeft
  } = renderClientArea.getBoundingClientRect();
  return new Vec2(event.clientX - offsetLeft, event.clientY - offsetTop);
};
const pageToCanvas = (event, render) => {
  const pointInViewBox = pageToView(event, render.clientArea);
  return viewToCanvas(pointInViewBox, render);
};
const pageToModel = (event, render) => {
  const pointInCanvas = pageToCanvas(event, render);
  return Scale.canvasToModel(pointInCanvas, render.options);
};
const CoordinateTransformation = {
  modelToView,
  canvasToView,
  viewToCanvas,
  pageToCanvas,
  pageToModel
};

export { CoordinateTransformation };
//# sourceMappingURL=coordinateTransformation.modern.js.map
