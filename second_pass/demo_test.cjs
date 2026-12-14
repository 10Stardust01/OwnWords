// Node-only DOM stub for replay logic. No assertion about visual rendering.
const fs=require("fs"),vm=require("vm"),assert=require("assert");
const html=fs.readFileSync(__dirname+'/demo.html','utf8');
class Element {
  constructor(){this.children=[];this.style={}}
  setAttribute(k,v){this[k]=v}
  append(...x){this.children.push(...x)}
  replaceChildren(){this.children=[]}
}
const items=Object.fromEntries([...html.matchAll(/id="(\w+)"/g)].map(m=>[m[1],new Element()]));
items.history.checked=true;items.scan.value=0;
vm.runInNewContext(html.split('<script>')[1].split('</script>')[0],{document:{getElementById:id=>items[id],createElement:n=>new Element()}});
assert.match(items.out.textContent,/13 actions/);
let n=0;
for(const b of items.examples.children){
  b.onclick();
  for(const i of [true,false])for(const j of [true,false]){
    items.extra.checked=i;items.history.checked=j;items.extra.onchange();
    assert.equal(items.options.children.length,3);
    assert.match(items.out.textContent,/actions/);n++;
  }
}
items.scan.value=10;items.scan.oninput();
assert.equal(items.bars.children.length,5);
assert.equal(n,16);console.log(n,'demo combinations pass');
