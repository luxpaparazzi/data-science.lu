/* Inline simulations. No network, SQL runtime or repository access. */
(() => {
  if (customElements.get('atlas-explorer')) return;
  const css = new URL('atlas-explorers.css', document.currentScript.src).href;
  const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  function fundamentals(root,c){

    root.innerHTML='<link rel="stylesheet" href="'+esc(css)+'"><article class="fund"><h3>'+esc(c.title)+'</h3></article>';
    const box=root.querySelector('article');
    const add=(parent,tag,text='',cls='')=>{
      const el=document.createElement(tag);
      el.textContent=text;el.className=cls;parent.append(el);return el;
    };
    const resetters=[];
    function illustration(parent,title,prompt,labels,run,initial=-1){
      const part=add(parent,'section');
      if(title)add(part,'h4',title);
      add(part,'p',prompt);
      const buttons=add(part,'div','','choices'),view=add(part,'div'),msg=add(part,'output');
      msg.setAttribute('aria-live','polite');
      function choose(n){
        [...buttons.children].forEach((el,j)=>el.setAttribute('aria-pressed',j===n));
        msg.textContent=n<0?'':run(n,view);
      }
      labels.forEach((s,j)=>add(buttons,'button',s).onclick=()=>choose(j));
      choose(initial);resetters.push(()=>choose(initial));
      return {part,msg,view};
    }
    function grid(parent,title,cols,rows,active){
      const t=add(parent,'table');add(t,'caption',title);
      const head=t.createTHead().insertRow();
      cols.forEach((name,j)=>{let th=add(head,'th',name,active(-1,j)?'lit':'');th.scope='col';if(['Books','Readers','Loans'].includes(title)&&(j===0||title==='Loans'))add(th,'small',title==='Loans'?'Foreign key':'Primary key',title==='Loans'?'foreign':'primary')});
      const body=t.createTBody();
      rows.forEach((row,i)=>{const tr=body.insertRow();row.forEach((v,j)=>add(tr,'td',v,active(i,j)?'lit':''))});
    }
    {
      const pair=add(box,'div','','fundPair');
      const units=add(pair,'section');
      add(units,'h4','Value and unit');
      add(units,'p','The same number can describe different quantities. The unit identifies what was measured.');
      grid(units,'One value, three meanings',['Value','Meaning'],c.units,()=>false);
      illustration(pair,'Anatomy of a data table','The selection highlights the corresponding part of the table.',['Row','Column','Value','ID'],(n,view)=>{
        view.replaceChildren();
        grid(view,'Three readings',['ID','Time','Air (°C)'],c.values,(i,j)=>[i===1,j===2,i===1&&j===2,j===0][n]);
        return ['One row records a single observation.','One column holds the same attribute for each observation.','This cell holds the noon reading of 23 °C.','Each reading has a unique identifier.'][n];
      },0);
      const loans=c.loans.slice();
      let reader=0;
      function draw(n,view){
        reader=n;view.replaceChildren();view.className='fundTables';
        grid(view,'Readers',['ID','Name'],c.readers.map((s,i)=>['R'+(i+1),s]),i=>i===n);
        grid(view,'Loans',['Reader','Book'],loans.map((v,i)=>['R'+(v+1),'B'+(i+1)]),i=>loans[i]===n);
        grid(view,'Books',['ID','Title'],c.books.map((s,i)=>['B'+(i+1),s]),i=>loans[i]===n);
        return c.readers[n]+' has borrowed '+c.books.filter((s,i)=>loans[i]===n).join(' and ')+'.';
      }
      const library=illustration(box,'Relationships between tables','Selected reader and linked loans. Each loan connects one reader to one copy.',c.readers,draw,0);
      const lend=add(library.part,'button','Add loan · '+c.books.at(-1));
      lend.onclick=()=>{
        if(loans.length>=c.books.length)return;
        loans.push(reader);lend.disabled=true;
        library.msg.textContent=draw(reader,library.view)+' The new transaction adds one record to the Loans table.';
      };
      resetters.unshift(()=>{loans.length=c.loans.length;lend.disabled=false});
      add(library.part,'p','The reader ID is a primary key in Readers. It identifies one person. In Loans it is a foreign key that points back to that person. Each book ID identifies one physical copy.');
      const gap=illustration(box,'Missing values and zero','A missing reading has no measured value. The denominator depends on how that gap is handled.',['Exclude missing','Replace with zero'],(n,view)=>{
        const values=c.missing.map(v=>v===null&&n?0:v);
        const observed=values.filter(v=>v!==null);
        const sum=observed.reduce((a,b)=>a+b,0);
        view.replaceChildren();
        grid(view,'A separate day at the same station',['08:00','12:00','16:00'],[values.map(v=>v===null?'NULL':v+' °C')],(i,j)=>i===0&&j===2);
        return 'Mean = '+sum+' ÷ '+observed.length+' = '+(sum/observed.length).toFixed(2)+' °C. '+(n?'The added zero lowers the mean even though the sensor recorded nothing.':'Only the two measured temperatures contribute.');
      },0);
      const measured=c.missing.filter(v=>v!==null);
      const sum=measured.reduce((a,b)=>a+b,0);
      summaryRows(gap.part, [['Exclude missing',sum+' ÷ '+measured.length,(sum/measured.length).toFixed(2)+' °C'],['Replace with zero',sum+' ÷ '+c.missing.length,(sum/c.missing.length).toFixed(2)+' °C']]);
    }
    add(box,'button','Reset').onclick=()=>resetters.forEach(fn=>fn());
  }
  function table(caption, rows, active = []) {
    const cells = rows.map((row, i) => '<tr>' + row.map((value, j) => {
      const tag = i ? 'td' : 'th';
      return '<' + tag + (i ? '' : ' scope="col"') + (active.includes(j) ? ' class="use"' : '') + '>' + esc(value) + '</' + tag + '>';
    }).join('') + '</tr>');
    return '<table><caption>' + caption + '</caption><thead>' + cells[0] + '</thead><tbody>' + cells.slice(1).join('') + '</tbody></table>';
  }
  function query(mode, data) {
    const count = mode === 2;
    const filter = mode === 1;
    const key = count ? 'ward' : 'region';
    const active = [[1,2], [1,2,3], [3]][mode];
    const groups = new Map();
    for (const [, region, age, ward] of data) {
      if (filter && ward !== 'A') continue;
      const name = count ? ward : region;
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(age);
    }
    const result = Array.from(groups.keys()).sort().map(name => {
      const ages = groups.get(name);
      const mean = ages.reduce((a,b) => a+b, 0) / ages.length;
      return [name, count ? ages.length : mean.toFixed(2)];
    });
    const sql = '<b>SELECT</b> ' + key + ', ' + (count ? 'COUNT(*) AS visits' : 'AVG(age) AS mean_age') +
      "<br><b>FROM</b> read_parquet('visits.parquet')" + (filter ? "<br><b>WHERE</b> ward = 'A'" : '') +
      '<br><b>GROUP BY</b> ' + key + ' <b>ORDER BY</b> ' + key + ';';
    const notes = ['Region groups the visits. Age supplies the values to average. ID and Ward can stay on disk.',
      'Ward never appears in the result. DuckDB still needs it to decide which visits qualify. Only rows 1 and 4 count.',
      'Each row represents one visit. COUNT(*) counts rows in each ward without reading the visit IDs.'];
    return ['<div class="code">'+sql+'</div><div class="pair">'+
      table('Simulated Parquet file', [['ID','Region','Age','Ward'], ...data], active) +
      table('Query result', [[count ? 'Ward' : 'Region', count ? 'Visits' : 'Mean age (years)'], ...result])+'</div>',
      active.length+' of 4 columns required. '+notes[mode]];
  }
  function summaryRows(parent,rows){
    const block=document.createElement('div');
    block.className='methodOverview';
    block.innerHTML=rows.map(([title,a,b])=>'<div><strong>'+esc(title)+'</strong><span>'+esc(a)+'</span><span>'+esc(b)+'</span></div>').join('');
    parent.querySelector('.choices').before(block);
  }
  function clinics(equal, data) {
    const rates = data.map(row => row.map(([n,d]) => n/d));
    const pct = n => (n * 100).toFixed(2) + '%';
    const totals = data.map((row,i) => equal ? (rates[i][0]+rates[i][1])/2 :
      (row[0][0]+row[1][0])/(row[0][1]+row[1][1]));
    const cells = data.map((row,i) => [i ? 'B' : 'A', ...row.map(([n,d],j) => n+' of '+d+' · '+pct(rates[i][j]))]);
    const bars = totals.map((r,i) => '<div class="bar">Clinic '+(i?'B':'A')+'<span><i style="width:'+pct(r)+'"></i></span><strong>'+pct(r)+'</strong></div>').join('');
    return [table('Recoveries by severity · simulated records',[['Clinic','Mild cases','Severe cases'],...cells])+
      '<h4>'+(equal?'Equal weights · 50% mild and 50% severe':'Observed mix · 100 patients per clinic')+'</h4>'+bars,
      'Clinic '+(totals[0]>totals[1]?'A':'B')+' leads by '+(100*Math.abs(totals[0]-totals[1])).toFixed(2)+' percentage points. '+
      (equal?'Only the weights changed. Both clinics now have the same case mix.':'Severe cases account for 90% of Clinic A’s patients and 10% of Clinic B’s. The two totals reflect different mixes.')];
  }
  function iot(root, config) {
    const sampling = config.kind === 'iot_sampling';
    root.innerHTML = '<link rel="stylesheet" href="'+esc(css)+'"><article><h3>'+esc(config.title)+'</h3><p>'+esc(config.intro)+'</p><div class="choices">'+config.controls.map(t=>'<button type="button">'+esc(t)+'</button>').join('')+'<button type="button" class="iotReset">Reset</button></div><div class="display"></div><p role="status" aria-atomic="true"></p><small>'+esc(config.note)+'</small></article>';
    const controls = [...root.querySelectorAll('.choices button:not(.iotReset)')];
    const rows=sampling?[1,5,10].map(minutes=>{
      const readings=config.values.filter((_,index)=>index%minutes===0);
      return [minutes+(minutes===1?' minute':' minutes'),readings.length+' readings','Maximum '+Math.max(...readings).toFixed(2)+' kW'];
    }):[
      ['Home Assistant','state · W to kW','last_updated · platform update'],
      ['MQTT','payload.power_kw · kW','payload.timestamp · measurement message'],
      ['openHAB','response.state · W to kW','received_at · collector receipt']
    ];
    summaryRows(root,rows);
    const display = root.querySelector('.display'), status = root.querySelector('[role=status]');
    function render(i) {
      controls.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      if (sampling) {
        const interval = [1,5,10][i], readings = config.values;
        const chosen = readings.map((v,j)=>({v,j})).filter(p=>p.j%interval===0);
        const X = j=>39+j*15, Y = v=>143-v*46;
        const line = readings.map((v,j)=>X(j)+','+Y(v)).join(' ');
        display.innerHTML='<svg class="iotChart" viewBox="0 0 360 177" role="img" aria-label="Power in kilowatts, one-minute reference trace and selected observations"><text x="39" y="12">Power (kW)</text>'+[0,1,2].map(v=>'<line x1="39" x2="339" y1="'+Y(v)+'" y2="'+Y(v)+'"/><text x="31" y="'+(Y(v)+4)+'" text-anchor="end">'+v+'</text>').join('')+'<polyline points="'+line+'"/>'+chosen.map(p=>'<circle cx="'+X(p.j)+'" cy="'+Y(p.v)+'" r="3.7"/>').join('')+[0,5,10,15,20].map(j=>'<text x="'+X(j)+'" y="160" text-anchor="middle">06:'+String(j).padStart(2,'0')+'</text>').join('')+'<text x="339" y="174" text-anchor="end">UTC</text></svg><p class="iotLegend"><span>— Reference trace</span><span>● Retained readings</span></p>';
        status.textContent=chosen.length+' readings · observed maximum '+Math.max(...chosen.map(p=>p.v)).toFixed(2)+' kW.';
      } else {
        const {source,payload}=config.values[i];
        let value, unit, time, meaning, entity;
        if(source==='home_assistant'){
          value=Number(payload.state);unit=payload.attributes.unit_of_measurement;time=payload.last_updated;meaning='platform update time';entity=payload.entity_id;
        }else if(source==='mqtt'){
          value=payload.payload.power_kw;unit='kW';time=payload.payload.timestamp;meaning='payload timestamp';entity=payload.topic;
        }else{
          const parts=payload.response.state.split(' ');value=Number(parts[0]);unit=parts[1];time=payload.received_at;meaning='collector receipt time';entity=payload.response.name;
        }
        const valid=Number.isFinite(value)&&['W','kW'].includes(unit);
        const normal={sensor_id:'grid_power',source,source_id:entity,timestamp:time,time_basis:meaning,value_kw:valid?(unit==='W'?value/1000:value):null,quality:valid?'valid':'invalid'};
        display.innerHTML='<div class="iotPayload"><div><h4>Source record</h4><pre></pre></div><div><h4>Normalised record</h4><pre></pre></div></div>';
        const pres=display.querySelectorAll('pre');
        pres[0].textContent=JSON.stringify(payload,null,2);pres[1].textContent=JSON.stringify(normal,null,2);
        status.textContent=valid?'Value: '+normal.value_kw.toFixed(2)+' kW · '+meaning+'.':'No valid measured value.';
      }
    }
    controls.forEach((b,i)=>b.onclick=()=>render(i));
    root.querySelector('.iotReset').onclick=()=>render(0);
    render(0);
  }
  function wearableLab(root, config) {
    const make = (parent, tag, text='', cls='') => {
      const node=document.createElement(tag);
      node.textContent=text;
      node.className=cls;
      parent.append(node);
      return node;
    };
    const sheet=make(root,'link');
    sheet.rel='stylesheet'; sheet.href=css;
    const frame=config.kind==='wearable_sources'?make(root,'details','','wearFold'):root;
    if(frame!==root)make(frame,'summary','Select a platform and content type');
    const box=make(frame,'article','','wearLab');
    const controls=make(box,'div','','choices');
    function choose(label, items) {
      const select=make(make(controls,'label',label),'select');
      for(const item of items)select.add(new Option(item,item));
      return select;
    }
    const asset=path=>new URL(path,css).href;
    function link(parent, text, url, download=false) {
      const a=make(parent,'a',text);
      a.href=asset(url);
      if(download)a.download='';
      else {a.target='_blank'; a.rel='noopener noreferrer';}
      if(!download&&config.reference_languages?.[url]){
        import(new URL('../atlas-reference-links.js',css).href).then(({appendReferenceAlternatives})=>{
          if(a.isConnected)appendReferenceAlternatives(a,config.reference_languages,url);
        }).catch(error=>console.error('Could not render reference languages',error));
      }
    }
    if(config.kind==='wearable_sources') {
      const providers=config.providers;
      const platform=choose('Platform',providers.map(p=>p.name));
      const type=choose('Content type',[]);
      const setup=make(box,'p');
      const heading=make(box,'h3');
      const purpose=make(box,'p');
      const links=make(box,'div','','wearLinks');
      const source=make(box,'pre');
      source.tabIndex=0;
      const ref=make(box,'p');
      const copy=make(controls,'button','Copy code');
      const state=make(box,'span');
      state.setAttribute('role','status');
      copy.onclick=async()=>{
        try{await navigator.clipboard.writeText(source.textContent);state.textContent='Copied.';}
        catch{const range=document.createRange();range.selectNodeContents(source);
          const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);
          state.textContent='Use the Copy command to copy the selection.';}
      };
      function display() {
        const p=providers[platform.selectedIndex], item=p.samples[type.selectedIndex];
        setup.textContent=p.setup;
        heading.textContent=item.label+' · '+item.method+' · '+p.lang;
        purpose.textContent=item.purpose;
        source.innerHTML=item.highlighted;
        source.scrollTop=source.scrollLeft=0;
        links.replaceChildren();
        link(links,'Operation reference',item.docs);
        if(p.guide)link(links,p.guideLabel,p.guide);
        if(item.docs!==p.url)link(links,p.reference,p.url);
        if(p.policy)link(links,'API usage policy',p.policy);
        ref.textContent=p.lookup;
        state.textContent='';
      }
      function changePlatform() {
        type.replaceChildren();
        for(const sample of providers[platform.selectedIndex].samples)type.add(new Option(sample.label));
        display();
      }
      platform.onchange=changePlatform;
      type.onchange=display;
      make(controls,'button','Reset').onclick=()=>{platform.selectedIndex=0;changePlatform();};
      changePlatform();
      return;
    }
    if(config.kind==='wearable_garmin'){
      const snapshot=choose('Garmin response',['First download','After a correction']);
      const start=choose('Start offset',['0','1','2','3']);
      const limit=choose('Page size',['20','1','2']);
      const save=make(controls,'button','Sync this page');
      const reset=make(controls,'button','Reset');
      const path=make(box,'code','','wearPath');
      const preview=make(box,'pre');
      preview.tabIndex=0;
      const status=make(box,'p');
      status.setAttribute('role','status');
      const store=new Map();
      function activeRows(){
        const offset=Number(start.value);
        return config.snapshots[snapshot.selectedIndex].slice(offset,offset+Number(limit.value));
      }
      function draw(){
        path.textContent='GET /activitylist-service/activities/search/activities?activityType=running&start='+start.value+'&limit='+limit.value;
        const rows=activeRows();
        preview.textContent='[\n'+rows.map(row=>'  '+JSON.stringify(row)).join(',\n')+'\n]';
        status.textContent=rows.length+' returned · '+store.size+' stored in this preview. '+(rows.length?'Sync this page to apply the selected response.':'No rows on this page. Stored records are unchanged.');
      }
      save.onclick=()=>{
        let added=0,changed=0,same=0;
        for(const row of activeRows()){
          const id='garmin:demo:'+row.activityId;
          const body=JSON.stringify(row);
          if(!store.has(id))added++;
          else if(store.get(id)!==body)changed++;
          else same++;
          store.set(id,body);
        }
        status.textContent=added+' added · '+changed+' changed · '+same+' unchanged · '+store.size+' stored in this preview.';
      };
      reset.onclick=()=>{
        store.clear();
        snapshot.selectedIndex=start.selectedIndex=limit.selectedIndex=0;
        draw();
      };
      snapshot.onchange=start.onchange=limit.onchange=draw;
      draw();return;
    }
    if(config.kind==='wearable_threshold'){
      const input=make(make(controls,'label','Heart rate threshold (bpm) '),'input');
      Object.assign(input,{type:'range',min:100,max:180,step:1,value:145});
      const current=make(controls,'strong');
      const plot=make(box,'div','','wearTrace');
      const result=make(box,'p','','wearResult');
      result.setAttribute('role','status');
      const hr=config.hr,points=[];
      for(let j=0;j<hr.length;j+=30)points.push(hr.slice(j,j+30).reduce((a,b)=>a+b)/30);
      const x=v=>52+610*v/hr.length,y=n=>226-(n-90)*2;
      function trace(){
        const t=Number(input.value);
        current.textContent=t+' bpm';
        const secs=hr.filter(v=>v>=t).length;
        result.textContent=Math.floor(secs/60)+' min '+String(secs%60).padStart(2,'0')+' s at or above '+t+' bpm · '+secs.toLocaleString('en-GB')+' of '+hr.length.toLocaleString('en-GB')+' readings';
        const path=points.map((v,i)=>(i?'L':'M')+x(30*i+15)+','+y(v)).join(' ');
        plot.innerHTML='<svg viewBox="0 0 690 274" role="img" aria-label="Half-minute averages of heart rate during a 55-minute run with the selected threshold in orange">'+
          [100,120,140,160,180].map(v=>'<path class="gridLine" d="M52 '+y(v)+'h610"/><text x="42" y="'+(y(v)+5)+'" text-anchor="end">'+v+'</text>').join('')+
          '<text x="6" y="20">bpm</text><path class="heartRate" d="'+path+'"/>'+
          '<path class="threshold" d="M52 '+y(t)+'h610"/>'+
          [0,10,20,30,40,55].map(m=>'<text x="'+x(m*60)+'" y="251" text-anchor="middle">'+m+'</text>').join('')+
          '<text x="351" y="272" text-anchor="middle">Elapsed time (min)</text></svg>';
      }
      input.oninput=trace;
      make(controls,'button','Reset').onclick=()=>{input.value=145;trace();};
      trace();return;
    }
    const storage=config.kind==='wearable_storage';
    const specs=storage?[
      ['fetch','Read one workout (ms)','Read all 3,600 samples for one activity, including conversion to rows for native readers or retrieval of one binary block in IndexedDB.'],
      ['scan','Count seconds across all workouts (ms)','Scan 3,942,000 samples and count the seconds at or above 145 bpm separately for each of the 1,095 activities.'],
      ['detect','Check 30 revisions (ms)','Compare 30 supplied revision numbers with stored values and identify the changed activity. The provider request is excluded.'],
      ['add','Insert one workout (ms)','Add one new activity and its 3,600 readings.'],
      ['edit','Replace one recording (ms)','Replace 3,600 readings for one existing activity after increasing its heart rate values by 5 bpm.'],
      ['delete','Delete one workout (ms)','Remove the activity added in the insert test. Deleting a file and committing a database transaction offer different recovery guarantees.'],
      ['load','Store all workouts (ms)','Write all 1,095 activities from a prepared data frame or binary buffer. CSV parsing and the provider download are excluded.'],
      ['MB','Storage on disk (MB)','Measure database relations or file lengths after loading the full history. This excludes separate recovery logs and backups.']
    ]:[
      ['size','Storage on disk (MB)','Store the same eight fields for 365 one-hour activities. The five formats were measured only for this history length.'],
      ['parse','Read and parse CSV (ms)','Read all eight columns into memory. The browser starts with CSV bytes in memory and local Python reads a file. This stops before any heart-rate calculation.'],
      ['init','Start the runtime (ms)','Initialise the locally served browser runtime and libraries before reading the CSV. JavaScript is built in. Local Python libraries were preloaded.'],
      ['first','First heart-rate count (ms)','After import, group the one-second samples by activity ID and count readings at or above 145 bpm for each activity once.'],
      ['rep','Repeat the heart-rate count (ms)','Repeat the same count seven times on the data already in memory. Each trial contributes its median time for one repeat. No CSV is read again.']
    ];
    const metric=choose('Measurement',specs.map(r=>r[1]));
    const history=storage?null:choose('Training history',['One run','30 days','One year','Three years']);
    const summary=make(box,'p');
    summary.setAttribute('role','status');
    const chart=make(box,'div');
    const legend=make(box,'p');
    const raw=make(box,'div','','wearLinks');
    if(storage){
      link(raw,'Storage trial medians (CSV)',config.resultsFile);
    }else{
      link(raw,'Measured file sizes and schema',config.storageFile);
      link(raw,'All 72 runtime trials (JSON)',config.resultsFile);
    }
    let previous=3;
    function draw() {
      const [key,title,meaning]=specs[metric.selectedIndex];
      const disk=key==='size'||key==='MB';
      let rows,context;
      if(storage){
        rows=config.rows.map(r=>[r.mode,r[key]]);
        context='Three years · 1,095 workouts';
      }else{
        if(disk&&!history.disabled){previous=history.selectedIndex;history.selectedIndex=2;}
        if(!disk&&history.disabled)history.selectedIndex=previous;
        history.disabled=disk;
        const days=[1,30,365,1095][history.selectedIndex];
        const trials=config.results[days];
        rows=disk?config.sizes:trials.map(r=>[r.name,r[key]]);
        context=(days*3600).toLocaleString('en-GB')+' samples'+(disk?'':' · '+(trials[0].size/1e6).toFixed(2)+' MB CSV');
      }
      const max=Math.max(...rows.map(r=>r[1]||0));
      summary.replaceChildren();
      make(summary,'strong',context);
      make(summary,'br');
      summary.append(meaning);
      chart.replaceChildren();
      rows.forEach(([label,n],i)=>{
        const row=make(chart,'div','','wearBar');
        make(row,'span',label);
        const track=make(row,'span','','track');
        if(n!=null) {
          const fill=make(track,'i','','barFill');
          fill.style.width=(100*n/max)+'%';
          fill.classList.toggle('comparison',storage ? label==='Hybrid' : !disk && i>=3);
        }
        const duration=n===null?(i?'Preloaded':'Built in'):!storage&&n<0.1?'<0.1 ms':n.toFixed(storage?2:1)+' ms';
        make(row,'strong',disk?n.toFixed(2)+' MB':duration);
      });
      legend.textContent=(storage?'Teal marks SQLite with Parquet. ':disk?'1 MB = 1,000,000 bytes. ':'Blue shows the browser engines. Teal shows local Python. ')+'Each scale runs from zero to the largest value shown.';
    }
    metric.onchange=draw;if(history)history.onchange=draw;
    function reset(){
      metric.selectedIndex=storage?0:1;
      if(history){history.disabled=false;history.selectedIndex=3;}
      draw();
    }
    make(controls,'button','Reset').onclick=reset;
    reset();
  }
  function wearableVolume(root, config) {
    const choices = [
      ['Run duration', [30, 60, 120], 60, ' min'],
      ['Sampling interval', [0.1, 1, 5, 10], 1, ' s'],
      ['Retention', [1, 3, 5, 10], 1, ' year(s)'],
      ['Athletes', [1, 10, 100, 1000], 1, ''],
      ['Bytes per sample', [40, 6], 40, '']
    ];
    root.innerHTML = '<link rel="stylesheet" href="'+esc(css)+'"><article><h3>'+esc(config.title)+'</h3><p>'+esc(config.intro)+'</p><div class="choices wearableChoices">'+choices.map(([label, values, start, unit])=>'<label>'+label+' <select>'+values.map(v=>'<option value="'+v+'"'+(v===start?' selected':'')+'>'+v+unit+'</option>').join('')+'</select></label>').join('')+'<button type="button">Reset</button></div><div class="display"></div><p role="status" aria-atomic="true"></p><small>'+esc(config.note)+'</small></article>';
    const controls = [...root.querySelectorAll('select')];
    const status = root.querySelector('[role=status]');
    // Time only the counting loop. Keep this independent of the stored CSV trials.
    const demo=root.querySelector('.display');
    const run=document.createElement('button');
    run.type='button';
    run.textContent='Time the JavaScript calculation on this device';
    const result=document.createElement('p');
    result.setAttribute('aria-live','polite');
    demo.before(status);
    demo.append(run,result);
    run.onclick=()=>{
      const [minutes, interval, years, athletes]=controls.map(el=>Number(el.value));
      const length=Math.ceil(minutes*60/interval), sessions=365*years*athletes;
      const n=length*sessions;
      if(n>5000000)return;
      const ids=new Int32Array(n), rate=new Int16Array(n);
      for(let i=0;i<n;i++){
        ids[i]=Math.floor(i/length);
        rate[i]=Math.round(135+15*Math.sin(6*(i%length)/length)+3*Math.cos(i*1.7));
      }
      const elapsed=[];
      let sum=0;
      for(let trial=0;trial<8;trial++){
        const start=performance.now();
        const counts=new Int32Array(sessions);
        for(let i=0;i<n;i++)if(rate[i]>=145)counts[ids[i]]++;
        const ms=performance.now()-start;
        if(trial)elapsed.push(ms);
        sum=counts.reduce((a,b)=>a+b,0);
      }
      const median=elapsed.sort((a,b)=>a-b)[3];
      result.textContent=(median<0.1?'<0.1':median.toFixed(1))+' ms median for '+n.toLocaleString('en-GB')+' samples. '+sum.toLocaleString('en-GB')+' readings reached 145 bpm or higher.';
    };
    function render() {
      const [minutes, interval, years, athletes, bytes] = controls.map(el=>Number(el.value));
      const rows = athletes * 365 * years * Math.ceil(minutes*60/interval);
      run.disabled=rows>5000000;
      result.textContent=run.disabled?'Reduce the volume to at most 5 million samples to run the local test.':'This separate test generates IDs and heart rates locally. It times seven counts after one warm-up and skips file import.';
      status.textContent = rows.toLocaleString('en-GB')+' rows · '+(rows*bytes/1e6).toFixed(2)+' MB of numeric values. '+(rows>3942000?'This exceeds the largest tested row count.':'This row count falls within the tested range.');
    }
    controls.forEach(el=>el.addEventListener('change',render));
    root.querySelector('button').onclick=()=>{controls.forEach((el,i)=>el.value=String(choices[i][2]));render();};
    render();
  }
  function sensorVolume(root, config) {
    // All values are illustrative collection assumptions, not measured storage.
    root.innerHTML = '<link rel="stylesheet" href="'+esc(css)+'"><article><h3>'+esc(config.title)+'</h3><p>'+esc(config.intro)+'</p><div class="choices sensorInputs"></div><div class="snap"></div><p role="status" aria-atomic="true"></p><small>'+esc(config.note)+'</small></article>';
    const choices=root.querySelector('.sensorInputs');
    const inputs=config.fields.map(f=>{
      const label=document.createElement('label');
      label.textContent=f.label;
      const input=document.createElement('input');
      input.type='number'; input.min='0'; input.max=String(f.max); input.step='1';
      input.value=String(f.value); label.append(input); choices.append(label);
      input.addEventListener('input',render); return input;
    });
    const button=document.createElement('button');button.textContent='Reset';button.type='button';choices.append(button);
    const status=root.querySelector('[role=status]'), snap=root.querySelector('.snap');
    function render(){
      if(inputs.some(el=>!el.validity.valid||el.value==='')){snap.replaceChildren();status.textContent='Enter whole numbers in the permitted ranges.'; return;}
      const [minute,ten,events,frequency,bytes,days]=inputs.map(el=>Number(el.value));
      const rows=1440*minute+8640*ten+events*frequency;
      const rate=rows/86400, volume=rows*bytes*days/1e9;
      const metrics=[['Records per day',rows.toLocaleString('en-GB')],['Records per year',(rows*365).toLocaleString('en-GB')],['GB per year',(rows*bytes*365/1e9).toFixed(2)],['GB for '+days+' days',volume.toFixed(2)]];
      snap.innerHTML=metrics.map(([k,v])=>'<div>'+esc(k)+'<code>'+esc(v)+'</code></div>').join('');
      status.textContent=rows.toLocaleString('en-GB')+' records/day · '+rate.toFixed(2)+'/s · '+volume.toFixed(2)+' GB decimal payload';
    }
    button.onclick=()=>{inputs.forEach((el,i)=>el.value=config.fields[i].value);render();};render();
  }
  function sensorReplay(root, config) {
    root.innerHTML='<link rel="stylesheet" href="'+esc(css)+'"><article><h3>'+esc(config.title)+'</h3><p>'+esc(config.intro)+'</p><div class="choices"></div><div class="display"></div><p role="status" aria-atomic="true"></p><small>'+esc(config.note)+'</small></article>';
    const actions=root.querySelector('.choices'), display=root.querySelector('.display'), status=root.querySelector('[role=status]');
    const records=new Map();let checkpoint='';
    function render(inserted=0, duplicates=0){
      const rows=[...records.values()].sort((a,b)=>a.time.localeCompare(b.time));
      display.innerHTML='<table><thead><tr><th scope="col">UTC update</th><th scope="col">Value (kW)</th><th scope="col">Quality</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+esc(r.time.slice(11,16))+'</td><td>'+esc(r.value===null?'NULL':r.value.toFixed(2))+'</td><td>'+esc(r.quality)+'</td></tr>').join('')+'</tbody></table>';
      status.textContent=records.size+' unique rows · '+inserted+' inserted · '+duplicates+' duplicates · checkpoint '+(checkpoint||'not started');
    }
    function apply(batch){
      let inserted=0,duplicates=0;
      for(const row of batch.rows){
        if(records.has(row.time))duplicates++;
        else {records.set(row.time,row);inserted++;}
      }
      checkpoint=checkpoint>batch.stop?checkpoint:batch.stop;render(inserted,duplicates);
    }
    const add=(name,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=fn;actions.append(b);};
    add('First batch',()=>apply(config.batches[0]));
    add('Retry same batch',()=>apply(config.batches[0]));
    add('Catch-up after interruption',()=>apply(config.batches[1]));
    add('Reset',()=>{records.clear();checkpoint='';render();});
    render();
  }
  function samplingLab(root,c){
    root.innerHTML='<link rel="stylesheet" href="'+esc(css)+'"><article class="sampling"><h3>'+esc(c.title)+'</h3><p>'+esc(c.intro)+'</p>'+
      '<div class="choices"><label>Sampling design<select></select></label><button type="button" class="resample">Redraw</button><button type="button" class="restore">Reset</button></div>'+
      '<p class="rule"></p><div class="comparison"></div><p role="status" aria-atomic="true"></p><small>'+esc(c.note)+'</small></article>';
    const get=sel=>root.querySelector(sel), select=get('select');
    for (const design of c.designs) select.add(new Option(design.name,design.id));
    const groups=[...new Set(c.rows.map(r=>r[1]))].sort();
    const partition=group=>c.rows.filter(r=>r[1]===group);
    const byId=new Map(c.rows.map(row=>[row[0], row]));
    let iteration=0;
    function draw(d){
      if(!iteration)return d.first.map(id=>byId.get(id));
      // Rewind the sequence when switching designs so both cluster stages
      // start from the same pair of groups for a given repeat.
      let state=Math.imul(iteration+c.seed,2654435761)>>>0;
      const random=()=>{
        state=(Math.imul(1664525,state)+1013904223)>>>0;
        return state/4294967296;
      };
      function sample(input,n,weighted=false){
        const pool=input.slice(),out=[];
        while(out.length<n){
          let pos=Math.floor(random()*pool.length);
          if(weighted){
            let t=random()*pool.reduce((a,r)=>a+r[2],0);
            pos=pool.findIndex(r=>(t-=r[2])<0);
          }
          out.push(pool.splice(pos,1)[0]);
        }
        return out;
      }
      switch(d.id){
        case 'proportional':return groups.flatMap(g=>sample(partition(g),Math.round(partition(g).length*d.frac)));
        case 'equal':return groups.flatMap(g=>sample(partition(g),d.n));
        case 'cluster':return sample(groups,d.k).flatMap(partition);
        case 'two-stage':return sample(groups,d.k).flatMap(g=>sample(partition(g),d.n));
        case 'systematic':{
          const start=Math.floor(random()*d.step);
          return c.rows.filter((_,i)=>i%d.step===start);
        }
        default:return sample(c.rows,d.n,d.id==='weighted');
      }
    }
    function show(){
      const d=c.designs[select.selectedIndex],drawn=draw(d);
      get('.rule').textContent=d.rule;
      function distribution(label,input){
        const parts=groups.map((g,i)=>{
          const n=input.filter(r=>r[1]===g).length;
          const pct=n*100/input.length;
          return {g,i,n,pct};
        });
        return '<h4>'+label+' · '+input.length+' visits</h4><div class="allocation" aria-hidden="true">'+
          parts.map(p=>'<span class="g'+p.i+'" style="width:'+p.pct+'%">'+(p.pct>7?esc(p.g):'')+'</span>').join('')+
          '</div><div class="breakdown">'+parts.map(({g,n,pct})=>'<div><b>'+esc(g)+'</b> '+n+' <small>'+Number(pct.toFixed(1))+'%</small></div>').join('')+'</div>';
      }
      get('.comparison').innerHTML=distribution('Population',c.rows)+distribution('Sample',drawn);
      const mean=rows=>(rows.reduce((s,r)=>s+r[2],0)/rows.length).toFixed(2);
      get('[role=status]').textContent='Draw '+(iteration+1)+' · '+drawn.length+' visits from '+new Set(drawn.map(r=>r[1])).size+' clinics. Mean wait in the sample: '+mean(drawn)+' min. Population mean: '+mean(c.rows)+' min.';
    }
    select.onchange=show;
    get('.resample').onclick=()=>{iteration++;show()};
    get('.restore').onclick=()=>{iteration=0;select.selectedIndex=0;show()};
    show();
  }
  class Explorer extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      const config = JSON.parse(this.getAttribute('data-config'));
      const root = this.attachShadow({mode:'open'});
      if(config.kind==='sampling_design')return samplingLab(root,config);
      if(config.kind==='fundamentals')return fundamentals(root,config);
      if(['wearable_sources','wearable_benchmarks','wearable_storage','wearable_threshold','wearable_garmin'].includes(config.kind))return wearableLab(root,config);
      if(config.kind==='wearable_volume')return wearableVolume(root,config);
      if(config.kind==='sensor_volume')return sensorVolume(root,config);
      if(config.kind==='sensor_replay')return sensorReplay(root,config);
      if(['iot_sampling','iot_mapping'].includes(config.kind))return iot(root,config);
      const isGit = config.kind === 'staging';
      let staged, head;
      root.innerHTML = '<link rel="stylesheet" href="'+esc(css)+'"><article><h3>'+esc(config.title)+'</h3><p>'+esc(config.intro)+'</p><div class="choices">'+
        config.controls.map(t=>'<button type="button">'+esc(t)+'</button>').join('')+
        '</div><div class="display"></div><p role="status" aria-atomic="true"></p><small>'+esc(config.note)+'</small></article>';
      if(!isGit&&config.kind!=='columns'){
        const results=[false,true].map(equal=>{
          const values=config.values.map(([[a,b],[c,d]])=>((equal?(a/b+c/d)/2:(a+c)/(b+d))*100).toFixed(2)+'%');
          return [equal?'Equal case mix':'Observed case mix','Clinic A · '+values[0],'Clinic B · '+values[1]];
        });
        summaryRows(root,results);
      }
      const buttons = Array.from(root.querySelectorAll('button'));
      function update(i) {
        let view, statement;
        if (isGit) {
          const [original,initial,file] = config.values;
          let command;
          if (i===2) {
            head=original;
            staged=initial;
            command='git diff --staged';
            statement='You saved 2026. Git is still about to commit 2025. The staging area explains why.';
          } else if (i===0) {
            staged=file;
            command='git add analysis.py';
            statement=head===file ? 'The file already matches the latest commit.' : 'The staged copy now contains 2026. The latest commit still contains '+head+'.';
          } else {
            const same=head===staged;
            head=staged;
            command='git commit -m "Update analysis year"';
            statement=same ? 'No staged changes remain.' : head===file ? 'Git recorded 2026. All three copies now agree.' : 'Git recorded 2025. Your edit to 2026 is safe on disk and still unstaged.';
          }
          view='<div class="snap">'+[file,staged,head].map((v,j)=>'<div>'+['Working file','Staging area','Latest commit'][j]+'<code>year = '+v+'</code></div>').join('')+'</div><div class="code">'+command+'</div>';
        } else {
          buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
          [view,statement]=(config.kind==='columns'?query:clinics)(i,config.values);
        }
        root.querySelector('.display').innerHTML=view;
        root.querySelector('[role=status]').textContent=statement;
      }
      buttons.forEach((button,i)=>button.addEventListener('click',()=>update(i)));
      update(isGit?2:0);
    }
  }
  customElements.define('atlas-explorer',Explorer);
})();
