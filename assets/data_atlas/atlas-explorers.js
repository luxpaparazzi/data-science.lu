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
      illustration(box,'Missing values and zero','A missing reading has no measured value. The denominator depends on how that gap is handled.',['Exclude missing','Replace with zero'],(n,view)=>{
        const values=c.missing.map(v=>v===null&&n?0:v);
        const observed=values.filter(v=>v!==null);
        const sum=observed.reduce((a,b)=>a+b,0);
        view.replaceChildren();
        grid(view,'A separate day at the same station',['08:00','12:00','16:00'],[values.map(v=>v===null?'NULL':v+' °C')],(i,j)=>i===0&&j===2);
        return 'Mean = '+sum+' ÷ '+observed.length+' = '+(sum/observed.length)+' °C. '+(n?'The added zero lowers the mean even though the sensor recorded nothing.':'Only the two measured temperatures contribute.');
      },0);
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
  class Explorer extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      const config = JSON.parse(this.getAttribute('data-config'));
      const root = this.attachShadow({mode:'open'});
      if(config.kind==='fundamentals')return fundamentals(root,config);
      const isGit = config.kind === 'staging';
      let staged, head;
      root.innerHTML = '<link rel="stylesheet" href="'+esc(css)+'"><article><h3>'+esc(config.title)+'</h3><p>'+esc(config.intro)+'</p><div class="choices">'+
        config.controls.map(t=>'<button type="button">'+esc(t)+'</button>').join('')+
        '</div><div class="display"></div><p role="status" aria-atomic="true"></p><small>'+esc(config.note)+'</small></article>';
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
