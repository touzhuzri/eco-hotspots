import lodashMin from "./lodash.min.js";
import baseConvertMod from "./fp/_baseConvert.js";
function require(name){if(name==="./lodash.min")return lodashMin;if(name==="./fp/_baseConvert")return baseConvertMod;if(name==="./_mapping")return {};
/* placeholder */
throw new Error("unexpected require:"+name);}
const module={exports:{}};
const exports=module.exports;
var _ = require('./lodash.min').runInContext();
module.exports = require('./fp/_baseConvert')(_, _);

const __d=module.exports;
export default __d;
