"""Publish saved results and a separate, readable walkthrough of the Python cells."""
import nbformat,os
from pathlib import Path
from nbconvert import HTMLExporter
from bs4 import BeautifulSoup
os.chdir(Path(__file__).parent)
n=nbformat.read('analyse.ipynb',as_version=4)
out=[]
for cell in n.cells:
 if cell.cell_type=='markdown' and cell.source.startswith('#'):
  out.append('# '+cell.source.splitlines()[0].lstrip('# '))
 if cell.cell_type=='code':
  out.append(cell.source+'\n')
  cell.metadata.pop('jupyter',None)
Path('source/analysis-cells.py').write_text('\n'.join(out))
for plain in [True,False]:
 html,_=HTMLExporter(exclude_input=plain,exclude_input_prompt=True,exclude_output_prompt=True).from_notebook_node(n)
 doc=BeautifulSoup(html,'html.parser')
 for tag in doc.select('script,link[rel="stylesheet"]'):tag.decompose()
 for a in doc.select('a[href^="http"]'):a['target']='_blank';a['rel']='noopener'
 doc.title.string='Open Data to Decision Making'
 heading=doc.new_tag('p');heading.string='Saved notebook output · Download the notebook to run Python and use the area selector in JupyterLab.'
 doc.body.insert(0,heading)
 doc.body.insert(0,BeautifulSoup('<div class="atlasNav" style="display:flex;flex-wrap:wrap;gap:6px 20px;align-items:center;font:600 14px/1.5 system-ui,sans-serif;padding:9px 16px;background:#e6f4f2"><a style="color:#075b58;text-decoration:underline;text-underline-offset:3px" href="https://www.data-science.lu/data-atlas/data_analytics_lifecycle/" target="_blank" rel="noopener">Open Data Atlas workflow</a> <a style="color:#075b58;text-decoration:underline;text-underline-offset:3px" href="https://www.data-science.lu/data-atlas/notebook_publication/" target="_blank" rel="noopener">From Notebook to Web Publication</a></div>','html.parser').div)
 Path('results.html' if plain else 'analyse.html').write_text(str(doc))
