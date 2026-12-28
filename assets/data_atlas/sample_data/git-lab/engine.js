function memory(){
 let tick=100000,tree=new Map()
 const stat=(dir,size)=>({type:dir?'dir':'file',mode:dir?16877:33188,mtimeMs:++tick*1000,ctimeMs:tick*1000,ino:tick,size,uid:0,gid:0,dev:1,isDirectory:()=>dir,isFile:()=>!dir,isSymbolicLink:()=>false})
 function error(code){throw Object.assign(new Error(code),{code})}
 const get=p=>tree.get(p)||error('ENOENT'), enc=new TextEncoder(),dec=new TextDecoder()
 function parents(p){let a=p.slice(0,p.lastIndexOf('/'));if(a&&!tree.has(a)){parents(a);tree.set(a,{s:stat(true,0)})}}
 async function mkdir(p){parents(p);if(tree.has(p))error('EEXIST');tree.set(p,{s:stat(true,0)})}
 mkdir('/')
 return {promises:{mkdir,stat:async p=>get(p).s,lstat:async p=>get(p).s,
 readFile:async(p,o)=>{let b=get(p).b;return typeof o==='string'||o?.encoding?dec.decode(b):b.slice()},
 writeFile:async(p,b)=>{parents(p);b=typeof b==='string'?enc.encode(b):new Uint8Array(b);tree.set(p,{s:stat(false,b.length),b})},
 unlink:async p=>{if(!tree.delete(p))error('ENOENT')},rmdir:async p=>{tree.delete(p)},
 readdir:async p=>{get(p);let a=p==='/'?p:p+'/';return [...tree.keys()].filter(k=>k.startsWith(a)&&k!==a&&!k.slice(a.length).includes('/')).map(k=>k.slice(a.length))},
 readlink:async()=>error('EINVAL'),symlink:async()=>error('ENOSYS')}}
}
// Fixed fixtures, synthetic files and no external transport. Only the small grammar below is accepted.
async function labSession(number,diverged){
 const fs=memory(),f=fs.promises,o={fs,dir:'/work'},peer={fs,dir:'/peer'}
 const who={name:'Example',email:'example@example.invalid',timestamp:1700000000,timezoneOffset:0}
 const file='analysis.py',report=['present.qmd','source/measure.js'],remote=number>=11
 let ready=false,pending=null,tracked=new Set(),focus=file
 const init=async(r,defaultBranch='main')=>{await f.mkdir(r.dir);await git.init({...r,defaultBranch})}
 const head=(ref='HEAD',r=o)=>git.resolveRef({...r,ref})
 const has=async(ref,r=o)=>{try{return await head(ref,r)}catch{return null}}
 const field=async(path,value)=>{await git.setConfig({...o,path,value});return git.getConfig({...o,path})}
 const write=async(path,text,r=o)=>{tracked.add(path);await f.writeFile(r.dir+'/'+path,text)}
 const read=async path=>{try{return await f.readFile(o.dir+'/'+path,'utf8')}catch{return null}}
 const add=(filepath,r=o)=>git.add({...r,filepath})
 const commit=async(message,r=o,parent)=>{
  const author={...who,timestamp:++who.timestamp}
  return git.commit({...r,author,message,...(parent?{parent}:{})})
 }
 const save=async(path,text,msg,r=o)=>{await write(path,text,r);await add(path,r);return commit(msg,r)}
 const sw=ref=>git.checkout({...o,ref})
 const branch=ref=>git.branch({...o,ref,checkout:true})
 const decoder=new TextDecoder()
 async function blob(ref,filepath){
  try{return decoder.decode((await git.readBlob({...o,oid:await head(ref),filepath})).blob)}catch{return null}
 }
 async function index(){
  const files=new Map()
  await git.walk({...o,trees:[git.STAGE()],map:async(path,[e])=>{
   if(path!=='.'&&e&&await e.type()==='blob')files.set(path,decoder.decode((await git.readBlob({...o,oid:await e.oid()})).blob))
  }})
  return files
 }
 const short=id=>id.slice(0,7)
 const current=()=>git.currentBranch(o)
 const history=async(ref='HEAD',filepath,depth)=>await has(ref)?git.log({...o,ref,filepath,depth}):[]
 const line=x=>short(x.oid)+'  '+x.commit.message.trim()
 const year=y=>'year = '+y+'\n'
 async function track(name){
  await field('branch.'+name+'.remote','origin')
  await field('branch.'+name+'.merge','refs/heads/'+name)
 }
 // Copy only loose objects between the two ephemeral stores. Never open an HTTP connection.
 async function transfer(src,dst,name,push=false){
  const ref='refs/heads/'+name,oid=await head(ref,src),dest=push?ref:'refs/remotes/origin/'+name
  const prior=await has(dest,dst)
  if(push&&prior&&prior!==oid&&!(await git.log({...src,ref})).some(x=>x.oid===prior))throw Error('Push refused. The peer has other commits.')
  const a=src.dir+'/.git/objects',b=dst.dir+'/.git/objects'
  for(const sub of await f.readdir(a)){
   if(!/^[a-f0-9]{2}$/.test(sub))continue
   if(!(await f.readdir(b)).includes(sub))await f.mkdir(b+'/'+sub)
   for(const name of await f.readdir(a+'/'+sub))await f.writeFile(b+'/'+sub+'/'+name,await f.readFile(a+'/'+sub+'/'+name))
  }
  await git.writeRef({...dst,ref:dest,value:oid,force:true})
  await git.readCommit({...dst,oid})
  if(push){
   await git.writeRef({...o,ref:'refs/remotes/origin/'+name,value:oid,force:true})
   await track(name)
  }
  return 'Simulated '+(push?'push':'fetch')+' · origin/'+name+'  '+short(oid)
 }
 if(number!==2){await init(o);ready=true}
 if(number===1){
  for(let i=1;i<=3;i++)await save('analyse.ipynb',JSON.stringify({cells:[],metadata:{revision:i},nbformat:4,nbformat_minor:5}),'Notebook revision '+i)
  await save('data/rows.json','[2025,681973]','Population baseline')
  await write('data/rows.json','[2026,690959]')
 }else if(number===4){
  await save(file,year(2024),'Create analysis');await save(file,year(2025),'Update analysis')
  await save('notes.txt','Notes','Add notes');await write(file,year(2026));await add(file);await write(file,year(2027))
 }else if(number===5||number===8){
  await save(file,year(2025),'Baseline')
  if(number===5){await write(file,year(2026));await add(file)}
 }else if(number===7||number===9){
  async function revision(y){
   await write(report[0],'Year: '+y);await write(report[1],'const year = '+y)
   for(const p of report)await add(p)
   await commit('Report '+y)
  }
  await revision(2025);await branch('feature/analysis');await revision(2026);await sw('main')
  if(number===7){await save('notes.txt','Notes','Update notes');await sw('feature/analysis')}
 }else if(number===10){
  await save(file,year(2024),'Base');await branch('update');await save(file,year(2025),'Update');await sw('main');await save(file,year(2026),'Current')
 }else if(remote){
  await init(peer);await git.addRemote({...o,remote:'origin',url:'memory://peer'})
  if(number!==11){
   await save(file,year(2025),'Initial',peer);await transfer(peer,o,'main')
   await git.branch({...o,ref:'main',object:'refs/remotes/origin/main',force:true});await sw('main');await track('main')
   if(diverged&&number===12)await save('notes.txt','Local','Local notes')
   await save(file,year(2026),'Publish 2026',peer)
  }
 }
 const permitted=new Set([file,...report,'plot.py','notes.txt','analyse.ipynb','data/rows.json','.gitignore'])
 const path=p=>{if(!permitted.has(p))throw Error('Use a filename from the lab.');return p}
 const validRef=r=>{if(!/^(?:[a-zA-Z][\w-]*)(?:\/[a-zA-Z][\w-]*)?$/.test(r)||['constructor','prototype'].includes(r))throw Error('Use a simple branch name.');return r}
 const diff=(a,b)=>a===b?'':(a!=null?'− '+a.trim()+'\n':'')+(b!=null?'+ '+b.trim():'')
 async function changes(from,to,paths){
  const stage=await index(),get=(r,p)=>r===':work'?read(p):r===':index'?stage.get(p)??null:blob(r,p)
  const lines=[]
  for(const p of paths){
   const a=await get(from,p),b=await get(to,p)
   if(to===':work'&&a===null)continue
   if(a!==b)lines.push(p+'\n'+diff(a,b))
   if(p==='data/rows.json'&&a&&b&&a!==b){try{let delta=JSON.parse(b)[1]-JSON.parse(a)[1];if(Number.isFinite(delta))lines.push('Population change  '+delta.toLocaleString('en-US'))}catch{}}
  }
  return lines.join('\n')||'No differences.'
 }
 async function branches(){
  const refs={}
  for(const name of await git.listBranches(o))refs[name]=await head('refs/heads/'+name)
  if(remote)for(const name of await git.listBranches({...o,remote:'origin'}))refs['origin/'+name]=await head('refs/remotes/origin/'+name)
  return refs
 }
 async function snapshot(){
  if(!ready)return {branch:'No repository yet',files:[],nodes:[],refs:{}}
  const stage=await index(),files=[]
  for(const p of tracked){
   const row=[p,await read(p),stage.get(p)??null,await blob('HEAD',p)]
   if(row.some((v,i)=>i&&v!==null))files.push(row)
  }
  const refs=await branches(),nodes=new Map()
  for(const id of Object.values(refs))for(const x of await history(id))nodes.set(x.oid,{id:x.oid,parents:x.commit.parent,message:x.commit.message.trim(),time:x.commit.author.timestamp})
  const peers=[]
  if(remote)for(const n of await git.listBranches(peer))peers.push(n+' '+short(await head(n,peer)))
  return {branch:await current(),files,refs,nodes:[...nodes.values()].sort((a,b)=>b.time-a.time),peers,conflict:!!pending}
 }
 async function merge(ref,ff){
  if(pending)throw Error('Resolve the current conflict first.')
  const parent=[await head(),await head(ref)]
  try{
   const r=await git.merge({...o,theirs:ref,fastForwardOnly:ff,author:{...who,timestamp:++who.timestamp},abortOnConflict:false})
   await sw(await current())
   return (r.alreadyMerged?'Already integrated':r.fastForward?'Fast-forward':'Merge')+' · '+short(await head())
  }catch(e){
   if(e.code==='FastForwardError')return 'Fast-forward refused. Both branches have new commits. The working file stays unchanged.'
   if(e.code!=='MergeConflictError')throw e
   pending=parent
   return 'Conflict. Inspect the markers, replace the file and stage the resolution.\n'+await read(file)
  }
 }
 async function run(cmd){
  let m
  if(cmd.length>250)throw Error('Use at most 250 characters per command.')
  if((m=cmd.match(/^git init -b (\S+)$/))){
   if(ready)throw Error('Already initialised. Reset to start over.')
   await init(o,validRef(m[1]));ready=true;return 'Initialised '+await current()
  }
  if(!ready)throw Error('Start with git init -b main.')
  if((m=cmd.match(/^git config (user\.(?:name|email)) "([^"]+)"$/))){
   const value=await field(m[1],m[2]);who[m[1].slice(5)]=value;return m[1]+'  '+value
  }
  if((m=cmd.match(/^echo "([^"]*)" > (\S+)$/))){
   await write(path(m[2]),m[1]+'\n');return 'Updated '+m[2]
  }
  if((m=cmd.match(/^printf '%s\\n' ((?:'[^']+' ?)+) > \.gitignore$/))){
   const rules=[...m[1].matchAll(/'([^']+)'/g)].map(x=>x[1])
   if(!rules.every(r=>/^[\w.*/-]{1,48}$/.test(r)))throw Error('Use simple ignore patterns.')
   await write('.gitignore',rules.join('\n')+'\n');return rules.join('  ')
  }
  if((m=cmd.match(/^git check-ignore -v (.+)$/))){
   const lines=[]
   for(const filepath of m[1].split(/ +/)){
    if(!/^[\w./-]+$/.test(filepath)||filepath.includes('..')||filepath.startsWith('/')||filepath.startsWith('.git/'))throw Error('Use a relative example path.')
    const ignored=await git.isIgnored({...o,filepath})
    lines.push((ignored?'Ignored  ':'Visible  ')+filepath)
   }
   return lines.join('\n')
  }
  if((m=cmd.match(/^cat (.+)$/))){
   const lines=[]
   for(const p of m[1].split(/ +/))lines.push(p+'  '+((await read(path(p)))??'Missing').trim())
   if(number===9&&m[1]===report.join(' ')){
    const y=lines.map(t=>t.match(/\d{4}/)?.[0]);lines.push(y[0]&&y[0]===y[1]?'Years agree':'Check the two years')
   }
   return lines.join('\n')
  }
  if(/^git status( --short)?$/.test(cmd)){
   const {branch,files}=await snapshot(),lines=[]
   for(const [p,w,s,h] of files){
    const code=(s!==h?(h===null?'A':'M'):' ')+(s!==w?'M':' ')
    if(code!=='  ')lines.push((s===null&&h===null?'??':code)+' '+p)
   }
   return 'On '+branch+'\n'+(lines.join('\n')||'Working tree clean')
  }
  if((m=cmd.match(/^git add (\S+)$/))){
   const p=path(m[1]),text=await read(p)
   if(text===null)throw Error('Missing file '+p)
   if(pending&&text.includes('<<<<<<<'))throw Error('Replace the conflict markers before staging.')
   await add(p);return 'Staged '+p
  }
  if((m=cmd.match(/^git restore --staged (\S+)$/))){
   await git.resetIndex({...o,filepath:path(m[1])});return 'Unstaged '+m[1]+' · working file retained'
  }
  if((m=cmd.match(/^git commit( --allow-empty)? -m "([^"]+)"$/))){
   if(pending&&((await index()).get(file)!==await read(file)||(await read(file)).includes('<<<<<<<')))throw Error('Resolve and stage the file first.')
   if(!pending&&!m[1]&&(await changes('HEAD',':index',tracked))==='No differences.')throw Error('Nothing staged. Use git add first.')
   const oid=await commit(m[2],o,pending)
   pending=null;const c=await git.readCommit({...o,oid})
   return short(oid)+'  '+m[2]+' · '+c.commit.parent.length+' parent(s)'
  }
  if((m=cmd.match(/^git switch( -c)? (\S+)$/))){
   const name=validRef(m[2])
   if(pending)throw Error('Complete the merge first.')
   if(m[1])await branch(name);else await sw(name)
   return 'On '+await current()
  }
  if((m=cmd.match(/^git branch -d (\S+)$/))){
   const name=validRef(m[1]),id=await head('refs/heads/'+name)
   if(await current()===name||!(await history()).some(x=>x.oid===id))throw Error('Only a fully merged, inactive branch can be deleted.')
   await git.deleteBranch({...o,ref:name});return 'Deleted '+name
  }
  if(/^git branch( -vv)?$/.test(cmd)){
   const lines=[]
   for(const name of await git.listBranches(o)){
    const upstream=await git.getConfig({...o,path:'branch.'+name+'.remote'})
    lines.push((name===await current()?'* ':'  ')+name+(cmd.endsWith('-vv')?'  '+short(await head(name))+(upstream?' ['+upstream+'/'+name+']':''):''))
   }
   return lines.join('\n')||'No commits yet'
  }
  if((m=cmd.match(/^git merge( --ff-only)? (\S+)$/)))return merge(validRef(m[2]),!!m[1])
  if(cmd==='git diff --cc analysis.py')return pending?await read(file):'No conflict'
  if((m=cmd.match(/^git diff (\S+?)\.\.\.(\S+)(?: -- (.+))?$/))){
   const a=await head(validRef(m[1])),b=await head(validRef(m[2]))
   const [base]=await git.findMergeBase({...o,oids:[a,b]})
   return 'Common base  '+short(base)+'\n'+await changes(base,b,m[3]?m[3].split(/ +/).map(path):tracked)
  }
  if((m=cmd.match(/^git diff( --staged)?(?: -- (.+))?$/)))return changes(m[1]?'HEAD':':index',m[1]?':index':':work',m[2]?m[2].split(/ +/).map(path):tracked)
  if(cmd==='git show HEAD'||cmd==='git diff HEAD~1 HEAD'){
   const [x]=await history()
   if(!x)throw Error('Create a commit first.')
   return (cmd.startsWith('git show')?line(x)+'\n':'')+await changes(x.commit.parent[0]||'missing',x.oid,tracked)
  }
  if(cmd==='git log --graph --oneline --all')return (await snapshot()).nodes.map(x=>short(x.id)+'  '+x.message).join('\n')
  if((m=cmd.match(/^git log (\S+?)\.\.(\S+) --oneline$/))){
   const a=await head(validRef(m[1])),b=await head(validRef(m[2]))
   const skip=new Set((await history(a)).map(x=>x.oid))
   return (await history(b)).filter(x=>!skip.has(x.oid)).map(line).join('\n')||'No additional commits'
  }
  if((m=cmd.match(/^git log(?: -([1-9]))? --oneline(?: -- (\S+))?$/)))return (await history('HEAD',m[2]?path(m[2]):undefined,m[1]?+m[1]:undefined)).map(line).join('\n')||'No commits'
  if(remote&&cmd==='git remote -v')return (await git.listRemotes(o)).map(x=>x.remote+'  '+x.url+' (simulated)').join('\n')
  if(remote&&cmd==='git fetch origin')return transfer(peer,o,'main')
  if(remote&&cmd==='git pull --ff-only origin main')return await transfer(peer,o,'main')+'\n'+await merge('origin/main',true)
  if(remote&&(m=cmd.match(/^git push -u origin (\S+)$/)))return transfer(o,peer,validRef(m[1]),true)
  throw Error('Unsupported command. Use the forms in this lab or open Command help. Shell scripts and network requests are disabled.')
 }
 return {run,snapshot}
}
