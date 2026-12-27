/* Exercise the actual custom element's DOM contract, not a duplicate calculator. */
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
let Component;
global.customElements={get:()=>undefined,define:(name,cls)=>{Component=cls;}};
global.HTMLElement=class {};
function element(tag='div'){
  return {tag,children:[],textContent:'',value:'',innerHTML:'',
    append(x){this.children.push(x);},replaceChildren(){this.children=[];this.innerHTML='';},
    addEventListener(_type,fn){this.update=fn;},
    get validity(){let n=Number(this.value);return {valid:Number.isInteger(n)&&n>=0&&n<=Number(this.max)};}
  };
}
global.document={currentScript:{src:'https://example.test/atlas/atlas-explorers.js'},createElement:element};
require('../atlas-explorers.js');
const c=JSON.parse(fs.readFileSync(path.join(__dirname,'../infographics.json')));
const topic=c.chapters.flatMap(x=>x.groups||[]).map(g=>g.landing_page).find(p=>p?.id==='integrating_sensor_data');
function mount(kind){
 const config=topic.implementation_sections.find(s=>s.explorer?.kind===kind).explorer;
 const actions=element(),snap=element(),status=element(),display=element();
 const root={innerHTML:'',querySelector:s=>({'.sensorInputs':actions,'.choices':actions,'.snap':snap,'[role=status]':status,'.display':display})[s]};
 const component=new Component();component.getAttribute=()=>JSON.stringify(config);component.attachShadow=()=>root;component.connectedCallback();return {actions,snap,status,display};
}
const v=mount('sensor_volume'), fields=v.actions.children.filter(x=>x.tag==='label').map(x=>x.children[0]);
assert.equal(v.status.textContent,'86,600 records/day · 1.00/s · 5.69 GB decimal payload');
assert.match(v.snap.innerHTML,/31,609,000/);
fields[5].value='1825';fields[5].update();assert.match(v.snap.innerHTML,/28.45/);assert.match(v.snap.innerHTML,/5.69/);
fields[0].value='0';fields[0].update();assert.match(v.status.textContent,/43,400 records\/day/);
fields[0].value='-1';fields[0].update();assert.match(v.status.textContent,/permitted ranges/);
v.actions.children.at(-1).onclick();assert.equal(v.status.textContent,'86,600 records/day · 1.00/s · 5.69 GB decimal payload');
const r=mount('sensor_replay'), b=r.actions.children;
assert.match(r.status.textContent,/0 unique rows/);
b[0].onclick();assert.match(r.status.textContent,/3 unique rows · 3 inserted · 0 duplicates/);
b[1].onclick();assert.match(r.status.textContent,/3 unique rows · 0 inserted · 3 duplicates/);
b[2].onclick();assert.match(r.status.textContent,/4 unique rows · 1 inserted · 2 duplicates · checkpoint 2026-01-15T06:20:00Z/);
assert.match(r.display.innerHTML,/NULL/);
b[3].onclick();assert.match(r.status.textContent,/0 unique rows/);
console.log('Sensor volume and replay defaults, modifications, invalid input, retries and Reset passed (DOM contract).');
