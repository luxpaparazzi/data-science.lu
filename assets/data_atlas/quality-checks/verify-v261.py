"""Exercise the outer population pages, including fixed examples, state and source files."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import re
import os
from pathlib import Path
import subprocess
from threading import Thread

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
demo = root / 'Demo-Luxembourg-Population'
methods = ('analyse', 'present', 'compare-js', 'compare-parquet', 'explore')


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_copy(page, ds):
    controls = page.locator('#pairs [data-copy]:visible')
    assert controls.count() == (2 if ds else 1)
    for button in controls.all():
        button.click()
        expect(button).to_have_text('Copied')
        code = page.evaluate('window.savedExample')
        result = subprocess.run(['node'], input=code, text=True, capture_output=True, check=True)
        if not ds:
            assert 'change: 353' in result.stdout and 'growth: 0.930' in result.stdout
        elif button.get_attribute('data-copy') == 'score.js':
            assert result.stdout.strip() == '1.228'
        else:
            assert all(x in result.stdout for x in ('tp: 6', 'fp: 16', 'tn: 239', 'fn: 39'))


def check_pairs(page, ds, offline):
    pairs = page.locator('#pairs .pair:visible')
    assert pairs.count() == 2
    body = pairs.locator('tbody td')
    frozen = body.all_text_contents()
    if ds:
        assert frozen == ['100', '1.228 pp', 'Correct alerts', '6', 'False alarms', '16',
                          'Missed declines', '39', 'Correct non-alerts', '239', 'All forecasts', '300']
    else:
        assert frozen == ['2024', '37,455', '2025', '37,922', '2026', '38,275',
                          'Differdange', '+632', 'Sanem', '+526', 'Esch-sur-Alzette', '+353']
    for block in pairs.all():
        name = block.get_attribute('data-query')
        path = demo / ('ds' if ds else '') / 'source' / (name + '.sql')
        assert block.locator('pre').first.text_content().strip() == path.read_text().strip()
    if offline:
        expect(page.locator('#pairButton')).to_be_hidden()
        return
    page.locator('#pairButton').press('Enter')
    expect(page.locator('#pairStatus')).to_have_text('Both queries ran in DuckDB.', timeout=25000)
    assert body.all_text_contents() == frozen
    assert pairs.locator('strong').all_text_contents() == ['DuckDB result'] * 2
    page.locator('#sourceView').click()
    expect(page.locator('#filename')).to_have_text('scores.sql' if ds else 'rank.sql')
    for tab in page.locator('#steps button[value$=SQL]').all():
        tab.click()
        page.locator('#run').click()
        expect(page.locator('#out')).to_contain_text('row')
    page.locator('#reportView').click()
    expect(page.frame_locator('#result').locator('#engineNote')).to_contain_text('DuckDB')
    page.locator('#examplesView').click()
    assert body.all_text_contents() == frozen


def check_page(browser, base, width, ds):
    phone = width < 600
    offline = base.startswith('file:')
    page = browser.new_page(viewport={'width': width, 'height': 850}, has_touch=phone)
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(str(r.status) + ' ' + r.url) if r.status >= 400 else None)
    page.add_init_script("""Object.defineProperty(navigator,'clipboard',{value:{
        writeText: async text => {window.savedExample=text;}
    }});""")
    route = base + '/demos/luxembourg-population' + ('-ds-ml' if ds else '') + '/index.html'
    for mode in methods:
        page.goto('about:blank')  # Test the initial view independently of hash navigation.
        page.goto(route + '#' + mode)
        frame = page.frame_locator('#result')
        assert page.evaluate('document.body.scrollWidth <= innerWidth+1'), (mode, width)
        if mode == 'analyse':
            expect(page.locator('#pairs')).to_be_hidden()
            expect(frame.locator('section.input')).to_have_count(35 if ds else 28)
            continue
        expect(page.locator('#pairs')).to_be_visible()
        expect(page.locator('#work')).to_be_hidden()
        assert not frame.locator('#pairs, #views, .matchResult').count()
        if mode == 'explore':
            check_pairs(page, ds, offline)
        elif mode == 'present':
            page.locator('#sourceView').click()
            for name in ['density-view.js', 'density-view.html', 'density-view.css', 'quarto_metrics.py']:
                page.locator(f'#sourceFiles [data-file="{name}"]').click()
                expect(page.frame_locator('#otherSource').locator('pre')).to_have_text(
                    (demo / name).read_text(encoding='utf-8'), timeout=6000)
        else:
            check_copy(page, ds)
            page.locator('#sourceView').click()
            expect(page.locator('#steps')).to_be_visible()
            assert page.evaluate('document.body.scrollWidth <= innerWidth+1')
    page.goto(route + '?focusPlace=0204&focusYear=2026&lens=density#compare-js')
    expect(frame.locator('#focusName')).to_contain_text('Esch-sur-Alzette')
    expect(frame.locator('#mapNote')).to_contain_text('2,667.25')
    page.locator('#examplesView').press('Enter')
    page.locator('#reportView').press('Enter')
    expect(frame.locator('#city')).to_have_value('0204')
    if not offline:
        state = page.evaluate('demoShareState()')
        assert 'focusPlace=0204' in state['params'] and 'lens=density' in state['params']
        page.goto(route + '?' + state['params'] + '#' + state['mode'])
        expect(frame.locator('#city')).to_have_value('0204')
    for mode in ('compare-parquet', 'present'):
        if width <= 980:
            page.locator('#methodPicker').select_option(mode)
        else:
            page.locator('nav a[href$="#' + mode + '"]').click()
        expect(page.locator('#result')).to_have_attribute('src', re.compile(mode + r'\.html'))
        expect(frame.locator('#city')).to_have_value('0204')
        expect(frame.locator('#measure')).to_have_value('density')
    assert not errors, errors
    print(base.split(':')[0], 'DS/ML' if ds else 'BI', width, 'passed', flush=True)
    page.close()


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=root)) as srv, sync_playwright() as pw:
        Thread(target=srv.serve_forever, daemon=True).start()
        b = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
        for width in (1380, 390, 820):
            for ds in (False, True):
                check_page(b, 'http://127.0.0.1:' + str(srv.server_port), width, ds)
        for ds in (False, True):
            check_page(b, root.as_uri(), 412, ds)
        b.close()
        srv.shutdown()
