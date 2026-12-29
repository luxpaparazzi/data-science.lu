const $ = (id) => document.getElementById(id);
const common = ['measure.js', 'filter.js', 'rank.js'];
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
    'Calculate population growth in Python and publish with Quarto',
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
    'Query municipal population with DuckDB SQL',
    'DuckDB reads Parquet on request. The two examples keep their own years and places.',
    'explore.html',
    null,
    null,
    ['rankSQL', 'trendSQL', 'leadersSQL', 'totalsSQL', 'calculate.js', 'query.js'],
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
        'Parquet',
        'DuckDB-Wasm',
        'Web worker',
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
        'Parquet',
        'DuckDB-Wasm',
        'Web worker',
        'DuckDB SQL',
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
    'compare-js': ['javascript_visualisation', 'JavaScript visualisation'],
    'compare-parquet': ['parquet_dashboard_performance', 'Parquet performance'],
    explore: ['duckdb', 'DuckDB'],
  }[mode];
  // Keep the method visible above the report. The report links separately to its selected measure.
  methodLesson.href = atlasLink(topic[0]);
  methodLesson.dataset.lesson = topic[0];
  methodLesson.dataset.label = topic[1];
  methodLesson.title = 'Data Atlas · ' + topic[1] + ' (opens in a new tab)';
  methodLesson.setAttribute('aria-label', methodLesson.title);
  methodLesson.textContent = 'Atlas · ' + topic[1];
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
    'In 05 DuckDB runs SQL on Parquet when you request it. JS sends the filters and draws the results.' +
    (ds
      ? ' The notebook trains the models in Python. These views score saved forecasts without retraining.'
      : '');
}

const sectionTargets = {"analyse": {"python-overview": "python-jupyter-demos"}, "compare-parquet": {"javascript_visualisation": "javascript-hyparquet"}};
const atlasGuides = {
  "bi": {
    "analyse": [
      [
        "notebook_publication",
        "Notebook publishing"
      ],
      [
        "python-overview",
        "JupyterLite"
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
      ],
      [
        "javascript_visualisation",
        "JavaScript charts"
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
      ],
      [
        "javascript_visualisation",
        "Hyparquet"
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
      ],
      [
        "javascript_visualisation",
        "JavaScript charts"
      ]
    ]
  },
  "ds": {
    "analyse": [
      [
        "notebook_publication",
        "Notebook publishing"
      ],
      [
        "python-overview",
        "JupyterLite"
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
      ],
      [
        "javascript_visualisation",
        "JavaScript charts"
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
      ],
      [
        "javascript_visualisation",
        "Hyparquet"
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
      ],
      [
        "javascript_visualisation",
        "JavaScript charts"
      ]
    ]
  }
};
// Only the report can confirm a successful DuckDB start.
function describeCalculation() {
  const note = $('tip');
  note.hidden = false;

  let description = pages[mode][1];
  if (mode === 'explore') {
    if (offline) {
      description =
        'Saved results · Open over HTTP or HTTPS to run DuckDB, or select a JavaScript method offline.';
    } else if (active) {
      description = ds
        ? 'SQL active · DuckDB-Wasm scores saved forecasts. JS draws the charts.'
        : 'SQL active · DuckDB-Wasm queries Parquet. JS draws the charts.';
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
    const dest = sectionTargets[mode]?.[key];
    link.href = atlasLink(key, dest ? "#" + dest : "");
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
  totalsSQL: [
    'Annual counts',
    'Group each year’s gains and losses by sign. Compare the number of places with the number of residents added or lost.',
  ],
  leadersSQL: [
    'Canton leaders',
    'PARTITION BY canton starts a fresh ranking for each canton. Keep the highest value in each group.',
  ],
  rankSQL: [
    'Rank places',
    'This query orders the selected peer group in the report below the national map. The map has a separate measure.',
  ],
  trendSQL: [
    'Sum by year',
    'This query supplies the annual trend. Select Contern and look for 0302 in WHERE. Clear the selection to sum the group.',
  ],
  'calculate.js': [
    'Build the queries',
    'The filters choose the year, ranking and comparison group. Each query supplies one part of the report.',
  ],
  'query.js': [
    'Connect to DuckDB',
    'On activation, explore.js calls connect(). This starts the worker, reads Parquet and creates 1,600 observations. The returned reportQuery() function executes the SQL in calculate.js.',
  ],
};
let mode,
  selected,
  active = false,
  live = {},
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
    totalsSQL: 'totals.sql',
  })[key] || key;
const editable = (key) =>
  ds
    ? ['score.js', 'alerts.js', 'profiles.js', 'residuals.js'].includes(key)
    : common.includes(key);

