"""Test real request builders against local contracts; no live connections."""
import json
import sqlite3
import tempfile
from pathlib import Path
from unittest.mock import Mock
from urllib.parse import urlparse, parse_qs

from collectors import get_json, ha_history, ha_current, ha_subscribe, ha_events
from collectors import openhab_item, weather_archive, mqtt_envelope
from pipeline import SCHEMA, ingest, read
from refresh import refresh
import pandas as pd

class LocalResponse:
    def __init__(self, value):
        self.payload = json.dumps(value).encode()
    def read(self, *args):
        return self.payload
    def __enter__(self):
        return self
    def __exit__(self, *args):
        pass


def fake_opener(request, timeout):
    u = urlparse(request.full_url)
    query = parse_qs(u.query)
    assert timeout == 30
    if u.path.startswith("/api/history/period/"):
        assert request.get_header("Authorization") == "Bearer dummy"
        assert query["filter_entity_id"] == ["sensor.grid_power"]
        assert query["significant_changes_only"] == ["0"]
        assert query["skip_initial_state"] == ["1"]
        return LocalResponse(read("ha_initial.json"))
    if u.path.startswith("/api/states/"):
        assert request.get_header("Authorization") == "Bearer dummy"
        return LocalResponse(read("ha_state.json"))
    if u.path.startswith("/rest/items/"):
        assert request.get_header("Authorization") == "Basic ZHVtbXk6"
        return LocalResponse(read("openhab_item.json"))
    if u.path == "/v1/archive":
        assert query["timezone"] == ["GMT"] and query["hourly"] == ["temperature_2m"]
        return LocalResponse(read("weather_response.json"))
    raise AssertionError(u.path)


def get(url, params=None, headers=None):
    return get_json(url, params, headers, fake_opener)

start = "2026-01-15T06:00:00Z"
end = "2026-01-15T06:15:00Z"
assert len(ha_history("https://example.invalid","dummy","sensor.grid_power",
                      start,end,get=get)[0]) == 3
assert ha_current("https://example.invalid","dummy","sensor.grid_power",get=get)["state"]=="420"
assert openhab_item("https://example.invalid","dummy","GridPower",get=get)["state"]=="420 W"
assert weather_archive(49.61,6.13,"2026-01-15","2026-01-15",get=get)["hourly"]["temperature_2m"] == [1.5,2.0]
ws = Mock()
ws.recv.side_effect = [json.dumps(m) for m in [
    {"type":"auth_required"},{"type":"auth_ok"},{"type":"result","id":1,"success":True},
    {"type":"event","id":1,"event":{"data":{"entity_id":"sensor.grid_power",
                 "new_state":read("ha_state.json")}}}]]
ha_subscribe(ws,"dummy")
assert json.loads(ws.send.call_args_list[1].args[0])["event_type"]=="state_changed"
assert list(ha_events(ws,"sensor.grid_power",1))[0]["state"]=="420"
mqtt = Mock(topic="building/grid/power",retain=False,qos=1,payload=b'{"value":0.42}')
assert mqtt_envelope(mqtt,start)["payload_b64"]=="eyJ2YWx1ZSI6MC40Mn0="
print("HTTP, WebSocket handshake/event and MQTT envelope contracts passed.")

with tempfile.TemporaryDirectory() as tmp:
    db=sqlite3.connect(":memory:")
    db.executescript(SCHEMA)
    raw=Path(tmp)
    assert refresh(db,raw,"sensor.grid_power",start,"2026-01-15T06:16:00Z",
                   lambda *a:read("ha_initial.json"))==3
    assert refresh(db,raw,"sensor.grid_power",start,"2026-01-15T06:21:00Z",
                   lambda *a:read("ha_overlap.json"))==1
    assert db.execute("SELECT COUNT(*) FROM observation").fetchone()[0]==4
    before=db.execute("SELECT covered_until FROM checkpoint").fetchone()[0]
    bad=read("ha_overlap.json")
    bad[0][1]["state"]="999"
    try:
        refresh(db,raw,"sensor.grid_power",start,"2026-01-15T06:25:00Z",lambda *a:bad)
    except ValueError:
        pass
    else:
        raise AssertionError("Conflicting key accepted")
    assert before==db.execute("SELECT covered_until FROM checkpoint").fetchone()[0]
    assert db.execute("SELECT COUNT(*) FROM observation").fetchone()[0]==4
    assert len(list(raw.glob("*.json")))==3  # failed payload remains available
    db.close()
print("Overlap, deduplication, conflict rollback and checkpoint test passed.")

out=Path(__file__).parent/"output"
if out.exists():
    features=pd.read_parquet(out/"hourly_features.parquet")
    assert len(features)==1008 and features.import_kwh.isna().sum()==2
    scored=pd.read_csv(out/"scored_test.csv")
    assert len(scored)==168
    meta=json.loads((out/"model_metadata.json").read_text())
    assert int(scored.review_flag.sum())==meta["n_flags"]
    assert abs((scored.import_kwh-scored.predicted_kwh).abs().mean()-meta["model_mae_kwh"])<1e-10
    print("Feature and scored-model exports checked.")

from pipeline import normalise, hourly_features
from weather_to_csv import weather_table
from score import score
assert weather_table(read("weather_response.json")).temp_c.tolist() == [1.5, 2.0]
assert normalise({"entity_id":"custom", "last_updated":start,
                  "state":"420", "attributes":{"unit_of_measurement":"Wh"}},
                 "building_b", {"custom":"kWh"})[3] == .42
try:
    ha_subscribe(Mock(recv=Mock(return_value='{"type":"auth_invalid"}')), "dummy")
except RuntimeError:
    pass
else:
    raise AssertionError("Unexpected handshake accepted")

with tempfile.TemporaryDirectory() as tmp:
    db = sqlite3.connect(":memory:")
    db.executescript(SCHEMA)
    raw = Path(tmp)
    try:
        refresh(db, raw, "sensor.grid_power", start, "2026-01-15T06:16:00Z",
                lambda *args: (_ for _ in ()).throw(TimeoutError("fixture")))
    except TimeoutError:
        pass
    assert db.execute("SELECT COUNT(*) FROM checkpoint").fetchone()[0] == 0
    assert db.execute("SELECT COUNT(*) FROM observation").fetchone()[0] == 0

from train import train_model
with tempfile.TemporaryDirectory() as tmp:
    path = out / "hourly_features.parquet"
    train_model(path, Path(tmp))
    def local_score(at):
        return score(at, path, Path(tmp))
    assert local_score("2026-01-16T18:00:00Z")["status"] == "before_model_ready"
    assert local_score("2027-01-01T00:00:00Z")["status"] == "missing_features"
    assert abs(local_score("2026-02-20T18:00:00Z")["forecast_kwh"] - 1.201) < .002
print("Unit conversion, weather parsing, failed-request checkpoint and as-of guards passed.")
