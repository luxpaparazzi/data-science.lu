"""Optional connections to already-authorised sources. Never run on page load.

The CLI defaults to no connection. Environment variables hold private endpoints
and tokens; the caller explicitly selects the source and output filename.
"""
import argparse
import base64
import json
import os
from datetime import datetime, timezone
from time import monotonic
from pathlib import Path
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen


def get_json(url, params=None, headers=None, opener=urlopen):
    if params:
        url += "?" + urlencode(params)
    request = Request(url, headers={"Accept": "application/json",
                                    **(headers or {})})
    with opener(request, timeout=30) as response:
        return json.load(response)


def ha_history(url, token, entity, start, end, get=get_json):
    """Full-state history; not a current-state polling loop."""
    path = "/api/history/period/" + quote(start, safe="")
    return get(url.rstrip("/") + path,
               {"filter_entity_id": entity, "end_time": end,
                "significant_changes_only": "0", "skip_initial_state": "1"},
               {"Authorization": f"Bearer {token}"})


def ha_current(url, token, entity, get=get_json):
    path = "/api/states/" + quote(entity, safe="")
    return get(url.rstrip("/") + path,
               headers={"Authorization": f"Bearer {token}"})


def ha_subscribe(ws, token):
    """Perform the actual JSON handshake on an existing WebSocket connection."""
    def receive():
        return json.loads(ws.recv(timeout=30))
    if receive()["type"] != "auth_required":
        raise RuntimeError("Unexpected greeting")
    ws.send(json.dumps({"type": "auth", "access_token": token}))
    if receive()["type"] != "auth_ok":
        raise RuntimeError("Authentication failed")
    ws.send(json.dumps({"id": 1, "type": "subscribe_events",
                        "event_type": "state_changed"}))
    reply = receive()
    if reply.get("id") != 1 or not reply.get("success"):
        raise RuntimeError("Subscription failed")


def ha_events(ws, entity, limit, max_seconds=300):
    """Collect a bounded number of matching full state events."""
    if limit < 1 or max_seconds <= 0:
        raise ValueError("Positive event limit and timeout required")
    deadline = monotonic() + max_seconds
    for _ in range(limit):
        # Each iteration returns one matching event, not one arbitrary message.
        while True:
            remaining = deadline - monotonic()
            if remaining <= 0:
                raise TimeoutError("Capture window ended")
            message = json.loads(ws.recv(timeout=min(60, remaining)))
            if message.get("type") != "event" or message.get("id") != 1:
                continue
            data = message["event"]["data"]
            if data["entity_id"] == entity and data["new_state"] is not None:
                yield data["new_state"]
                break


def openhab_item(url, token, item, get=get_json):
    credentials = base64.b64encode((token + ":").encode()).decode()
    return get(url.rstrip("/") + "/rest/items/" + quote(item, safe=""),
               headers={"Authorization": "Basic " + credentials})


def weather_archive(lat, lon, day_start, day_end, get=get_json):
    return get("https://archive-api.open-meteo.com/v1/archive",
               {"latitude": lat, "longitude": lon, "start_date": day_start,
                "end_date": day_end, "hourly": "temperature_2m",
                "timezone": "GMT", "temperature_unit": "celsius"})


def mqtt_envelope(msg, received_at):
    # The publisher owns the schema. Keep raw bytes even if not UTF-8/JSON.
    return {"topic": msg.topic, "retained": msg.retain, "qos": msg.qos,
            "received_at": received_at,
            "payload_b64": base64.b64encode(msg.payload).decode()}


def mqtt_capture(output):
    """Append envelopes to a private JSONL spool. Example, not exactly-once."""
    import paho.mqtt.client as mqtt

    def on_connect(client, userdata, flags, reason_code, properties):
        if reason_code.is_failure:
            raise RuntimeError(f"Broker connection refused: {reason_code}")
        status, _ = client.subscribe(os.environ["MQTT_TOPIC"], qos=1)
        if status != mqtt.MQTT_ERR_SUCCESS:
            raise RuntimeError(f"Subscription request failed: {status}")

    def on_subscribe(client, userdata, mid, reason_code_list, properties):
        if any(code.is_failure for code in reason_code_list):
            raise RuntimeError("Broker rejected subscription")

    def on_message(client, userdata, msg):
        arrival = datetime.now(timezone.utc).isoformat()
        with output.open("a", encoding="utf-8") as file:
            file.write(json.dumps(mqtt_envelope(msg, arrival)) + "\n")

    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
    client.username_pw_set(os.environ["MQTT_USER"], os.environ["MQTT_PASSWORD"])
    client.tls_set()  # A TLS-enabled, already configured broker.
    client.on_connect, client.on_message = on_connect, on_message
    client.on_subscribe = on_subscribe
    client.connect(os.environ["MQTT_HOST"], port=int(os.environ.get("MQTT_PORT", 8883)))
    client.loop_forever()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", choices=["ha-history", "ha-state", "ha-ws",
                                           "openhab", "weather", "mqtt"])
    parser.add_argument("--entity", default="sensor.grid_power")
    parser.add_argument("--start", default="2026-01-15T00:00:00Z")
    parser.add_argument("--end", default="2026-01-16T00:00:00Z")
    parser.add_argument("--limit", type=int, default=10)
    parser.add_argument("--max-seconds", type=float, default=300)
    parser.add_argument("--latitude", type=float, default=49.61)
    parser.add_argument("--longitude", type=float, default=6.13)
    parser.add_argument("--item", default="GridPower")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    if args.output.exists() and args.source != "mqtt":
        parser.error("Choose a new output file")
    if args.source == "ha-history":
        data = ha_history(os.environ["HA_URL"], os.environ["HA_TOKEN"],
                          args.entity, args.start, args.end)
    elif args.source == "ha-state":
        data = ha_current(os.environ["HA_URL"], os.environ["HA_TOKEN"], args.entity)
    elif args.source == "ha-ws":
        from websockets.sync.client import connect
        # HA_WS_URL is the full existing wss://…/api/websocket endpoint.
        with connect(os.environ["HA_WS_URL"], open_timeout=10) as ws:
            ha_subscribe(ws, os.environ["HA_TOKEN"])
            # Save each selected state immediately with receipt time.
            with args.output.open("x", encoding="utf-8") as file:
                for state in ha_events(ws, args.entity, args.limit, args.max_seconds):
                    arrival = datetime.now(timezone.utc).isoformat()
                    file.write(json.dumps({"received_at": arrival, "state": state}) + "\n")
                    file.flush()
        return
    elif args.source == "openhab":
        data = openhab_item(os.environ["OPENHAB_URL"], os.environ["OPENHAB_TOKEN"],
                            args.item)
    elif args.source == "weather":
        # Public Luxembourg city coordinates, not a private household location.
        data = weather_archive(args.latitude, args.longitude, args.start[:10], args.end[:10])
    else:
        mqtt_capture(args.output)
        return
    with args.output.open("x", encoding="utf-8") as file:
        json.dump(data, file, indent=2, ensure_ascii=False)


if __name__ == "__main__":
    main()
