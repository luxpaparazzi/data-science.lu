import json
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import urlencode

base = "https://archive-api.open-meteo.com/v1/archive"
params = dict(latitude=49.61, longitude=6.13,
              start_date="2026-01-15", end_date="2026-01-15",
              hourly="temperature_2m", timezone="GMT")

def temperatures(data):
    h = data["hourly"]
    if data["hourly_units"]["temperature_2m"] != "°C":
        raise ValueError("Unexpected unit")
    return list(zip(h["time"], h["temperature_2m"], strict=True))

def download():
    with urlopen(base + "?" + urlencode(params), timeout=15) as r:
        if r.status != 200 or r.headers.get_content_type() != "application/json":
            raise ValueError("Check HTTP status and type")
        return temperatures(json.load(r))

if __name__ == "__main__":
    path = Path(__file__).resolve().parents[1] / "data/weather_response.json"
    rows = temperatures(json.loads(path.read_text(encoding="utf-8")))
    for time, value in rows[:2]:
        print(time, value, "°C")
