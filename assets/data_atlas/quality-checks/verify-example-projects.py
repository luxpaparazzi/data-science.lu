"""Check project ownership, sample references, downloads and image discovery."""
from pathlib import Path
from temporary_metadata import metadata
import json
from xml.etree import ElementTree
root = Path(__file__).resolve().parents[1]
catalogue = json.loads((root / 'atlas-content.json').read_text(encoding='utf-8'))
def records(tree):
    if isinstance(tree, list):
        for item in tree:
            yield from records(item)
    elif isinstance(tree, dict):
        yield tree
        for item in tree.values():
            yield from records(item)
pages = {p['id']: p for p in records(catalogue) if 'seo' in p and 'editorial' in p}
assert set(pages) == set(catalogue['reading_order'])
images = ElementTree.parse(metadata() / 'sitemap-atlas.xml').getroot()
lookup = {e.findtext('{*}loc'): e.findtext('{*}image/{*}loc') for e in images}
assert len(images) == len(lookup) == len(pages)
project_ids = catalogue['project_order']
assert project_ids == catalogue['reading_order'][2:2+len(project_ids)]
owners = {}
indexed = []
for k, page in pages.items():
    seo = page['seo']
    pin = page['pinterest']['image_url']
    assert lookup[seo['canonical_url']] == pin == seo['json_ld']['@graph'][0]['primaryImageOfPage']['url'], k
    for path in page.get('downloads', []):
        assert (root / path).is_file(), path
    rendered = []
    for box in page.get('example_boxes', []):
        ids = [sample for group in box['groups'] for sample in group.get('example_ids',[])]
        assert box['groups'] and box['introduction'] and all(s.strip() for s in box['introduction'])
        for identity in ids:
            assert identity not in owners, identity
            owners[identity] = (k, box['project_id'])
        rendered.extend(ids)
    assert sorted(rendered) == sorted(e['id'] for e in page.get('examples', [])), k
    for e in page.get('examples', []):
        assert owners[e['id']] == (k, e['project_id'])
        assert e['example_anchor']
    for chapter in page.get('chapter_examples', []):
        assert k in project_ids
        indexed.extend((i, chapter['chapter_id'], k) for i in chapter['example_ids'])
assert sorted(indexed) == sorted((i, k, p) for i, (k, p) in owners.items() if p)
print(len(pages), 'canonical images,',len(owners),'examples,',len(indexed),'project links verified')
