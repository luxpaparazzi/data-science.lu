"""Check dates before generating any publication files. Standard library only."""
import argparse
import csv
import json
import zipfile
from datetime import date, datetime
from pathlib import Path
from zoneinfo import ZoneInfo
from xml.etree import ElementTree

FIELDS = ('created_on', 'first_seen_release', 'creation_basis', 'last_major_update_on',
          'published_on', 'blog_status', 'split_from', 'sitemap_lastmod_on', 'change_summary')


def review_key(page):
    if page is None:
        return 'absent'
    fields = dict(page['editorial'])
    fields.setdefault('published_on', page['open_graph'].get('published_time'))
    fields['change_summary'] = json.dumps(fields.get('change_summary'), ensure_ascii=False)
    return '|'.join(fields.get(field) or '-' for field in FIELDS)


def read_previous(path):
    if zipfile.is_zipfile(path):
        with zipfile.ZipFile(path) as archive:
            return json.loads(archive.read('infographics.json'))
    return json.loads(path.read_text(encoding='utf-8'))


def changes(previous, current):
    for key in sorted(previous.keys() | current.keys()):
        before = review_key(previous.get(key))
        after = review_key(current.get(key))
        if before != after:
            yield key, before, after


def verify_review(expected, review):
    approved = set()
    if review:
        with review.open(encoding='utf-8-sig', newline='') as source:
            for row in csv.DictReader(source):
                key = (row['id'], row['before'], row['after'])
                if key in approved or not (row['reason'] or '').strip():
                    raise ValueError(f'Duplicate or unexplained decision for {key[0]}')
                approved.add(key)
    if expected != approved:
        keys = sorted(k[0] for k in expected ^ approved)
        raise ValueError(f'{len(keys)} unreviewed or stale decisions. Check {keys[:10]}')


def validate_record(page, current, today):
    key = page['id']
    e = page['editorial']
    created = e['created_on']
    updated = e['last_major_update_on']
    published = e.get('published_on')
    lastmod = e.get('sitemap_lastmod_on', updated)
    for value in (created, updated, published, lastmod):
        if value is not None:
            parsed = date.fromisoformat(value)
            if parsed.isoformat() != value or parsed > today:
                raise ValueError(f'{key} has an invalid or future date {value}')
    if updated is not None and updated <= created:
        raise ValueError(f'{key} must keep its creation date on same-day edits')
    if published and (published < created or (updated and published > updated)):
        raise ValueError(f'{key} has inconsistent publication chronology')
    if lastmod and lastmod != (updated or published or created):
        raise ValueError(f'{key} sitemap date differs from editorial history')
    split = e.get('split_from')
    if split and (split == key or split not in current):
        raise ValueError(f'{key} has an invalid split source')
    label = 'Updated' if updated else 'Split' if split else 'New'
    if e['date_label'] != label or e['change_type'] != ('updated' if updated else 'new'):
        raise ValueError(f'{key} has a misleading date label')
    if e['blog_status'] not in ('excluded', 'updated' if updated or split else 'new'):
        raise ValueError(f'{key} has inconsistent blog history')
    graph = page['seo']['json_ld']['@graph']
    article, = [node for node in graph if 'Article' in node['@type']]
    for value, ld, og in ((updated, 'dateModified', 'modified_time'),
                          (published, 'datePublished', 'published_time')):
        for obj, field in ((article, ld), (page['open_graph'], og)):
            if obj.get(field) != value or (value is None and field in obj):
                raise ValueError(f'{key} has inconsistent {field}')


def check_outputs(root, current):
    """Check packaged outputs independently of the HTML generator."""
    folder = root / 'metadata'
    tree = ElementTree.parse(folder / 'sitemap-atlas.xml').getroot()
    urls = {node.findtext('{*}loc'): node.findtext('{*}lastmod') for node in tree}
    if len(tree) != len(current) or len(urls) != len(current):
        raise ValueError('Sitemap count or uniqueness mismatch')
    for section in ('heads', 'introductions'):
        if {p.stem for p in (folder / section).glob('*.html')} != set(current):
            raise ValueError(f'Unexpected file set in {section}')
    for key, page in current.items():
        e = page['editorial']
        m = e['last_major_update_on']
        if urls[page['seo']['canonical_url']] != e.get('sitemap_lastmod_on', m):
            raise ValueError(f'{key} sitemap change requires review')
        head = (folder / 'heads' / (key + '.html')).read_text(encoding='utf-8')
        intro = (folder / 'introductions' / (key + '.html')).read_text(encoding='utf-8')
        if date_line(e) not in intro or intro.count('class="atlas-date"') != int(bool(urls[page['seo']['canonical_url']])):
            raise ValueError(f'{key} visible date change requires review')
        for field, stamp in [('modified', m), ('published', e.get('published_on'))]:
            prefix = f'property="article:{field}_time"'
            if head.count(prefix) != int(bool(stamp)) or (stamp and f'{prefix} content="{stamp}"' not in head):
                raise ValueError(f'{key} {field} date mismatch')
        script = head.split('<script type="application/ld+json">')[1].split('</script>')[0]
        if json.loads(script) != page['seo']['json_ld']:
            raise ValueError(f'{key} JSON-LD differs from the catalogue')


def date_line(e):
    day = e.get('sitemap_lastmod_on', e['last_major_update_on'])
    if not day:
        return ''
    shown = date.fromisoformat(day).strftime('%d.%m.%Y')
    return f'<small class="atlas-date">Last updated: <time datetime="{day}">{shown}</time></small>'


def preflight(root, current, walk):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--previous', type=Path)
    parser.add_argument('--review', type=Path)
    parser.add_argument('--preview', action='store_true')
    parser.add_argument('--sync-svg-styles', action='store_true')
    args = parser.parse_args()
    today = datetime.now(ZoneInfo('Europe/Luxembourg')).date()
    for page in current.values():
        validate_record(page, current, today)
    if not args.previous:
        if args.review or args.preview:
            parser.error('Supply --previous with --review or --preview')
        check_outputs(root, current)
        print('Rebuild of packaged files only. Release comparison requires --previous.')
        return
    if args.previous.resolve() == (root / 'infographics.json').resolve():
        parser.error('Use the preceding release as baseline')
    data = read_previous(args.previous)
    previous = {t['id']: t for t, _ in walk([data['root_pages'], data['chapters']])}
    delta = list(changes(previous, current))
    if args.preview:
        import sys
        writer = csv.writer(sys.stdout)
        writer.writerow(['id', 'before', 'after', 'reason'])
        writer.writerows((*row, '') for row in delta)
        raise SystemExit(0)
    verify_review(set(delta), args.review)
    print(f'Compared {len(previous)} previous pages. Reviewed {len(delta)} decisions.')
