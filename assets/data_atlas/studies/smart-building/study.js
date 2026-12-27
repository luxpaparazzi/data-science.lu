(() => {
  const $=id=>document.getElementById(id);
  const base='../../sample_data/iot/';
  const pad=i=>String(i).padStart(2,'0');
  const timestamp=i=>i===24?'2026-01-16T00:00:00Z':'2026-01-15T'+pad(i)+':00:00Z';
  const f=(v,d=2)=>v===null?'Unknown':v.toFixed(d);
  const sum=values=>values.filter(v=>v!==null).reduce((a,b)=>a+b,0);
  let data, joined=[];
  function parseCSV(raw, header) {
    const [head,...lines]=raw.trim().split(/\r?\n/);
    if(head!==header)throw Error('Unexpected columns');
    const seen=new Set();
    return lines.map(line=>{
      const [t,v]=line.split(',');
      if(seen.has(t)||!/^2026-01-1[56]T\d\d:00:00Z$/.test(t)||v===''||!Number.isFinite(Number(v)))throw Error('Invalid row');
      seen.add(t);return [t,Number(v)];
    });
  }
  async function load() {
    try {
      if(location.protocol==='file:')throw Error('Offline reader');
      const names=['meter','meter_missing','weather','tariff'];
      const headers=['timestamp,meter_kwh','timestamp,meter_kwh','hour,temp_c','hour,eur_per_kwh'];
      const values=await Promise.all(names.map(async (n,i)=>{
        const res=await fetch(base+n+'.csv');if(!res.ok)throw Error('Missing local CSV');
        return parseCSV(await res.text(),headers[i]);
      }));
      data=Object.fromEntries(names.map((n,i)=>[n,values[i]]));
      $('dataStatus').textContent='Source: four local CSV files.';
    }catch(e){
      data=window.smartBuildingData;
      $('dataStatus').textContent='Source: packaged offline mirror of the same four CSV files.';
    }
    if(!data)throw Error('Dataset unavailable');
    for(let i=0;i<24;i++)$('hour').add(new Option(pad(i)+':00–'+pad((i+1)%24)+':00 UTC',i));
    $('hour').value='8';render();
  }
  function chart(id,key,max,min,color,selected) {
    const x=i=>36+i*16.8, y=v=>118-(v-min)/(max-min)*94, zero=y(Math.max(min,0));
    const ticks=[min,(min+max)/2,max];
    const svg='<svg viewBox="0 0 450 150" role="img" aria-label="'+id.replace('Chart','')+' by UTC hour; selected '+pad(selected)+':00">'+ticks.map(v=>'<line x1="31" x2="440" y1="'+y(v)+'" y2="'+y(v)+'" stroke="#dce8eb"/><text x="27" y="'+(y(v)+4)+'" text-anchor="end">'+Number(v.toFixed(2))+'</text>').join('')+'<rect x="'+(x(selected)-3)+'" y="13" width="17" height="107" rx="2" fill="#e1f3ed" stroke="#00796e"/>'+joined.map((r,i)=>{
      const v=r[key];return v===null?'<text x="'+(x(i)+5)+'" y="75" text-anchor="middle" style="fill:#9d5a25;font-weight:bold">×</text>':'<rect x="'+x(i)+'" y="'+Math.min(y(v),zero)+'" width="11" height="'+Math.max(.5,Math.abs(zero-y(v)))+'" fill="'+color+'" rx="1"/>';
    }).join('')+[0,6,12,18,23].map(i=>'<text x="'+(x(i)+5)+'" y="139" text-anchor="middle">'+pad(i)+'</text>').join('')+'</svg>';
    $(id).innerHTML=svg;
  }
  function render() {
    const meter=new Map(data[$('scenario').value]),weather=new Map(data.weather),tariff=new Map(data.tariff);
    const missing=$('scenario').value==='meter_missing', selected=Number($('hour').value);
    joined=Array.from({length:24},(_,i)=>{
      const t=timestamp(i), a=meter.get(t)??null,b=meter.get(timestamp(i+1))??null;
      const k=a===null||b===null||b<a?null:Math.round((b-a)*100)/100;
      const temp=weather.get(t)??null,rate=tariff.get(t)??null;
      return {hour:t,a,b,k,temp,rate,cost:k===null||rate===null?null:k*rate};
    });
    const first=meter.get(timestamp(0)),last=meter.get(timestamp(24));
    const daily=first!==undefined&&last!==undefined&&last>=first?last-first:null;
    const valid=joined.filter(r=>r.k!==null).length;
    const gapStart=meter.get(timestamp(17)),gapEnd=meter.get(timestamp(19));
    const gap=gapStart!==undefined&&gapEnd!==undefined&&gapEnd>=gapStart?gapEnd-gapStart:null;
    $('daily').textContent=f(daily)+' kWh';$('energy').textContent=f(sum(joined.map(r=>r.k)))+' kWh';$('cost').textContent='€'+f(sum(joined.map(r=>r.cost)));
    $('coverage').textContent=valid+' of 24 valid intervals';
    $('finding').textContent=missing?'The outer readings still give '+f(daily)+' kWh for the day (no resets assumed). The 17:00 and 18:00 interval allocations are unknown; the combined '+f(gap)+' kWh spans two different tariffs, so the exact daily cost cannot be recovered.':'All 24 intervals are known. With no counter reset and complete tariff data, valid-hour import and daily counter change agree.';
    chart('energyChart','k',3.2,0,'#00796e',selected);chart('weatherChart','temp',8,0,'#597b9e',selected);chart('tariffChart','rate',.5,0,'#ad7732',selected);chart('costChart','cost',1.25,0,'#6378a5',selected);
    const r=joined[selected], cards=[['Start counter',f(r.a)+' kWh'],['End counter',f(r.b)+' kWh'],['Temperature',f(r.temp,1)+' °C'],['Tariff','€'+f(r.rate)+'/kWh']];
    $('inspection').replaceChildren(...cards.map(([label,value])=>{const el=document.createElement('div'),s=document.createElement('span'),v=document.createElement('strong');s.textContent=label;v.textContent=value.replace('Unknown kWh','Unknown');el.append(s,v);return el;}));
    $('calculation').textContent=r.k===null?'A boundary is missing. Import and variable cost for this hour are unknown.':f(r.b)+' − '+f(r.a)+' = '+f(r.k)+' kWh; '+f(r.k)+' × €'+f(r.rate)+' = €'+f(r.cost)+' (rounded for display).';
    $('rows').replaceChildren(...joined.map((r,i)=>{const tr=document.createElement('tr');if(i===selected)tr.className='selected';[pad(i)+':00',f(r.k),f(r.temp,1),f(r.rate),f(r.cost)].forEach(s=>{const td=document.createElement('td');td.textContent=s;tr.append(td);});return tr;}));
  }
  $('scenario').onchange=()=>{if($('scenario').value==='meter_missing')$('hour').value='17';render();};
  $('hour').onchange=render;
  $('reset').onclick=()=>{$('scenario').value='meter';$('hour').value='8';render();};
  $('share').onclick=async()=>{const url=document.querySelector('link[rel=canonical]').href;try{if(navigator.share){await navigator.share({title:document.title,url});}else{await navigator.clipboard.writeText(url);$('shareStatus').textContent='Link copied';}}catch(e){if(e.name!=='AbortError')$('shareStatus').textContent=url;}};
  load().catch(e=>{$('dataStatus').textContent='Could not load packaged data. '+e.message;document.querySelectorAll('.panel button,.panel select').forEach(el=>el.disabled=true);});
})();
