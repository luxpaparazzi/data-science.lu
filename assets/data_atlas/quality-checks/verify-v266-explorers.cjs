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
const c=JSON.parse(fs.readFileSync(path.join(__dirname,'../atlas-content.json')));
function* topics(x) {
 if(!x || typeof x!=='object')return;
 if(x.integrated_article)yield x;
 for(const child of Object.values(x))yield* topics(child);
}
function mount(kind){
 const owner=kind==='sensor_volume'?'iot_data_pipelines':'home_assistant';
 const configs=[];
 for(const topic of topics(c)) for(const section of topic.implementation_sections) {
  for(const match of section.body.matchAll(/<atlas-explorer\b[^>]*?\bdata-config=(["'])(.*?)\1/gs)){
   const raw=match[2].replace(/&(?:quot|apos|amp|lt|gt|#39|#x27);/g,m=>({
    '&quot;':'"','&apos;':"'",'&#39;':"'",'&#x27;':"'",'&amp;':'&','&lt;':'<','&gt;':'>'
   })[m]);
   const item=JSON.parse(raw);
   if(item.kind===kind){assert.equal(topic.id,owner);configs.push(item);}
  }
 }
 assert.equal(configs.length,1,kind);
 const [config]=configs;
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
