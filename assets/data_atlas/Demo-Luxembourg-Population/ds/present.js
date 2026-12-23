// Fit once, then compare the same predictions in all five delivery formats.
const el = id => document.getElementById(id);
const read = id => JSON.parse(el(id).textContent);
const summary = read('summary');
const shapes = read('geometry');
const method = el('lab').dataset.mode;
const params = new URLSearchParams(location.hash.slice(1));
let places, cases, byCode, db, statements, ticket=0;
let topic = ['forecast','size','groups','risk'].includes(params.get('topic')) ? params.get('topic') : 'forecast';
let model = summary.models.some(m=>m.key===params.get('model')) ? params.get('model') : 'average';
const signed = (v, n=2) => (v>0?'+':'')+v.toFixed(n);
const pct = v => signed(v)+'%';
const pp = v => signed(v)+' pp';
const tones = ['#177a73','#97511c','#495896'];
const color = row => tones[summary.clusters.findIndex(c=>c.label===row.cluster)];
const dot = row => `<span class="dot" style="background:${color(row)}"></span>`;
const cell = (name,val) => `<div>${name}<b>${val}</b></div>`;
const atlasLinks = {forecast:['model_evaluation','Model evaluation metrics'],groups:['clustering','Cluster analysis'],size:['covariance_correlation','Correlation and covariance'],risk:['classification_thresholds_roc','Classification thresholds']};

