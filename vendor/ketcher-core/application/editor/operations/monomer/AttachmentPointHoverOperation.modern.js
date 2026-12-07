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
class AttachmentPointHoverOperation {
  peptide;
  attachmentPointName;
  constructor(peptide, attachmentPointName) {
    this.peptide = peptide;
    this.attachmentPointName = attachmentPointName;
  }
  execute(renderersManager) {
    renderersManager.hoverAttachmentPoint(this.peptide, this.attachmentPointName);
  }
  invert() {
  }
}

export { AttachmentPointHoverOperation };
//# sourceMappingURL=AttachmentPointHoverOperation.modern.js.map
