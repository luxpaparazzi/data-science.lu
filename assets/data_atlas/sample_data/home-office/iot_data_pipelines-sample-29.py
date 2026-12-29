from pathlib import Path
import json, sqlite3

# Simulated messages from two devices, with UTC timestamps
messages = [
    '{"at":"2026-01-15T09:00:00Z","ppm":842}',
    '{"at":"2026-01-15T09:03:00Z","ppm":816}',
    '{"at":"2026-01-15T09:07:00Z","ppm":725}'
]
change = {"entity_id":"binary_sensor.office_window",
          "state":"on", "last_changed":"2026-01-15T09:02:00Z"}

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE obs(t, source, value, unit)")
for payload in messages:
    m = json.loads(payload)
    db.execute("INSERT INTO obs VALUES (?,?,?,?)",
               (m["at"], "office/co2", m["ppm"], "ppm"))
db.execute("INSERT INTO obs VALUES (?,?,?,?)",
           (change["last_changed"], change["entity_id"],
            change["state"], "state"))
for row in db.execute(Path(__file__).with_name("iot_data_pipelines-sample-29-1.sql").read_text(encoding="utf-8")):
    print(row[0][11:16], *row[1:])
db.close()
