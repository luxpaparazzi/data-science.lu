"""Run local controller checks. Requires Playwright and Chromium. No remote inference."""
import os, functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT))) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base='http://127.0.0.1:%s/'%server.server_port
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    page=browser.new_page()
    page.goto(base+'version.txt')
    for mode in ['', 'ds/']:
        page.goto(base+'Demo-Luxembourg-Population/'+mode+'index.html?view=both#present',wait_until='domcontentloaded')
        page.wait_for_selector('#webPreview',state='attached',timeout=6500)
        page.locator('#webPreview').evaluate('e=>e.click()')
        draft=page.frame_locator('.webDraft iframe')
        draft.locator('html[data-ready=true]').wait_for(state='attached',timeout=7000)
        print(mode,'editor ready',draft.locator('#density-comparison #focusName').text_content())
        page.locator('.webDraft textarea').fill('<p id="custom">Changed</p>'+page.locator('.webDraft textarea').input_value())
        page.locator('.webDraft [data-apply]').click()
        draft.locator('#custom').wait_for(timeout=4000)
        page.locator('.webDraft [data-clear]').click()
        draft.locator('#custom').wait_for(state='detached',timeout=4000)
        draft.locator('html[data-ready=true]').wait_for(state='attached',timeout=4000)
        print('draft and reset passed')
    browser.close()
    server.shutdown()
