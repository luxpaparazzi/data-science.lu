// Replace the reference content before publication. One mode is sufficient.
const example =
  '../'.repeat(location.pathname.includes('/templates/full-demo/') ? 2 : 1) +
  'Demo-Luxembourg-Population/';
function sourceFiles(names) {
  const files = [];
  for (const name of names) {
    files.push({ name, preview: example + 'source/' + name + '.html' });
  }
  return files;
}
const report = {
  title: 'Where did Luxembourg’s population grow?',
  modes: [
    {
      id: 'report',
      name: 'Quarto',
      result: example + 'present.html',
      intro:
        'Compare the number of new residents with percentage growth in each municipality.',
      files: sourceFiles([
        'present.qmd',
        'present.css',
        'present.js',
        'municipalities.json',
      ]),
      filters: ['rank', 'place'],
    },
  ],
};
// For a comparison, uncomment the following line and adjust the page title.
// report.modes.push({id:'notebook',name:'Jupyter',result:example+'analyse.html',intro:'Trace the calculations and check their saved outputs.',files:[],filters:[]});

const el = (id) => document.getElementById(id);
const query = new URLSearchParams(location.search);
const mobile = matchMedia('(max-width: 840px)');
const active = () =>
  report.modes.find((m) => '#' + m.id === location.hash) || report.modes[0];
let layout = query.get('view');
let mode;
document.title = el('title').textContent = report.title;
el('tabs').hidden = report.modes.length === 1;
for (const item of report.modes) {
  const button = document.createElement('a');
  button.href = '#' + item.id;
  button.textContent = item.name;
  el('tabs').append(button);
}
function arrange() {
  const view = !mode.files.length
    ? 'result'
    : layout === 'code'
      ? 'code'
      : mobile.matches || layout === 'result'
        ? 'result'
        : 'both';
  el('work').dataset.view = view;
  el('left').hidden = view === 'result';
  el('result').hidden = view === 'code';
  el('divider').hidden = !mode.files.length;
  el('hideCode').hidden = view === 'result';
  el('hideResult').hidden = view === 'code';
  el('hideCode').title = view === 'both' ? 'Hide code' : 'Show result';
  el('hideResult').title = view === 'both' ? 'Hide result' : 'Show code';
  for (const id of ['hideCode', 'hideResult'])
    el(id).setAttribute('aria-label', el(id).title);
}
el('hideCode').onclick = () => {
  layout = layout === 'code' && !mobile.matches ? 'both' : 'result';
  arrange();
};
el('hideResult').onclick = () => {
  layout = el('work').dataset.view === 'result' && !mobile.matches ? 'both' : 'code';
  arrange();
};
mobile.addEventListener('change', arrange);
function display() {
  mode = active();
  el('intro').textContent = mode.intro;
  for (const link of el('tabs').children)
    link.setAttribute('aria-current', link.hash === '#' + mode.id ? 'page' : 'false');
  el('files').replaceChildren();
  for (const file of mode.files) {
    const button = document.createElement('button');
    button.textContent = file.name;
    button.onclick = () => {
      for (const b of el('files').children)
        b.setAttribute('aria-pressed', String(b === button));
      el('source').src = file.preview;
      el('source').title = file.name;
    };
    el('files').append(button);
  }
  const restore = !location.hash || location.hash === initialHash;
  let selected = el('files').firstElementChild;
  if (restore) {
    for (const button of el('files').children) {
      if (button.textContent === query.get('file')) selected = button;
    }
  }
  if (selected) selected.click();
  const url = new URL(mode.result, location.href);
  const state = new URLSearchParams();
  if (restore) for (const k of mode.filters) if (query.has(k)) state.set(k, query.get(k));
  url.hash = state.toString();
  el('result').src = url;
  arrange();
}
const initialHash = location.hash;
window.addEventListener('hashchange', display);
display();
el('share').onclick = async () => {
  if (location.protocol === 'file:') {
    el('message').textContent = 'Use the hosted page to share a link.';
    return;
  }
  const url = new URL(location.pathname, location.origin);
  url.hash = mode.id;
  const view = el('work').dataset.view;
  url.searchParams.set('view', view);
  if (view !== 'result') url.searchParams.set('file', el('source').title);
  const state = new URLSearchParams(el('result').contentWindow.location.hash.slice(1));
  for (const k of mode.filters) if (state.has(k)) url.searchParams.set(k, state.get(k));
  const sharing = JSON.parse(el('demoSharing').textContent);
  const platforms = sharing.platforms;
  const tags = [];
  for (const tag of sharing.preferred_hashtags) tags.push('#' + tag);
  const text = platforms.native.text + '\n\n' + tags.join(' ');
  const payload = { title: report.title, url: url.href, text };
  try {
    if (window.openDemoShare) return await window.openDemoShare(Object.assign({ platforms }, payload), el('share'));
    if (navigator.share) return await navigator.share(payload);
    await navigator.clipboard.writeText(url.href);
    el('message').textContent = 'Link copied.';
  } catch (e) {
    if (e.name !== 'AbortError') prompt('Copy this link', url.href);
  }
};
