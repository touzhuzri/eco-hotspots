import _mapping from "./_mapping.js";
import placeholder from "./placeholder.js";
import baseConvert from "./_baseConvert.js";
function require(name){if(name==="./_mapping")return _mapping;if(name==="./placeholder")return placeholder;if(name==="./fp/_baseConvert")return baseConvert;if(name==="util")throw new Error("node util unavailable in browser");return {};}
const module={exports:{}};
const exports=module.exports;
/**
 * The default argument placeholder value for methods.
 *
 * @type {Object}
 */
module.exports = {};

const __d=module.exports;
export default __d;
