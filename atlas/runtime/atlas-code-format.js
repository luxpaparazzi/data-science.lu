const esc = value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export function formatted(code,markup){
 if(!markup)return esc(code);
 let depth=0,invalid=false;
 const text=markup.replace(/<\/?span(?: class="[A-Za-z0-9_ -]+")?>/g,tag=>{
  if(tag==='</span>'){if(--depth<0)invalid=true}
  else depth++;
  return '';
 });
 if(depth||invalid||/[<>]/.test(text))return esc(code);
 if(/&(?=[#A-Za-z])(?!(?:#[0-9]+|#x[0-9a-f]+|[A-Za-z][A-Za-z0-9]*);)/i.test(text))return esc(code);
 const decoded=text.replace(/&([^;\s&]+);/g,(entity,name)=>{
  const named={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",'#39':"'"};
  if(Object.hasOwn(named,name))return named[name];
  if(/^#(?:[0-9]+|x[0-9a-f]+)$/i.test(name)){
   const value=name[1].toLowerCase()==='x'?parseInt(name.slice(2),16):parseInt(name.slice(1),10);
   if(value>0&&value<=0x10ffff&&!(value>=0xd800&&value<=0xdfff))return String.fromCodePoint(value);
  }
  invalid=true;return entity;
 });
 return !invalid&&decoded.trimEnd()===code.trimEnd()?markup:esc(code);
}
