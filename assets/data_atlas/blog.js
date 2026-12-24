loadAtlas((catalog,pages)=>{
 const date=t=>t.editorial.last_major_update_on||t.editorial.created_on;
 const posts=pages.filter(t=>catalog.blog_policy.include_statuses.includes(t.editorial.blog_status)).sort((a,b)=>date(b).localeCompare(date(a)));
 const input=document.querySelector('input'),main=document.querySelector('main');
 const format=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
 function draw(){
  main.replaceChildren();
  for(const t of posts){
   const {seo,editorial,blog_category}=t;
   if(![seo.h1,blog_category,editorial.blog_excerpt,...seo.keywords,...t.share.hashtags].join(' ').toLowerCase().includes(input.value.trim().replace(/^#/,'').toLowerCase()))continue;
   const entry=document.createElement('article');
   entry.innerHTML='<small><strong></strong> · <time></time></small><h2><a></a></h2><p></p>';
   const el=s=>entry.querySelector(s);
   el('strong').textContent=blog_category;el('time').dateTime=date(t);el('time').textContent=editorial.date_label+' · '+format.format(new Date(date(t)));
   el('a').textContent=seo.h1;el('a').href=t.share.url;el('p').textContent=editorial.blog_excerpt;
   main.append(entry);
  }
  if(!main.children.length)main.textContent='No matching topics. Try another search.';
 }
 input.oninput=draw;draw();
});
