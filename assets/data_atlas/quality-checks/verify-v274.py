"""Wearables regression checks for the original v274 reader and cloud API revision.

Run python -B quality-checks/verify-v274.py [--browser] from the extracted root.
Set CHROMIUM to override Playwright's browser. No real API requests are made.
"""
import contextlib
import csv
import html
import io
import json
import os
import re
import statistics
import subprocess
import sys
import tempfile
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from unittest.mock import MagicMock, patch

base = Path(__file__).resolve().parents[1]
os.chdir(base)
os.environ['MPLBACKEND'] = 'Agg'


def walk(obj):
    if isinstance(obj, dict):
        if 'id' in obj and 'editorial' in obj:
            yield obj
        for value in obj.values():
            yield from walk(value)
    if isinstance(obj, list):
        for value in obj:
            yield from walk(value)


pages = {v['id']: v for v in walk(json.loads(Path('infographics.json').read_text()))}
w = pages['wearables_fitness_data']
sections = w['implementation_sections']
widgets = {s['explorer']['kind']: s['explorer'] for s in sections if 'explorer' in s}
providers = widgets['wearable_sources']['providers']
legacy = len(providers) == 10 and 'wearable_storage' not in widgets
bench = widgets['wearable_benchmarks']
histories = ['1', '30', '365', '1095']


def check_catalogue():
    assert providers[0]['name'] == 'Garmin Connect'
    placed = [key for section in sections for key in section.get('example_ids', [])]
    assert sorted(placed) == sorted(e['id'] for e in w['examples'])
    assert len(set(placed)) == len(placed)
    for k in ['browser_analytics', 'multiple_linear_regression', 'matplotlib_seaborn']:
        assert k in w['related'] and w['id'] in pages[k]['related'], k
    trials = json.loads(Path(bench['resultsFile']).read_text())
    assert set(trials) == set(bench['results']) == set(histories)
    for days, rows in trials.items():
        assert len(rows) == len(bench['results'][days]) == 6
        for i, row in enumerate(rows):
            runs = row['trials']
            assert len(runs) == 3 and all(len(t['ms']) == 8 for t in runs)
            assert statistics.median(statistics.median(t['ms'][1:]) for t in runs) == row['rep']
            assert statistics.median(t['parse'] for t in runs) == row['parse']
            assert statistics.median(t['ms'][0] for t in runs) == row['first']
            assert all(row[k] == v for k, v in bench['results'][days][i].items())
    sizes = json.loads(Path(bench['storageFile']).read_text())['sizes_bytes']
    assert {k: round(v * 1e6) for k, v in bench['sizes']} == sizes
    if legacy:
        check_original_templates()
    else:
        assert {'wearable_storage', 'wearable_threshold'} <= widgets.keys()
        assert [s['explorer']['kind'] for s in sections if 'explorer' in s][-1] == 'wearable_sources'
        storage = widgets['wearable_storage']
        with Path(storage['resultsFile']).open(newline='') as source:
            saved = [{k: v if k == 'mode' else float(v) for k, v in row.items()}
                     for row in csv.DictReader(source)]
        stored = storage['rows']
        assert len(stored) == len(saved) == 7
        assert sorted(stored, key=lambda row: row['mode']) == sorted(saved, key=lambda row: row['mode'])
        assert len({row['seconds'] for row in stored}) == 1
        subprocess.run([sys.executable, '-B', 'quality-checks/test-cloud-templates.py'], check=True)
    print(f"Verified timing medians, file sizes and placement of {len(placed)} examples.")


def check_original_templates():
    # Keep the original mocks available when this check runs in a v274 extraction.
    count = 0
    with tempfile.TemporaryDirectory() as tmp:
        try:
            os.chdir(tmp)
            for provider in providers:
                for sample in provider['samples']:
                    code = (base / sample['path']).read_text()
                    plain = html.unescape(re.sub('<[^>]*>', '', sample['highlighted']))
                    assert plain.strip() == code.strip() and not sample['browser_runnable']
                    if provider['lang'] != 'Python':
                        continue
                    compile(code, sample['path'], 'exec')
                    if 'requests.' not in code:
                        continue
                    resp = MagicMock(content=b'{}', text='test')
                    resp.json.return_value = {'status': 0}
                    env = {k: 'test' for k in re.findall(r'environ\["(.*?)"\]', code)}
                    with patch.dict(os.environ, env), patch(
                        'requests.sessions.Session.request', return_value=resp
                    ) as request, contextlib.redirect_stdout(io.StringIO()):
                        exec(code, {})
                        assert request.called and resp.raise_for_status.called
                        for call in request.call_args_list:
                            assert call.kwargs['url'].startswith('https://')
                            assert call.kwargs['timeout'] == 30
                        count += 1
        finally:
            os.chdir(base)
    assert sum(len(p['samples']) for p in providers) == 54
    print(f'Verified {count} original mock HTTP templates.')


