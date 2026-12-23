"""Assemble the four reports from the same saved notebook outputs."""
from pathlib import Path
import base64, json
root = Path(__file__).resolve().parent

def text(name):
    return (root/name).read_text(encoding='utf-8')

def panel(mode, inputs, summary):
    parts = ['<style>'+text('present.css')+'</style>',
             text('panel.html').replace('id="lab"', 'id="lab" data-mode="'+mode+'"')]
    data = [('summary',summary), ('geometry',json.loads(text('../data/map.json')))]
    data.extend(zip(['places','backtest'], inputs))
    for key, value in data:
        if mode=='parquet' and key in ('places','backtest'):
            payload=base64.b64encode((root/(key+'.parquet')).read_bytes()).decode()
            mime='application/octet-stream'
        else:
            payload=json.dumps(value,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
            mime='application/json'
        parts.append(f'<script type="{mime}" id="{key}">{payload}</script>')
    if mode=='parquet':
        parts.append('<script>/*'+text('../vendor/hyparquet-LICENSE.txt')+'*/\n'+text('../vendor/reader.js')+';</script>')
    reader = 'read-parquet.js' if mode=='parquet' else 'read-json.js'
    scripts = [reader, 'score.js','profiles.js'] + (['queries.js'] if mode=='sql' else []) + ['present.js']
    parts.append('<script>'+'\n'.join(text(name) for name in scripts)+'</script>')
    return '\n'.join(parts)

def page(content):
    return ('<!doctype html>\n<html lang="en-GB"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            '<title>Luxembourg Population (DS/ML)</title></head><body>\n'+content+'</body></html>')

if __name__ == '__main__':
    import os, re, io, contextlib, html
    from pygments import highlight
    from pygments.formatters import HtmlFormatter
    from pygments.lexers import PythonLexer, CssLexer, JavascriptLexer, JsonLexer, HtmlLexer
    os.chdir(root)
    inputs=[json.loads(text(name+'.json')) for name in ['places','backtest']]
    summary=json.loads(text('summary.json'))
    for mode, name in [('js','compare-js'),('parquet','compare-parquet'),('sql','explore')]:
        (root/(name+'.html')).write_text(page(panel(mode,inputs,summary)),encoding='utf-8')
    # Portable publisher for environments without a Quarto CLI. The exact
    # output: asis cell emits the entire report, including charts and style.
    cell=re.search(r'```\{python\}\n(.*?)```',text('present.qmd'),re.S)[1]
    result=io.StringIO()
    with contextlib.redirect_stdout(result):
        exec(compile(cell,'present.qmd','exec'),{})
    (root/'present.html').write_text(page(result.getvalue()),encoding='utf-8')
    src=root/'source'
    src.mkdir(exist_ok=True)
    (src/'inputs.js').write_text('window.dsInputs = '+json.dumps(dict(places=inputs[0],cases=inputs[1]),ensure_ascii=False)+';',encoding='utf-8')
    lessons={n:text(n) for n in ('read-json.js','read-parquet.js','score.js','profiles.js','queries.js')}

    lessons['query.js']=text('../query.js')
    (src/'lessons.js').write_text('const lessons = '+json.dumps(lessons,ensure_ascii=False,indent=2)+';\n',encoding='utf-8')
    for filename, lexer in [('present.qmd', PythonLexer), ('present.js', JavascriptLexer),
                          ('present.css',CssLexer), ('summary.json',JsonLexer),
                          ('publish.py',PythonLexer), ('panel.html',HtmlLexer)]:
        code=text(filename)
        if filename=='present.qmd':
            code=html.escape(code.split(cell)[0])+highlight(cell,lexer(),HtmlFormatter(nowrap=True,style='friendly'))+'```'
        else:
            code=highlight(code,lexer(),HtmlFormatter(nowrap=True,style='friendly'))
        preview='<link rel="stylesheet" href="../../source/source.css"><main class="src"><article><label>'+filename+'</label><pre>'+code+'</pre></article></main>'
        (src/(filename+'.html')).write_text(page(preview),encoding='utf-8')
