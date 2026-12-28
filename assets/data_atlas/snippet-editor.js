// Explicitly enabled examples use a fresh, time-limited browser worker.
// Each example owns its draft. The catalogue remains the original source.
function installSnippetEditors(reader, pages) {
  const hint=document.createElement('div');
  hint.id='run-hint';hint.role='tooltip';hint.hidden=true;document.body.append(hint);
  let current;
  function hideHint(){hint.hidden=true;current?.removeAttribute('aria-describedby');current=null}
  function showHint(b){
    hideHint();if(!b?.dataset.hint||b.disabled)return;
    current=b;hint.textContent=b.dataset.hint;hint.hidden=false;b.setAttribute('aria-describedby',hint.id);
    const r=b.getBoundingClientRect();
    hint.style.left=Math.max(8,Math.min(innerWidth-hint.offsetWidth-8,r.left))+'px';
    hint.style.top=(r.top>hint.offsetHeight+12?r.top-hint.offsetHeight-6:r.bottom+6)+'px';
  }
  for(const name of ['focusin','pointerover'])reader.addEventListener(name,e=>showHint(e.target.closest('button[data-hint]')));
  for(const name of ['focusout','pointerout'])reader.addEventListener(name,hideHint);
  addEventListener('scroll',hideHint,true);addEventListener('resize',hideHint);
  reader.addEventListener('keydown',e=>{if(e.key==='Escape')hideHint()});
  reader.querySelectorAll('.runDuck[data-hint]').forEach(b=>b.dataset.cold=b.dataset.hint);
  for(const button of reader.querySelectorAll('.runLocal,.runDuck:not([data-check]),.runGit')){
    button.setAttribute('aria-label','Run '+(button.matches('.runLocal')?'Python':button.matches('.runGit')?'Git':'SQL'));
    if(button.matches('.runGit'))continue;
    const info=document.createElement('button');
    info.type='button';info.className='downloadInfo';info.textContent='ⓘ';
    info.setAttribute('aria-label','Download information');
    info.onclick=()=>showHint(button);
    button.after(info);
  }
  function refreshHints(){
    hideHint();
    for(const b of reader.querySelectorAll('.runLocal')){
      const h=b.closest('.codehead'),e=pages[h.dataset.page].examples[h.dataset.code];
      const missing=(e.required_packages||[]).filter(pkg=>!loaded.has(pkg));
      const info=[...(pythonReady?[]:['Python · 18.53 MB']),...(missing.length?['Packages · '+missing.join(', ')]:[])];
      if(info.length)b.dataset.hint=info.join(' plus ');
      else b.removeAttribute('data-hint');
    }
  }
  refreshHints();document.addEventListener('reader-runtime',refreshHints);
  const controls=box=>box.closest(".atlasSplit")||box;
  function notify(box, message) {
    const status = box.querySelector('.snippetStatus');
    status.hidden = !message;
    status.textContent = message;
  }

  function startEditing(box, source) {
    const blocks = box.querySelectorAll('pre');
    const title = source.title;
    for (const block of blocks) {
      const isSetup = Boolean(block.closest('.inputs'));
      const editor = document.createElement('textarea');
      editor.value = isSetup ? source.setup : source.code;
      editor.spellcheck = false;
      editor.wrap = 'off';
      editor.setAttribute('aria-label', (isSetup ? 'Setup for ' : 'Code for ') + title);
      editor.rows = Math.min(20, editor.value.split('\n').length + 1);
      editor.addEventListener('input', () => {
        box.parentElement.querySelector(".resultPane").querySelector(".originalResult").hidden = true;
        const output = box.parentElement.querySelector(".resultPane").querySelector('.savedOutput');
        if (output) output.hidden = true;
        stopLocal(box);notify(box, (source.git_lab||source.language==="Python"&&source.browser_runnable)?'Edited locally. Run to update the result.':'Edited locally. Copy to run the example in its own environment.');
      });
      block.hidden = true;
      block.after(editor);
    }
    if (box.closest('.du-unit,.duckExamples')) box.querySelectorAll('textarea').forEach(field=>highlightDuckDraft(field,source.language));
    controls(box).querySelector('.editSnippet').hidden = true;
    controls(box).querySelector('.resetSnippet').hidden = false;
    const check=controls(box).querySelector('[data-check]');
    if(check){check.hidden=true;notify(box,'Copy your edits to use them elsewhere. Reset to run the fixed CSV check.')}
    else notify(box, 'Edits stay on this page. Copy includes Setup when present.');
    box.querySelector(':scope > textarea').focus({preventScroll: true});
  }

  function stopLocal(box){
    box.cancelRun?.();
    const run=controls(box).querySelector('.runLocal,.runGit');
    if(run){run.disabled=false;run.textContent='▶ Run';box.parentElement.querySelector(".resultPane").querySelector('.localResult').textContent=''}
  }
  function reset(box) {
    stopLocal(box);
    box.querySelectorAll('textarea').forEach(editor => { editor.stopMirror?.(); editor.remove(); });
    box.querySelectorAll('pre').forEach(block => { block.hidden = false; });
    const setup = box.querySelector('details.inputs');
    if (setup) setup.open = false;
    box.parentElement.querySelector(".resultPane").querySelector(".originalResult").hidden = false;
    const output = box.parentElement.querySelector(".resultPane").querySelector('.savedOutput');
    if (output) output.hidden = false;
    controls(box).querySelector('.resetSnippet').hidden = true;
    const edit = controls(box).querySelector('.editSnippet');
    edit.hidden=false; const check=controls(box).querySelector('[data-check]'); if(check)check.hidden=false;
    edit.focus({preventScroll: true});
    notify(box, 'Original example restored.');
  }

  async function copy(box, source) {
    const setup = box.querySelector('.inputs textarea')?.value ?? source.setup;
    const main = box.querySelector(':scope > textarea')?.value ?? box.selectedCode ?? source.code;
    const text = [setup, main].filter(Boolean).join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      notify(box, setup ? 'Setup and code copied.' : 'Code copied.');
    } catch {
      const field = document.createElement('textarea');
      field.value = text;
      field.readOnly = true;
      field.setAttribute('aria-label', 'Select and copy the full example');
      box.append(field);
      field.select();
      field.addEventListener('blur', () => field.remove(), {once: true});
      notify(box, 'Copy the selected text using your browser’s Copy command.');
    }
  }

  reader.addEventListener('click', event => {
    const button = event.target.closest('.codehead button');
    if (!button) return;
    const header = button.closest('.codehead');
    const box = header.closest('.snippet') || header.closest('.atlasSplit')?.querySelector('.snippet');
    let example = pages[header.dataset.page]?.examples?.[header.dataset.code];
    if (!example || !box) return;
    if((button.matches('.runGit')&&example.git_lab&&example.browser_runnable&&example.runner==='isomorphic-git')||(button.matches('.runLocal')&&example.browser_runnable&&example.language==="Python")){
      const setup=box.querySelector('.inputs textarea')?.value??example.setup??'';
      const code=box.querySelector(':scope > textarea')?.value??example.code;
      const pane=box.parentElement.querySelector('.resultPane');
      stopLocal(box);button.disabled=true;
      pane.querySelector('.originalResult').hidden=false;
      const saved=pane.querySelector('.savedOutput');if(saved)saved.hidden=false;
      button.textContent=button.dataset.hint?'Loading…':'Running…';
      hideHint();
      controls(box).querySelector('.resetSnippet').hidden=false;
      notify(box,example.git_lab?'Preparing a temporary repository…':'Running Python…');
      const finish=async({result,error,figures=[],interactiveFigures=[]})=>{
        button.disabled=false;button.textContent='▶ Run';
        pane.querySelector('.originalResult').hidden=!error;
        notify(box,error?'Run failed. Saved output retained.':'Browser result');
        const output=pane.querySelector('.localResult');
        output.textContent=String(error||result||((figures.length||interactiveFigures.length)?'':'Completed.'));
        const saved=pane.querySelector('.savedOutput');
        if(saved)saved.hidden=!error;
        for(const bytes of figures){
          const image=document.createElement('img');image.alt=example.title;
          image.src='data:image/png;base64,'+bytes;image.style.cssText='display:block;max-width:100%;height:auto';output.append(image);
        }
        for(const raw of interactiveFigures){
          const graph=document.createElement('div');output.append(graph);
          try{
            if(!window.Plotly)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='browser-labs/plotly-basic.min.js';s.onload=ok;s.onerror=no;document.head.append(s)});
            if(!graph.isConnected)return;
            const fig=JSON.parse(raw);
            await Plotly.newPlot(graph,fig.data,{...fig.layout,width:undefined,autosize:true},{responsive:true,displaylogo:false});
            if(fig.frames?.length)await Plotly.addFrames(graph,fig.frames);
          }catch{graph.textContent='Unable to display the live plot. Reset to see the saved version.'}
        }
      };
      if(example.git_lab)runGit(box,example.git_lab.number,code,finish);
      else {
        const offline=location.protocol==='file:'&&example.local_worker;
        const run=offline?atlasPython:runReaderPython;
        run(box,{pkg:example.local_worker,code:setup+'\n'+code,year:2026,area:'All',packages:example.required_packages||[],files:example.required_files||[]},finish);
      }
    }
    if (button.matches('.editSnippet')) startEditing(box, example);
    if (button.matches('.resetSnippet')) reset(box);
    if (button.matches('.copySnippet')) copy(box, example);
  });
}

