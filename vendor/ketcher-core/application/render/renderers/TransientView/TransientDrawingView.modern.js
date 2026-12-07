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
import { select } from 'd3';
import { ZoomTool } from '../../../editor/tools/Zoom.modern.js';
import { drawnStructuresSelector } from '../../../editor/constants.modern.js';
import { BondSnapView } from './BondSnapView.modern.js';
import { AngleSnapView } from './AngleSnapView.modern.js';
import { DistanceSnapView } from './DistanceSnapView.modern.js';
import { ModifyAminoAcidsView } from './ModifyAminoAcidsView.modern.js';
import { LineLengthHighlightView } from './LineLengthHighlightView.modern.js';
import { AutochainPreviewView } from './AutochainPreviewView.modern.js';
import { SelectionView } from './SelectionView.modern.js';
import { GroupCentersnapView } from './GroupCenterSnapView.modern.js';
import { RotationView } from './RotationView.modern.js';
import { ReplacementHighlightView } from './ReplacementHighlightView.modern.js';

class TransientDrawingView {
  views = new Map();
  topLayer;
  defaultLayer;
  constructor() {
    const canvas = ZoomTool.instance?.canvas ?? select(drawnStructuresSelector);
    this.defaultLayer = canvas.append('g').attr('class', 'transient-views-layer');
    this.topLayer = canvas.append('g').attr('class', 'transient-views-top-layer');
    this.topLayer.raise();
  }
  addView(viewName, viewData) {
    if (this.views.has(viewName)) {
      this.removeView(viewName);
    }
    this.views.set(viewName, {
      render: layer => viewData.show(layer, viewData.params),
      onShow: viewData.onShow,
      onHide: viewData.onHide,
      topLayer: viewData.topLayer
    });
  }
  removeView(viewName) {
    const viewData = this.views.get(viewName);
    if (viewData?.onHide) {
      viewData.onHide();
    }
    this.views.delete(viewName);
  }
  showBondSnap(bond) {
    this.addView(BondSnapView.viewName, {
      show: BondSnapView.show,
      params: bond,
      topLayer: true,
      onShow: () => {
        bond.renderer?.setVisibility(false);
        if (bond.firstMonomer.renderer) {
          bond.firstMonomer.renderer.setLabelVisibility(false);
        }
        if (bond.secondMonomer?.renderer) {
          bond.secondMonomer.renderer.setLabelVisibility(false);
        }
      },
      onHide: () => {
        bond.renderer?.setVisibility(true);
        if (bond.firstMonomer.renderer) {
          bond.firstMonomer.renderer.setLabelVisibility(true);
        }
        if (bond.secondMonomer?.renderer) {
          bond.secondMonomer.renderer.setLabelVisibility(true);
        }
      }
    });
  }
  hideBondSnap() {
    this.removeView(BondSnapView.viewName);
  }
  showAngleSnap(params) {
    const {
      polymerBond
    } = params;
    this.addView(AngleSnapView.viewName, {
      show: AngleSnapView.show,
      params,
      onShow: () => {
        polymerBond.renderer?.setVisibility(false);
      },
      onHide: () => {
        polymerBond.renderer?.setVisibility(true);
      }
    });
  }
  hideAngleSnap() {
    this.removeView(AngleSnapView.viewName);
  }
  showDistanceSnap(params) {
    this.addView(DistanceSnapView.viewName, {
      show: DistanceSnapView.show,
      params
    });
  }
  hideDistanceSnap() {
    this.removeView(DistanceSnapView.viewName);
  }
  showGroupCenterSnap(params) {
    this.addView(GroupCentersnapView.viewName, {
      show: GroupCentersnapView.show,
      params,
      topLayer: true
    });
  }
  hideGroupCenterSnap() {
    this.removeView(GroupCentersnapView.viewName);
  }
  showModifyAminoAcidsView(params) {
    this.addView(ModifyAminoAcidsView.viewName, {
      show: ModifyAminoAcidsView.show,
      topLayer: true,
      params
    });
  }
  hideModifyAminoAcidsView() {
    this.removeView(ModifyAminoAcidsView.viewName);
  }
  showLineLengthHighlight(params) {
    this.addView(LineLengthHighlightView.viewName, {
      show: LineLengthHighlightView.show,
      params,
      topLayer: true
    });
  }
  hideLineLengthHighlight() {
    this.removeView(LineLengthHighlightView.viewName);
  }
  showAutochainPreview(monomerOrRnaItem, position, selectedMonomerToConnect) {
    this.addView(AutochainPreviewView.viewName, {
      show: AutochainPreviewView.show,
      params: {
        monomerOrRnaItem,
        position,
        selectedMonomerToConnect
      }
    });
  }
  hideAutochainPreview() {
    this.removeView(AutochainPreviewView.viewName);
  }
  showSelection(params) {
    this.addView(SelectionView.viewName, {
      show: SelectionView.show,
      params
    });
  }
  hideSelection() {
    this.removeView(SelectionView.viewName);
  }
  showRotation(params) {
    this.addView(RotationView.viewName, {
      show: RotationView.show,
      params,
      topLayer: true
    });
  }
  hideRotation() {
    this.removeView(RotationView.viewName);
  }
  showReplacementHighlight(params) {
    this.addView(ReplacementHighlightView.viewName, {
      show: ReplacementHighlightView.show,
      params,
      topLayer: true
    });
  }
  hideReplacementHighlight() {
    this.removeView(ReplacementHighlightView.viewName);
  }
  clear() {
    this.views.forEach((_, viewName) => this.removeView(viewName));
    this.update();
  }
  update() {
    this.topLayer.selectAll('*').remove();
    this.defaultLayer.selectAll('*').remove();
    this.views.forEach(viewData => {
      viewData.render(viewData.topLayer ? this.topLayer : this.defaultLayer);
      viewData?.onShow?.();
    });
    this.topLayer.raise();
  }
}

export { TransientDrawingView };
//# sourceMappingURL=TransientDrawingView.modern.js.map