// The report transfers its decoded tables once. Its filters travel separately
// so changing the selection never decodes Parquet a second time.
window.addEventListener('message', (e) => {
  if (
    !['compare-js', 'compare-parquet'].includes(mode) ||
    e.source !== $('result').contentWindow ||
    (!offline && e.origin !== location.origin)
  ) return;
  if (e.data?.type === 'editor-data' && mode === 'compare-' + e.data.format)
    state = { ...state, inputs: e.data.inputs };
  else if (!ds && e.data?.type === 'bi-settings')
    state = { ...state, settings: e.data.settings };
  else return;
  if (selected) showCode(selected);
});

// Use the same input, helper files and call for Run, Copy and Save.
// Keep just the columns used by this example so a row is easy to read.
function exampleFor(key, inputs, settings) {
  const { data, places, cases } = inputs;
  const { canton, place, rank, model, period } = settings;
  const year = ds ? (period === 'test' ? 2026 : Number(period)) : settings.year;
  const quote = JSON.stringify;
  const fields = (rows, names) =>
    rows.map(row => Object.fromEntries(names.map(name => [name, row[name]])));
  if (!ds) {
    const pair = ['y' + (year - 1), 'y' + year];
    const records = fields(data, ['code', 'municipality', 'canton', ...pair]);
    if (key === 'measure.js') {
      const selectedRows = records.filter(row =>
        place ? row.code === place : !canton || row.canton === canton);
      return {
        name: 'rows', rows: fields(selectedRows, pair),
        call: 'measure(rows, ' + year + ')',
        scope: (place ? selectedRows[0].municipality : canton || 'Luxembourg') + ' · ' + year,
      };
    }
    const filter = key === 'filter.js';
    return {
      name: 'data', rows: records,
      sample: records.find(row => place ? row.code === place : row.canton === canton),
      helpers: filter ? ['measure.js'] : ['measure.js', 'filter.js'],
      setup: 'const peers = selectPeers(data, ' + quote(canton) + ');\n' +
        'const stats = comparePlaces(peers, ' + year + ');',
      call: filter ? 'selectRows(stats, ' + quote(place) + ')' : 'topTen(stats, ' + quote(rank) + ')',
      scope: (canton || 'Luxembourg') + ' · ' + year,
    };
  }
  if (key === 'profiles.js')
    return {
      name: 'places',
      rows: fields(places, ['cluster', 'mean', 'volatility', 'momentum']),
      call: 'profiles(places)',
      scope: places.length + ' municipalities · mean growth (%) · volatility and momentum (pp)',
    };
  if (key === 'alerts.js') {
    const cutoff = Number(settings.cutoff) / 100;
    return {
      name: 'cases', rows: fields(cases, ['year', 'observed', 'declineProbability']),
      sample: fields(cases.filter(row => row.code === place && row.year === year),
        ['year', 'observed', 'declineProbability'])[0],
      call: 'classify(cases, ' + cutoff + ')',
      scope: '2024–26 · ' + settings.cutoff + '% threshold',
    };
  }
  const rows = fields(cases, ['year', 'code', 'observed', model]);
  const sample = rows.find(row => row.code === place && row.year === year);
  if (key === 'residuals.js') {
    const town = places.find(row => row.code === place);
    return {
      name: 'cases', rows, sample,
      call: 'residuals(cases, ' + quote(model) + ', ' + year + ')\n' +
        '  .filter(row => row.code === ' + quote(place) + ')',
      scope: town.municipality + ' · ' + year + ' · ' + model,
    };
  }
  const forecasts = cases.filter(row =>
    period === 'test' ? row.year >= 2024 && row.year <= 2026 : row.year === year);
  return {
    name: 'cases', rows, sample,
    call: 'score(cases, ' + quote(model) + ', ' + quote(period) + ')',
    scope: (period === 'test' ? '2024–26' : period) + ' · ' + model + ' · ' +
      forecasts.length + ' forecasts',
  };
}

const setupBox = document.createElement('details');
setupBox.id = 'exampleInputs';
$('about').after(setupBox);
const copy = document.createElement('button');
copy.id = 'copyExample';
copy.type = 'button';
copy.textContent = 'Copy';
copy.title = 'Copy the runnable example with its data and helpers';
$('copySlot').replaceWith(copy);
let example, runnable;

function showInputs(key) {
  setupBox.hidden = !example;
  copy.hidden = false;
  $('run').disabled = editable(key) && !example;
  if (!example) return;
  const { name, rows, sample = rows[0], setup, call, helpers = [] } = example;
  const summary = document.createElement('summary');
  const code = document.createElement('code');
  const format = mode === 'compare-js' ? 'JSON' : 'Parquet';
  summary.textContent = call.split('\n')[0] + ' · ' + format + ' inputs';
  const helperText = helpers.length ? ' Includes ' + helpers.join(' and ') + '.' : '';
  const first = rows.length > 1 ? '// One of ' + rows.length + ' rows\n' : '';
  const row = JSON.stringify(sample, null, rows.length > 1 ? 2 : 0);
  code.textContent = first + 'const ' + name + ' = [' + row +
    '];\n' + (setup ? setup + '\n' : '') + call;
  setupBox.replaceChildren(summary, code, document.createElement('br'),
    'Copy or save the complete example with all input rows.' + helperText +
    ' Run previews edits here. The report stays unchanged.');
}

