"""Measure the clinic benchmark in one local browser tab.

Run python sample_data/clinic_benchmark_web.py from the Atlas root after
installing duckdb. Allow 2 GB of temporary space. Visit the displayed URL,
press Run and keep the tab visible until all five rounds are complete.
Expand Measured times by round to inspect the timings. Stop with Ctrl+C to clean up.
"""

from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
import json
import random
import tempfile
from clinic_benchmark import SOURCES, QUERIES, connect, prepare, response

BASE = Path(__file__).resolve().parent



def serve(paths, host="127.0.0.1", port=8051):
    rounds = []
    rng = random.Random(177)
    for r in range(1, 6):
        order = list(SOURCES)
        rng.shuffle(order)
        rounds.extend([[r, name, SOURCES.index(name)] for name in order])
    assets = {
        "/": ("text/html; charset=utf-8", (BASE / "clinic_benchmark_web.html").read_bytes()),
        "/order.json": ("application/json", json.dumps(rounds).encode()),
        "/clinic_benchmark_web.js": (
            "text/javascript; charset=utf-8", (BASE / "clinic_benchmark_web.js").read_bytes()
        ),
        "/clinic_benchmark_web.css": (
            "text/css; charset=utf-8", (BASE / "clinic_benchmark_web.css").read_bytes()
        ),
    }
    state = {"db": None, "source": None, "payloads": {}}

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass

        def do_GET(self):
            if self.headers.get("Host") != f"{host}:{port}":
                return self.send_error(403)
            if self.path in assets:
                return self.send_bytes(*assets[self.path])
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
                "default-src 'self'; style-src 'self'; script-src 'self'; frame-ancestors 'none'",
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
