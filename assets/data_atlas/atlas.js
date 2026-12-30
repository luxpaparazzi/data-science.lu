async function readAtlas() {
  if (location.protocol !== 'file:') {
    const response = await fetch('atlas-content.json', {cache:'no-cache'});
    if (!response.ok) throw Error('HTTP '+response.status);
    return response.json();
  }
  // Local browsers allow adjacent classic scripts, but can block file: fetch.
  return new Promise((resolve,reject) => {
    const script = document.createElement('script');
    script.src = 'atlas-offline.js';
    script.onload = () => {
      const data = window.atlasOffline;
      delete window.atlasOffline;
      script.remove();
      if (data?.chapters) resolve(data);
      else reject(Error('Invalid offline catalogue'));
    };
    script.onerror = () => reject(Error('Missing offline catalogue'));
    document.head.append(script);
  });
}

async function loadAtlas(render) {
  try {
    const catalog = await readAtlas();
    const pages = [...catalog.root_pages, ...catalog.chapters.flatMap(c => [
      {...c.landing_page, c},
      ...(c.groups ? c.groups.flatMap(g =>
        [g.landing_page,...g.infographics,g.further].filter(Boolean).map(v=>({...v,c,g})))
        : c.infographics.map(v=>({...v,c}))),
      {...(c.other_tools||c.further),c}
    ])];
    const records=new Map(pages.filter(p=>p.id).map(p=>[p.id,p]));
    const ordered=catalog.reading_order.map(id=>records.get(id));
    if(ordered.includes(undefined)||new Set(ordered).size!==ordered.length)throw Error('Invalid reading order');
    render(catalog,ordered);
  } catch (error) {
    console.error(error);
    const warning = document.createElement('p');
    warning.setAttribute('role','alert');
    warning.style.cssText='position:fixed;inset:1rem auto auto 1rem;background:white;padding:1rem;color:#17364b;z-index:10000';
    warning.textContent = location.protocol==='file:'
      ? 'Unable to load the offline catalogue. Extract the complete ZIP and keep atlas-offline.js beside the HTML files.'
      : 'Unable to load the Atlas. Check atlas-content.json and reload this page.';
    document.body.prepend(warning);
  }
}
