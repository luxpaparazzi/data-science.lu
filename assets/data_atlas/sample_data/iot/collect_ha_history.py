"""Optional local template for authorised existing Home Assistant. No setup instructions."""
import os
from pathlib import Path
import requests

def fetch_history(base, token, entity_id, start, end, get=requests.get):
    response = get(
        f"{base.rstrip('/')}/api/history/period/{start}",
        headers={"Authorization": f"Bearer {token}"},
        params={"filter_entity_id": entity_id, "end_time": end,
                "significant_changes_only": "0"},
        timeout=30,
    )
    response.raise_for_status()
    history = response.json()
    if not isinstance(history, list) or not all(isinstance(group,list) for group in history):
        raise ValueError("Unexpected history response")
    return history

if __name__ == "__main__":
    import json
    # Change the entity and time range to the desired authorised source.
    history = fetch_history(os.environ["HA_URL"], os.environ["HA_TOKEN"],
                            os.environ["HA_ENTITY"], os.environ["HA_START"],
                            os.environ["HA_END"])
    Path("ha_history_export.json").write_text(json.dumps(history, indent=2))
