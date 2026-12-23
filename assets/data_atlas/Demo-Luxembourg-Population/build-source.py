"""Generate offline lesson text from the same functions and SQL used by the reports."""
import json,re
from pathlib import Path
root=Path(__file__).parent
src=root/'source'
lessons={name:(src/name).read_text() for name in ['load-js.js','load-parquet.js','filter.js','measure.js','rank.js']}
for name in ['local.js','calculate.js','query.js']:
    lessons[name]=(root/name).read_text()
controller=lessons['calculate.js']
for name in ['rankSQL','trendSQL','leadersSQL']:
    sql=re.search(r'const\s+'+name+r'\s*=\s*`([^`]+)`',controller)[1]
    for key,value in [('group',''),('filter',''),('year','2026'),('k','gain'),("direction",'DESC')]:
        sql=sql.replace('${'+key+'}',value)
    assert '${' not in sql
    lessons[name]=sql+';'

(src/'lessons.js').write_text('const lessons = '+json.dumps(lessons,ensure_ascii=False,indent=2)+';\n')

# These self-contained views are loaded only when Source is selected.
from html import escape
from pygments import highlight
from pygments.lexers import PythonLexer, MarkdownLexer, HtmlLexer, YamlLexer
from pygments.formatters import HtmlFormatter
fmt=HtmlFormatter(nowrap=True,style='friendly')
def colour(text,lexer):
    return highlight(text,lexer(stripnl=False,ensurenl=False),fmt)
def save(name,description,body):
    (src/'source.css').write_text(fmt.get_style_defs('.src')+'\n'+'* {\n  box-sizing: border-box;\n}\nbody {\n  margin: 0;\n  color: #16384d;\n  font: 15px/1.5 system-ui;\n  background: #f4f8fa;\n}\nheader {\n  background: white;\n  border-bottom: 1px solid #cddbe2;\n  padding: 12px 4%;\n  font-size: 14px;\n}\nstrong {\n  color: #006763;\n}\nmain {\n  max-width: 1180px;\n  margin: auto;\n  padding: 16px 3%;\n}\narticle {\n  border: 1px solid #ccdbe2;\n  background: white;\n  border-radius: 6px;\n  margin: 0 0 15px;\n  overflow: hidden;\n}\nlabel,\nsummary {\n  display: block;\n  color: #126761;\n  background: #e6f4f2;\n  padding: 6px 14px;\n  font-weight: 600;\n}\nsummary {\n  cursor: pointer;\n  display: list-item;\n}\npre {\n  margin: 0;\n  padding: 12px 14px;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n  tab-size: 4;\n  font:\n    14px/1.55 ui-monospace,\n    monospace;\n}\n.md label {\n  background: #edf1f8;\n  color: #435d7e;\n}\n.md pre {\n  color: #344964;\n}\ndetails {\n  border-bottom: 1px solid #dae6ee;\n}\n')
    (src/(name+'.html')).write_text('<!doctype html>\n<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+name+'</title><link rel="stylesheet" href="source.css">\n<main class="src">'+body+'</main></html>')
qmd=(root/'present.qmd').read_text()
from pygments.lexers import JavascriptLexer
parts=[]
for i,part in enumerate(re.split(r"(```\{python\}.*?```)",qmd,flags=re.S)):
    anchor = ' id="rank"' if 'rankings =' in part else ' id="place"' if 'difference =' in part else ''
    title,lexer=('Python',PythonLexer) if i%2 else ('Quarto',MarkdownLexer)
    text = (escape(part[:part.index(chr(10))+1]) + colour(part.split(chr(10),1)[1][:-3],lexer) + chr(96)*3) if i%2 else colour(part,lexer)
    parts.append(f'<article{anchor}><label>{title}</label><pre>{text}</pre></article>')
save('present.qmd','', ''.join(parts))
(src/'map.js').write_text('window.lessonMap='+ (root/'data/map.json').read_text()+';')
(src/'rows.js').write_text('window.lessonRows='+ (root/'data/rows.json').read_text()+';')

# Pre-render the actual files for instant, read-only viewing, even offline.
from pygments.lexers import CssLexer, JsonLexer
for filename, lexer in [('present.css', CssLexer), ('present.js', JavascriptLexer),
                        ('municipalities.json', JsonLexer)]:
    content = (root / filename).read_text(encoding='utf-8')
    save(filename, '', '<article><label>' + filename + '</label><pre>'
         + colour(content, lexer) + '</pre></article>')
save('rows.json', '', '<article><label>data/rows.json</label><pre>'
     + colour(json.dumps(json.loads((root/'data/rows.json').read_text()), ensure_ascii=False, indent=2), JsonLexer)
     + '</pre></article>')
