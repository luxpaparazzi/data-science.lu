const $ = (id) => document.getElementById(id);
const common = ['filter.js', 'measure.js', 'rank.js'];
const ds = Boolean(window.dsModes);
const offline = location.protocol === 'file:';
// Packaged reports resolve lessons beside the demo folder, even with a wrapper <base>.
// Preserve the public canonical route (including the anchor for a Further Reading topic).
const publicAtlas = ['www.data-science.lu', 'data-science.lu'].includes(location.hostname);
const atlasLink = (key, fragment = '') =>
  publicAtlas
    ? 'https://www.data-science.lu/data-atlas/' + key + '/' + fragment
    : new URL(
        (ds ? '../../' : '../') + 'index.html' + (fragment || '#' + key),
        document.baseURI,
      ).href;
function routeLessons(scope) {
  for (const a of scope.querySelectorAll(
    'a[href^="https://www.data-science.lu/data-atlas/"]',
  )) {
    const lesson = a.pathname.split('/')[2];
    if (!lesson || !/^[a-z0-9_-]+$/i.test(lesson)) continue;
    a.href = atlasLink(lesson, a.hash);
    a.target = '_blank';
    a.rel = 'noopener';
  }
}
routeLessons(document);
const pages = window.dsModes || {
  analyse: [
    'Data preparation and validation with Python and SQL',
    'Python and SQLite validate the source data. Read the saved cells or run them in Jupyter. JS displays the final map.',
    'analyse.html',
    'analyse.ipynb',
    null,
    [],
    [0, 1, 7],
  ],
  present: [
    'Generating an interactive HTML report with Quarto',
    'Python calculates growth, density and rankings before publication. Quarto embeds the results. JS selects and displays them.',
    'present.html',
    'present.qmd',
    'present.qmd',
    [],
    [8, 6, 0],
  ],
  'compare-js': [
    'Calculate growth from JSON records',
    'JS reads the embedded JSON, calculates growth and updates the charts.',
    'compare-js.html',
    null,
    null,
    ['load-js.js', ...common],
    [1, 4, 9],
  ],
  'compare-parquet': [
    'Calculate growth from Parquet records',
    'Hyparquet decodes Parquet. JS runs the same growth calculations.',
    'compare-parquet.html',
    null,
    null,
    ['load-parquet.js', ...common],
    [5, 4, 9],
  ],
  explore: [
    'Compare growth calculations in JS and SQL',
    'JS preview · Load DuckDB-Wasm to query Parquet with SQL.',
    'explore.html',
    null,
    null,
    ['local.js', 'calculate.js', 'query.js', 'rankSQL', 'trendSQL', 'leadersSQL'],
    [2, 3, 4, 5, 9, 6],
  ],
};
// The guide follows the selected method, including direct hash navigation.
const implementations = ds
  ? {
      analyse: [
        'BI time series',
        'pandas and scikit-learn',
        'Python kernel',
        'Python',
        'Chronological splits',
        'Tables and charts',
      ],
      present: [
        'Profiles and predictions',
        'Quarto and Python',
        'Build, then browser',
        'Python notebook',
        'Python before publication',
        'JS filters and charts',
      ],
      'compare-js': [
        'Two JSON tables',
        'JSON.parse',
        'Browser',
        'Python notebook',
        'JS',
        'JS charts',
      ],
      'compare-parquet': [
        'Parquet profiles and forecasts',
        'Hyparquet',
        'Browser',
        'Python notebook',
        'JS',
        'JS charts',
      ],
      explore: [
        'JSON preview, then Parquet',
        'DuckDB-Wasm',
        'Browser, then SQL worker',
        'Python notebook',
        'SQL after activation',
        'JS charts',
      ],
    }
  : {
      analyse: [
        'SDMX-CSV and XML',
        'Python and SQLite',
        'Python kernel',
        'pandas and PyArrow',
        'pandas and SQL',
        'Tables and charts',
      ],
      present: [
        'Validated JSON',
        'Quarto and Python',
        'Build, then browser',
        'Precomputed rankings',
        'Python before publication',
        'JS charts',
      ],
      'compare-js': [
        'Embedded JSON',
        'JSON.parse',
        'Browser',
        'JS',
        'Array filters and totals',
        'JS charts',
      ],
      'compare-parquet': [
        'Embedded Parquet',
        'Hyparquet',
        'Browser',
        'JS',
        'Shared filters and totals',
        'JS charts',
      ],
      explore: [
        'JSON preview, then Parquet',
        'DuckDB-Wasm',
        'Browser, then SQL worker',
        'JS and SQL',
        'SQL after activation',
        'JS charts',
      ],
    };
