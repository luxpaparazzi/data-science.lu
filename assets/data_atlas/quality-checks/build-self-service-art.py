"""Render the approved Tools SVG sources and sharing cards."""
from pathlib import Path
import os,subprocess,sys
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
topics=['self_service_bi','javascript_chart_libraries']
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    page=browser.new_page(viewport=dict(width=1500,height=620))
    for topic in topics:
        svg=Path('sharable-infographs/tools-graphs',topic+'.svg').read_text(encoding='utf-8')
        page.set_content('<style>body{margin:0}</style>'+svg)
        page.evaluate('document.fonts.ready')
        page.screenshot(path=Path('png',topic+'.png'))
    browser.close()
subprocess.run([sys.executable,'-B','render_share.py',*topics],check=True)
