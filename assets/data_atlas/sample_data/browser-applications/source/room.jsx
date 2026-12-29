import {createRoot} from 'react-dom/client'
import {useState} from 'react'
import {createRoomStore,createBaseRoomSlice,RoomStateProvider} from '@sqlrooms/room-store'
import {createDuckDbSlice,createWasmDuckDbConnector,useSql} from '@sqlrooms/duckdb'
const {rows,worker,wasm}=window.assets
const years=[...new Set(rows.map(r=>+r.year))].sort(),cantons=[...new Set(rows.map(r=>r.canton))].sort()
const preset={start:2025,end:2026,canton:'All cantons',trend:'All',sort:'Magnitude',selected:''}
const fmt=n=>n.toLocaleString('en-GB'),sign=n=>(n>0?'+':'')+fmt(n)
const literal=s=>"'"+s.replaceAll("'","''")+"'"
const init='CREATE TABLE population(code VARCHAR, municipality VARCHAR, canton VARCHAR, yr INTEGER, residents INTEGER); INSERT INTO population VALUES '+rows.map(r=>'('+[literal(r.code),literal(r.municipality),literal(r.canton),+r.year,+r.residents].join(',')+')').join(',')+';'
const path='https://atlas.invalid/embedded.wasm'
const connector=createWasmDuckDbConnector({bundles:{mvp:{mainModule:path,mainWorker:'./local.js'}},initializationQuery:init})
let roomStore,useRoomStore
const base64=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0))
const start=document.getElementById('load')
start.onclick=async()=>{
start.disabled=true;start.textContent='Starting SQLRooms…'
try{
globalThis.embeddedWorker=`const oldfetch=self.fetch.bind(self);self.fetch=(r,...opts)=>((r.url||r)==='https://atlas.invalid/embedded.wasm'?Promise.resolve(new Response(new Blob([Uint8Array.from(atob('${wasm}'),x=>x.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip')),{headers:{'Content-Type':'application/wasm'}})):oldfetch(r,...opts));\n`+new TextDecoder().decode(base64(worker))
;({roomStore,useRoomStore}=createRoomStore((set,get,api)=>({...createBaseRoomSlice()(set,get,api),...createDuckDbSlice({connector})(set,get,api),view:preset,patch:obj=>set(s=>({view:{...s.view,selected:'',...obj}}))})))
await connector.initialize()
let c=await connector.getConnection().query('select count(*) as n,count(distinct(code,yr)) as keys_n from population')
if(Number(c.get(0).n)!==rows.length||Number(c.get(0).keys_n)!==rows.length)throw Error('Missing rows or duplicate keys')
start.parentNode.hidden=true;start.parentNode.style.display='none'
createRoot(document.getElementById('root')).render(<RoomStateProvider roomStore={roomStore}><Room/></RoomStateProvider>)
}catch(err){document.getElementById('err').textContent=String(err);console.error(err)}
}
function Room(){
 const v=useRoomStore(s=>s.view),patch=useRoomStore(s=>s.patch),[saved,setSaved]=useState(null)
 const select=(label,k,options)=><label>{label}<select aria-label={label} value={v[k]} onChange={e=>patch({[k]:typeof v[k]==='number'?Number(e.target.value):e.target.value})}>{options.map(i=><option key={i}>{i}</option>)}</select></label>
 const sql=`WITH paired AS (
 SELECT b.code, b.municipality, b.canton,
        a.residents AS earlier, b.residents AS later,
        b.residents - a.residents AS delta
 FROM population a JOIN population b USING (code)
 WHERE a.yr = ${v.start} AND b.yr = ${v.end}
)
SELECT * FROM paired
WHERE ${v.canton==='All cantons'?'TRUE':'canton = '+literal(v.canton)}${v.trend==='All'?'':v.trend==='Gains'?' AND delta > 0':' AND delta < 0'}
ORDER BY ${v.sort==='Magnitude'?'abs(delta) DESC, ':''}municipality;`
 return <><div className="controls">{select('From','start',years.filter(y=>y<v.end))}{select('To','end',years.filter(y=>y>v.start))}{select('Canton','canton',['All cantons',...cantons])}{select('Change','trend',['All','Gains','Declines'])}{select('Order','sort',['Magnitude','Name'])}<button onClick={()=>patch(preset)}>Reset</button></div>
 <div className="actions"><button onClick={()=>setSaved({...v})}>Bookmark view</button><button disabled={!saved} onClick={()=>patch(saved)}>Restore</button><small>{saved?'Saved in this tab · '+saved.start+'–'+saved.end+' · '+saved.canton+' · '+saved.trend:'Try Declines, bookmark the view, then switch to Gains.'}</small></div>
 <Results key={sql} sql={sql}/></>
}
function Results({sql}){
 const {data,error}=useSql({query:sql}),v=useRoomStore(s=>s.view),patch=useRoomStore(s=>s.patch)
 if(error)return <pre>{String(error)}</pre>
 if(!data)return <p>Querying the snapshot…</p>
 const r=data.arrowTable.toArray().map(x=>x.toJSON()),sum=k=>r.reduce((n,x)=>n+x[k],0),largest=[...r].sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta)).slice(0,7),sel=r.find(x=>x.code===v.selected)||largest[0]
 const exportRows=()=>save('population-'+v.start+'-'+v.end+'.csv',['code,municipality,canton,residents_'+v.start+',residents_'+v.end+',change',...r.map(x=>[x.code,x.municipality,x.canton,x.earlier,x.later,x.delta].join(','))].join('\n'))
 return <><div className="numbers">{[['Municipalities',r.length],['Residents · '+v.start,fmt(sum('earlier'))],['Residents · '+v.end,fmt(sum('later'))],['Net change',sign(sum('delta'))]].map(([k,x])=><div key={k}>{k}<strong>{x}</strong></div>)}</div>
 {sel?<div className="panes"><div><h2>Largest changes</h2><p>Choose a bar or table row to inspect a municipality.</p>{largest.map(x=><button className="bar" key={x.code} aria-pressed={x===sel} onClick={()=>patch({selected:x.code})}><span>{x.municipality}</span><i style={{width:Math.max(1,Math.abs(x.delta)*100/(Math.abs(largest[0].delta)||1))+'%',background:x.delta<0?'#ab5429':'#00796d'}}></i><b>{sign(x.delta)}</b></button>)}<History key={sel.code} row={sel}/></div>
 <div><div className="actions"><h2>Municipalities</h2><button onClick={exportRows}>Export {r.length} rows</button></div><div className="scroll"><table><thead><tr><th>Municipality</th><th>{v.start}</th><th>{v.end}</th><th>Change</th></tr></thead><tbody>{r.map(x=><tr key={x.code} className={x===sel?'picked':''} onClick={()=>patch({selected:x.code})}><td><button>{x.municipality}</button></td><td>{fmt(x.earlier)}</td><td>{fmt(x.later)}</td><td>{sign(x.delta)}</td></tr>)}</tbody></table></div></div></div>:<p>No municipality matched these filters. Select All or change the canton.</p>}
 <details><summary>SQL behind this view</summary><pre>{sql}</pre><p>The join matches municipality codes. The bars rank by absolute change even when you sort the table by name. Export includes the complete filtered table.</p></details></>
}
function History({row}){
 const {data,error}=useSql({query:'SELECT yr,residents FROM population WHERE code = '+literal(row.code)+' ORDER BY yr'})
 if(error)return <p>{String(error)}</p>
 if(!data)return null
 const a=data.arrowTable.toArray().map(x=>x.toJSON()),low=Math.min(...a.map(x=>x.residents)),high=Math.max(...a.map(x=>x.residents))
 return <div className="history"><b>{row.municipality} · {row.canton}</b><svg viewBox="0 0 360 86" role="img" aria-label="Annual resident count, minimum to maximum scale"><polyline fill="none" stroke="#006e68" strokeWidth="2.5" points={a.map((x,i)=>[6+i*348/(a.length-1),76-66*(x.residents-low)/(high-low||1)].join(',')).join(' ')}/>{a.map((x,i)=><circle key={x.yr} cx={6+i*348/(a.length-1)} cy={76-66*(x.residents-low)/(high-low||1)} r="3" fill="#163b54"><title>{x.yr+' · '+fmt(x.residents)}</title></circle>)}</svg><small>{a[0].yr}–{a.at(-1).yr} · Range {fmt(low)} to {fmt(high)} residents</small></div>
}
