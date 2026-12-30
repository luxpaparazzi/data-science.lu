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
            return json.loads(archive.read('atlas-content.json' if 'atlas-content.json' in archive.namelist() else 'infographics.json'))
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
        print('Temporary metadata check. Release comparison requires --previous.')
        return
    if args.previous.resolve() == (root / 'atlas-content.json').resolve():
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


def verify_image_metadata(root, catalogue):
    """Check declared JSON-LD images against local artwork, including nested hasPart."""
    import re
    import struct
    from collections import Counter
    from urllib.parse import urljoin

    def records(value):
        if isinstance(value, dict):
            yield value
            for child in value.values():
                yield from records(child)
        elif isinstance(value, list):
            for child in value:
                yield from records(child)

    def dimensions(file):
        if file.suffix == '.png':
            with file.open('rb') as stream:
                header = stream.read(24)
            if header[:16] != b'\x89PNG\r\n\x1a\n\0\0\0\rIHDR':
                raise ValueError(f'Invalid PNG header in {file}')
            return struct.unpack('>II', header[16:24])
        if file.suffix != '.svg':
            raise ValueError(f'Unsupported image {file}')
        svg = ElementTree.parse(file).getroot()
        box = svg.get('viewBox')
        if box:
            x, y, w, h = map(float, re.split(r'[,\s]+', box.strip()))
        result = []
        for field in ('width', 'height'):
            value = svg.get(field, '').strip()
            if re.fullmatch(r'(?:\d+(?:\.\d*)?|\.\d+)(?:px)?', value):
                result.append(float(value.removesuffix('px')))
            elif box and value in ('', '100%'):
                result.append(w if field == 'width' else h)
            else:
                raise ValueError(f'Unresolved {field} in {file}')
        return tuple(result)

    counts = Counter()
    failures = []
    for topic in records(catalogue):
        graph = topic.get('seo', {}).get('json_ld')
        if not graph:
            continue
        key = topic['id']
        pin = topic.get('pinterest', {})
        base = 'https://www.data-science.lu/data-atlas/'
        sources = {}
        for role, entry, path_key, mime in [
            ('landscape', topic, 'path', 'image/svg+xml'),
            ('portrait', topic.get('portrait') or {}, 'path', 'image/svg+xml'),
            ('primary', pin, 'image_path', 'image/png')
        ]:
            if entry.get(path_key):
                name = entry[path_key]
                sources[urljoin(base, name)] = (role, entry, name, mime)
        for obj in records(graph):
            if obj.get('@type') != 'ImageObject':
                continue
            url = obj.get('contentUrl')
            if url not in sources:
                failures.append(f'{key}: unknown image URL {url}')
                continue
            role, entry, name, mime = sources[url]
            counts[role] += 1
            file = (root / name).resolve()
            if not file.is_relative_to(root.resolve()) or not file.is_file():
                failures.append(f'{key}: missing image {name}')
                continue
            size = dimensions(file)
            prefix = 'image_' if role == 'primary' else ''
            declared = (obj.get('width'), obj.get('height'))
            source = (entry.get(prefix+'width'), entry.get(prefix+'height'))
            if declared != size or source != size or min(size) <= 0:
                failures.append(f'{key} {name}: JSON-LD {declared}, catalogue {source}, artwork {size}')
            if (obj.get('url', url) != url or obj.get('encodingFormat') != mime
                    or not str(obj.get('name') or '').strip()):
                failures.append(f'{key}: inconsistent image identity for {name}')
        for node in graph.get('@graph', []):
            if node.get('@type') != 'WebPage':
                continue
            primary = node.get('primaryImageOfPage') or {}
            if primary.get('@type') != 'ImageObject' or primary.get('contentUrl') != pin.get('image_url'):
                failures.append(f'{key}: invalid primaryImageOfPage')
            if 'hasPart' in node:
                parts = node['hasPart']
                urls = [part.get('contentUrl') for part in parts if part.get('@type') == 'ImageObject']
                expected = [u for u, item in sources.items() if item[0] != 'primary']
                if len(urls) != 2 or set(urls) != set(expected):
                    failures.append(f'{key}: incomplete or duplicate hasPart image pair')
    if failures:
        raise ValueError(f'{len(failures)} image metadata errors\n'+'\n'.join(failures[:10]))
    return dict(counts)