def check_width(widget):
    assert widget.locator('article').evaluate(
        'el => el.clientWidth > 0 && el.scrollWidth <= el.clientWidth + 2'
    ), (widget.get_attribute('data-kind'), widget.page.viewport_size)


def check_sources(api):
    if not legacy:
        details = api.locator('details')
        assert details.count() == 1 and not details.evaluate('el => el.open')
        details.locator('summary').click()
        assert details.evaluate('el => el.open')
    controls = api.locator('select')
    assert controls.count() == 2
    assert controls.first.input_value() == 'Garmin Connect'
    assert controls.last.input_value() == 'Runs'
    # Batch changes within each shadow root. Reading layout after every change
    # catches long snippets and links that overflow only on specific selections.
    selections = api.evaluate("""(el, original) => {
        const r = el.shadowRoot, [platform, types] = r.querySelectorAll('select');
        const box = r.querySelector('article'), seen = [];
        function change(select, option) {
            select.value = option.value;
            select.dispatchEvent(new Event('change', {bubbles:true}));
        }
        for (const opt of platform.options) {
            change(platform, opt);
            for (const type of types.options) {
                change(types, type);
                const pre = r.querySelector('pre');
                const refs = [...r.querySelectorAll('a')].filter(a =>
                    a.textContent.trim() === 'Operation reference');
                const downloads = r.querySelectorAll('a[download]');
                const key = [opt.text, type.text];
                if (!original && (downloads.length || refs.length !== 1 ||
                                   !pre.querySelector('span[class]'))) {
                    throw Error('Missing reference or highlighting, or unexpected download: ' + key);
                }
                if (!box.clientWidth || box.scrollWidth > box.clientWidth + 2)
                    throw Error('Source overflows reader: ' + key);
                seen.push([...key, pre.textContent.trim(), (original ? downloads[0] : refs[0]).href]);
            }
        }
        return seen;
    }""", legacy)
    expected = [(p['name'], s) for p in providers for s in p['samples']]
    assert len(selections) == len(expected)
    for (name, sample), (actual, label, rendered, href) in zip(expected, selections):
        assert (name, sample['label']) == (actual, label), (actual, label)
        assert rendered == Path(sample['path']).read_text().strip(), sample['path']
        if legacy:
            assert href.endswith(sample['path'])
        else:
            assert href == sample['docs'], (name, label, href)
    if not legacy:
        # Exercise both copy paths without touching the system clipboard.
        api.page.evaluate("""() => Object.defineProperty(navigator, 'clipboard', {
            configurable:true, value:{writeText: async text => {window.copiedCode = text;}}
        })""")
        copy = api.get_by_role('button', name='Copy code')
        copy.click()
        assert api.page.evaluate('window.copiedCode') == api.locator('pre').text_content()
        api.page.evaluate("""() => {navigator.clipboard.writeText = async () => {
            throw new Error('Permission denied');
        }}""")
        copy.click()
        assert 'selection' in api.locator('[role=status]').inner_text()
    api.get_by_role('button', name='Reset').click()
    assert controls.first.input_value() == 'Garmin Connect'
    assert controls.last.input_value() == 'Runs'
    check_width(api)


