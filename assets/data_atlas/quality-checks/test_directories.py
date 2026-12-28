"""Mutation checks for both directories. Never write fixtures to the catalogue."""
from copy import deepcopy
import json,unittest
from directories import ROOT,render,validate
class Directories(unittest.TestCase):
    def setUp(self):
        self.c=json.loads((ROOT/'infographics.json').read_text())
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
