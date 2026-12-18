'use strict';
const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild');
process.chdir(__dirname);
const readText=f=>fs.readFileSync(f,'utf8').replaceAll('\r\n','\n');
function read(name){
 if(name==='v2/ui/editor.cjs')return readText('editor.cjs')+readText('automatic.js');
 if(['v2/ui/words.cjs','v2/ui/local-policy.cjs','v2/ui/lexicon.cjs'].includes(name))return readText(path.basename(name));
 return readText(path.join('../second_pass/ownwords',name));
}
const files=['model/weights.js','model/engine.js','eval/calibration.js','eval/keyboard.js','timing.js','timing/values.js','v2/ui/local-policy.cjs','v2/ui/switch-scan.cjs','v2/core/bridge.cjs','v2/core/controller.cjs','v2/ui/editor.cjs'];
files.push('v2/ui/words.cjs','v2/ui/lexicon.cjs','v2/ui/guide.cjs','v2/ui/spacing.cjs','v2/core/schedule.cjs','v2/ui/window.cjs');
const modules=files.map(name=>JSON.stringify(name)+':function(require,module,exports){\n'+read(name)+'\n}');
const code='(function(){"use strict";const modules={'+modules.join(',')+'},cache={};function load(id){if(cache[id])return cache[id].exports;if(!modules[id])throw Error("Unknown module "+id);const m={exports:{}};cache[id]=m;modules[id](p=>{const parts=id.split("/").slice(0,-1);for(const x of p.split("/")){if(x==="..")parts.pop();else if(x!==".")parts.push(x)}return load(parts.join("/"))},m,m.exports);return m.exports}if(typeof document==="undefined"){const {candidates}=load("v2/ui/local-policy.cjs");self.onmessage=({data:{r,policy}})=>{let values=[];try{values=candidates(r,policy)}catch{}self.postMessage({id:r.requestId,values})}}else load("v2/ui/editor.cjs")})();\n';
fs.mkdirSync('dist',{recursive:true});
const kit='OwnWords-Judges-v6.2.zip';
const page=readText('page.html').replace('__OWNWORDS_BUNDLE__',()=>code);
fs.writeFileSync('dist/index.html',fs.existsSync('dist/'+kit)?page:page.replace('href="'+kit+'"','href="https://ownwords-2b.afloatdolphin9.chatgpt.site/'+kit+'"'));
esbuild.buildSync({entryPoints:['runtime.js'],bundle:true,format:'esm',platform:'browser',outfile:'dist/reader.js'});
const w='node_modules/@wllama/wllama/';
fs.copyFileSync(w+'esm/wasm/wllama.wasm','dist/wllama.wasm');
fs.writeFileSync('dist/credits.txt',[w+'LICENCE','node_modules/@noble/hashes/LICENSE','SCOWL.txt'].map(readText).join(''));