// One in-memory repository per run. Only the packaged command adapter handles input.
let offlineGit;
async function runGit(box,init,code,finish){
 let w,active=true;
 const close=()=>{active=false;clearTimeout(timer);w?.terminate();box.cancelRun=null};
 const timer=setTimeout(()=>{close();finish({error:'Timed out. Reset or retry.'})},30000);
 box.cancelRun=close;
 try{
  const lines=code.split(/\r?\n/).map(x=>x.trim()).filter(x=>x&&!x.startsWith('#'));
  if(!lines.length)throw Error('Enter a supported Git command.');
  let send;
  if(location.protocol==='file:'){
   const load=name=>new Promise((yes,no)=>{const s=document.createElement('script');s.src='sample_data/git-lab/'+name;s.onload=yes;s.onerror=no;document.head.append(s)});
   await (offlineGit??=load('isomorphic-git.min.js').then(()=>load('engine.js')).catch(e=>{offlineGit=null;throw e}));
   const session=await labSession(init,false);
   send=cmd=>session.run(cmd);
  }else{
   w=new Worker('sample_data/git-lab/worker.js');
   send=(cmd,n)=>new Promise((yes,no)=>{
    w.onerror=e=>no(Error(e.message||'Git worker unavailable'));
    w.onmessage=({data})=>data.error?no(Error(data.error)):yes(data.output);
    w.postMessage({cmd,init:n});
   });
   await send('',init);
  }
  const out=[];
  for(const cmd of lines){if(!active)return;out.push(await send(cmd))}
  if(active){close();finish({result:out.join('\n')})}
 }catch(e){if(active){close();finish({error:e.message||'Git failed to load.'})}}
}
let pyWorker,pythonReady=false,loaded=new Set(),pending=Promise.resolve();
function runReaderPython(box,params,finish){
 if(location.protocol==='file:'){finish({error:'Serve the extracted Atlas over HTTP for live Python.'});return}
 let canceled=false,abort;
 box.cancelRun=()=>{canceled=true;abort?.()};
 pending=pending.then(()=>new Promise(resolve=>{
  if(canceled){resolve();return}
  let timer;
  const done=(msg,discard=false)=>{
   clearTimeout(timer);
   if(discard){pyWorker?.terminate();pyWorker=null;loaded.clear();pythonReady=false;document.dispatchEvent(new Event('reader-runtime'))}
   if(!canceled){box.cancelRun=null;finish(msg)}
   resolve();
  };
  abort=()=>done({},true);
  timer=setTimeout(()=>done({error:'Timed out. Reset or retry.'},true),120000);
  try{
   pyWorker??=new Worker('browser-labs/reader-check.js');
   pyWorker.onmessage=({data})=>{
    if(data.ready){if(!pythonReady||data.loaded.some(x=>!loaded.has(x))){pythonReady=true;loaded=new Set(data.loaded);document.dispatchEvent(new Event('reader-runtime'))}return}
    done(data,!!data.loadFailed);
   };
   pyWorker.onerror=e=>done({error:e.message||'Unable to load Python.'},true);
   pyWorker.postMessage(params);
  }catch(e){done({error:e.message},true)}
 }));
}