function describeImplementation(mode, title, tip) {
  const box = $('implementation');
  const labels = ds
    ? [
        'Data format',
        'Reader / engine',
        'Execution',
        'Model training',
        'Evaluation',
        'Visualisation',
      ]
    : [
        'Data format',
        'Reader / engine',
        'Execution',
        'Processing',
        'Calculation',
        'Visualisation',
      ];
  const heading = document.createElement('h3');
  heading.textContent = title;
  const intro = document.createElement('p');
  intro.textContent = tip;
  const list = document.createElement('dl');
  implementations[mode].forEach((value, i) => {
    const group = document.createElement('div');
    const term = document.createElement('dt'),
      detail = document.createElement('dd');
    term.textContent = labels[i];
    detail.textContent = value;
    group.append(term, detail);
    list.append(group);
  });
  const topic = {
    analyse: ds ? ['scikit_learn', 'scikit-learn'] : ['pandas_sampling', 'pandas'],
    present: ['scientific_publishing', 'Quarto'],
    'compare-js': ['browser_analytics', 'JS in the browser'],
    'compare-parquet': ['parquet_dashboard_performance', 'Parquet performance'],
    explore: ['duckdb', 'DuckDB'],
  }[mode];
  // Keep the method visible above the report. The report links separately to its selected measure.
  methodLesson.href = atlasLink(topic[0]);
  methodLesson.dataset.lesson = topic[0];
  methodLesson.dataset.label = topic[1];
  methodLesson.title = 'Data Atlas · ' + topic[1] + ' (opens in a new tab)';
  methodLesson.setAttribute('aria-label', methodLesson.title);
  methodLesson.textContent = phone.matches ? 'Atlas ↗' : 'Atlas · ' + topic[1] + ' ↗';
  const reference = document.createElement('a');
  reference.href = atlasLink(topic[0]);
  reference.target = '_blank';
  reference.rel = 'noopener';
  const term = list.children[1].querySelector('dd');
  term.title = 'Data Atlas · ' + topic[1];
  reference.textContent = term.textContent;
  term.replaceChildren(reference);
  box.replaceChildren(heading, intro, list);
  if (mode === 'analyse' || mode === 'present') return;

  intro.textContent =
    'JS handles filters and charts in all three browser views. ' +
    'In 03 it reads JSON. In 04 Hyparquet decodes Parquet for the same JS calculations. ' +
    'In 05 JS starts with JSON, then sends SQL to DuckDB-Wasm when you load it.' +
    (ds
      ? ' The notebook trains the models in Python. These views score saved forecasts without retraining.'
      : '');
}

const atlasGuides = {
  "bi": {
    "analyse": [
      [
        "notebook_publication",
        "Jupyter"
      ],
      [
        "python-overview",
        "Python"
      ],
      [
        "pandas_sampling",
        "Pandas"
      ],
      [
        "sql_basics",
        "SQL"
      ]
    ],
    "present": [
      [
        "scientific_publishing",
        "Quarto"
      ],
      [
        "python-overview",
        "Python"
      ],
      [
        "report_integration",
        "HTML reports"
      ]
    ],
    "compare-js": [
      [
        "browser_analytics",
        "Browser JavaScript"
      ],
      [
        "data_structures_storage_formats",
        "JSON"
      ]
    ],
    "compare-parquet": [
      [
        "browser_analytics",
        "Browser JavaScript"
      ],
      [
        "apache_arrow_pyarrow_parquet",
        "Parquet"
      ],
      [
        "parquet_dashboard_performance",
        "Performance"
      ]
    ],
    "explore": [
      [
        "duckdb",
        "DuckDB"
      ],
      [
        "sql_advanced",
        "SQL"
      ],
      [
        "apache_arrow_pyarrow_parquet",
        "Parquet"
      ],
      [
        "browser_analytics",
        "Browser JavaScript"
      ]
    ]
  },
  "ds": {
    "analyse": [
      [
        "notebook_publication",
        "Jupyter"
      ],
      [
        "python-overview",
        "Python"
      ],
      [
        "scikit_learn",
        "Scikit-learn"
      ],
      [
        "temporal_backtesting",
        "Backtesting"
      ]
    ],
    "present": [
      [
        "scientific_publishing",
        "Quarto"
      ],
      [
        "python-overview",
        "Python"
      ],
      [
        "report_integration",
        "HTML reports"
      ]
    ],
    "compare-js": [
      [
        "browser_analytics",
        "Browser JavaScript"
      ],
      [
        "data_structures_storage_formats",
        "JSON"
      ]
    ],
    "compare-parquet": [
      [
        "browser_analytics",
        "Browser JavaScript"
      ],
      [
        "apache_arrow_pyarrow_parquet",
        "Parquet"
      ],
      [
        "parquet_dashboard_performance",
        "Performance"
      ]
    ],
    "explore": [
      [
        "duckdb",
        "DuckDB"
      ],
      [
        "sql_advanced",
        "SQL"
      ],
      [
        "apache_arrow_pyarrow_parquet",
        "Parquet"
      ],
      [
        "browser_analytics",
        "Browser JavaScript"
      ]
    ]
  }
};
// The SQL tab starts in JS. Only the report can confirm a successful switch.
function describeCalculation() {
  const note = $('tip');
  note.hidden = false;
  if (note.hidden) return;
  let description = pages[mode][1];
  if (mode === 'explore') {
    if (offline) {
      description =
        'JS preview · Open over HTTP or HTTPS to load DuckDB-Wasm and run SQL.';
    } else if (active) {
      description = ds
        ? 'SQL active · DuckDB-Wasm scores saved forecasts. JS updates the charts.'
        : 'SQL active · DuckDB-Wasm queries Parquet. JS updates the charts.';
    }
  }
  const label = document.createElement('strong');
  label.textContent = 'How it works';
  const docs = document.createElement('span');
  docs.className = 'techDocs';
  docs.setAttribute('role', 'group');
  docs.setAttribute('aria-label', 'Data Atlas documentation');
  docs.append('Data Atlas');
  for (const [key, title] of atlasGuides[ds ? 'ds' : 'bi'][mode]) {
    const link = document.createElement('a');
    link.href = atlasLink(key);
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = title;
    link.title = 'Open ' + title + ' in the Data Atlas';
    docs.append(link);
  }
  note.replaceChildren(label, document.createTextNode(description), docs);
}
const topics = window.dsTopics || [
  [
    'data_analytics_lifecycle',
    'Trace the eight analysis stages',
    'to follow the data from extraction to publication.',
  ],
  [
    'open_data_sdmx',
    'Check the SDMX area codes',
    'before summing records. Adding both cantons and municipalities would count residents twice.',
  ],
  [
    'sql_advanced',
    'Study SQL window functions',
    'to see why the query finds the previous population before filtering to the reporting year.',
  ],
  [
    'geographical_visualization',
    'Choose a map measure',
    'to distinguish places adding the most people from places growing fastest.',
  ],
  [
    'browser_analytics',
    'Compare browser calculation methods',
    'to decide whether the flexibility of SQL justifies loading an engine.',
  ],
  [
    'parquet_dashboard_performance',
    'Examine Parquet performance',
    'to separate download size from decoding time and the cost of each filter.',
  ],
  [
    'cms_architectures',
    'Plan how to publish the report',
    'by checking which data can be shared publicly and which require controlled access.',
  ],
  [
    'notebook_publication',
    'Review the notebook before publication',
    'to identify code, outputs and embedded data that readers will receive.',
  ],
  [
    'scientific_publishing',
    'See how Quarto builds a static report',
    'and why the ranking still works without a Python server.',
  ],
  [
    'benchmark.html',
    'Try the interactive benchmark',
    'to compare simple scans, optimised JS and SQL on larger datasets.',
  ],
];
const examples = window.dsExamples || {
  'load-js.js': [
    'Read JSON',
    'The page already contains the records. Parse them once before applying filters.',
  ],
  'load-parquet.js': [
    'Read Parquet',
    'Hyparquet decodes the columns into the same records used by the JSON view.',
  ],
  'filter.js': [
    'Filter places',
    'Select the canton first. Its municipalities form the comparison group even when you select one place.',
  ],
  'measure.js': [
    'Calculate growth',
    'Sum the counts before dividing. This gives each resident equal weight in the growth rate.',
  ],
  'rank.js': [
    'Rank places',
    'Changing the ranking changes the bar order while keeping the same total.',
  ],
  'local.js': [
    'JS',
    'This function reads the JSON snapshot, ranks peers and builds the trend. The sort direction comes from the dashboard.',
  ],
  leadersSQL: [
    'Canton leaders',
    'Select Compare all 12 canton leaders on the map to see these results. PARTITION BY canton starts a separate ranking for each canton.',
  ],
  rankSQL: [
    'Rank places',
    'This query orders the municipalities in the ranking. Change Compare by on the map to see ORDER BY change.',
  ],
  trendSQL: [
    'Sum by year',
    'This query supplies the annual trend. Select Contern and look for 0302 in WHERE. Clear the selection to sum the group.',
  ],
  'calculate.js': [
    'Choose the engine',
    'The map passes db.query here after loading DuckDB. Promise.all runs the three queries built below. Before activation, only localResult runs.',
  ],
  'query.js': [
    'Connect to DuckDB',
    'On activation, explore.js calls connect(). This starts the worker, reads Parquet and creates 1,600 observations. The returned query() function executes the SQL in calculate.js.',
  ],
};
let mode,
  selected,
  active = false,
  live = {},
  blob,
  state,
  drafts = {},
  serial = 0;