function exampleCode(text) {
  const { name, rows, setup, call, helpers = [] } = example;
  const sources = helpers.map(file => drafts[file] ?? lessons[file]);
  sources.push(text);
  const input = rows.map(row => '  ' + JSON.stringify(row)).join(',\n');
  return sources.join('\n') + '\n\nconst ' + name + ' = [\n' + input + '\n];\n' +
    (setup ? setup + '\n' : '') + 'const result = ' + call + ';\n';
}
function manualCopy(container,text){
  let box=container.querySelector('textarea.manualCopy');
  if(!box){box=document.createElement('textarea');box.className='manualCopy';box.readOnly=true;box.setAttribute('aria-label','Select source to copy manually');container.append(box)}
  box.value=text;box.select();
}
copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(runnable);
    copy.textContent = 'Copied';
    setTimeout(() => { copy.textContent = 'Copy'; }, 1500);
  } catch {
    $('out').hidden = false;
    manualCopy($('out'),runnable);
  }
};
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
  runnable = example ? exampleCode(text) + 'console.log(result);\n' : text;
}
function scrollEditor() {
  $('paint').scrollTop = $('edit').scrollTop;
  $('paint').scrollLeft = $('edit').scrollLeft;
}
$('edit').onscroll = scrollEditor;
$('edit').oninput = () => {
  $('run').disabled = !example;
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
  const label = !sql ? '' : active ? 'Live SQL · ' :
    offline ? 'Saved SQL results · Run requires HTTP. ' :
    'Load DuckDB in Full report to run SQL. ';
  $('about').textContent = label + examples[key][1];
  example = canEdit && state?.settings && state?.inputs
    ? exampleFor(key, state.inputs, state.settings) : null;
  if (change) setupBox.open = false;
  showInputs(key);
  $('edit').hidden = !canEdit;
  $('paint').classList.toggle('mirror', canEdit);
  $('paint').tabIndex = canEdit ? -1 : 0;
  $('paint').setAttribute('aria-hidden', String(canEdit));
  $('out').hidden = true;
  $('run').hidden = !(canEdit || (sql && active));
  updateDraftControls();
  if (canEdit && $('edit').value !== text) $('edit').value = text;
  paint(text);
  if (change) for (const e of [$('paint'), $('edit')]) e.scrollTo(0, 0);
  if (canEdit) scrollEditor();
}
function renderRows(rows, units = {}) {
  if (!rows.length) return 'No matching rows.';
  const columns = [];
  for (const name of Object.keys(rows[0])) {
    if (!/^y\d+$/.test(name)) columns.push(name);
  }
  const lines = [
    rows.length + ' rows · first ' + Math.min(rows.length, 5),
    columns.map(name => name + (units[name] || '')).join('  '),
  ];
  if (rows.length === 1) lines[0] = '1 row';
  for (const row of rows.slice(0, 5)) {
    const values = [];
    for (const name of columns) {
      let value = row[name];
      if (value === null || (typeof value === 'number' && !Number.isFinite(value)))
        value = 'Unavailable';
      else if (typeof value === 'number') {
        value = Number(value.toFixed(name === 'growth' ? 2 : 3));
        if (name === 'residual' && value > 0) value = '+' + value;
      }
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
function formatResult(value) {
  const { scope } = example;
  const unit = { observed: ' (%)', predicted: ' (%)', residual: ' (pp)', growth: ' (%)' };
  if (selected === 'score.js')
    return scope + '\nMean absolute error · ' + value.toFixed(3) + ' percentage points';
  if (selected === 'alerts.js') {
    const { tp, fp, tn, fn } = value;
    return scope + ' · ' + (tp + fp + tn + fn) + ' forecasts\n' +
      tp + ' correct alerts · ' + fp + ' false alarms\n' +
      fn + ' missed declines · ' + tn + ' correct non-alerts';
  }
  if (selected === 'residuals.js' && value.length === 1) {
    const { code, observed, predicted, residual } = value[0];
    const signed = (residual > 0 ? '+' : '') + residual.toFixed(3);
    return scope + '\nObserved ' + observed.toFixed(3) + '% · Predicted ' +
      predicted.toFixed(3) + '%\n' + code + ' · Signed error ' + signed + ' pp';
  }
  if (selected === 'measure.js' && value && Object.hasOwn(value, 'growth')) {
    const { pop, prior, change, growth } = value;
    const rate = Number.isFinite(growth) ? growth.toFixed(2) + '%' : 'Unavailable';
    return scope + '\nResidents · ' + prior + ' → ' + pop +
      '\nChange · ' + (change > 0 ? '+' : '') + change + ' · Growth · ' + rate;
  }
  return scope + '\n' + renderRows(Array.isArray(value) ? value : [value], unit);
}

new ResizeObserver(scrollEditor).observe($('editor'));
$('run').onclick = async () => {
  const ticket = ++serial;
  $('run').disabled = true;
  $('out').hidden = false;
  $('out').textContent = 'Running…';
  try {
    if (isSQL(selected)) {
      const rows = await $('result').contentWindow.runLesson(selected);
      if (ticket === serial) $('out').textContent = renderRows(rows);
    } else {
      const program = `onmessage = function() {
        try {
          ${exampleCode($('edit').value)}
          postMessage({rows: result});
        } catch (error) { postMessage({error: error.message}); }
      }`;
      const result = await runJS(program);
      if (ticket === serial) $('out').textContent = formatResult(result);
    }
  } catch (e) {
    if (ticket === serial) $('out').textContent = e.message;
  } finally {
    if (ticket === serial) $('run').disabled = false;
  }
};

const workPane=$('work'),divider=$('divider');
const dragBar=document.createElement('div');
dragBar.className='sizeHandle';dragBar.tabIndex=0;
dragBar.setAttribute('role','separator');dragBar.setAttribute('aria-label','Resize source and report');
dragBar.setAttribute('aria-valuemin','15');dragBar.setAttribute('aria-valuemax','85');
divider.insertBefore(dragBar,$('rightArrow'));
let position=50;
function setSplit(amount){
 position=Math.max(15,Math.min(85,Math.round(amount)));
 workPane.style.setProperty('--first',position+'fr');
 workPane.style.setProperty('--second',(100-position)+'fr');
 dragBar.setAttribute('aria-valuenow',position);
}
setSplit(50);
dragBar.onpointerdown=e=>{if(e.button===0)dragBar.setPointerCapture(e.pointerId)};
dragBar.onpointermove=e=>{
 if(!dragBar.hasPointerCapture(e.pointerId))return;
 const rect=workPane.getBoundingClientRect();
 setSplit(100*(compact.matches?(e.clientY-rect.top)/rect.height:(e.clientX-rect.left)/rect.width));
};
dragBar.onkeydown=e=>{
 const step={ArrowLeft:-3,ArrowUp:-3,ArrowRight:3,ArrowDown:3}[e.key];
 if(step){e.preventDefault();e.stopPropagation();setSplit(position+step)}
};
dragBar.ondblclick=()=>setSplit(50);
const expand=document.createElement('button');expand.type='button';
expand.textContent='⛶';expand.setAttribute('aria-label','Full screen');expand.title='Full screen';
divider.append(expand);
function restorePane(){workPane.removeAttribute('data-max');expand.title='Full screen';expand.setAttribute('aria-label',expand.title)}
expand.onclick=async()=>{
 if(document.fullscreenElement===workPane){await document.exitFullscreen();return}
 if(workPane.hasAttribute('data-max')){restorePane();return}
 workPane.setAttribute('data-max','');expand.title='Exit full screen';expand.setAttribute('aria-label',expand.title);
 try{
   await workPane.requestFullscreen();
   if(!workPane.hasAttribute('data-max')&&document.fullscreenElement===workPane)await document.exitFullscreen();
 }catch{}
};
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)restorePane()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&workPane.hasAttribute('data-max')){if(document.fullscreenElement===workPane)document.exitFullscreen().catch(restorePane);else restorePane()}});
function startSection(previous) {
  if (mode === 'present' && (initial.has('file') || initial.has('section')))
    preferred = compact.matches && !initial.has('section') ? 'code' : 'both';
  else if (!previous && requested === 'examples') preferred = 'both';
  else if (!preferred && (!initial.size || previous || ![...initial.keys()].some(k=>k!=='mode')))
    preferred = 'both';
}
function displaySection(view) {
  $('views').hidden = mode === 'analyse';
  $('work').hidden = false;
  $('sourceView').textContent = mode === 'present' ? 'Source files' : mode === 'explore' ? 'Report SQL' : 'Code editor';
}
function chooseSection(view) {
  preferred = view;
  layout();
}
$('reportView').onclick = () => chooseSection('result');
$('sourceView').onclick = () => chooseSection('code');

