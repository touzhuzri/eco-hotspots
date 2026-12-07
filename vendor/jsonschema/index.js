import helpersMod from "./helpers.js";
import scanMod from "./scan.js";
import validatorMod from "./validator.js";
const __helpers=helpersMod;
const __scan=scanMod;
const __validator=validatorMod;
const module={exports:{}};
const exports=module.exports;
'use strict';

var Validator = module.exports.Validator = __validator;

module.exports.ValidatorResult = __helpers.ValidatorResult;
module.exports.ValidatorResultError = __helpers.ValidatorResultError;
module.exports.ValidationError = __helpers.ValidationError;
module.exports.SchemaError = __helpers.SchemaError;
module.exports.SchemaScanResult = __scan.SchemaScanResult;
module.exports.scan = __scan.scan;

module.exports.validate = function (instance, schema, options) {
  var v = new Validator();
  return v.validate(instance, schema, options);
};

const __d=module.exports;
export default __d;