def check_benchmarks(charts):
    metric = charts.locator('select').first
    history = charts.locator('select').last
    bars = charts.locator('.wearBar')
    assert metric.locator('option').count() == 5
    assert history.locator('option').count() == len(histories)
    if legacy:
        assert bars.count() == 5
    else:
        assert metric.evaluate('e => e.selectedIndex') == 1
        assert 'CSV (ms)' in metric.input_value()
        assert history.input_value() == 'Three years'
        assert bars.count() == 6
    metric.select_option(index=0)
    assert bars.count() == len(bench['sizes']) == 5
    assert history.is_disabled()
    assert history.input_value() == 'One year'
    for line, (label, mb) in zip(bars.all_text_contents(), bench['sizes']):
        assert label in line and f'{mb:.2f} MB' in line, line
    check_width(charts)
    for i, key in enumerate(['parse', 'init', 'first', 'rep'], 1):
        metric.select_option(index=i)
        assert history.is_enabled()
        for j, days in enumerate(histories):
            history.select_option(index=j)
            assert bars.count() == 6
            if not legacy:
                assert metric.input_value().endswith('(ms)')
                assert f'{int(days)*3600:,} samples' in charts.locator('[role=status]').inner_text()
                for line, row in zip(bars.all_text_contents(), bench['results'][days]):
                    assert row['name'] in line, (key, days, line)
                    value = row[key]
                    if value is None:
                        assert ' ms' not in line, line
                    else:
                        text = line.replace(',', '').replace('\u00a0', ' ')
                        assert f'{value:.1f} ms' in text or (
                            value < 0.1 and '<0.1 ms' in text
                        ), (key, days, value, line)
            check_width(charts)
    assert '43.4 ms' in charts.locator('article').inner_text()
    if not legacy:
        charts.locator('button').click()
        assert metric.evaluate('e => e.selectedIndex') == 1
        assert history.input_value() == 'Three years'


def check_storage(storage):
    control = storage.locator('select')
    bars = storage.locator('.wearBar')
    assert control.locator('option').count() == 8
    assert control.evaluate('e => e.selectedIndex') == 0
    for index, key in enumerate(['fetch', 'scan', 'detect', 'add', 'edit', 'delete', 'load', 'MB']):
        control.select_option(index=index)
        assert bars.count() == 7, index
        unit = 'MB' if key == 'MB' else 'ms'
        assert control.input_value().endswith(f'({unit})')
        # Sorting by performance is allowed to change the display order.
        lines = [text.replace(',', '').replace('\u00a0', ' ') for text in bars.all_text_contents()]
        for row in widgets['wearable_storage']['rows']:
            expected = f'{row[key]:.2f} {unit}'
            assert any(row['mode'] in line and expected in line for line in lines), (key, row, lines)
        check_width(storage)
    storage.get_by_role('button', name='Reset').click()
    assert control.evaluate('e => e.selectedIndex') == 0


def check_threshold(widget):
    threshold = widget.locator('input[type=range]')
    status = widget.locator('[role=status]')
    assert threshold.input_value() == '145'
    assert '16 min 53 s' in status.inner_text()
    check_width(widget)
    threshold.fill('150')
    assert '6 min 25 s' in status.inner_text()
    check_width(widget)
    widget.get_by_role('button', name='Reset').click()
    assert threshold.input_value() == '145' and '16 min 53 s' in status.inner_text()


def check_volume(volume):
    volume.locator('select').nth(3).select_option('100')
    assert '5256.00' in volume.locator('[role=status]').inner_text()
    assert volume.locator('button').last.is_disabled()
    volume.locator('button').first.click()
    volume.locator('button').last.click()
    assert 'median for 1,314,000' in volume.locator('.display').inner_text()
    assert '52.56' in volume.locator('[role=status]').inner_text()
    check_width(volume)


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_page(browser, port, size):
    page = browser.new_page(viewport=dict(width=size, height=900), has_touch=size < 1000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('https://**', lambda route: route.abort())
    page.set_default_timeout(16000)
    url = f'http://127.0.0.1:{port}/index.html' if size == 780 else (base / 'index.html').as_uri()
    page.goto(url + '#wearables_fitness_data', wait_until='domcontentloaded')
    article = page.locator('section[data-subject="wearables_fitness_data"]')

    def explorer(kind):
        return article.locator(f'atlas-explorer[data-kind="wearable_{kind}"]')

    explorer('sources').locator('article').wait_for(state='attached')
    assert article.locator('.snippet').count() == len(w['examples'])
    check_sources(explorer('sources'))
    check_benchmarks(explorer('benchmarks'))
    check_volume(explorer('volume'))
    if not legacy:
        check_storage(explorer('storage'))
        check_threshold(explorer('threshold'))
    assert not errors, errors
    print(f'Checked all selections and layouts at {size}px.', flush=True)
    page.close()


def check_browser():
    from playwright.sync_api import sync_playwright
    with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
                for size in (1390, 780, 390):
                    check_page(browser, server.server_port, size)
                browser.close()
        finally:
            server.shutdown()


if __name__ == '__main__':
    check_catalogue()
    if '--browser' in sys.argv:
        check_browser()
