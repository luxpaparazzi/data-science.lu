"""Mutation checks for both directories. Never write fixtures to the catalogue."""
from copy import deepcopy
import json,unittest
from directories import ROOT,render,validate
class Directories(unittest.TestCase):
    def setUp(self):
        self.c=json.loads((ROOT/'atlas-content.json').read_text())
    def test_errors(self):
        for key in ['demo_pages','study_pages']:
            for field in ['menu_title','source_path','directory_description','name','seo','public_path','dataset_note','open_graph']:
                d=deepcopy(self.c[key][0])
                d[field]=''
                data={**self.c,key:[d]+self.c[key][1:]}
                with self.assertRaises((ValueError,TypeError,KeyError)):validate(data)
            with self.assertRaises(ValueError):validate({**self.c,key:self.c[key]*2})
        self.c['applied_project']['related_demos'].append('missing')
        with self.assertRaises(ValueError):validate(self.c)
    def test_public_gate(self):
        before = deepcopy(self.c)
        private = [x for x in self.c['demo_pages'] if x.get('publication_status') == 'private_evaluation']
        self.assertTrue(private)
        for public in (False, True):
            html = next(s for p,s in render(self.c,public=public) if p.stem=='Demos')
            rows = [x for x in self.c['demo_pages'] if not public or x not in private]
            from html import escape
            import re
            self.assertEqual(re.findall(r'data-id="([^"]+)"',html),[x['id'] for x in rows])
            for row in rows:
                self.assertIn('alt="' + escape(row['open_graph']['image_alt']) + '"',html)
            if public:
                for page,body in render(self.c,public=True):
                    for row in private:
                        for value in (row['public_path'],row['source_path'],row['menu_title']):
                            self.assertNotIn(value,body,page)
        self.assertEqual(before,self.c)

    def test_dynamic(self):
        for group,meta in self.c['directory_pages'].items():
            rows=self.c[meta['collection']]
            extra=deepcopy(rows[0])
            extra.update(id='fixture',name='Sample',menu_title='A & B <test>',public_path='/'+group+'/fixture/',source_path='index.html')
            extra['seo']['canonical_url']='https://www.data-science.lu'+extra['public_path']
            extra.pop('dataset_note',None)
            rows.insert(0,extra)
            def page():
                return next(s for p,s in render(self.c) if p.stem==group.title())
            html=page()
            self.assertEqual(html.count('A &amp; B &lt;test&gt;'),2)
            self.assertLess(html.index('data-id="fixture"'),html.index('data-id="'+rows[1]['id']+'"'))
            rows.append(rows.pop(0))
            extra['menu_title']='Changed label'
            html=page()
            self.assertEqual(html.count('Changed label'),2)
            self.assertGreater(html.index('data-id="fixture"'),html.index('data-id="'+rows[0]['id']+'"'))
            rows.pop()
            self.assertNotIn('Changed label',page())
if __name__=='__main__':unittest.main()