// Drafts belong to this page session and delivery method. Neither sharing
// nor switching between the report and its source sends code elsewhere.
const draftsByMethod = new Map();
const lastFile = new Map();
const resetFile = $('resetEdit');
resetFile.textContent = 'Reset file';
resetFile.title = 'Restore the original code in the active file';
const resetAll = document.createElement('button');
resetAll.id = 'resetAll';
resetAll.type = 'button';
resetAll.textContent = 'Reset all files';
resetAll.title = 'Restore every file for this method. Other methods keep their edits.';
resetAll.hidden = true;
resetFile.after(resetAll);
function updateDraftControls() {
  const keys = Object.keys(drafts);
  resetFile.hidden = !Object.hasOwn(drafts, selected);
  resetAll.hidden = keys.length === 0;
  for (const button of $('steps').querySelectorAll('button')) {
    button.classList.toggle('edited', keys.includes(button.value));
    if (keys.includes(button.value)) button.setAttribute('aria-description', 'Edited');
    else button.removeAttribute('aria-description');
  }
}
const isSQL = (key) => key.endsWith('SQL');
const fileName = (key) =>
  ({
    scoreSQL: 'scores.sql',
    classSQL: 'alerts.sql',
    errorSQL: 'errors.sql',
    profileSQL: 'groups.sql',
    rankSQL: 'rank.sql',
    trendSQL: 'trend.sql',
    leadersSQL: 'leaders.sql',
  })[key] || key;
const editable = (key) =>
  ds
    ? ['score.js', 'profiles.js'].includes(key)
    : ['local.js', 'measure.js', 'filter.js', 'rank.js'].includes(key);
