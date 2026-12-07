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
import { Vec2 } from './vec2.modern.js';
import { BaseMicromoleculeEntity } from './BaseMicromoleculeEntity.modern.js';

var RxnArrowMode;
(function (RxnArrowMode) {
  RxnArrowMode["OpenAngle"] = "open-angle";
  RxnArrowMode["FilledTriangle"] = "filled-triangle";
  RxnArrowMode["FilledBow"] = "filled-bow";
  RxnArrowMode["DashedOpenAngle"] = "dashed-open-angle";
  RxnArrowMode["Failed"] = "failed";
  RxnArrowMode["Retrosynthetic"] = "retrosynthetic";
  RxnArrowMode["BothEndsFilledTriangle"] = "both-ends-filled-triangle";
  RxnArrowMode["EquilibriumFilledTriangle"] = "equilibrium-filled-triangle";
  RxnArrowMode["EquilibriumFilledHalfBow"] = "equilibrium-filled-half-bow";
  RxnArrowMode["EquilibriumOpenAngle"] = "equilibrium-open-angle";
  RxnArrowMode["UnbalancedEquilibriumFilledHalfBow"] = "unbalanced-equilibrium-filled-half-bow";
  RxnArrowMode["UnbalancedEquilibriumOpenHalfAngle"] = "unbalanced-equilibrium-open-half-angle";
  RxnArrowMode["UnbalancedEquilibriumLargeFilledHalfBow"] = "unbalanced-equilibrium-large-filled-half-bow";
  RxnArrowMode["UnbalancedEquilibriumFilledHalfTriangle"] = "unbalanced-equilibrium-filled-half-triangle";
  RxnArrowMode["EllipticalArcFilledBow"] = "elliptical-arc-arrow-filled-bow";
  RxnArrowMode["EllipticalArcFilledTriangle"] = "elliptical-arc-arrow-filled-triangle";
  RxnArrowMode["EllipticalArcOpenAngle"] = "elliptical-arc-arrow-open-angle";
  RxnArrowMode["EllipticalArcOpenHalfAngle"] = "elliptical-arc-arrow-open-half-angle";
})(RxnArrowMode || (RxnArrowMode = {}));
class RxnArrow extends BaseMicromoleculeEntity {
  mode;
  pos;
  height;
  arrowId;
  static isElliptical(arrow) {
    return [RxnArrowMode.EllipticalArcFilledBow, RxnArrowMode.EllipticalArcFilledTriangle, RxnArrowMode.EllipticalArcOpenHalfAngle, RxnArrowMode.EllipticalArcOpenAngle].includes(arrow.mode);
  }
  constructor(attributes) {
    super(attributes?.initiallySelected);
    this.pos = [];
    this.arrowId = attributes.arrowId;
    if (attributes.pos) {
      for (let i = 0; i < attributes.pos.length; i++) {
        const currentP = attributes.pos[i];
        this.pos[i] = currentP ? new Vec2(attributes.pos[i]) : new Vec2();
      }
    }
    this.mode = attributes.mode;
    const defaultHeight = 1;
    if (RxnArrow.isElliptical(this)) {
      this.height = attributes.height ?? defaultHeight;
    }
  }
  clone() {
    return new RxnArrow(this);
  }
  center() {
    return Vec2.centre(this.pos[0], this.pos[1]);
  }
}

export { RxnArrow, RxnArrowMode };
//# sourceMappingURL=rxnArrow.modern.js.map
