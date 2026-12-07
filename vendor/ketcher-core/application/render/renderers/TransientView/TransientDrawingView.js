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

var d3 = require('d3');
var Zoom = require('../../../editor/tools/Zoom.js');
var constants = require('../../../editor/constants.js');
var BondSnapView = require('./BondSnapView.js');
var AngleSnapView = require('./AngleSnapView.js');
var DistanceSnapView = require('./DistanceSnapView.js');
var ModifyAminoAcidsView = require('./ModifyAminoAcidsView.js');
var LineLengthHighlightView = require('./LineLengthHighlightView.js');
var AutochainPreviewView = require('./AutochainPreviewView.js');
var SelectionView = require('./SelectionView.js');
var GroupCenterSnapView = require('./GroupCenterSnapView.js');
var RotationView = require('./RotationView.js');
var ReplacementHighlightView = require('./ReplacementHighlightView.js');

class TransientDrawingView {
  views = new Map();
  topLayer;
  defaultLayer;
  constructor() {
    const canvas = Zoom.ZoomTool.instance?.canvas ?? d3.select(constants.drawnStructuresSelector);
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
    this.addView(BondSnapView.BondSnapView.viewName, {
      show: BondSnapView.BondSnapView.show,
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
    this.removeView(BondSnapView.BondSnapView.viewName);
  }
  showAngleSnap(params) {
    const {
      polymerBond
    } = params;
    this.addView(AngleSnapView.AngleSnapView.viewName, {
      show: AngleSnapView.AngleSnapView.show,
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
    this.removeView(AngleSnapView.AngleSnapView.viewName);
  }
  showDistanceSnap(params) {
    this.addView(DistanceSnapView.DistanceSnapView.viewName, {
      show: DistanceSnapView.DistanceSnapView.show,
      params
    });
  }
  hideDistanceSnap() {
    this.removeView(DistanceSnapView.DistanceSnapView.viewName);
  }
  showGroupCenterSnap(params) {
    this.addView(GroupCenterSnapView.GroupCentersnapView.viewName, {
      show: GroupCenterSnapView.GroupCentersnapView.show,
      params,
      topLayer: true
    });
  }
  hideGroupCenterSnap() {
    this.removeView(GroupCenterSnapView.GroupCentersnapView.viewName);
  }
  showModifyAminoAcidsView(params) {
    this.addView(ModifyAminoAcidsView.ModifyAminoAcidsView.viewName, {
      show: ModifyAminoAcidsView.ModifyAminoAcidsView.show,
      topLayer: true,
      params
    });
  }
  hideModifyAminoAcidsView() {
    this.removeView(ModifyAminoAcidsView.ModifyAminoAcidsView.viewName);
  }
  showLineLengthHighlight(params) {
    this.addView(LineLengthHighlightView.LineLengthHighlightView.viewName, {
      show: LineLengthHighlightView.LineLengthHighlightView.show,
      params,
      topLayer: true
    });
  }
  hideLineLengthHighlight() {
    this.removeView(LineLengthHighlightView.LineLengthHighlightView.viewName);
  }
  showAutochainPreview(monomerOrRnaItem, position, selectedMonomerToConnect) {
    this.addView(AutochainPreviewView.AutochainPreviewView.viewName, {
      show: AutochainPreviewView.AutochainPreviewView.show,
      params: {
        monomerOrRnaItem,
        position,
        selectedMonomerToConnect
      }
    });
  }
  hideAutochainPreview() {
    this.removeView(AutochainPreviewView.AutochainPreviewView.viewName);
  }
  showSelection(params) {
    this.addView(SelectionView.SelectionView.viewName, {
      show: SelectionView.SelectionView.show,
      params
    });
  }
  hideSelection() {
    this.removeView(SelectionView.SelectionView.viewName);
  }
  showRotation(params) {
    this.addView(RotationView.RotationView.viewName, {
      show: RotationView.RotationView.show,
      params,
      topLayer: true
    });
  }
  hideRotation() {
    this.removeView(RotationView.RotationView.viewName);
  }
  showReplacementHighlight(params) {
    this.addView(ReplacementHighlightView.ReplacementHighlightView.viewName, {
      show: ReplacementHighlightView.ReplacementHighlightView.show,
      params,
      topLayer: true
    });
  }
  hideReplacementHighlight() {
    this.removeView(ReplacementHighlightView.ReplacementHighlightView.viewName);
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

exports.TransientDrawingView = TransientDrawingView;
//# sourceMappingURL=TransientDrawingView.js.map
