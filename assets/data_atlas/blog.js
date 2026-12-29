loadAtlas((catalog,pages)=>{
 const date=t=>t.editorial.last_major_update_on||t.editorial.created_on;
 const studies=(catalog.study_pages||[]).filter(t=>t.editorial).map(t=>({...t,share:{url:t.seo.canonical_url,hashtags:t.sharing.hashtags}}));
 const posts=[...pages,...studies].filter(t=>catalog.blog_policy.include_statuses.includes(t.editorial.blog_status)).sort((a,b)=>date(b).localeCompare(date(a)));
 const input=document.querySelector('input'),main=document.querySelector('main');
 function draw(){
  main.replaceChildren();
  for(const t of posts){
   const {seo,editorial,blog_category}=t;
   const displayTitle=seo.title.replace(/ \| (?:The Data Atlas|Data-Science\.lu)$/,'');
   if(![displayTitle,seo.h1,blog_category,editorial.blog_excerpt,...seo.keywords,...t.share.hashtags].join(' ').toLowerCase().includes(input.value.trim().replace(/^#/,'').toLowerCase()))continue;
   const entry=document.createElement('article');
   entry.innerHTML='<small><strong></strong></small><h2><a></a></h2><p></p>';
   const el=s=>entry.querySelector(s);
   el('strong').textContent=blog_category;
   const day=Object.hasOwn(editorial,'sitemap_lastmod_on')?editorial.sitemap_lastmod_on:editorial.last_major_update_on;
   if(day){
     const time=document.createElement('time');
     time.dateTime=day;
     time.textContent='Last updated: '+day.split('-').reverse().join('.');
     el('small').append(' · ',time);
   }
   el('a').textContent=displayTitle;el('a').href=t.share.url;el('p').textContent=editorial.blog_excerpt;
   main.append(entry);
  }
  if(!main.children.length)main.textContent='No matching topics. Try another search.';
 }
 input.oninput=draw;draw();
});
