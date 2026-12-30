"""Export the approved artwork using Playwright and Chromium.
Run python render_share.py [topic_id ...]. Set CHROMIUM to override the browser.
Use --check to compare pixels without updating any files (also requires Pillow).
"""
import argparse
import io
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent

def topics(node):
    if isinstance(node, list):
        for item in node:
            yield from topics(item)
    elif isinstance(node, dict):
        if 'share_lesson' in node:
            yield node
        else:
            for value in node.values():
                yield from topics(value)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('ids', nargs='*')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    catalogue = json.loads((root / 'atlas-content.json').read_text(encoding='utf-8'))
    pages = {topic['id']: topic for topic in topics(catalogue)}
    pages.update({p['id']:p for p in catalogue.get('study_pages',[]) if p.get('artwork')})
    unknown = set(args.ids).difference(pages)
    if unknown:
        parser.error('Unknown topics ' + ', '.join(sorted(unknown)))
    mismatches = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        page = browser.new_page()
        for key in args.ids or pages:
            topic = pages[key]
            for channel, width, height in [('open_graph',1200,630), ('pinterest',1000,1500)]:
                source = root / (topic.get('artwork') or topic['share_lesson']['artwork'])[channel]
                destination = root / topic[channel]['image_path']
                page.set_viewport_size(dict(width=width,height=height))
                svg = source.read_text(encoding='utf-8')
                page.set_content('<style>body{margin:0}body>svg{display:block}</style>' + svg)
                page.evaluate('document.fonts.ready')
                pixels = page.screenshot()
                if args.check:
                    from PIL import Image, ImageChops
                    actual = Image.open(io.BytesIO(pixels)).convert('RGB')
                    saved = Image.open(destination).convert('RGB')
                    if ImageChops.difference(actual,saved).getbbox():
                        mismatches.append(destination.name)
                else:
                    destination.write_bytes(pixels)
        browser.close()
    if mismatches:
        raise SystemExit('Check rendering and installed fonts for ' + ', '.join(mismatches))
    print('Verified' if args.check else 'Rendered',len(args.ids or pages),'image pairs')

if __name__ == '__main__':
    main()