function paint(text) {
  const target = $('code');
  target.replaceChildren();
  const pattern =
    /(\/\/[^\n]*|--[^\n]*|\/\*[\s\S]*?\*\/|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\b(?:function|return|const|let|var|if|else|of|for|async|await|new|import|from|export|try|finally|throw|catch|true|false|null|SELECT|AS|BY|FROM|GROUP|ORDER|PARTITION|OVER|WHERE|WITH|UNPIVOT|CREATE|TABLE|DESC|ASC|JOIN|ON|AND|QUALIFY|ALL|UNION|SUM|LAG|ROW_NUMBER)\b|\b\d+(?:\.\d+)?\b|\b\w+(?=\s*\())/gi;
  let start = 0;
  for (const match of text.matchAll(pattern)) {
    const t = match[0],
      node = document.createElement('span');
    node.textContent = t;
    node.className = /^(\/\/|--|\/\*)/.test(t)
      ? 'comment'
      : /^['"]/.test(t)
        ? 'string'
        : /^\d/.test(t)
          ? 'numeric'
          : /^\s*\(/.test(text.slice(match.index + t.length))
            ? 'method'
            : 'keyword';
    target.append(text.slice(start, match.index), node);
    start = match.index + t.length;
  }
  target.append(text.slice(start));
  // Preserve the last empty line when a draft ends in a newline.
  if (text.endsWith('\n')) target.append('\u200b');
  if (blob) URL.revokeObjectURL(blob);
  blob = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  $('raw').href = blob;
  $('raw').download = fileName(selected);
}
function scrollEditor() {
  $('paint').scrollTop = $('edit').scrollTop;
  $('paint').scrollLeft = $('edit').scrollLeft;
}
$('edit').onscroll = scrollEditor;
$('edit').oninput = () => {
  $('run').disabled = false;
  const value = $('edit').value;
  if (value === lessons[selected]) delete drafts[selected];
  else drafts[selected] = value;
  paint(value);
  scrollEditor();
  $('out').hidden = true;
  updateDraftControls();
  serial++;
};
function restoreFiles(files) {
  for (const name of files) delete drafts[name];
  $('out').replaceChildren();
  showCode(selected);
  const target = editable(selected) ? $('edit') : $('paint');
  target.focus({ preventScroll: true });
}
resetFile.onclick = () => restoreFiles([selected]);
resetAll.onclick = () => restoreFiles(Object.keys(drafts));
function showCode(key) {
  const change = selected !== key;
  selected = key;
  lastFile.set(mode, key);
  serial++;
  const sql = isSQL(key),
    canEdit = editable(key),
    text = drafts[key] ?? live[key] ?? lessons[key];
  for (const b of $('steps').querySelectorAll('button'))
    b.setAttribute('aria-pressed', String(b.value === key));
  $('filename').textContent = fileName(key);
  const label =
    mode === 'explore' && location.protocol === 'file:'
      ? 'Offline preview. SQL requires HTTP. '
      : sql
        ? active
          ? 'Live SQL · Run shows the current rows. '
          : 'Preview · Load DuckDB in the report to run SQL. '
        : key === 'local.js'
          ? active
            ? 'JS comparison · SQL is active. '
            : 'JS mode · '
          : '';
  $('about').textContent =
    label +
    examples[key][1] +
    (canEdit
      ? ' Run previews edits here. The dashboard stays unchanged. Drafts stay with this method until reload.'
      : '');
  $('edit').hidden = !canEdit;
  $('paint').classList.toggle('mirror', canEdit);
  $('paint').tabIndex = canEdit ? -1 : 0;
  $('paint').setAttribute('aria-hidden', String(canEdit));
  $('out').hidden = true;
  $('run').hidden = !(canEdit || (sql && active));
  $('run').disabled = false;
  updateDraftControls();
  if (canEdit && $('edit').value !== text) $('edit').value = text;
  paint(text);
  if (change) for (const e of [$('paint'), $('edit')]) e.scrollTo(0, 0);
  if (canEdit) scrollEditor();
}
function renderRows(rows) {
  if (!rows.length) return 'No matching rows.';
  const columns = [];
  for (const name of Object.keys(rows[0])) {
    if (!/^y\d+$/.test(name)) columns.push(name);
  }
  const lines = [
    rows.length + ' rows · first ' + Math.min(rows.length, 5),
    columns.join('  '),
  ];
  if (rows.length === 1) lines[0] = '1 row';
  for (const row of rows.slice(0, 5)) {
    const values = [];
    for (const name of columns) {
      let value = row[name];
      if (typeof value === 'number') value = Number(value.toFixed(3));
      values.push(value);
    }
    lines.push(values.join('  '));
  }
  return lines.join('\n');
}
// An opaque sandbox starts a short-lived worker. Edits cannot reach the map or its database.
function runJS(program, inputs) {
  return new Promise((resolve, reject) => {
    const frame = document.createElement('iframe');
    frame.hidden = true;
    frame.setAttribute('sandbox', 'allow-scripts');
    const stop = () => {
      clearTimeout(timer);
      window.removeEventListener('message', receive);
      frame.remove();
    };
    const timer = setTimeout(() => {
      stop();
      reject(Error('Example stopped after 4 seconds.'));
    }, 4000);
    function receive(e) {
      if (e.source !== frame.contentWindow) return;
      const result = e.data;
      stop();
      if (result.error) reject(Error(result.error));
      else resolve(result.rows);
    }
    window.addEventListener('message', receive);
    frame.srcdoc = lessons.previewFrame;
    frame.onload = () => frame.contentWindow.postMessage({ program, inputs }, '*');
    document.body.append(frame);
  });
}
// The map runs its own calculation. Other demos share three editable files.
function previewSource(key) {
  if (key === 'local.js') {
    // The preview runs as a worker script rather than an ES module.
    return $('edit').value.replace(/\bexport\s+(?=function\s+localResult\b)/, '');
  }

  const snippets = [];
  for (const name of common) {
    let source = lessons[name];
    if (Object.hasOwn(drafts, name)) source = drafts[name];
    if (name === key) source = $('edit').value;
    snippets.push(source);
  }
  return snippets.join('\n');
}

// Resizing the output area changes how many code lines fit in the editor.
new ResizeObserver(scrollEditor).observe($('editor'));

$('run').onclick = async () => {
  const ticket = ++serial,
    key = selected;
  $('run').disabled = true;
  $('out').hidden = false;
  $('out').textContent = 'Running…';
  try {
    let result;
    if (isSQL(key)) result = await $('result').contentWindow.runLesson(key);
    else if (ds) {
      // Only public saved values are sent into the isolated preview worker.
      const q = state?.settings || {};
      if (!window.dsInputs)
        await new Promise((ok, fail) => {
          const tag = document.createElement('script');
          tag.src = 'source/inputs.js';
          tag.onload = ok;
          tag.onerror = fail;
          document.head.append(tag);
        });
      const model = q.model || 'average',
        period = q.period || 'test';
      const cutoff = Number(q.cutoff || 15) / 100;
      const program = `onmessage = function(e){
        try {
          ${$('edit').value}
          const {places,cases,model,period,cutoff}=e.data;
          const rows=${
            key === 'score.js'
              ? '[{model, MAE:score(cases,model,period), ...classify(cases,cutoff)}]'
              : 'profiles(places)'
          };
          postMessage({rows});
        } catch(e) {postMessage({error:e.message});}
      }`;
      result = await runJS(program, { ...window.dsInputs, model, period, cutoff });
    } else {
      let q = {};
      try {
        q = Object.fromEntries(
          new URLSearchParams($('result').contentWindow.location.hash.slice(1)),
        );
      } catch {}
      if (offline) q = Object.fromEntries(new URLSearchParams(offlineFilters));
      const {
        year = 2026,
        code = '',
        region = '',
        k = 'gain',
        low = false,
      } = state || { year: +q.year || 2026, code: q.place, region: q.canton };
      const rows = await snapshot();
      const source = previewSource(key);
      const program = `onmessage = function(event) {
     try {
       ${source}
       const {data, year, code, region, k, low, rank} = event.data;
       // A local preview must be independent of drafts in the other modes.
       let peers;
       if ('${key}' === 'local.js') {
         peers = [];
         for (const place of data) {
           if (!region || place.canton === region) peers.push(place);
         }
       } else {
         peers = selectPeers(data, region);
       }
       let rows;
       switch ('${key}') {
         case 'local.js':
           rows = localResult(peers, code, year, k, low)[0];
           break;
         case 'filter.js':
           rows = selectRows(comparePlaces(peers, year), code);
           break;
         case 'measure.js':
           rows = [measure(selectRows(peers, code), year)];
           break;
         case 'rank.js':
           rows = topTen(comparePlaces(peers, year), rank);
           break;
       }
       postMessage({rows});
     } catch (error) { postMessage({error:error.message}); }
   }`;
      result = await runJS(program, {
        data: rows,
        year,
        code,
        region,
        k,
        low,
        rank: q.rank || 'change',
      });
    }
    if (ticket === serial) $('out').textContent = renderRows(result);
  } catch (e) {
    if (ticket === serial) $('out').textContent = e.message;
  } finally {
    if (ticket === serial) $('run').disabled = false;
  }
};
async function snapshot() {
  if (location.protocol === 'file:') {
    if (!window.lessonRows)
      await new Promise((ok, fail) => {
        const s = document.createElement('script');
        s.src = 'source/rows.js';
        s.onload = ok;
        s.onerror = fail;
        document.head.append(s);
      });
    return window.lessonRows;
  }
  return (await fetch('data/rows.json')).json();
}

// A share link can choose the initial layout without locking the reader into it.
const compact = matchMedia('(max-width:980px)');
const requested = new URLSearchParams(location.search).get('view');
let preferred = ['code', 'result', 'both'].includes(requested) ? requested : null;
function layout() {
  const notebook = mode === 'analyse';
  const report = mode === 'present';
  const view = notebook
    ? 'notebook'
    : compact.matches && preferred !== 'code'
      ? 'result'
      : preferred || 'both';
  $('work').dataset.view = view;
  $('work').className = report ? 'report' : '';
  $('divider').hidden = notebook;
  $('codePanel').hidden = notebook || report || view === 'result';
  $('documentPanel').hidden = !report || view === 'result';
  $('renderPanel').hidden = view === 'code';
  const left = $('leftArrow'),
    right = $('rightArrow');
  left.hidden = view === 'result';
  right.hidden = view === 'code';
  function arrow(btn, target, label) {
    btn.title = label;
    btn.setAttribute('aria-label', label);
    btn.onclick = () => {
      preferred = target;
      layout();
      (left.hidden ? right : right.hidden ? left : btn).focus({ preventScroll: true });
    };
  }
  arrow(
    left,
    view === 'both' || compact.matches ? 'result' : 'both',
    view === 'both' ? 'Hide code' : 'Show result',
  );
  arrow(
    right,
    view === 'both' || compact.matches ? 'code' : 'both',
    view === 'both' ? 'Hide result' : 'Show code',
  );
}
compact.addEventListener('change', layout);
// Switch the source alone. The interactive report stays mounted.
// A Quarto document delegates calculations and layout to separate source files.
for (const name of ds ? ['quarto_metrics.py', 'evaluation.py'] : ['publish.py', 'panel.html', 'quarto_metrics.py', 'indicators.py']) {
  if ($('sourceFiles').querySelector('[data-file="' + name + '"]')) continue;
  const tab = document.createElement('button');
  tab.type = 'button';
  tab.dataset.file = name;
  tab.textContent = name;
  $('sourceFiles').querySelector('[data-file="present.qmd"]').after(tab);
}
const fileButtons = Array.from($('sourceFiles').querySelectorAll('button'));
function showSource(name) {
  const selected = fileButtons.find((b) => b.dataset.file === name) || fileButtons[0];
  const file = selected.dataset.file;
  for (const b of fileButtons) b.setAttribute('aria-pressed', String(b === selected));
  $('work').dataset.file = file;
  const main = file === 'present.qmd';
  $('documentSource').hidden = !main;
  $('otherSource').hidden = main;
  if (!main) {
    $('otherSource').onload = null;
    $('otherSource').title = file;
    const folder = ds && file === 'quarto_metrics.py' ? '../source/' : 'source/';
    $('otherSource').src = folder + file + '.html';
  }
}
for (const button of fileButtons) button.onclick = () => showSource(button.dataset.file);
function setupDocuments(download) {
  const notebook = mode === 'analyse',
    left = $('documentSource'),
    right = $('result');
  $('sourceLabel').textContent = 'Source';
  $('renderLabel').textContent = notebook
    ? 'Notebook · saved outputs'
    : 'Interactive report';
  left.title = 'present.qmd';

  const bar = $('match');
  bar.replaceChildren();
  let ready = notebook ? 1 : 0;
  function loaded() {
    if (++ready !== 2 || (!notebook && !left.contentDocument) || !right.contentDocument)
      return;
    const src = left.contentDocument,
      res = right.contentDocument;
    function button(name, action) {
      const b = document.createElement('button');
      b.textContent = name;
      b.onclick = action;
      bar.append(b);
      return b;
    }
    function align(node, offset = 8) {
      if (node)
        node.ownerDocument.defaultView.scrollBy(
          0,
          node.getBoundingClientRect().top - offset,
        );
    }
    if (notebook && !ds) {
      const link = res.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'notebook.css';
      res.head.append(link);
    }
    function pair(a, b) {
      align(a);
      align(b, 14);
    }
    if (notebook) {
      const heading = /^\d{2}\s*·/;
      const result = Array.from(res.querySelectorAll('h3')).filter((a) =>
        heading.test(a.textContent.trim()),
      );
      if (!result.length) return;
      let current = -1;
      function step(i) {
        current = i;
        prev.disabled = i === 0;
        next.disabled = i === result.length - 1;
        next.textContent = 'Next';
        label.textContent = 'Exercise ' + (i + 1) + ' of ' + result.length;
        $('work').dataset.exercise = i + 1;
        align(result[i], 14);
      }
      const prev = button('Previous', () => step(current - 1));
      prev.disabled = true;
      const next = button('Start exercise 1', () => step(current + 1));
      const label = document.createElement('span');
      label.textContent = 'Introduction';
      bar.append(label);
      button('Top', () => {
        current = -1;
        delete $('work').dataset.exercise;
        prev.disabled = true;
        next.disabled = false;
        next.textContent = 'Start exercise 1';
        label.textContent = 'Introduction';
        res.defaultView.scrollTo(0, 0);
      });
      const n = Number(initial.get('exercise'));
      if (Number.isInteger(n) && n >= 1 && n <= result.length) step(n - 1);
    } else if (!ds) {
      for (const [id, title] of [
        ['rank', 'Ranking'],
        ['place', 'Drill-down'],
      ]) {
        const jump = button(title, () => {
          showSource('indicators.py');
          $('otherSource').onload = () => {
            pair(
              $('otherSource').contentDocument?.getElementById(id),
              res.getElementById(
                id === 'rank'
                  ? 'interactive-ranking-and-filtering'
                  : 'municipality-drill-down',
              ),
            );
          };
          $('work').dataset.section = id;
        });
        jump.title = 'Show the Python calculation and matching report section';
        if (initial.get('section') === id) jump.click();
      }
      button('Top', () => {
        showSource('present.qmd');
        delete $('work').dataset.section;
        src.defaultView.scrollTo(0, 0);
        res.defaultView.scrollTo(0, 0);
      });
    }
    if (!notebook && initial.has('file') && !initial.has('section'))
      showSource(initial.get('file'));
    bar.hidden = false;
  }
  left.onload = () => {
    if (left.contentDocument?.URL !== 'about:blank') loaded();
  };
  right.onload = loaded;
  if (!notebook) left.src = 'source/' + download + '.html';
}

// Copy only public report controls. Never serialise source, notebook content or edited code.
const fields = {
  analyse: ['exercise', 'session'],
  present: ['year', 'canton', 'place', 'rank', 'section', 'file'],
  'compare-js': ['year', 'canton', 'place', 'rank', 'sort', 'dir'],
  'compare-parquet': ['year', 'canton', 'place', 'rank', 'sort', 'dir'],
  explore: ['page', 'year', 'region', 'code', 'metric', 'order', 'zoom'],
};
if (ds) {
  for (const name of ['present', 'compare-js', 'compare-parquet', 'explore'])
    fields[name] = [
      'place',
      'topic',
      'model',
      'period',
      'axis',
      'cutoff',
      ...(name === 'present' ? ['file'] : []),
    ];
}
let comparisonState = {};
const publicComparison = ['lens', 'direction', 'focusPlace', 'focusYear', 'focusModel'];
for (const keys of Object.values(fields)) keys.push(...publicComparison);
window.addEventListener('message', (e) => {
  if (e.source !== $('result').contentWindow || (!offline && e.origin !== location.origin))
    return;
  if (e.data?.type === 'comparison-ready') {
    const settings = Object.fromEntries(
      publicComparison.map((k) => [k, initial.get(k)]).filter(([, v]) => v),
    );
    e.source.postMessage(
      { type: 'comparison-init', settings },
      offline ? '*' : location.origin,
    );
  }
  if (e.data?.type === 'comparison-state') {
    comparisonState = Object.fromEntries(
      publicComparison
        .filter(
          (k) =>
            typeof e.data.settings?.[k] === 'string' &&
            /^[a-z0-9]{1,14}$/i.test(e.data.settings[k]),
        )
        .map((k) => [k, e.data.settings[k]]),
    );
  }
});
let lastFilters = new URLSearchParams(),
  offlineFilters = '';
// Local HTML frames have opaque origins. Receive only their public controls.
window.addEventListener('message', (e) => {
  if (
    !offline ||
    e.source !== $('result').contentWindow ||
    e.data?.type !== 'offline-filters'
  )
    return;
  if (typeof e.data.params === 'string')
    offlineFilters = publicFields(new URLSearchParams(e.data.params)).toString();
});
const entryMode = location.hash.slice(1) || 'present';
let initial;
function publicFields(params) {
  const clean = new URLSearchParams();
  for (const key of fields[mode]) {
    const value = params.get(key);
    if (value && value.length <= 70) clean.set(key, value);
  }
  return clean;
}
function carryComparison(params) {
  for (const [key, value] of Object.entries(comparisonState)) {
    // The full test period already displays 2026 in the comparison.
    // Reapplying that derived year would narrow the report to one year.
    if (ds && key === 'focusYear' && value === '2026' && params.get('period') === 'test') {
      params.delete(key);
      continue;
    }
    params.set(key, value);
  }
}
window.demoShareState = () => {
  const state = new URLSearchParams();
  const view = $('work').dataset.view;
  if (mode !== 'analyse') state.set('view', view);
  const child = $('result').contentWindow;
  if (
    mode !== 'analyse' &&
    child &&
    child.location.pathname.endsWith('/' + pages[mode][2])
  ) {
    const current = publicFields(new URLSearchParams(child.location.hash.slice(1)));
    for (const [key, value] of current) state.set(key, value);
  }
  const { exercise, section, session } = $('work').dataset;
  if (mode === 'analyse' && session === 'live') state.set('session', 'live');
  else if (mode === 'analyse' && exercise) state.set('exercise', exercise);
  if (mode === 'present' && view !== 'result' && $('work').dataset.file !== 'present.qmd')
    state.set('file', $('work').dataset.file);
  if (mode === 'present' && section) state.set('section', section);
  carryComparison(state);
  return { mode, params: state.toString() };
};
function display() {
  const previous = mode;
  if (previous && previous !== 'analyse') {
    try {
      lastFilters = new URLSearchParams(
        offline ? offlineFilters : $('result').contentWindow.location.hash.slice(1),
      );
      if (!ds && previous === 'explore') {
        lastFilters.set('canton', lastFilters.get('region') || '');
        lastFilters.set('place', lastFilters.get('code') || '');
        lastFilters.set(
          'rank',
          lastFilters.get('metric') === 'rate'
            ? 'growth'
            : lastFilters.get('metric') === 'pop'
              ? 'pop'
              : lastFilters.get('order') === 'low'
                ? 'loss'
                : 'change',
        );
      }
      if (!ds && previous === 'present') {
        if (lastFilters.get('rank') === 'gain') lastFilters.set('rank', 'change');
        // A report highlights a place alongside its totals. Keep the report scope.
        lastFilters.delete('place');
      }
    } catch {}
  }
  mode = location.hash.slice(1);
  if (!Object.hasOwn(pages, mode)) mode = 'present';
  if (previous && mode !== 'analyse' && lastFilters.size) {
    const carry = new URLSearchParams(lastFilters);
    if (!ds && mode === 'explore') {
      carry.set('region', carry.get('canton') || '');
      carry.set('code', carry.get('place') || '');
      carry.set('metric', { growth: 'rate', pop: 'pop' }[carry.get('rank')] || 'gain');
      carry.set('order', carry.get('rank') === 'loss' ? 'low' : 'high');
    }
    initial = publicFields(carry);
  } else
    initial = publicFields(new URLSearchParams(mode === entryMode ? location.search : ''));
  if (previous) carryComparison(initial);
  delete $('work').dataset.exercise;
  delete $('work').dataset.section;
  delete $('work').dataset.session;
  picker.value = mode;
  const [title, tip, route, download, label, files, links] = pages[mode];
  for (const a of document.querySelectorAll('nav a')) {
    if (a.hash === '#' + mode) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  for (const row of document.querySelectorAll('[data-mode]'))
    row.classList.toggle('current', row.dataset.mode === mode);
  $('heading').textContent = title;
  describeImplementation(mode, title, tip);

  $('rightTools').hidden = !!files.length;
  if (mode === 'present') showSource('present.qmd');
  $('downloads').hidden = !files.length || !download;
  $('download').href = download || '';
  $('download').textContent = label || '';

  $('match').hidden = true;
  $('documentPanel').hidden = true;
  $('renderPanel').hidden = false;
  $('renderLabel').hidden = !!files.length;
  $('documentSource').onload = null;
  $('documentSource').removeAttribute('src');
  $('result').onload = null;
  layout();
  $('steps').replaceChildren();
  live = {};
  active = false;
  describeCalculation();
  selected = null;
  state = null;
  if (!draftsByMethod.has(mode)) draftsByMethod.set(mode, {});
  drafts = draftsByMethod.get(mode);
  serial++;
  for (const sql of [false, true]) {
    const keys = files.filter((key) => isSQL(key) === sql);
    if (!keys.length) continue;
    const row = document.createElement('div'),
      label = document.createElement('small');
    label.textContent = sql ? 'DuckDB' : 'JS';
    row.append(label);
    for (const key of keys) {
      const button = document.createElement('button');
      button.value = key;
      button.textContent = fileName(key);
      button.title = examples[key][0];
      if (mode === 'explore') {
        const caption = document.createElement('span');
        caption.className = 'purpose';
        caption.textContent = ds
          ? examples[key][0]
          : {
              'local.js': 'JSON totals',
              'calculate.js': 'Switch engines',
              'query.js': 'Read Parquet',
              rankSQL: 'Ranking',
              trendSQL: 'Annual trend',
              leadersSQL: 'Canton leaders',
            }[key];
        button.append(caption);
      }
      button.onclick = () => showCode(key);
      row.append(button);
    }
    $('steps').append(row);
  }
  if (files.length) showCode(lastFile.get(mode) || files[0]);
  $('links').replaceChildren();
  for (const i of links) {
    const [path, action, why] = topics[i];
    const li = document.createElement('li'),
      a = document.createElement('a');
    a.href = path.endsWith('.html') ? path : atlasLink(path);
    a.textContent = action;
    a.target = '_blank';
    a.rel = 'noopener';
    li.append(a, ' ' + why);
    $('links').append(li);
  }
  $('result').title = title;
  if (!files.length) setupDocuments(download);
  const filters = new URLSearchParams(initial);
  for (const key of ['exercise', 'section', 'session', 'file']) filters.delete(key);
  const step = Number(initial.get('exercise'));
  if (offline && mode === 'analyse' && Number.isInteger(step) && step > 0)
    filters.set('exercise', step);
  $('result').src = route + (filters.size ? '#' + filters : '');
}
// Changing the code example never reloads the report or clears the filters.
window.addEventListener('message', (e) => {
  if (
    mode !== 'explore' ||
    (!offline && e.origin !== location.origin) ||
    e.source !== $('result').contentWindow
  )
    return;
  if (ds && e.data?.type === 'ds-queries') {
    const keys = ['scoreSQL', 'errorSQL', 'classSQL', 'profileSQL'];
    if (!keys.every((k) => typeof e.data.statements?.[k] === 'string')) return;
    live = Object.fromEntries(keys.map((k) => [k, e.data.statements[k] + ';']));
    const justStarted = !active && e.data.active;
    active = !!e.data.active;
    describeCalculation();
    showCode(justStarted && !isSQL(selected) ? 'scoreSQL' : selected);
    return;
  }
  if (e.data?.type === 'atlas-leaders' && active) {
    showCode('leadersSQL');
    return;
  }
  if (e.data?.type !== 'atlas-queries') return;
  state = e.data;
  const { rankSQL, trendSQL, leadersSQL } = state;
  if (
    typeof rankSQL !== 'string' ||
    typeof trendSQL !== 'string' ||
    typeof leadersSQL !== 'string'
  )
    return;
  live = { rankSQL: rankSQL + ';', trendSQL: trendSQL + ';', leadersSQL: leadersSQL + ';' };
  const changed = active !== e.data.active;
  active = e.data.active;
  describeCalculation();
  if (changed)
    showCode(active ? (selected.endsWith('SQL') ? selected : 'rankSQL') : 'local.js');
  else showCode(selected);
});
if (ds)
  window.addEventListener('message', (e) => {
    if (
      e.source !== $('result').contentWindow ||
      (!offline && e.origin !== location.origin) ||
      e.data?.type !== 'ds-settings'
    )
      return;
    state = { settings: e.data.settings };
    if (offline)
      offlineFilters = publicFields(new URLSearchParams(e.data.settings)).toString();
  });
// The phone picker uses the same fragment routes as the wider navigation.
const phone = matchMedia('(max-width:980px)');
const picker = document.createElement('select');
picker.id = 'methodPicker';
picker.setAttribute('aria-label', 'Report method');
for (const link of document.querySelectorAll('nav a')) {
  const name = link.textContent.trim().replace(/^\d+\s*/, '');
  const shortName = name.replace(' (DuckDB-Wasm)', '');
  const option = new Option(shortName, link.hash.slice(1));
  option.title = name;
  picker.add(option);
}
picker.onchange = () => {
  location.hash = picker.value;
};
const guide = document.querySelector('.workflow');
const quickLinks = document.querySelector('header .cross');
const titleLine = quickLinks.parentElement;
const methodLesson = quickLinks.querySelector('[data-lesson]');
methodLesson.id = 'atlasMethod';
const guideSummary = guide.querySelector('summary');
const methodBar = document.createElement('div');
methodBar.id = 'methodBar';
guide.before(methodBar);
function placeControls() {
  if (phone.matches) {
    titleLine.append(methodLesson);
    methodLesson.textContent = 'Atlas ↗';
    methodBar.append(picker, guide, $('shareDemo'));
    guideSummary.after(quickLinks, $('match'));
    guideSummary.querySelector('b').textContent = 'Guide';
    guideSummary.setAttribute('aria-label', 'Workflow, related pages and report shortcuts');
  } else {
    quickLinks.prepend(methodLesson);
    if (methodLesson.dataset.label)
      methodLesson.textContent = 'Atlas · ' + methodLesson.dataset.label + ' ↗';
    titleLine.append(quickLinks, $('match'));
    methodBar.after(guide);
    $('dash').append($('shareDemo'));
    guideSummary.querySelector('b').textContent = 'Workflow & Data Atlas';
    guideSummary.removeAttribute('aria-label');
  }
}
phone.addEventListener('change', placeControls);
placeControls();
window.addEventListener('hashchange', display);
display();

// Share only the report's public settings. The host can supply its usual share menu.
$('shareDemo').onclick = async () => {
  const online = ['https:', 'http:'].includes(location.protocol);
  const box = $('shareBox');
  $('copyStatus').textContent = '';
  if (online) {
    const { mode, params } = window.demoShareState();
    const url = new URL(
      document.querySelector('link[rel=canonical]') &&
      location.hostname.endsWith('data-science.lu')
        ? document.querySelector('link[rel=canonical]').href
        : location.pathname,
      location.origin,
    );
    url.search = params;
    url.hash = mode;
    const sharing = JSON.parse($('demoSharing').textContent);
    const platforms = sharing.platforms;
    const hashtags = [];
    for (const tag of sharing.preferred_hashtags) hashtags.push('#' + tag);
    const text = platforms.native.text + '\n\n' + hashtags.join(' ');
    const payload = { title: platforms.native.title, url: url.href, text };
    try {
      if (typeof window.openDemoShare === 'function') {
        // The site selects the destination. Keep the public view URL separate.
        await window.openDemoShare(Object.assign({ platforms }, payload), $('shareDemo'));
        return;
      }
      if (navigator.share) {
        await navigator.share(payload);
        return;
      }
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
    $('shareURL').value = url.href;
  }
  $('shareURL').hidden = $('copyLink').hidden = !online;
  $('shareNote').textContent = online
    ? 'The link keeps your report settings. Edited code and notebook contents stay private.'
    : 'Open the published demo to share this view. A local file link only works on this device.';
  box.showModal();
  if (online) $('shareURL').select();
};
$('copyLink').onclick = async () => {
  $('shareURL').select();
  try {
    await navigator.clipboard.writeText($('shareURL').value);
    $('copyStatus').textContent = 'Link copied.';
  } catch {
    $('copyStatus').textContent = 'Use your device’s Copy command on the selected link.';
  }
};
