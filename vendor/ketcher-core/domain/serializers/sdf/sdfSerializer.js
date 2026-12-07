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

var molSerializer = require('../mol/molSerializer.js');

const DelimeterRegex = /^[^]+?\$\$\$\$$/gm;
class SdfSerializer {
  molSerializerOptions;
  constructor(options) {
    this.molSerializerOptions = options;
  }
  deserialize(content) {
    const result = [];
    const molSerializer$1 = new molSerializer.MolSerializer(this.molSerializerOptions);
    let m = DelimeterRegex.exec(content);
    while (m !== null) {
      const chunk = m[0].replace(/\r/g, '').trim();
      const end = chunk.indexOf('M  END');
      if (end !== -1) {
        const propChunks = chunk.substr(end + 7).trim().split(/^$\n?/m);
        const struct = molSerializer$1.deserialize(chunk.substring(0, end + 6));
        const props = propChunks.reduce((acc, pc) => {
          const m = /^> [ \d]*<(\S+)>/.exec(pc);
          if (m) {
            const field = m[1];
            const valueArr = pc.split('\n').slice(1, -1);
            let value;
            if (valueArr.length > 1) {
              value = valueArr.join(',');
            } else {
              value = pc.split('\n')[1].trim();
            }
            acc[field] = Number.isFinite(value) ? +value : value.toString();
          }
          return acc;
        }, {});
        result.push({
          struct,
          props
        });
      }
      m = DelimeterRegex.exec(content);
    }
    return result;
  }
  serialize(sdfItems) {
    const molSerializer$1 = new molSerializer.MolSerializer(this.molSerializerOptions);
    return sdfItems.reduce((res, item) => {
      res += molSerializer$1.serialize(item.struct);
      Object.keys(item.props).forEach(prop => {
        res += `> <${prop}>\n`;
        res += `${item.props[prop]}\n\n`;
      });
      return `${res}$$$$\n`;
    }, '');
  }
}

exports.SdfSerializer = SdfSerializer;
//# sourceMappingURL=sdfSerializer.js.map
