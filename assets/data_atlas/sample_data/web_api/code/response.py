"""Small synthetic service. Responses are data, no network is used."""
import json
from pathlib import Path
DATA = Path(__file__).resolve().parents[1] / "data"

def request(token, status=200):
    if token != "demo":
        return 401, "application/json", '{"error":"invalid token"}'
    if status == 429:
        return 429, "application/json", '{"error":"rate limit"}'
    if status != 200:
        return status, "text/plain", "Unexpected response"
    return 200, "application/json", (DATA / "patients_1.json").read_text()

def decode(status, media_type, body):
    if status != 200:
        raise ValueError(f"Unexpected status {status}")
    if media_type.split(";")[0].strip() != "application/json":
        raise ValueError("Expected JSON")
    page = json.loads(body)
    if not isinstance(page, dict) or not isinstance(page.get("results"), list):
        raise ValueError("Expected a results list")
    return page["results"]

if __name__ == "__main__":
    for key in ["demo", "wrong"]:
        status, kind, body = request(key)
        if status == 401:
            print("401 | check credentials")
            continue
        rows = decode(status, kind, body)
        print(status, "| records:", len(rows))
