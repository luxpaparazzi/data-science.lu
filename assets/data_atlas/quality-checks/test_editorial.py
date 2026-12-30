"""Regression tests for the publication gate. No edits to packaged content."""
import copy
import csv
import json
import sys
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from temporary_metadata import metadata
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from editorial_checks import changes, validate_record, verify_review, verify_image_metadata


class EditorialTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        data = json.loads((ROOT / 'atlas-content.json').read_text(encoding='utf-8'))
        cls.data = data
        cls.page = data['root_pages'][0]
        cls.today = datetime.now(ZoneInfo('Europe/Luxembourg')).date()

    def setUp(self):
        self.before = {self.page['id']: self.page}
        self.after = copy.deepcopy(self.before)
        self.candidate = self.after[self.page['id']]
        self.e = self.candidate['editorial']

    def test_merged_publications(self):
        def pages(node):
            if isinstance(node, list):
                for child in node:
                    yield from pages(child)
            elif isinstance(node, dict):
                if 'editorial' in node:
                    yield node
                else:
                    for child in node.values():
                        yield from pages(child)

        active = {p['id']: p for p in pages([self.data['chapters'], self.data['root_pages']])}
        archived = self.data['retired_publications']
        for old, entry in archived.items():
            dest = entry['merged_into']
            self.assertNotIn(old, active)
            self.assertIn(dest, active)
            self.assertEqual(self.data['page_aliases'][old], dest)
            self.assertTrue(entry['history']['created_on'])
            self.assertTrue(entry['history']['change_summary'])
            file = metadata() / 'aliases' / (old + '.html')
            text = file.read_text(encoding='utf-8')
            self.assertIn(active[dest]['seo']['canonical_url'], text)
            self.assertIn('location.search+location.hash', text)
            for section in ['heads', 'introductions']:
                self.assertFalse((metadata() / section / (old + '.html')).exists())

    def test_workflow_accessible_links(self):
        target = self.data['page_aliases']['analytical_disciplines_together']
        page, = [p for c in self.data['chapters'] for p in c.get('infographics', []) if p['id'] == target]
        rows = page['workflow_rows']
        self.assertEqual(len(rows), len(self.data['workflow_map']['stage_definitions']))
        self.assertEqual([r['target'] for r in rows], page['map_links'])
        self.assertEqual(len(page['workflow_example']), len(rows))
        self.assertTrue(page['supporting_case']['path'])
        self.assertTrue(page['worked_example']['path'])
        for layout, image in zip((page, page['portrait']), page['seo']['json_ld']['@graph'][0]['hasPart']):
            self.assertEqual([a['target'] for a in layout['hotspots']], page['map_links'])
            self.assertEqual((layout['width'], layout['height']), (image['width'], image['height']))

    def test_all_structured_images(self):
        counts = verify_image_metadata(ROOT, self.data)
        self.assertEqual(counts['primary'], len(self.data['reading_order']))
        self.assertGreater(counts['landscape'], 0)
        self.assertEqual(counts['landscape'], counts['portrait'])

    def test_reject_bad_structured_images(self):
        def find(node, key):
            if isinstance(node, dict):
                if node.get('id') == key and 'seo' in node:
                    yield node
                for child in node.values():
                    yield from find(child, key)
            elif isinstance(node, list):
                for child in node:
                    yield from find(child, key)
        for key in ('project_luxembourg_population', 'home_assistant'):
            topic, = find(self.data, key)
            for field in ('landscape', 'portrait', 'primary', 'duplicate', 'missing', 'mime', 'wrong_source'):
                with self.subTest(topic=key, field=field):
                    t = copy.deepcopy(topic)
                    page = t['seo']['json_ld']['@graph'][0]
                    parts = page['hasPart']
                    if field == 'landscape':
                        parts[0].update(width=1600, height=280)
                    elif field == 'portrait':
                        parts[1]['height'] += 1
                    elif field == 'primary':
                        page['primaryImageOfPage']['width'] -= 1
                    elif field == 'duplicate':
                        parts[1] = parts[0]
                    elif field == 'missing':
                        parts.pop()
                    elif field == 'mime':
                        parts[0]['encodingFormat'] = 'image/png'
                    else:
                        # Both metadata copies agree, but the file is different.
                        t['width'] += 1
                        parts[0]['width'] = t['width']
                    with self.assertRaisesRegex(ValueError, key):
                        verify_image_metadata(ROOT, t)

    def test_equivalent_edit(self):
        self.candidate['name'] += ' '
        verify_review(set(changes(self.before, self.after)), None)

    def test_summary_requires_review(self):
        self.e['change_summary'][0] += ' extra'
        with self.assertRaises(ValueError):
            verify_review(set(changes(self.before, self.after)), None)

    def test_unrelated_metadata_keeps_history(self):
        self.candidate['seo']['description'] += ' revised'
        self.candidate['related'] = []
        self.assertEqual(list(changes(self.before, self.after)), [])

    def test_unsubstantiated_sitemap_date(self):
        self.e['sitemap_lastmod_on'] = '2026-12-25'
        self.e['last_major_update_on'] = '2026-12-24'
        with self.assertRaisesRegex(ValueError, 'sitemap date'):
            validate_record(self.candidate, self.after, self.today)

    def test_future_date(self):
        self.e['last_major_update_on'] = '9999-12-31'
        with self.assertRaises(ValueError):
            validate_record(self.candidate, self.after, self.today)

    def test_mismatched_metadata(self):
        self.candidate['open_graph']['modified_time'] = '1900-01-01'
        with self.assertRaises(ValueError):
            validate_record(self.candidate, self.after, self.today)

    def test_all_dates_agree_but_no_approval(self):
        stamp = '2026-12-23' if self.e['last_major_update_on'] != '2026-12-23' else '2026-12-22'
        self.e.update(sitemap_lastmod_on=stamp, last_major_update_on=stamp, date_label='Updated', change_type='updated')
        self.candidate['open_graph']['modified_time'] = stamp
        self.candidate['seo']['json_ld']['@graph'][-1]['dateModified'] = stamp
        validate_record(self.candidate, self.after, self.today)
        with self.assertRaises(ValueError):
            verify_review(set(changes(self.before, self.after)), None)

    def test_missing_and_new_pages(self):
        for left, right in (({}, self.after), (self.before, {})):
            with self.assertRaises(ValueError):
                verify_review(set(changes(left, right)), None)

    def test_decisions_match_exactly(self):
        self.e['blog_status'] = 'excluded'
        expected = set(changes(self.before, self.after))
        row, = expected
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / 'review.csv'
            def write(*notes):
                with path.open('w', newline='', encoding='utf-8') as stream:
                    writer = csv.writer(stream)
                    writer.writerow(['id', 'before', 'after', 'reason'])
                    for note in notes:
                        writer.writerow((*row, note))
            for notes in [(' ',), ('Repeated', 'Repeated')]:
                write(*notes)
                with self.assertRaises(ValueError):
                    verify_review(expected, path)
            write('Now a navigation directory without an independent lesson.')
            verify_review(expected, path)
            with self.assertRaises(ValueError):
                verify_review(set(), path)


if __name__ == '__main__':
    unittest.main()
