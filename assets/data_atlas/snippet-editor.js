// Explicitly enabled examples use a fresh, time-limited browser worker.
// Each example owns its draft. The catalogue remains the original source.
function installSnippetEditors(reader, pages) {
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
        stopLocal(box);notify(box, (source.local_worker||source.reader_python)?'Edited locally. Run to update the result.':'Edited locally. Copy to run the example in its own environment.');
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
    const run=controls(box).querySelector('.runLocal');
    if(run){run.disabled=false;box.parentElement.querySelector(".resultPane").querySelector('.localResult').textContent=''}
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
    const example = pages[header.dataset.page]?.examples?.[header.dataset.code];
    if (!example || !box) return;
    if(button.matches('.runLocal')&&example.browser_runnable&&(example.local_worker||example.reader_python)){
      const setup=box.querySelector('.inputs textarea')?.value??example.setup;
      const code=box.querySelector(':scope > textarea')?.value??example.code;
      stopLocal(box);button.disabled=true;
      box.parentElement.querySelector(".resultPane").querySelector(".originalResult").hidden=true;
      controls(box).querySelector('.resetSnippet').hidden=false;
      notify(box,'Starting Python locally…');
      const runPython=example.reader_python?runReaderPython:atlasPython;
      runPython(box,{pkg:example.local_worker,code:setup+'\n'+code,year:2026,area:'All',packages:example.required_packages,files:example.required_files},({result,error})=>{
        button.disabled=false;
        notify(box,error?'Check the Python code.':'Local Python result');
        box.parentElement.querySelector(".resultPane").querySelector('.localResult').textContent=String(error||result).slice(0,5000);
      });
    }
    if (button.matches('.editSnippet')) startEditing(box, example);
    if (button.matches('.resetSnippet')) reset(box);
    if (button.matches('.copySnippet')) copy(box, example);
  });
}

// Independent HTTP reader only. Production uses the website worker.
function runReaderPython(box,params,finish){
 if(location.protocol==='file:'){
  finish({error:'Serve the extracted Atlas over HTTP for live execution. Reset to display the saved result.'});return;
 }
 const worker=new Worker('browser-labs/reader-check.js');
 const close=()=>{clearTimeout(timer);worker.terminate();box.cancelRun=null};
 const done=x=>{close();finish(x)};
 const timer=setTimeout(()=>done({error:'Loading or calculation timed out. Reset or retry.'}),120000);
 box.cancelRun=close;
 worker.onmessage=e=>done(e.data);
 worker.onerror=e=>done({error:e.message||'Unable to load Python.'});
 worker.postMessage(params);
}
