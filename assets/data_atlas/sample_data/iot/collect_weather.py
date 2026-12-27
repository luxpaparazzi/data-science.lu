"""Optional historical weather extract; the Atlas study defaults to its simulated CSV."""
import requests
import pandas as pd

def fetch_weather(latitude, longitude, start, end, get=requests.get):
    response = get("https://archive-api.open-meteo.com/v1/archive",
                   params={"latitude": latitude, "longitude": longitude,
                           "start_date": start, "end_date": end,
                           "hourly": "temperature_2m", "timezone": "GMT",
                           "temperature_unit": "celsius"}, timeout=30)
    response.raise_for_status()
    data = response.json()
    if data["hourly_units"]["temperature_2m"] != "°C":
        raise ValueError("Unexpected temperature unit")
    return pd.DataFrame({
        "hour": pd.to_datetime(data["hourly"]["time"], utc=True),
        "temp_c": data["hourly"]["temperature_2m"],
    })

if __name__ == "__main__":
    # Public city coordinates, not a private household location.
    weather = fetch_weather(49.61, 6.13, "2026-01-15", "2026-01-15")
    weather.to_csv("weather_external.csv", index=False)
