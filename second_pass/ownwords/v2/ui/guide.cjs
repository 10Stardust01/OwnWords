'use strict';
const {tokens}=require('../core/bridge.cjs');
// Only offer the next initial when the current draft still follows the cue.
function advance(cue,text){
 const words=tokens(text),n=words.length;
 if(!cue||n>=cue.length||!words.every((w,i)=>w.startsWith(cue[i])))return '';
 const suffix=(text&&!/\s$/u.test(text)?' ':'')+cue[n];
 return text.length+suffix.length<=4096?suffix:'';
}
module.exports={advance};
