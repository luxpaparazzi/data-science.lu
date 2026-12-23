"""Measure the clinic benchmark in one local browser tab.

Run python sample_data/clinic_benchmark_web.py from the Atlas root after
installing duckdb. Allow 2 GB of temporary space. Visit the displayed URL,
press Run and keep the tab visible until all five rounds are complete.
Download clinic_browser_results.csv. Stop with Ctrl+C to clean up.
"""

from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
import json
import random
import tempfile
from clinic_benchmark import SOURCES, QUERIES, connect, prepare, response

PAGE = """<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Clinic benchmark · Browser timings</title>
<style>
*{box-sizing:border-box}body{max-width:880px;margin:auto;padding:20px;
color:#143550;font:16px/1.5 system-ui,sans-serif}
h1{font-size:clamp(24px,4vw,36px);line-height:1.15}h2{font-size:20px}
a,button{padding:.75em 1em;color:white;background:#06716c;border:0;
border-radius:8px;font:inherit;font-weight:650}button:disabled{background:#687b86}
th,td{text-align:left;padding:.35em;border-bottom:1px solid #d5e5e9}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
td:last-child{width:40%}i{display:block;height:.5em;background:#10847e}
small{font-size:14px;color:#425969}b{color:#05756f}progress{width:100%;accent-color:#077972}
</style><main><b>DATA-SCIENCE.LU &nbsp; / &nbsp; 3 MILLION VISITS</b>
<h1>How long does each interaction take?</h1>
<p>Keep this tab visible. The test compares six sources for five rounds.
Each request updates a table and bars, then waits for two animation frames.
The first view starts after this page loads. Only synthetic visits are used.</p>
<button id="run">Run the benchmark</button> <a hidden id="save">Download CSV</a>
<p id="status" role="status">Ready. Run in one tab only.</p>
<progress id="progress" max="180" value="0"></progress>
<h2 id="heading">Clinic waits</h2><table id="chart"></table>
<p><small>The server reuses the result on a cache hit. The browser always sends a request.
This measures local delivery and a rendering proxy, excluding sign-in, wide-area latency
and download of the page shell.</small></p></main>
<script>
const $ = id => document.getElementById(id);
const order = ORDER_PLACEHOLDER;
function plot(action, rows) {
  const title = action === 'Drill' ? ['Visit ID','Minutes'] :
    [action === 'Open' ? 'Clinic' : 'Month','Visits','Mean (min)'];
  let html = '<thead><tr>';
  for (const label of title) html += '<th>' + label + '</th>';
  html += '<th>Wait</th></tr></thead><tbody>';
  for (const row of rows) {
    html += '<tr>';
    for (const value of row) html += '<td>' + value + '</td>';
    const minutes = row[row.length - 1];
    const width = Math.min(100, minutes * 2);
    html += '<td><i style="width:' + width + '%"></i></td></tr>';
  }
  $('chart').innerHTML = html + '</tbody>';
}
const frame = () => new Promise(resolve=>requestAnimationFrame(resolve));
async function measure(value,action,mode) {
  if(document.hidden)throw Error('Keep this tab visible. Reload and retry.');
  const start = performance.now();
  const r = await fetch('/run/'+value+'/'+action+'/'+mode,{cache:'no-store'});
  if(!r.ok)throw Error('Please use one tab. Reload and restart.');
  const rows = await r.json();
  plot(action,rows);
  await frame(); await frame();
  const duration = performance.now() - start;
  $('progress').value++;
  return [duration.toFixed(3),JSON.stringify(rows)];
}
$('run').onclick=async()=>{
  $('run').disabled=true;
  const lines=['source,action,run,no_cache_ms,cached_ms'];
  const reference=new Map();
  try{
    for(const [run,name,value] of order){
      for(const action of ['Open','Filter','Drill']){
        $('heading').textContent=name+' · '+action;
        $('status').textContent='Round '+run+' of 5 · '+name+' · '+action;
        await frame();
        const [miss,a]=await measure(value,action,'query');
        const [hit,b]=await measure(value,action,'cached');
        if(a!==b || (reference.has(action) && reference.get(action)!==a))
          throw Error('The sources returned different rows.');
        reference.set(action,a);
        lines.push([name,action,run,miss,hit].join(','));
      }
    }
    $('save').href=URL.createObjectURL(new Blob([lines.join('\\n')+'\\n'],{type:'text/csv'}));
    $('save').download='clinic_browser_results.csv';
    $('save').hidden=false;
    $('status').textContent='Complete. All 180 responses agree with their reference results.';
  }catch(e){$('status').textContent=e.message;}
};
</script></html>"""


def serve(paths, host="127.0.0.1", port=8051):
    rounds = []
    rng = random.Random(177)
    for r in range(1, 6):
        order = list(SOURCES)
        rng.shuffle(order)
        rounds.extend([[r, name, SOURCES.index(name)] for name in order])
    page = PAGE.replace("ORDER_PLACEHOLDER", json.dumps(rounds)).encode()
    state = {"db": None, "source": None, "payloads": {}}

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass

        def do_GET(self):
            if self.headers.get("Host") != f"{host}:{port}":
                return self.send_error(403)
            if self.path == "/":
                return self.send_bytes("text/html; charset=utf-8", page)
            parts = self.path.split("/")
            if (
                len(parts) != 5
                or parts[1] != "run"
                or parts[2] not in {str(i) for i in range(len(SOURCES))}
            ):
                return self.send_error(404)
            name, action, mode = SOURCES[int(parts[2])], parts[3], parts[4]
            if action not in QUERIES or mode not in ("query", "cached"):
                return self.send_error(400)
            # Fixed public demo. Never reuse this key for per-user data.
            key = (name, action, "public-demo-v1")
            if mode == "query":
                if action == "Open":
                    if state["db"] is not None:
                        state["db"].close()
                    state["db"], state["reader"] = connect(name, paths[name][0])
                    state["source"] = name
                    state["payloads"].clear()
                if state["source"] != name:
                    return self.send_error(409)
                state["payloads"][key] = response(
                    state["db"], state["reader"], action
                )
            if key not in state["payloads"]:
                return self.send_error(409)
            self.send_bytes("application/json", state["payloads"][key])

        def send_bytes(self, content_type, payload):
            self.send_response(200)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(payload)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header(
                "Content-Security-Policy",
                "default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'none'",
            )
            self.end_headers()
            self.wfile.write(payload)

    with HTTPServer((host, port), Handler) as server:
        print(f"Ready at http://{host}:{port}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
        finally:
            if state["db"] is not None:
                state["db"].close()


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(dir=Path.cwd()) as temp:
        print("Preparing the six local sources. Please wait.", flush=True)
        serve(prepare(Path(temp), 15000))
