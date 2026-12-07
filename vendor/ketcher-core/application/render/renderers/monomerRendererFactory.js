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

var monomerEntityFactory = require('../../../domain/helpers/monomerEntityFactory.js');
require('../../../domain/entities/atom.js');
require('../../../domain/constants/elements.js');
require('../../../domain/constants/element.types.js');
require('../../../domain/constants/generics.js');
require('../../../domain/constants/chains.js');
require('../../../domain/constants/monomers.js');
require('../../../domain/entities/bond.js');
require('../../../domain/entities/fragment.js');
require('../../../utilities/runAsyncAction.js');
require('../../../utilities/KetcherLogger.js');
require('../../../utilities/keynorm.js');
require('react-device-detect');
require('../../../utilities/clipboardUtils.js');
require('../../../domain/helpers/attachmentPointCalculations.js');
require('../../../domain/entities/sgroup.js');
require('../../../domain/entities/vec2.js');
require('../../../domain/entities/rxnArrow.js');
require('../../../domain/entities/simpleObject.js');
require('lodash');
require('../../../domain/entities/text.js');
require('../../../domain/entities/Axis.js');
require('../../formatters/types/ket.js');
require('../../../domain/helpers/monomers.js');
require('../../../domain/entities/multitailArrow.js');
var Peptide = require('../../../domain/entities/Peptide.js');
require('../../editor/tools/Zoom.js');
require('../../../domain/types/monomers.js');
require('../../../domain/types/entities.js');
var Chem = require('../../../domain/entities/Chem.js');
var Sugar = require('../../../domain/entities/Sugar.js');
var RNABase = require('../../../domain/entities/RNABase.js');
var Phosphate = require('../../../domain/entities/Phosphate.js');
require('../../../domain/entities/AmbiguousMonomer.js');
require('../../../domain/entities/monomer-chains/types.js');
var UnresolvedMonomer = require('../../../domain/entities/UnresolvedMonomer.js');
var UnsplitNucleotide = require('../../../domain/entities/UnsplitNucleotide.js');
require('../../editor/tools/types.js');
require('../../../domain/entities/CoreAtom.js');
var ChemRenderer = require('./ChemRenderer.js');
var PeptideRenderer = require('./PeptideRenderer.js');
var PhosphateRenderer = require('./PhosphateRenderer.js');
var RNABaseRenderer = require('./RNABaseRenderer.js');
var SugarRenderer = require('./SugarRenderer.js');
var UnresolvedMonomerRenderer = require('./UnresolvedMonomerRenderer.js');
var UnsplitNucleotideRenderer = require('./UnsplitNucleotideRenderer.js');

const entityToRenderer = new Map([
[Chem.Chem, ChemRenderer.ChemRenderer], [Peptide.Peptide, PeptideRenderer.PeptideRenderer], [Phosphate.Phosphate, PhosphateRenderer.PhosphateRenderer], [RNABase.RNABase, RNABaseRenderer.RNABaseRenderer], [Sugar.Sugar, SugarRenderer.SugarRenderer], [UnresolvedMonomer.UnresolvedMonomer, UnresolvedMonomerRenderer.UnresolvedMonomerRenderer], [UnsplitNucleotide.UnsplitNucleotide, UnsplitNucleotideRenderer.UnsplitNucleotideRenderer]]);
const monomerRendererFactory = monomer => {
  const [EntityClass, ketMonomerClass] = monomerEntityFactory.monomerEntityFactory(monomer);
  const RendererClass = entityToRenderer.get(EntityClass);
  return [EntityClass, RendererClass, ketMonomerClass];
};

exports.monomerRendererFactory = monomerRendererFactory;
//# sourceMappingURL=monomerRendererFactory.js.map