function chart(x,y,xLabel,yLabel,selected,groups=false) {
  const values = f=>places.map(f);
  const x0=Math.min(...values(x),0), x1=Math.max(...values(x));
  const y0=Math.min(...values(y),0), y1=Math.max(...values(y));
  const X=v=>60+440*(v-x0)/(x1-x0);
  const Y=v=>218-183*(v-y0)/(y1-y0);
  const label=v=>Math.abs(v)>999?(v/1000).toFixed(0)+'k':v.toFixed(1);
  let lines='',dots='';
  for(let i=0;i<5;i++){
    const a=x0+i*(x1-x0)/4, b=y0+i*(y1-y0)/4;
    lines+=`<path d="M60 ${Y(b)} H500 M${X(a)} 35 V218" stroke="#d7e4e9"/>
    <text x="52" y="${Y(b)+4}" text-anchor="end">${label(b)}</text>
    <text x="${X(a)}" y="237" text-anchor="middle">${label(a)}</text>`;
  }
  for(const p of [...places.filter(p=>p!==selected),selected]) {
    const chosen=p===selected;
    dots+=`<circle data-code="${p.code}" cx="${X(x(p))}" cy="${Y(y(p))}" r="${chosen?6:4.2}" fill="${chosen?'#f0aa3e':groups?color(p):'#027672'}" fill-opacity="${chosen?1:0.72}" stroke="${chosen?'#133c52':'white'}" stroke-width="${chosen?2:0.6}"><title>${p.municipality} · ${x(p).toLocaleString('en-GB')} / ${y(p).toLocaleString('en-GB')}</title></circle>`;
  }
  return `<svg viewBox="0 0 537 270" width="100%" role="img" aria-label="${yLabel} by ${xLabel}, ${selected.municipality} highlighted in gold"><text x="60" y="18">${yLabel}</text>${lines}<path d="M60 ${Y(0)} H500" stroke="#7696a2"/>${dots}<text x="280" y="260" text-anchor="middle">${xLabel}</text></svg>`;
}
function list(rows, value, format){
  const max=Math.max(...rows.map(p=>Math.abs(value(p))),0.0001);
  return rows.map(p=>`<button class="item" data-code="${p.code}"><span>${byCode.get(p.code).municipality}</span><i style="background:${value(p)<0?'#ab532d':'#147974'};width:${Math.abs(value(p))*100/max}%"></i><b>${format(value(p))}</b></button>`).join('');
}
function forecast(p, scores, ranked, year){
  scores.sort((a,b)=>a.mae-b.mae);
  const label=k=>summary.models.find(m=>m.key===k).label;
  el('sample').textContent=scores[0].n+' forecasts · MAE';
  el('scores').innerHTML=scores.map(m=>`<button class="score" data-key="${m.method}" aria-pressed="${model===m.method}"><span>${label(m.method)}</span><i style="width:${100*m.mae/scores.at(-1).mae}%"></i><b>${m.mae.toFixed(3)}</b></button>`).join('');
  el('reading').textContent=label(scores[0].method)+' had the lowest error here. '+(el('period').value==='test'?'Linear regression led on validation in 2022–23. The order changed on the test years.':'Compare all three years before interpreting this ranking.');
  const r=ranked.find(r=>r.code===p.code);
  el('focus').textContent=`${p.municipality} · ${year} · ${label(model)}`;
  el('errors').innerHTML=cell('Forecast',pct(r.predicted))+cell('Observed',pct(r.observed))+cell('Error',pp(r.residual));
  el('residual').textContent='Observed growth was '+Math.abs(r.residual).toFixed(2)+' percentage points '+(r.residual>=0?'above':'below')+' the forecast. Errors use unrounded rates.';
  el('largest').textContent='Largest absolute errors · '+year;
  el('misses').innerHTML=list(ranked.slice(0,5),r=>r.residual,pp);
  const segment=summary.sizeErrors.models.find(m=>m.key===model);
  el('segmentation').textContent=`Across 2024–26, ${label(model)} had a mean absolute error of ${segment.small.toFixed(3)} percentage points in the 50 municipalities with at most ${summary.sizeErrors.median.toLocaleString('en-GB')} residents in 2023, compared with ${segment.large.toFixed(3)} in the larger 50. Each group contributes 150 forecasts. A change of ten people moves a small place’s rate more.`;
  el('projection').innerHTML=`<b>Baseline projection for 2027</b><br>For ${p.municipality}, averaging the 2024–26 rates gives ${pct(p.nextAverage)}. This is an illustration, not an official forecast. In the 300 historical tests, 90% of absolute errors for this rule were at most ${summary.errorP90.toFixed(2)} percentage points. That figure describes past errors across all places.`;
}
function risk(p,c,limit){
  const {tp,fp,tn,fn}=c;
  const percent=(num,den)=>den?(100*num/den).toFixed(1)+'%':'—';
  el('cut').textContent=Math.round(limit*100)+'%';
  el('matrix').innerHTML=`<table><thead><tr><th>2024–26</th><th>Fell</th><th>Stable or grew</th></tr></thead><tbody><tr><td>Flagged</td><td class="hit">${tp}</td><td class="miss">${fp}</td></tr><tr><td>No alert</td><td class="miss">${fn}</td><td class="hit">${tn}</td></tr></tbody></table>`;
  el('metrics').innerHTML=cell('Precision',percent(tp,tp+fp))+cell('Recall',percent(tp,tp+fn))+cell('Accuracy',percent(tp+tn,tp+fp+tn+fn));
  el('auc').textContent=`The area under the ROC curve is ${summary.classification.auc.toFixed(3)}. The model barely ranks declines above non-declines more often than chance (0.500). Treat the warnings with caution.`;
  el('quality').textContent=`${tp} of ${tp+fn} declines detected, ${fp} false alarms. ${tp+fp?'':'No alerts means precision is undefined. '}Always predicting “no decline” already scores ${summary.classification.baseline.toFixed(1)}% accuracy. The initial 15% threshold limited alerts to at most 10% of validation cases. Moving it here is a sensitivity check on the test set.`;
  el('flag').textContent=`${p.municipality} · 2026. A predicted decline probability of ${(p.declineProbability*100).toFixed(2)}% ${p.declineProbability>=limit?'triggers an alert':'stays below the threshold'}. Actual growth was ${pct(p.observed)}.`;
}
function groups(p, clusters){
  el('profile').innerHTML=`<b>${p.municipality}</b><br>Mean ${pct(p.mean)} per year<br>SD ${p.volatility.toFixed(2)} pp<br>Shift ${pp(p.momentum)}`;
  el('groupsTable').innerHTML=clusters.map(c=>`<tr><td>${dot({cluster:c.label})}${c.label}</td><td>${c.count}</td><td>${pct(c.mean)}</td><td>${c.volatility.toFixed(2)}</td><td>${signed(c.momentum)}</td></tr>`).join('');
  const selected=el('map').querySelector('[data-code="'+p.code+'"]');
  for(const path of el('map').querySelectorAll('path')) {
    path.setAttribute('stroke',path===selected?'#092334':'white');
    path.setAttribute('stroke-width',path===selected?4:1.4);
  }
  selected.parentNode.append(selected);
  el('pca').innerHTML=chart(p=>p.pc1,p=>p.pc2,'Principal component 1','Principal component 2',p,true);
  const alt=summary.clusteringComparison;
  el('variance').textContent=`The first two principal components preserve ${(summary.variance[0]+summary.variance[1]).toFixed(1)}% of the variation in the three standardised features. The gold point marks ${p.municipality}. The silhouette score is ${summary.silhouette.toFixed(3)} for three groups versus ${summary.silhouettes['2'].toFixed(3)} for two. Three gives a more detailed description, with some overlap.`;
  el('clusterComparison').textContent=`The grouping depends on the method. Ward’s three groups only partly agree with K-means (adjusted Rand index ${alt.wardARI.toFixed(2)}, where 1 is exact agreement). DBSCAN found ${alt.dbscanGroups} dense group and left ${alt.dbscanNoise} places unassigned at the notebook settings.`;
}
function size(p){
  const gain=el('axis').value==='gain';
  el('scatter').innerHTML=chart(p=>p.population-p.gain,p=>gain?p.gain:p.observed,'Residents in 2025',gain?'Change in residents':'Annual growth (%)',p);
  const corr=summary.correlations;
  el('corr').textContent=`Pearson’s r is ${corr.gain.toFixed(3)} for the gain in residents and ${corr.growth.toFixed(3)} for the percentage rate. Large places tend to add more people. Their starting size tells us little about the rate. Without Luxembourg City, the two correlations are ${corr.gainWithoutLargest.toFixed(3)} and ${corr.growthWithoutLargest.toFixed(3)}. The same distinction holds.`;
  el('local').textContent=`Gold point · ${p.municipality} started with ${(p.population-p.gain).toLocaleString('en-GB')} residents and changed by ${signed(p.gain,0)} (${pct(p.observed)}).`;
  const fences=summary.outliers;
  el('fences').textContent=`${fences.count} growth rates fall outside ${pct(fences.lower)} to ${pct(fences.upper)}. These boundaries extend 1.5 interquartile ranges below the first quartile and above the third.`;
  el('outliers').innerHTML=list(places.filter(p=>p.outlier),r=>r.observed,pct);
}
function reportError(e){ el('status').hidden=false; el('status').textContent=e.message; console.error(e); }
async function draw(){
  const mine=++ticket;
  const p=byCode.get(el('place').value);
  const period=el('period').value,year=period==='test'?2026:Number(period);
  const cutoff=Number(el('cutoff').value)/100;
  const filters=new URLSearchParams({place:p.code,period,model,topic,axis:el('axis').value,cutoff:el('cutoff').value});
  history.replaceState(null,'','#'+filters);
  if(parent!==window)parent.postMessage({type:'ds-settings',settings:Object.fromEntries(filters)},location.protocol==='file:'?'*':location.origin);
  el('cluster').innerHTML=dot(p)+p.cluster;
  for(const btn of document.querySelectorAll('.sections button')) {
    btn.setAttribute('aria-pressed',String(btn.value===topic));
    el(btn.value).hidden=btn.value!==topic;
  }
  const link=atlasLinks[topic];
  el('atlas').href=['www.data-science.lu','data-science.lu'].includes(location.hostname)
    ? 'https://www.data-science.lu/data-atlas/'+link[0]+'/'
    : '../../index.html#'+link[0];
  el('atlas').textContent='Atlas · '+link[1]+' ↗';
  let scores=summary.models.map(m=>({method:m.key,mae:score(cases,m.key,period),n:period==='test'?300:100}));
  let ranked=residuals(cases,model,year), alerts=classify(cases,cutoff), clusters=profiles(places);
  if(method==='sql'){
    statements=queries(model,period,cutoff);
    if(db){
      try{
        const result=await Promise.all(Object.values(statements).map(db.query));
        if(mine!==ticket)return;
        const [s,r,[a],c]=result;
        const close=(x,y)=>Math.abs(x-y)<1e-8;
        if(s.length!==7 || r.length!==100 || c.length!==3 ||
          !s.every(row=>close(row.mae,scores.find(x=>x.method===row.method).mae)) ||
          !r.every(row=>close(row.residual,ranked.find(x=>x.code===row.code).residual)) ||
          !Object.keys(alerts).every(k=>alerts[k]===a[k]) ||
          !c.every(row=>['count','mean','volatility','momentum'].every(k=>close(row[k],clusters.find(x=>x.label===row.label)[k]))))
          throw Error('SQL differs from the JavaScript check.');
        scores=s;ranked=r;alerts=a;clusters=c;
        el('message').textContent='DuckDB active · Four SQL results agree with the JavaScript checks.';
      } catch(e) {
        if(mine!==ticket)return;
        db=null;el('activate').hidden=false;el('activate').disabled=false;
        el('message').textContent='JavaScript results retained. '+e.message;
      }
    }
    if(parent!==window)parent.postMessage({type:'ds-queries',active:!!db,statements},location.protocol==='file:'?'*':location.origin);
  }
  forecast(p,scores,ranked,year);risk(p,alerts,cutoff);groups(p,clusters);size(p);
}
window.runLesson=key=>db.query(statements[key]);
async function start(){
  [places,cases]=await readResults();
  for(const r of cases)r.year=Number(r.year);
  if(places.length!==100 || cases.length!==500 || !summary.models.every(m=>Math.abs(score(cases,m.key,'test')-m.test)<1e-8)) throw Error('Unexpected prediction file. Rebuild the DS publication.');
  places.sort((a,b)=>a.municipality.localeCompare(b.municipality));
  byCode=new Map(places.map(p=>[p.code,p]));
  for(const p of places)el('place').add(new Option(p.municipality,p.code));
  el('place').value=byCode.has(params.get('place'))?params.get('place'):'0302';
  for(const key of ['period','axis'])if([...el(key).options].some(o=>o.value===params.get(key)))el(key).value=params.get(key);
  el('cutoff').value=params.get('cutoff')||'15';
  el('method').textContent={js:'JavaScript · JSON',parquet:'Parquet · Hyparquet',sql:'DuckDB-Wasm',present:'Quarto · Python'}[method];
  el('all').innerHTML=places.map(p=>`<tr><td><button data-code="${p.code}">${p.municipality}</button></td><td>${pct(p.observed)}</td><td>${pct(p.predicted)}</td><td>${signed(p.residual)}</td><td>${p.cluster}</td></tr>`).join('');
  el('legend').innerHTML=summary.clusters.map(c=>`<p>${dot({cluster:c.label})}${c.label} · ${c.count}</p>`).join('');
  el('map').innerHTML=`<svg role="img" aria-label="Municipalities coloured by growth profile" viewBox="0 0 ${shapes.width} 609">${places.map(p=>`<path data-code="${p.code}" fill="${color(p)}" fill-rule="evenodd" d="${shapes.paths[p.code]}"><title>${p.municipality} · ${p.cluster}</title></path>`).join('')}</svg>`;
  el('sensitivity').innerHTML=summary.sensitivity.map(row=>`<p><b>${row.method} · ${row.metric} · ${row.result}</b><br>${row.note}</p>`).join('');
  el('history').innerHTML=summary.models.map(m=>`<tr><td>${m.label}</td>${[m.validation,m.test,...Object.values(m.byYear)].map(v=>`<td>${v.toFixed(3)}</td>`).join('')}</tr>`).join('');
  for(const id of ['period','axis','place','cutoff']) el(id).oninput=()=>draw().catch(reportError);
  document.addEventListener('click',e=>{
    const item=e.target.closest('[data-code],[data-key],.sections button');
    if(!item)return;
    if(item.dataset.code){el('place').value=item.dataset.code;if(item.closest('#all'))el('place').scrollIntoView();}
    else if(item.dataset.key)model=item.dataset.key;
    else topic=item.value;
    draw().catch(reportError);
  });
  if(method==='sql'){
    el('engine').hidden=false;
    if(location.protocol==='file:'){
      el('activate').disabled=true;
      el('message').textContent='Offline JavaScript results · SQL needs static HTTP or HTTPS hosting.';
    }
    el('activate').onclick=async()=>{
      el('activate').disabled=true;
      try{
        const {connect}=await import('../query.js');
        db=await connect(info=>{el('message').textContent=info.phase+(info.size?' · '+Math.round(100*info.done/info.size)+'%':'');},true);
        await window.checkDensitySQL(db.query);el('activate').hidden=true;await draw();
      }catch(e){db=null;el('message').textContent='Could not start SQL. JavaScript is still active. '+e.message;el('activate').disabled=false;}
    };
  }
  await draw();
  el('status').hidden=true;el('ready').hidden=false;
}
start().catch(reportError);
