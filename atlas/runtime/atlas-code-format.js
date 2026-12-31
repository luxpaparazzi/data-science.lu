const esc = value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

// Some releases supply Pygments "friendly" output with inline styles instead of token classes. Map each known
// style to its token class so the site's code theme applies; any other inline style leaves the code plain.
const pygmentsStyleClasses = {
 "color:#60a0b0;font-style:italic": "c1", "color:#007020;font-weight:bold": "k", "color:#007020": "nb",
 "color:#06287e": "nf", "color:#666": "o", "color:#666666": "o", "color:#bbb": "w", "color:#bbbbbb": "w",
 "color:#0e84b5;font-weight:bold": "nn", "color:#4070a0": "s2", "color:#4070a0;font-weight:bold": "se",
 "color:#4070a0;font-style:italic": "sd", "color:#70a0d0;font-style:italic": "si", "color:#70a0d0": "si",
 "color:#40a070": "mi", "color:#902000": "kt", "color:#bb60d5": "nv", "color:#235388": "sr", "color:#c65d09": "sx",
 "color:#60add5": "no", "color:#555555;font-weight:bold": "nd", "color:#555;font-weight:bold": "nd",
 "color:#062873;font-weight:bold": "nt", "color:#d55537;font-weight:bold": "ni", "color:#002070;font-weight:bold": "nl",
};
function styleClasses(markup){
 return markup.replace(/<span style="([^"<>]*)">/g,(tag,style)=>{
  const key=style.toLowerCase().replace(/\s+/g,'').replace(/;$/,'');
  return Object.hasOwn(pygmentsStyleClasses,key)?'<span class="'+pygmentsStyleClasses[key]+'">':tag;
 });
}

export function formatted(code,markup){
 if(!markup)return esc(code);
 markup=styleClasses(markup);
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
