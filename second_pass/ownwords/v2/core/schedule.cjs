'use strict';
function windowMs(scanMs=0){return scanMs?Math.min(1100,Math.max(300,Math.round(scanMs*.7))):120}
module.exports={windowMs};
