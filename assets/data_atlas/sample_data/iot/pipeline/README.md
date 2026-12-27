# Home Assistant Python examples
Use Python 3.11+ in a fresh virtual environment. From this extracted directory install the packages with python -m pip install -r requirements.txt.

    python home_ml.py
    python verify.py
    python chapter.py
    python chapter.py --gap
    python chapter.py --conflict
    python compare_local.py

The first command creates a new ml- folder with a model you trained locally. Replace ml-example below with that folder. Each replay uses synthetic historical inputs and a simulated UTC clock.

    python hourly.py ml-example --at 2026-02-20T18:05:00Z
    python hourly.py ml-example --at 2026-02-20T18:10:00Z
    python hourly.py ml-example --at 2026-02-20T19:05:00Z
    python example_review_result.py

The example_*.py files contain the runnable chapter snippets. Use one fresh ml- folder at a time for examples that locate the first matching output. For another independent replay, run home_ml.py in a new extraction. validate_tick.py uses a temporary database and local test server to test recovery after a delayed weather update.

Only the replay is needed. The optional Linux template run.sh and schedule.cron.example are not installed automatically. The live path needs an authorised private HTTPS connection, cumulative hourly kWh boundaries, a separately updated weather.csv and your own validated, trusted model. Keep the environment file, logs and outputs private. See page 13 and EXTENDED.md. No live source or system scheduler was tested.
