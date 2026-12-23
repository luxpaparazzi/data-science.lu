// Call at the time the visitor opens the site's normal share menu.
export function currentShareURL(publicURL, demoWindow = window) {
  const { mode, params } = demoWindow.demoShareState();
  const url = new URL(publicURL, document.baseURI);
  for (const key of ['view','page','year','canton','region','place','code','metric',
                     'order','zoom','rank','sort','dir','exercise','session','section','file','model','topic','period','axis','cutoff']) {
    url.searchParams.delete(key);
  }
  for (const [key, value] of new URLSearchParams(params)) url.searchParams.set(key, value);
  url.hash = mode;
  return url.href;
}

