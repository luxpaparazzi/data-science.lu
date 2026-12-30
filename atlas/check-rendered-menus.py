"""Check rendered English Quarto navigation after rendering, from the website root."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
import json
import sys

# Mirrors CATALOGUE_PATH in atlas/catalogue.js (checked by atlas/catalogue_test.js).
CATALOGUE_PATH = 'assets/data_atlas/atlas-content.json'

class Navigation(HTMLParser):
    def __init__(self):
        super().__init__()
        self.nav = self.depth = 0
        self.links = []
        self.anchor = None

    def handle_starttag(self, tag, attrs):
        if tag == 'nav':
            self.nav += 1
        if not self.nav:
            return
        if tag == 'ul':
            self.depth += 1
        if tag == 'a':
            self.anchor = [self.depth, dict(attrs).get('href', ''), '']

    def handle_data(self, text):
        if self.anchor is not None:
            self.anchor[2] += text

    def handle_endtag(self, tag):
        if tag == 'a' and self.anchor is not None:
            depth, href, text = self.anchor
            self.links.append((depth, href, ' '.join(text.split())))
            self.anchor = None
        if tag == 'ul' and self.nav:
            self.depth -= 1
        if tag == 'nav':
            self.nav -= 1
            if not self.nav:
                self.links.append((-1, '', ''))

def norm(url):
    path = urlsplit(url).path.removesuffix('index.html').rstrip('/')
    return path.removesuffix('.html')

def check(file, base, expected):
    parser = Navigation()
    parser.feed(file.read_text(encoding='utf-8'))
    for name, entries in expected.items():
        matches = []
        for i, (depth, _, label) in enumerate(parser.links):
            if name != label:
                continue
            group = []
            for level, href, title in parser.links[i+1:]:
                if level <= depth:
                    break
                group.append((title, norm(urljoin(base, href))))
            if group:
                matches.append(group)
        wanted = [(text, norm(url)) for text, url in entries]
        if matches != [wanted]:
            raise SystemExit(f'{file}: {name} expected once {wanted}, got {matches}')
    print(f'{file} · Data Atlas, Tools, Demos and Studies OK')

if __name__ == '__main__':
    root = Path(sys.argv[1] if len(sys.argv)>1 else '_site')
    data = json.loads(Path(CATALOGUE_PATH).read_text(encoding='utf-8'))
    demos_overview = data['directory_pages']['demos']
    studies_overview = data['directory_pages']['studies']
    tools_chapter = next(chapter for chapter in data['chapters'] if chapter['id'] == 'tools')
    expected = {
        'The data atlas': [(item['label'], '/data-atlas/'+item['targets'][0]) for item in data['site_atlas_menu']],
        'Tools': [(tools_chapter['name'], '/data-atlas/'+tools_chapter['landing'])] +
                 [(item['label'], '/data-atlas/'+item['target']) for item in data['site_tools_menu']],
        'Demos': [(demos_overview['overview_label'], demos_overview['public_path'])] +
                 [(item.get('menu_title') or item['name'], item['public_path']) for item in data['demo_pages']
                  if item.get('publication_status') != 'private_evaluation'],
        'Studies': [(studies_overview['overview_label'], studies_overview['public_path'])] +
                   [(item.get('menu_title') or item['name'], item['public_path']) for item in data['study_pages']
                    if item.get('publication_status') != 'private_evaluation']
    }
    for path in ('index.html','demos/index.html','studies/index.html'):
        check(root/path, '/'+path, expected)