// A share link can choose the initial layout without locking the reader into it.
const compact = matchMedia('(max-width:980px)');
const requested = new URLSearchParams(location.search).get('view');
let preferred = ['code', 'result', 'both'].includes(requested) ? requested : null;
function layout() {
  const notebook = mode === 'analyse';
  const report = mode === 'present';
  const view = notebook
    ? 'notebook'
    : compact.matches && !preferred
      ? 'result'
      : preferred || 'result';
  $('work').dataset.view = view;
  displaySection(view);
  railState(view);
  $('work').className = report ? 'report' : '';
  $('divider').hidden = notebook;dragBar.hidden=view!=='both';dragBar.setAttribute('aria-orientation',compact.matches?'horizontal':'vertical');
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
    view === 'both' ? 'result' : 'both',
    view === 'both' ? 'Hide code' : 'Show result',
  );
  arrow(
    right,
    view === 'both' ? 'code' : 'both',
    view === 'both' ? 'Hide result' : 'Show code',
  );
}
compact.addEventListener('change', layout);
// Switch the source alone. The interactive report stays mounted.
// A Quarto document delegates calculations and layout to separate source files.
const sharedSources = ['quarto_metrics.py', 'density-view.js', 'density-view.html', 'density-view.css'];
const sources = ds ? ['evaluation.py'] : ['indicators.py', 'publish.py', 'panel.html'];
for (const name of [...sources, ...sharedSources].reverse()) {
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
    const folder = ds && sharedSources.includes(file) ? '../source/' : 'source/';
    $('otherSource').src = folder + file + '.html';
  }
}
for (const button of fileButtons) button.onclick = () => {
  delete $('work').dataset.section;
  if($('reportSection'))$('reportSection').selectedIndex=-1;
  showSource(button.dataset.file);
};
function webPreview(bar,target){
  const button=document.createElement('button');
  button.id='webPreview';button.textContent='Edit report layout';
  bar.append(button);
  button.onclick=async()=>{
    button.disabled=true;
    const dialog=document.createElement('dialog');
    dialog.className='webDraft';
    dialog.setAttribute('aria-label','Report layout preview');
    dialog.innerHTML='<div><label>Source <select><option>HTML</option><option>CSS</option><option>JavaScript</option></select></label> <button data-apply>Preview</button> <button data-clear>Reset</button> <button data-close>Close</button></div><p role="status">Reading the saved report…</p><div class="draftPanes"><textarea aria-label="Layout source" spellcheck="false"></textarea><iframe sandbox="allow-scripts" title="Isolated report preview"></iframe></div>';
    document.body.append(dialog);
    dialog.onclose=()=>{dialog.remove();button.disabled=false};
    dialog.querySelector('[data-close]').onclick=()=>dialog.close();
    dialog.showModal();
    const text=dialog.querySelector('textarea'),view=dialog.querySelector('iframe'),select=dialog.querySelector('select'),note=dialog.querySelector('p');
    try{
      const response=await fetch('present.html');
      if(!response.ok)throw Error('Missing published report');
      const saved=await response.text();
      if(!dialog.open)return;
      const style=saved.match(/<style>([\s\S]*?)<\/style>/);
      const start=style.index+style[0].length;
      const end=saved.indexOf('<script',start);
      const code=saved.match(/<script>([\s\S]*?)<\/script>/);
      const token='<!-- embedded report data -->';
      const markup=saved.slice(start,end),data=markup.match(/<div id="snapshot"[^>]*><\/div>/);
      const original={HTML:data?markup.replace(data[0],token):markup,CSS:style[1],JavaScript:code[1]};
      let files={...original};
      const read=()=>{text.value=files[select.value]};
      text.oninput=()=>{files[select.value]=text.value};
      select.onchange=read;
      function preview(){
        const hash=JSON.stringify(target.location.hash).replaceAll('<','\\u003c');
        const js=files.JavaScript.replaceAll('location.hash.slice(1)',hash+'.slice(1)').replace(/history\.replaceState\([^;]+;/g,'');
        const rest=saved.slice(end).replace(code[0],()=>'<script>'+js+'<\/script>').replaceAll('parent.postMessage(', '(() => {})(');
        const body=data?files.HTML.replace(token,()=>data[0]):files.HTML;
        note.textContent='Independent preview using saved data. Keep embedded data markers intact. Close discards your layout edits.';
        view.srcdoc='<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data: blob:; form-action \'none\'; base-uri \'none\'"><style>'+files.CSS+'</style><body>'+body+rest;
      }
      dialog.querySelector('[data-apply]').onclick=preview;
      dialog.querySelector('[data-clear]').onclick=()=>{files={...original};read();preview()};
      read();preview();
    }catch(error){note.textContent=error.message}
  };
}

let endCalculation;
function calculationEditor(bar, target) {
  const name=ds?'evaluation.py':'indicators.py';
  const open=document.createElement('button');
  open.textContent='Edit Python';
  open.id='editPython';
  open.setAttribute('aria-expanded','false');
  const panel=document.createElement('section');
  panel.className='calculationPanel';
  panel.id='calculationPanel';panel.hidden=true;
  open.setAttribute('aria-controls',panel.id);
  panel.innerHTML='<label for="draftPython"></label><p></p><textarea id="draftPython" spellcheck="false" autocapitalize="off"></textarea><button type="button" id="runPython">Run</button> <button type="button" id="resetPython">Reset</button>';
  const status=document.createElement('output');
  status.id='pythonState';status.setAttribute('role','status');
  const draft=panel.querySelector('textarea'),run=panel.querySelector('#runPython'),reset=panel.querySelector('#resetPython');
  panel.querySelector('label').textContent=name+' · Local draft';
  panel.querySelector('p').textContent=(ds?'Try rounding mean(errors) to one decimal in period_results.':'Try changing the four [:10] ranking limits to [:5].')+' Run updates the interactive report only. The first run downloads Python. The published files stay unchanged.';
  bar.append(open,status);bar.after(panel);
  const controller=new AbortController();
  let original=null,worker=null,timer,seq=0,applied=false;
  async function asset(path){
    const r=await fetch(path,{signal:controller.signal});
    if(!r.ok)throw Error(path+' returned '+r.status);
    const text=await r.text();
    if(/^\s*<(?:!doctype|html)/i.test(text))throw Error('Missing input '+path);
    return text;
  }
  open.onclick=async()=>{
    panel.hidden=!panel.hidden;
    open.setAttribute('aria-expanded',String(!panel.hidden));
    open.textContent=panel.hidden?'Edit Python':'Close editor';
    if(panel.hidden)return;
    if(original===null){
      run.disabled=reset.disabled=draft.disabled=true;
      try{original=await asset(name);draft.value=original;status.textContent='Saved report';}
      catch(e){status.textContent=e.message;return}
      run.disabled=reset.disabled=draft.disabled=false;
    }
    draft.focus();
  };
  function stop(){
    ++seq;clearTimeout(timer);worker?.terminate();worker=null;
    run.disabled=draft.disabled=false;
  }
  endCalculation=()=>{stop();controller.abort();panel.remove()};
  reset.onclick=async()=>{
    stop();draft.value=original;
    await target.applyCalculation(null);applied=false;
    status.textContent='Saved report restored';
  };
  draft.oninput=()=>{status.textContent='Draft changed · Run to apply'};
  run.title='Loads Python in your browser on first use';
  run.onclick=async()=>{
    stop();const current=seq;
    run.disabled=draft.disabled=true;
    const fail=msg=>{if(current===seq){stop();status.textContent=msg+' · '+(applied?'Previous result retained':'Saved report retained')}};
    try{
      status.textContent='Loading report inputs…';
      const files=ds?['places.json','backtest.json','summary.json']:['municipalities.json','data/rows.json'];
      const inputs=await Promise.all(files.map(async f=>[f,await asset(f)]));
      if(current!==seq)return;
      worker=new Worker((ds?'../':'')+'calculation-worker.js',{type:'module'});
      status.textContent='Running Python…';
      timer=setTimeout(()=>fail('Calculation timed out'),90000);
      worker.onerror=e=>fail(e.message||'Python could not load');
      worker.onmessage=async({data})=>{
        if(current!==seq)return;
        if(data.error)return fail(data.error);
        try{
          if(typeof data.result!=='string')throw Error('Missing result');
          await target.applyCalculation(JSON.parse(data.result));
          if(current!==seq)return;
          applied=true;stop();run.removeAttribute('title');
          status.textContent='Local Python result · Reset restores saved values';
          if($('work').dataset.view==='code')chooseSection(compact.matches?'result':'both');
        }catch(e){fail(e.message)}
      };
      worker.postMessage({ds,inputs,code:draft.value});
    }catch(e){fail(e.message)}
  };
}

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
  if(notebook)$('railEnd').before(bar);else $('work').before(bar);
  bar.replaceChildren();
  let ready = notebook ? 1 : 0;
  async function loaded() {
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
      // Cell padding changes the position of every later exercise.
      await new Promise((done) => {
        link.onload = link.onerror = done;
        res.head.append(link);
      });
      if (mode !== 'analyse' || right.contentDocument !== res) return;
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
        label.textContent = 'Example ' + (i + 1) + ' of ' + result.length;
        $('work').dataset.exercise = i + 1;
        align(result[i], 14);
      }
      const prev = button('Previous', () => step(current - 1));
      prev.disabled = true;
      const next = button('First example', () => step(current + 1));
      const label = document.createElement('span');
      label.textContent = 'Introduction';
      bar.append(label);
      button('Top', () => {
        current = -1;
        delete $('work').dataset.exercise;
        prev.disabled = true;
        next.disabled = false;
        next.textContent = 'First example';
        label.textContent = 'Introduction';
        res.defaultView.scrollTo(0, 0);
      });
      const n = Number(initial.get('exercise'));
      if (Number.isInteger(n) && n >= 1 && n <= result.length) step(n - 1);
    } else {
      if(!ds){
        const label=document.createElement('label');
        label.textContent='Jump to section ';
        const select=document.createElement('select');select.id='reportSection';
        select.add(new Option('Report introduction',''));
        select.add(new Option('Municipality ranking and filtering','rank'));
        select.add(new Option('Municipality details and trends','place'));
        label.append(select);bar.append(label);
        select.onchange=()=>{
          const id=select.value;
          if(!id){
            showSource('present.qmd');
            delete $('work').dataset.section;
            src.defaultView.scrollTo(0,0);res.defaultView.scrollTo(0,0);
            return;
          }
          chooseSection('both');
          showSource('indicators.py');
          $('otherSource').onload=()=>{
            if(mode!=='present'||select.value!==id)return;
            pair($('otherSource').contentDocument?.getElementById(id),
              res.getElementById(id==='rank'?'interactive-ranking-and-filtering':'municipality-drill-down'));
          };
          $('work').dataset.section=id;
        };
        if(['rank','place'].includes(initial.get('section'))){
          select.value=initial.get('section');select.onchange();
        }
      }
      calculationEditor(bar,right.contentWindow);webPreview(bar,right.contentWindow);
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
    !offline && child &&
    child.location.pathname.endsWith('/' + pages[mode][2])
  ) {
    const current = publicFields(new URLSearchParams(child.location.hash.slice(1)));
    for (const [key, value] of current) state.set(key, value);
  }
  if (offline && mode !== 'analyse') {
    for (const [key, value] of publicFields(new URLSearchParams(offlineFilters))) state.set(key, value);
  }
  const { exercise, section, session } = $('work').dataset;
  if (mode === 'analyse' && session === 'live') state.set('session', 'live');
  else if (mode === 'analyse' && exercise) state.set('exercise', exercise);
  if (mode === 'present' && view !== 'result' && $('work').dataset.file !== 'present.qmd')
    state.set('file', $('work').dataset.file);
  if (mode === 'present' && section) state.set('section', section);
  if (mode === 'explore' && !active) {
    for (const key of publicComparison) {
      if (initial.has(key)) state.set(key, initial.get(key));
    }
  }
  carryComparison(state);
  return { mode, params: state.toString() };
};
function display() {
  endCalculation?.();endCalculation=null;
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

  $('match').hidden = true;
  $('documentPanel').hidden = true;
  $('renderPanel').hidden = false;
  $('renderLabel').hidden = !!files.length;
  $('documentSource').onload = null;
  $('documentSource').removeAttribute('src');
  $('result').onload = null;
  startSection(previous);
  updateReader();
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
  for (const sql of [true, false]) {
    const keys = files.filter((key) => isSQL(key) === sql);
    if (!keys.length) continue;
    const setup = mode === 'explore' && !sql;
    const row = document.createElement(setup ? 'details' : 'div');
    const label = document.createElement(setup ? 'summary' : 'small');
    label.textContent = setup ? 'Setup and query construction' : sql ? 'DuckDB' : 'JS';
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
              'calculate.js': 'Build queries',
              'query.js': 'Read Parquet',
              totalsSQL: 'Annual counts',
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
  if (files.length) showCode(lastFile.get(mode) || (mode.startsWith('compare-') ? (ds ? 'score.js' : 'measure.js') : files[0]));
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
  // Local files cannot inspect the frame. Use its numbered heading as the anchor.
  // Comparison filters still arrive separately via comparison-init.
  const lastStep = ds ? 21 : 27;
  const frame=$('result'),panel=$('renderPanel');
  const url=offline&&mode==='analyse'&&Number.isInteger(step)&&step>0&&step<=lastStep
    ?route+'#step-'+String(step).padStart(2,'0'):route+(filters.size?'#'+filters:'');
  if(url.includes('#step-'))$('work').dataset.exercise=step;
  // The selected publication is already rendered. Live engines have separate controls.
  frame.hidden=false;
  frame.src=url;
  railState(workPane.dataset.view);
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
  const { rankSQL, trendSQL, leadersSQL, totalsSQL } = state;
  if (
    typeof rankSQL !== 'string' ||
    typeof trendSQL !== 'string' ||
    typeof totalsSQL !== 'string' ||
    typeof leadersSQL !== 'string'
  )
    return;
  live = { rankSQL: rankSQL + ';', trendSQL: trendSQL + ';', leadersSQL: leadersSQL + ';', totalsSQL: totalsSQL + ';' };
  const changed = active !== e.data.active;
  active = e.data.active;
  describeCalculation();
  if (changed)
    showCode(isSQL(selected) ? selected : 'rankSQL');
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
    state = { ...state, settings: e.data.settings };
    if (editable(selected)) showCode(selected);
    if (offline)
      offlineFilters = publicFields(new URLSearchParams(e.data.settings)).toString();
  });
