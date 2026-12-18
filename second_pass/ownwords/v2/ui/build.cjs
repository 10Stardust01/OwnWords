'use strict';
// Tiny fixed dependency bundle, no package installs. Only source files are embedded.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const files=['model/weights.js','model/engine.js','eval/calibration.js','eval/keyboard.js','timing.js','timing/values.js','v2/ui/local-policy.cjs','v2/ui/switch-scan.cjs','v2/core/bridge.cjs','v2/core/controller.cjs','v2/ui/editor.cjs'];
files.push('v2/ui/guide.cjs','v2/ui/spacing.cjs','v2/core/schedule.cjs','v2/ui/window.cjs');
files.push('v2/ui/words.cjs','v2/ui/lexicon.cjs');
const browser=path.resolve(root,'../../browser');
function source(name){
 const shared=['v2/ui/words.cjs','v2/ui/lexicon.cjs','v2/ui/local-policy.cjs'];
 const file=shared.includes(name)?path.join(browser,path.basename(name)):path.join(root,name);
 return fs.readFileSync(file,'utf8');
}
const modules=files.map(name=>JSON.stringify(name)+':function(require,module,exports){\n'+source(name)+'\n}');
const code='(function(){"use strict";const modules={'+modules.join(',')+'},cache={};function load(id){if(cache[id])return cache[id].exports;if(!modules[id])throw Error("Unknown module "+id);const m={exports:{}};cache[id]=m;modules[id](p=>{const parts=id.split("/").slice(0,-1);for(const x of p.split("/")){if(x==="..")parts.pop();else if(x!==".")parts.push(x)}return load(parts.join("/"))},m,m.exports);return m.exports}if(typeof document==="undefined"){const {candidates}=load("v2/ui/local-policy.cjs");self.onmessage=({data:{r,policy}})=>{let values=[];try{values=candidates(r,policy)}catch{}self.postMessage({id:r.requestId,values})}}else load("v2/ui/editor.cjs")})();\n';
const dest=process.argv[2];if(!dest)throw Error('Specify a new output directory');
fs.mkdirSync(dest,{recursive:true});for(const file of ['editor.html','editor.css'])fs.copyFileSync(path.join(__dirname,file),path.join(dest,file));
fs.writeFileSync(path.join(dest,'bundle.js'),code);
console.log('Built offline V2 writer at '+dest);
