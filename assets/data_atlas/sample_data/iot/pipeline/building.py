"""Small synthetic server implementing just the two GET routes used here."""
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, HTTPServer
from threading import Thread
from urllib.parse import urlsplit, parse_qs, unquote
from datetime import datetime
import json
import sqlite3

ENTITY = "sensor.grid_import"
TOKEN = "local-example"
def at(hour):
    return f"2026-01-15T{hour:02d}:00:00Z"

def state(hour, value):
    return dict(entity_id=ENTITY, state=str(value), last_updated=at(hour),
                attributes={"unit_of_measurement": "kWh"})

READINGS = [state(h,v) for h,v in zip(range(6,11),[100,101,104,105,107])]

@contextmanager
def building(rows=None):
    rows = READINGS if rows is None else rows
    class Handler(BaseHTTPRequestHandler):
        def log_message(self,*args): pass
        def do_GET(self):
            if self.headers.get("Authorization") != "Bearer " + TOKEN:
                return self.send_error(401)
            url = urlsplit(self.path)
            if url.path == "/api/states":
                data = [rows[-1]]
            elif url.path == "/api/states/" + ENTITY:
                data = rows[-1]
            elif url.path.startswith("/api/history/period/"):
                try:
                    query = parse_qs(url.query)
                    start = datetime.fromisoformat(unquote(url.path.split("/")[-1]))
                    stop = datetime.fromisoformat(query["end_time"][0])
                    entity = query["filter_entity_id"][0]
                    if not start.tzinfo or not stop.tzinfo or start >= stop:
                        raise ValueError()
                    matches = [r for r in rows if r["entity_id"] == entity and
                               start <= datetime.fromisoformat(r["last_updated"]) < stop]
                    data = [matches] if matches else []
                except (KeyError, ValueError):
                    return self.send_error(400)
            else:
                return self.send_error(404)
            body = json.dumps(data).encode()
            self.send_response(200)
            self.send_header("Content-Type","application/json")
            self.send_header("Content-Length",str(len(body)))
            self.end_headers()
            self.wfile.write(body)
    with HTTPServer(("127.0.0.1",0),Handler) as server:
        thread = Thread(target=server.serve_forever,args=(.05,),daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}"
        finally:
            server.shutdown()
            thread.join()

