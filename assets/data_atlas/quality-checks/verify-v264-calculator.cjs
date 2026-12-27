/* Exercise the actual custom element with a minimal DOM contract; no browser needed. */
const assert=require('node:assert/strict');
let Component;
global.customElements={get:()=>undefined,define:(name,cls)=>{Component=cls;}};
global.HTMLElement=class {};
global.document={createElement:()=>({setAttribute(){}}),currentScript:{src:'https://example.test/atlas/atlas-explorers.js'}};
require('../atlas-explorers.js');
const controls=[60,1,1,1,40].map(n=>({value:String(n),addEventListener(_,fn){this.update=fn;}}));
const status={}, reset={}, display={before(){},append(){}};
const e=new Component();
e.getAttribute=()=>JSON.stringify({kind:'wearable_volume',title:'Estimate',intro:'Synthetic',note:'Logical bytes'});
e.attachShadow=()=>({
  innerHTML:'',
  querySelectorAll:()=>controls,
  querySelector:sel=>sel==='button'?reset:sel==='.display'?display:status
});
e.connectedCallback();
assert.equal(status.textContent,'1,314,000 rows · 52.56 MB of numeric values. This row count falls within the tested range.');
controls[1].value='5';controls[1].update();
assert.equal(status.textContent,'262,800 rows · 10.51 MB of numeric values. This row count falls within the tested range.');
controls[2].value='5';controls[2].update();
assert.equal(status.textContent,'1,314,000 rows · 52.56 MB of numeric values. This row count falls within the tested range.');
reset.onclick();
assert.deepEqual(controls.map(c=>c.value),['60','1','1','1','40']);
assert.equal(status.textContent,'1,314,000 rows · 52.56 MB of numeric values. This row count falls within the tested range.');
console.log('Calculator: default, interval, retention and Reset passed (DOM contract test).');