const phone = compact;
const guide = document.querySelector('.workflow');
const quickLinks = document.querySelector('header .cross');

const methodLesson = quickLinks.querySelector('[data-lesson]');
methodLesson.id = 'atlasMethod';


// One set of native controls for both population demos. Keep the report frame mounted.
const rail=document.createElement('aside');
rail.id='demoRail';
rail.setAttribute('aria-label','Demo controls');
rail.innerHTML=`
 <button id="railToggle" type="button" aria-controls="demoRail" aria-label="Toggle sidebar" title="Toggle sidebar"><svg width="22" height="20" viewBox="0 0 22 20" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="1" y="2" width="20" height="16" rx="3"/><path d="M8 3V17"/></svg><b>Data-Science.lu</b></button>
 <h1>${ds?'ML Forecasting &amp; Validation':'BI Dashboard Publishing'}</h1>
 <small>Luxembourg Population</small>
 <h2>Publishing method</h2><div id="methodSlot"></div>
 <div id="viewSlot"><h2>Workspace</h2></div>
 <div id="railEnd"></div>`;
document.body.prepend(rail);
document.body.classList.add('demoShell');
const drawer=document.createElement('dialog');
drawer.id='demoInfo';
drawer.innerHTML='<button id="infoClose" type="button">Close ×</button><h2 id="infoName">How it works</h2>';
drawer.setAttribute('aria-labelledby','infoName');
document.body.append(drawer);
$('infoClose').onclick=()=>drawer.close();
const nav=document.querySelector('nav');
$('methodSlot').append(nav);
for(const a of nav.querySelectorAll('a')){
 const name=a.textContent.trim().replace(/^\d+\s*/,'').trim();
 a.title=name;a.setAttribute('aria-label',name);
 const label=document.createElement('strong');
 label.textContent=name.replace(' (DuckDB-Wasm)','');
 a.replaceChildren(a.querySelector('span'),label);
}
const group=$('views').querySelector('[role=group]');
const liveButton=document.createElement('button');
liveButton.id='liveView';liveButton.textContent='Code and results';liveButton.onclick=()=>chooseSection('both');
group.prepend(liveButton);
$('viewSlot').append($('views'));
const exitNotebook=document.createElement('button');
exitNotebook.type='button';
exitNotebook.id='exitNotebook';
exitNotebook.textContent='Exit full screen';
exitNotebook.onclick=()=>expand.click();
workPane.append(exitNotebook);
const guideParts=[$('heading'),document.querySelector('.dataset-context'),$('tip'),guide,quickLinks,$('learn'),$('scale')].filter(Boolean);
drawer.append(...guideParts);
guide.open=true;
$('railEnd').before($('match'));
function railAction(id,label,action){
 const button=document.createElement('button');button.type='button';button.id=id;button.textContent=label;button.onclick=action;
 $('railEnd').append(button);return button;
}
railAction('guideOpen','How it works',()=>{drawer.showModal();drawer.scrollTop=0});
function updateReader(){
 const input=$('demoSources').content.querySelector('[data-method="'+mode+'"] .reader');
 const box=$('inputSlot');box.replaceChildren();
 if(input)box.append(input.cloneNode(true));
 $('inputOpen').hidden=!input;
 if(input)box.firstChild.open=true;
}
const sourceBox=document.createElement('dialog');
sourceBox.id='demoInputs';sourceBox.setAttribute('aria-label','Source data');
sourceBox.innerHTML='<form method="dialog"><button>Close ×</button></form><div id="inputSlot"></div>';
document.body.append(sourceBox);
railAction('inputOpen','Source data',()=>sourceBox.showModal());
$('railEnd').append($('shareDemo'));
railAction('railFull','Full screen',()=>{
 expand.click();
});
function labelControl(button,icon){
 button.dataset.glyph=icon;button.title=button.textContent.trim();button.setAttribute('aria-label',button.title);
}
function railState(view){
 $('viewSlot').hidden=mode==='analyse';
 for(const id of ['liveView','reportView','sourceView']){
  const b=$(id);
  if(id==='sourceView'&&mode==='present')b.textContent='Source files';
  labelControl(b,({liveView:'◫',reportView:'▤',sourceView:'‹›'})[id]);
  b.setAttribute('aria-pressed',String(id===(view==='result'?'reportView':view==='both'?'liveView':'sourceView')));
 }
 $('railFull').disabled=false;
}
['guideOpen','inputOpen','shareDemo','railFull'].forEach((id,i)=>labelControl($(id),['?','{}','↗','⛶'][i]));
function foldRail(fold){
 document.body.classList.toggle('folded',fold);
 $('railToggle').setAttribute('aria-expanded',String(!fold));
}
$('railToggle').onclick=()=>foldRail(!document.body.classList.contains('folded'));
rail.addEventListener('click',e=>{if(phone.matches&&e.target.closest('button,a')&&!e.target.closest('#railToggle'))foldRail(true)});
document.querySelector('main').addEventListener('pointerdown',()=>{if(phone.matches)foldRail(true)});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&phone.matches)foldRail(true)});
phone.addEventListener('change',()=>foldRail(phone.matches));
foldRail(phone.matches);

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
