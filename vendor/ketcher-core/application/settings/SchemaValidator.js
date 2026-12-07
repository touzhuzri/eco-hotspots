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

var jsonschema = require('jsonschema');
var schema = require('./schema.js');

class SchemaValidator {
  validator;
  fullSchema;
  partialSchema;
  constructor() {
    this.validator = new jsonschema.Validator();
    this.fullSchema = schema.SCHEMA;
    this.partialSchema = {
      ...schema.SCHEMA,
      required: []
    };
  }
  validate(settings) {
    const result = this.validator.validate(settings, this.fullSchema, {
      base: 'https://ketcher.local/'
    });
    if (result.valid) {
      return {
        valid: true
      };
    }
    const errors = this.convertJsonSchemaErrors(result.errors);
    return {
      valid: false,
      errors
    };
  }
  validatePartial(partial) {
    const result = this.validator.validate(partial, this.partialSchema, {
      base: 'https://ketcher.local/'
    });
    if (result.valid) {
      return {
        valid: true
      };
    }
    const errors = this.convertJsonSchemaErrors(result.errors);
    return {
      valid: false,
      errors
    };
  }
  convertJsonSchemaErrors(jsonSchemaErrors) {
    return jsonSchemaErrors.map(error => ({
      path: this.getErrorPath(error),
      message: error.message || 'Validation error',
      value: error.instance
    }));
  }
  getErrorPath(error) {
    if (error.path.length === 0) {
      return '';
    }
    return `/${error.path.map(this.escapeJsonPointerToken).join('/')}`;
  }
  escapeJsonPointerToken(token) {
    return String(token).replace(/~/g, '~0').replace(/\//g, '~1');
  }
}

exports.SchemaValidator = SchemaValidator;
//# sourceMappingURL=SchemaValidator.js.map
