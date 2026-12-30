from urllib.parse import urlencode

entity = "sensor.grid_power"
start = "2026-01-15T06:00:00Z"
end = "2026-01-15T06:20:00Z"

parameters = {
    "filter_entity_id": entity,
    "end_time": end,
}
query = urlencode(parameters, safe=":")
print(f"GET /api/history/period/{start}?{query}")
