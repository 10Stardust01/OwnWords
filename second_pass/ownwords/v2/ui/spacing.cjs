'use strict';
// Stateless. A selection never inserts a trailing space. Consume a pending
// boundary only for a single verified append, never a paste, IME or replacement.
function joinNext(before,after,key){
 if(before!==null&&typeof key==='string'&&/^[\p{L}\p{N}]$/u.test(key)
    &&after===before+key&&after.length<4096)return before+' '+key;
 return after;
}
module.exports={joinNext};
