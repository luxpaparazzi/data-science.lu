# Sensor integration: local Python examples

The **Integrating Sensor Data** Tools topic uses this bundle to teach a repeatable
pipeline. All shipped records are synthetic; no default command contacts
an external provider. The 42-day dataset is distinct from the existing
one-day fictional meter and tariff exercise in Integrating Sensor Data.

## Run locally (Python 3.11+)

From the extracted folder, use a fresh virtual environment. Install the
dependencies, then run:

    python -m pip install -r requirements.txt
    python make_fixtures.py
    python pipeline.py
    python train.py
    python score.py --at 2026-02-20T18:00:00Z
    python verify.py

The fixture generator is seeded; fixtures are included. pipeline.py recreates
only its **disposable** output/observations.sqlite. It generates an hourly
typed Parquet feature table, then train.py writes the model, metadata and
test scores. score.py loads only that locally trained, trusted model. The score
is a simulated as-of calculation from lagged inputs, not a live forecast.
The supplied saved outputs (CSV and Parquet) were reproduced from these
same fixtures. Small numerical differences across library versions are possible.
No serialized model is distributed. Never load a third-party joblib artifact
without verifying its provenance.

## Optional authorised sources

Live extraction requires an existing authorised source, normally on private
infrastructure. Set environment variables in the private process environment,
not in scripts, Git or browser pages. Use authorised TLS endpoints; do not
disable certificate verification. No commands configure platforms or send
equipment actions. Install optional-requirements.txt only for event transports.
The default run never executes live collectors.

- Home Assistant: HA_URL (base HTTPS URL), HA_TOKEN (long-lived token),
  HA_WS_URL (full wss URL including /api/websocket). Each history request is
  bounded; only retained Recorder state history can be recovered. The current
  state endpoint does not return history. The WS subscription may require
  an authorised administrator depending on the event and installation.
- openHAB: OPENHAB_URL and OPENHAB_TOKEN (token as Basic username; empty
  password). The Item snapshot is not the persistence history. Consult the
  deployed REST API Explorer for the configured persistence API/version.
- MQTT: MQTT_HOST, MQTT_PORT (default 8883), MQTT_TOPIC, MQTT_USER,
  MQTT_PASSWORD. The supplied Paho 2.x capture uses TLS, subscribes on
  connection and retains raw bytes (base64), arrival time, topic, QoS and
  retained flag. Ctrl+C stops it. Duplicates and loss remain possible.
- Open-Meteo: use public example coordinates or authorised ones. The archive
  endpoint is normally keyless for non-commercial usage subject to its terms;
  for commercial use follow the provider's customer API instructions. The
  response is a historical estimate, not the forecast known at a past hour.

    python collectors.py ha-history --entity sensor.grid_power --start 2026-01-15T06:00:00Z --end 2026-01-15T06:15:00Z --output history.json
    python collectors.py ha-ws --entity sensor.grid_power --limit 10 --max-seconds 300 --output events.jsonl
    python collectors.py openhab --item GridPower --output item.json
    python collectors.py mqtt --output mqtt_messages.jsonl
    python collectors.py weather --latitude 49.61 --longitude 6.13 --start 2026-01-15 --end 2026-02-26 --output weather.json
    python weather_to_csv.py weather.json weather.csv

Choose a new output file for bounded downloads. WS writes JSONL incrementally
and may stop with an idle/total timeout before the requested count; keep the
captured file and reconcile. MQTT appends. These capture files need a deliberate
routing/normalisation step; they are not automatically fed into SQLite.
Do not append two interfaces exposing the same physical sensor as independent
observations. The exact deployed schema, retention, access and permissions
require live validation.

## Adapt the private periodic batch

Use one writer and a scheduler-level lock. For a real private meter with an
authorised HA endpoint, choose one stable source instance and actual cumulative
energy entity. Canonical unit kWh accepts Wh or kWh; kW accepts W or kW.
The example uses (source instance, entity, UTC platform-update timestamp) as
the key. If the device provides a stable event ID or multiple readings per
timestamp, adapt the key. Retain raw payloads and rejected records.

    python refresh.py --db private.sqlite --raw-dir raw --source building-a --entity sensor.grid_import --unit kWh --initial 2026-01-15T00:00:00Z

Each invocation fetches a maximum one-day catch-up plus ten minutes overlap.
A successful batch's rows and checkpoint commit atomically; failed requests
must not advance. The checkpoint is a requested coverage boundary, not a
guarantee observations exist. Handle large backfills by repeated invocations.
Schedule with retries/backoff for transient errors; investigate auth failures
and retention gaps. A production deployment must add durability, monitoring,
access management, safe log retention and reconciliation.

Create a feature grid for an explicit period and your own weather CSV, with a
unique UTC hour plus temperature column temp_c. This works only if your meter
has an actual reading on each exact required boundary; irregular state changes
are **not** silently treated as scheduled readings. Define a different
resampling/integration policy for other sensor semantics. A reset requires a
separate reconciliation rule; negative differences are missing.

    python materialise.py --db private.sqlite --source building-a --entity sensor.grid_import --start 2026-01-15T00:00:00Z --hours 1008 --weather weather.csv --output private_features.parquet

Use an appropriate chronological split, and score on fresh features using the
same feature contract. This is a template, not a production forecasting system.
The example assumes completed counter data and lagged temperature are available
at decision time. Archive weather is retrospective; a real run must track
availability time (and forecast issue/valid time) before making predictions.
Late data must rebuild affected intervals before dependent scoring. Use your
own evaluation results rather than the synthetic numbers.

    python train.py --features private_features.parquet --out private_model --train-end 2026-02-12T00:00:00Z --calibration-end 2026-02-19T00:00:00Z
    python score.py --features private_features.parquet --model-dir private_model --at 2026-02-20T18:00:00Z

The commands use example dates only; choose meaningful periods for the actual
data. For a future target hour include it in the UTC grid even if its actual
energy is not yet available. The score is a prediction, not a measurement.
Residual monitoring waits for the target to arrive. Scoring before the model's
calibration end or with missing features returns an explicit status. Refit and
validate deliberately; do not control equipment directly from these examples.

## Fixtures, outputs and tests

fixtures/ha_initial.json and ha_overlap.json contain overlapping states.
fixtures/ha_meter_history.json has 1,008 boundary states for 42 days, one
omitted boundary; weather_hourly.csv has 1,008 hourly values. A single unusual
interval is injected on 20 February 2026 at 18:00 UTC. These files are not
actual Home Assistant responses or Luxembourg weather records.

The example assumes exact hourly counter boundaries and no meter reset.
The output contains every expected hour, including two unknown allocations.
The model's 28/7/7-day split uses only eligible rows and earlier interval
features. A residual flag means review, not a proven fault. The model's small
improvement over the baseline on synthetic data proves no real-world benefit.

verify.py tests actual request construction with fake HTTP responses,
WebSocket handshake and fake MQTT bytes, unit conversion, weather parsing,
transaction/retry/overlap/conflict rollback, failed-request checkpoint,
feature and model outputs, held-out residuals and scoring guards. No live
credentials were used. This is separate from Pyodide and sitebuilder runtime
tests. The optional DuckDB gap query is cross-checked from the saved Parquet
with Pandas; DuckDB itself must be tested separately if unavailable locally.
