function duckResult(rows, label) {
  const wrap=document.createElement('div');
  wrap.className='duckResult';
  const title=document.createElement('b');
  title.textContent=label+(rows.length>100?' · First 100 rows':'');
  wrap.append(title);
  if(!rows.length){wrap.append(' · No rows');return wrap;}
  const table=document.createElement('table');
  const keys=Object.keys(rows[0]);
  for (const [i,row] of [keys,...rows.slice(0,100)].entries()) {
    const tr=table.insertRow();
    for(const key of keys){
      const cell=document.createElement(i?'td':'th');
      cell.textContent=i?(key==='average_age' && typeof row[key]==='number'?row[key].toFixed(2):String(row[key]??'NULL')):key;
      tr.append(cell);
    }
  }
  wrap.append(table);
  return wrap;
}

function installDuckLab(root){
  if(!root)return;
  let lab, busy=false;
  const buttons=[...root.querySelectorAll('.runDuck')];
  const clear=box=>{box.parentElement.querySelector(".resultPane").querySelector('.liveDuck').replaceChildren();box.querySelector(':scope > .interpretation')?.remove();};
  root.addEventListener('input',event=>{
    const box=event.target.closest('.snippet');
    if(!box?.querySelector('.runDuck'))return;
    clear(box);
    box.querySelector('.snippetStatus').textContent='Edited SQL · Run SQL to refresh the result.';
  });
  root.addEventListener('click',async event=>{
    const box=event.target.closest('.snippet');
    if(!box?.querySelector('.runDuck'))return;
    if(event.target.matches('.resetSnippet')){clear(box);return;}
    if(!event.target.matches('.runDuck')||busy)return;
    const status=box.querySelector('.snippetStatus');
    status.hidden=false;
    if(location.protocol==='file:'){
      status.textContent='The saved result is available offline. Use the HTTP reader to execute SQL.';
      return;
    }
    const field=box.querySelector(':scope > textarea');
    const sql=event.target.dataset.check??field?.value??box.querySelector(':scope > pre code').textContent;
    if(!sql.trim()){status.textContent='Enter a SQL query.';return;}
    busy=true;
    clear(box);

    for(const b of buttons)b.disabled=true;
    const controls=box.querySelectorAll('.editSnippet,.resetSnippet,textarea');
    for(const c of controls)c.disabled=true;
    status.textContent=lab?'Running SQL…':'Loading DuckDB-Wasm and Parquet support…';
    try{
      lab??=await (await import('./standalone.mjs')).start();
      for(const b of buttons)if(!b.dataset.check)b.removeAttribute('data-hint');
      const setup=box.querySelector('.inputs textarea')?.value??box.querySelector('.inputs pre code')?.textContent??'';
      const rows=await lab.run(event.target.dataset.demo,sql,setup);
      box.parentElement.querySelector('.resultPane .originalResult').hidden=true;
      box.parentElement.querySelector(".resultPane").querySelector('.liveDuck').append(duckResult(rows,'Browser result'));
      if(!field){
        const note=box.parentElement.querySelector(".resultPane").querySelector('.interpretation');
        if(note)box.querySelector('.snippetStatus').before(note.cloneNode(true));
      }
      status.textContent='Query complete.';
    }catch(error){
      lab?.stop(); lab=null;
      for(const b of buttons)if(b.dataset.cold)b.dataset.hint=b.dataset.cold;
      box.parentElement.querySelector('.resultPane .originalResult').hidden=false;
      status.textContent='Query failed. '+error.message+' · Edit or reset the SQL and retry.';
    }finally{
      busy=false;
      for(const b of buttons)b.disabled=false;
      for(const c of controls)c.disabled=false;
      box.querySelector('.resetSnippet').hidden=false;
    }
  });
  window.addEventListener('pagehide',()=>{lab?.stop();lab=null;});
}

// Mirror only the editable text. The textarea is the sole scrolling and input layer.
function highlightDuckDraft(field, language) {
  const box=field.closest('.snippet');
  if(!box.closest('.du-unit,.duckExamples'))return;
  const mirror=document.createElement('pre');
  mirror.className='draftMirror';
  mirror.setAttribute('aria-hidden','true');
  field.classList.add('duckDraft');
  field.before(mirror);
  const tokens=language==='SQL'
    ? /(--[^\n]*|'(?:''|[^'])*'|"(?:[^"]|"")*"|\b\d+(?:\.\d+)?\b|\b[a-z_]\w*\b)/gi
    : /(#[^\n]*|\/\/[^\n]*|"""|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\b\d+(?:\.\d+)?\b|\b[a-z_]\w*\b)/gi;
  const keywords=/^(select|distinct|as|from|where|by|group|order|asc|desc|limit|cast|create|replace|temp|table|full|outer|join|using|case|when|then|else|end|integer|and|or|in|import|assert|true|false|if|const|await|throw|new)$/i;
  const functions=/^(read_csv|read_parquet|count|avg|sum|groupby|dataframe|agg|df|sql|print|fetch|registerFileBuffer|arrayBuffer|assert_frame_equal)$/i;
  function sync(){
    mirror.style.top=field.offsetTop+'px';
    mirror.style.left=field.offsetLeft+'px';
    mirror.style.width=field.offsetWidth+'px';
    mirror.style.height=field.offsetHeight+'px';
    mirror.scrollTop=field.scrollTop;
    mirror.scrollLeft=field.scrollLeft;
  }
  function paint(){
    const fragment=document.createDocumentFragment();
    for(const text of field.value.split(tokens)){
      const style=/^(#|--|\/\/)/.test(text)?'dc':/^['"]/.test(text)?'ds':/^\d/.test(text)?'dn':
        keywords.test(text)?'dk':functions.test(text)?'dfn':'';
      if(!style){fragment.append(text);continue;}
      const token=document.createElement('span');
      token.className=style;
      token.textContent=text;
      fragment.append(token);
    }
    fragment.append('\n');
    mirror.replaceChildren(fragment);
    sync();
  }
  field.addEventListener('input',paint);
  field.addEventListener('scroll',sync);
  const watcher=new ResizeObserver(sync);
  watcher.observe(field);
  watcher.observe(box);
  field.stopMirror=()=>{watcher.disconnect();mirror.remove();};
  paint();
}
