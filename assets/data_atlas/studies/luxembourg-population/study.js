'use strict';

(function runStudy() {
  const element = id => document.getElementById(id);
  const number = n => n.toLocaleString('en-GB');
  const percent = (n, precision=2) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(precision) + '%';
  const signed = n => (n>0 ? '+' : n<0 ? '−' : '') + number(Math.abs(n));
  const change = (a,b) => 100*(b-a)/a;
  const canonical = document.querySelector('link[rel=canonical]').href;
  const place = element('place'), map = element('map'), tip = element('tip');
  const url = new URL(location.href);
  const records = municipalities.map(r => ({
    ...r, name:r.code==='0304' ? 'Luxembourg City' : r.name,
    gain:r.counts[15]-r.counts[14], rate:change(r.counts[14],r.counts[15]),
    trend:r.counts.map(v=>change(r.counts[0],v))
  })).sort((a,b)=>a.name.localeCompare(b.name,'fr'));
  const byCode = new Map(records.map(r=>[r.code,r]));
  const totals = (rows, index) => rows.reduce((sum,r)=>sum+r.counts[index],0);
  const country = Array.from({length:16},(_,i)=>totals(records,i));
  const national = country.map(v=>change(country[0],v));
  const colour = r => r.rate<0 ? '--down' : r.rate<1 ? '--slow' : r.rate<2 ? '--middle' : r.rate<3 ? '--quick' : '--fast';
  for (const r of records) {
    place.add(new Option(r.name,r.code));
    const path = document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d',r.path);
    path.setAttribute('fill','var('+colour(r)+')');
    path.dataset.code = r.code;
    path.id = "map-"+r.code;
    element("shapes").append(path);
  }

  function drawTrend(r) {
    const isDensity=mode==='density', isGain=mode==='gain';
    const title=isDensity?'Residents per km² since 2011':isGain?'Annual change in residents':'Population change since 2011';
    const series=isDensity?r.counts.map((_,i)=>density(r,i)):isGain?r.counts.slice(1).map((v,i)=>v-r.counts[i]):r.trend;
    const comparison=isDensity?country.map((_,i)=>average(records,i)):isGain?country.slice(1).map((v,i)=>(v-country[i])/records.length):national;
    const label=isGain?'Municipal average':'Whole country';
    const format=v=>isDensity?perKm(v):isGain?signed(Math.round(v)):percent(v,1);
    const unit=isDensity||isGain?'':'%';
    const min=Math.min(0,...series,...comparison), max=Math.max(...series,...comparison);
    const base=10**Math.floor(Math.log10((max-min)/4));
    let step=[1,1.5,2,2.5,3,4,5,6,8,10,15].map(x=>x*base).find(x=>(Math.floor(min/x)+4)*x>=max);
    const low=Math.floor(min/step)*step, high=low+step*4;
    document.querySelector('.trend h3').textContent=title;
    element('localKey').nextElementSibling.textContent=label;
    const x = i=>51+i*390/(series.length-1), y = rate=>14+(high-rate)*132/(high-low);
    const line = (values, colour, dash='') =>
      '<polyline fill="none" stroke="'+colour+'" stroke-width="3.3" stroke-linejoin="round" stroke-dasharray="'+dash+
      '" points="'+values.map((v,i)=>x(i)+','+y(v)).join(' ')+'"/><circle fill="'+colour+'" cx="'+x(series.length-1)+'" cy="'+y(values.at(-1))+'" r="4.3"/>';
    const graph = element('trend');
    graph.setAttribute('aria-label',title+'. '+r.name+' '+format(series.at(-1))+', '+label+' '+format(comparison.at(-1)));
    const grid = [];
    for(let i=0;i<5;i++){
      const v = low+i*step;
      grid.push('<path d="M51 '+y(v)+' H442" stroke="'+(v===0?'#99b3bd':'#d6e4e6')+'"/><text x="43" y="'+(y(v)+4)+'" text-anchor="end">'+number(v)+unit+'</text>');
    }
    for(const i of (isGain?[0,4,9,14]:[0,5,10,15])) grid.push('<text x="'+x(i)+'" y="169" text-anchor="middle">'+(2011+i+Number(isGain))+'</text>');
    graph.innerHTML = '<g font-size="13" fill="#435e6c">'+grid.join('')+'</g>'+line(comparison,'var(--blue)','7 5')+line(series,'var(--teal)');
    element('localKey').textContent = r.name;
    element('trendNote').textContent = '2026 · '+r.name+' '+format(series.at(-1))+'  ·  '+label+' '+format(comparison.at(-1));
  }

  const density = (r,i) => r.counts[i]/r.area;
  const perKm = n => n.toLocaleString('en-GB',{minimumFractionDigits:1,maximumFractionDigits:1});
  const deltaKm = n => (n>0?'+':'')+perKm(n);
  const average = (group,i) => totals(group,i)/group.reduce((a,r)=>a+r.area,0);
  const ranked = records.slice().sort((a,b)=>density(b,15)-density(a,15));
  element('densityRows').innerHTML=ranked.map((r,i)=>{
    const d=density(r,15);
    return '<tr><td>'+(i+1)+'</td><th scope="row"><a data-place="'+r.code+'">'+r.name+'</a></th>'+
      [0,14,15].map(t=>'<td>'+perKm(density(r,t))+'</td>').join('')+
      '<td>'+deltaKm(d-density(r,14))+'</td><td>'+deltaKm(d-density(r,0))+'</td></tr>';
  }).join('');
  element('densityAll').hidden=false;
  const x=i=>53+25*i, y=d=>215-(d-1800)*.20;
  const line=(code,style)=>'<polyline fill="none" stroke-width="3" '+style+' points="'+
    country.map((_,i)=>x(i)+','+y(density(byCode.get(code),i))).join(' ')+'"/>';
  element('cityLines').innerHTML=[1800,2000,2200,2400,2600,2800].map(d=>
    '<path d="M53 '+y(d)+'H428" stroke="#cfdee3"/><text x="46" y="'+(y(d)+5)+'" text-anchor="end">'+number(d)+'</text>').join('')+
    [0,4,8,12,15].map(i=>'<text x="'+x(i)+'" y="239" text-anchor="middle">'+(2011+i)+'</text>').join('')+
    '<path d="M353 15V215" stroke="#738e9b" stroke-dasharray="3 4"/>'+
    line('0304','stroke="#007769"')+line('0204','stroke="#336992" stroke-dasharray="6 4"')+
    '<circle cx="353" cy="'+y(density(byCode.get('0304'),12))+'" r="4" fill="#007769"/>';
  element('cityChart').hidden=false;

  let mode='rate', low=false;
  const measures={
    rate:{get:r=>r.rate,fmt:percent,title:'Annual growth',top:'Fastest growth',bottom:'Lowest growth',cuts:[0,1,2,3],labels:['Decline','0–<1%','1–<2%','2–<3%','≥3%'],note:'Contern grew fastest at 6.15%. Its 290 extra residents represent a bigger share of its population than the capital’s gain of 1,517.'},
    gain:{get:r=>r.gain,fmt:signed,title:'Change in residents',top:'Largest gains',bottom:'Largest losses',cuts:[0,50,100,250],labels:['Loss','0–49','50–99','100–249','≥250'],note:'The 83 growing municipalities added 9,304 residents. The other 17 lost 318, leaving a national gain of 8,986.'},
    density:{get:r=>density(r,15),fmt:perKm,title:'Residents per km²',top:'Most dense',bottom:'Least dense',cuts:[75,150,300,600],labels:['<75','75–<150','150–<300','300–<600','≥600'],note:'Luxembourg City and Esch each have about ten times the national density. The gap between them is just eight residents per km².'}
  };
  function renderComparison(r){
    const expected=[12,13,14].reduce((s,i)=>s+change(r.counts[i-1],r.counts[i]),0)/3;
    const miss=r.rate-expected;
    element('localForecast').innerHTML='<b>'+r.name+' · 2026</b> The previous three years suggested '+percent(expected)+' for 2026. The population actually '+(r.rate<0?'fell':'rose')+' by '+Math.abs(r.rate).toFixed(2)+'%, '+Math.abs(miss).toFixed(2)+' percentage points '+(miss>0?'above':'below')+' that estimate.';
    drawTrend(r);
    const m=measures[mode], ordered=records.slice().sort((a,b)=>m.get(b)-m.get(a));
    const rank=1+ordered.filter(p=>m.get(p)>m.get(r)).length;
    element('mapHeading').textContent=m.title;
    map.setAttribute('aria-label',m.title+' across 100 municipalities. Select by name using the municipality list.');
    element('mapNote').textContent=r.name+' · '+m.fmt(m.get(r))+' · Rank '+rank+' of 100';
    const palette=mode==='density'?['#d8edf8','#a7d6e5','#679fc6','#366d9b','#133d69']:['#df9468','#cae7e5','#7ac8be','#21988c','#00595a'];
    document.querySelectorAll('.mapkey span').forEach((el,i)=>{el.textContent=m.labels[i];el.style.borderColor=palette[i]});
    for(const p of records)element('map-'+p.code).setAttribute('fill',palette[m.cuts.filter(c=>m.get(p)>=c).length]);
    element('rankTitle').textContent=low?m.bottom:m.top;
    element('flip').textContent=low?'Highest first':'Lowest first';
    const list=(low?ordered.reverse():ordered).slice(0,8), peak=Math.max(...list.map(p=>Math.abs(m.get(p))));
    element('leaders').innerHTML=list.map(p=>'<li><button data-local="'+p.code+'" aria-pressed="'+(p===r)+'" style="--width:'+100*Math.abs(m.get(p))/peak+'%;--ink:'+(m.get(p)<0?'#c16b2a':mode==='density'?'#336992':'#007769')+'"><span>'+p.name+'</span><b>'+m.fmt(m.get(p))+'</b></button></li>').join('');
    element('finding').textContent=low?({
      rate:'Population fell in 17 municipalities, even though all 100 had more residents in 2026 than in 2011.',
      gain:'Bettendorf lost the most residents last year, down 65. It still had 562 more residents than in 2011.',
      density:'These averages include forests and fields. People can live close together in a village even where the surrounding municipality is sparsely populated.'
    })[mode]:m.note;
  }
  element('metrics').onclick=e=>{
    if(!e.target.dataset.mode)return;
    mode=e.target.dataset.mode;low=false;
    if(location.protocol!=='file:'){
      if(mode==='rate')url.searchParams.delete('measure');else url.searchParams.set('measure',mode);
      history.replaceState(null,'',url);
    }
    for(const b of element('metrics').children)b.setAttribute('aria-pressed',String(b===e.target));
    renderComparison(byCode.get(place.value));
  };
  element('flip').onclick=()=>{low=!low;renderComparison(byCode.get(place.value))};
  element('leaders').onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    show(b.dataset.local);
    if(innerWidth<760)element('local').scrollIntoView();
    else element('leaders').querySelector('[aria-pressed=true]').focus({preventScroll:true});
  };
  function show(code, save=true) {
    const r = byCode.get(code) || byCode.get('0302');
    place.value = r.code;
    const canton = records.filter(p=>p.canton===r.canton);
    const cantonRate = change(totals(canton,14),totals(canton,15));
    const now=density(r,15);
    element('summary').innerHTML = '<div class="name"><h2>'+r.name+'</h2><span>'+r.canton+' canton</span></div>'+
      '<div class="localStats"><span><b>'+number(r.counts[15])+'</b>Residents</span><span><b>'+signed(r.gain)+'</b>Annual change</span><span><b>'+r.area.toFixed(2)+'</b>Area in km²</span></div>';
    element('nearby').innerHTML='<table><thead><tr><th>Measure</th><th>Local</th><th>Canton</th><th>Country</th></tr></thead><tbody>'+
      '<tr><th>Growth</th><td>'+percent(r.rate)+'</td><td>'+percent(cantonRate)+'</td><td>+1.32%</td></tr>'+
      '<tr><th>People / km²</th><td>'+perKm(now)+'</td><td>'+perKm(average(canton,15))+'</td><td>'+perKm(average(records,15))+'</td></tr></tbody></table>';
    renderComparison(r);

    element('historyTable').innerHTML = '<table><caption>'+r.name+' and the whole country on 1 January</caption><thead><tr><th scope="col">Year</th><th scope="col">Local</th><th scope="col">Change</th><th scope="col">Country</th><th scope="col">Local / km²</th></tr></thead><tbody>'+
      r.counts.map((v,i)=>'<tr><th scope="row">'+(2011+i)+'</th><td>'+number(v)+'</td><td>'+(i?signed(v-r.counts[i-1]):'—')+'</td><td>'+number(country[i])+'</td><td>'+perKm(density(r,i))+'</td></tr>').reverse().join('')+
      '</tbody></table>';
    labelCells(element('historyTable').querySelector('table'));
    for (const id of ['outline','highlight']) element(id).setAttribute('href','#map-'+r.code);

    if (save && location.protocol!=='file:') {
      if(mode==='rate')url.searchParams.delete('measure');else url.searchParams.set('measure',mode);
      url.searchParams.set('place',r.code);
      url.hash = 'local';
      history.replaceState(null,'',url);
    }
    tip.hidden = true;
  }

  map.addEventListener('pointermove', event=>{
    const r = byCode.get(event.target.dataset.code);
    if(!r || event.pointerType==='touch') {tip.hidden=true;return;}
    const box = map.getBoundingClientRect();
    tip.textContent = r.name+' · '+measures[mode].fmt(measures[mode].get(r));
    tip.hidden = false;
    const edge = tip.offsetWidth/2;
    tip.style.top = (event.clientY-box.top-10)+'px';
    tip.style.left = Math.min(box.width-edge,Math.max(edge,event.clientX-box.left))+'px';
  });
  map.addEventListener('pointerleave',()=>tip.hidden=true);
  map.addEventListener('click',event=>{
    const code = event.target.dataset.code;
    if(code){
      show(code);
      if (matchMedia('(max-width:760px)').matches) element('local').scrollIntoView();
    }
  });
  place.addEventListener('change',()=>show(place.value));
  element('allRows').innerHTML = records.map(r=>'<tr><th scope="row"><a href="?place='+r.code+'#local">'+r.name+
    '</a></th><td>'+number(r.counts[0])+'</td><td>'+number(r.counts[14])+'</td><td>'+number(r.counts[15])+'</td><td>'+signed(r.gain)+
    '</td><td>'+percent(r.rate)+'</td><td>'+percent(r.trend[15],1)+'</td></tr>').join('');
  function labelCells(table){
    const labels=Array.from(table.tHead.rows[0].cells,cell=>cell.textContent);
    for(const row of table.tBodies[0].rows)for(const cell of row.cells)
      cell.dataset.label=labels[cell.cellIndex];
  }
  for(const table of document.querySelectorAll('.tables table'))labelCells(table);
  document.querySelectorAll('a[data-place]').forEach(a=>a.href='?place='+a.dataset.place+'#local');
  document.querySelectorAll('a[href^="?place="]').forEach(a=>a.addEventListener('click',event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey) return;
    event.preventDefault();
    show(new URL(a.href).searchParams.get('place'));
    element('local').scrollIntoView();
    place.focus({preventScroll:true});
  }));
  if(['gain','density'].includes(url.searchParams.get('measure')))mode=url.searchParams.get('measure');
  for(const b of element('metrics').children)b.setAttribute('aria-pressed',String(b===element('metrics').querySelector('[data-mode="'+mode+'"]')));
  show(url.searchParams.get('place'),false);
  element('local').hidden = element('all').hidden = false;
  if (location.hash==='#local') requestAnimationFrame(()=>element('local').scrollIntoView());

  const sourceButton = element('showSource');
  const sourcePanel = element('sourceDialog');
  sourceButton.hidden = false;
  sourceButton.addEventListener('click', () => {
    const code = element('studyCode');
    if (!code.textContent) {
      // Read the running function so the viewer also works from a local file.
      code.textContent = "'use strict';\n\n(" + runStudy.toString() + ")();\n";
      for (const paragraph of element('dataSources').querySelectorAll('p')) {
        element('sourceReferences').append(paragraph.cloneNode(true));
      }
    }
    sourcePanel.showModal();
  });

  const dialog = element('shareDialog'), address = element('shareURL'), state = element('shareStatus');
  const shareIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/></svg>';
  for (const button of document.querySelectorAll('[data-share]')) {
    button.hidden = false;
    button.insertAdjacentHTML('afterbegin',shareIcon);
    button.addEventListener('click',async()=>{
      const selected = button.dataset.share==='place' && byCode.get(place.value);
      const target = new URL(canonical);
      if(selected) {if(mode!=='rate')target.searchParams.set('measure',mode);target.searchParams.set('place',place.value);target.hash='local';}
      const title = selected ? 'Population of '+selected.name+' since 2011' : 'Where is Luxembourg growing?';
      if (navigator.share) {
        try {await navigator.share({title,url:target.href});return;}
        catch(error) {if(error.name==='AbortError') return;}
      }
      element('shareTitle').textContent = title;
      address.value = target.href;
      state.textContent = '';
      dialog.showModal();
      address.select();
    });
  }
  element('copy').addEventListener('click',async()=>{
    try {await navigator.clipboard.writeText(address.value);state.textContent = 'Link copied.';}
    catch {address.select();state.textContent = 'Use the copy command on your device.';}
  });
  address.addEventListener('click',()=>address.select());
  if (location.protocol!=='file:') {
    for(const a of document.querySelectorAll('.method a')) a.href = a.href.replace(/index\.html$/,'');
  }
})();
