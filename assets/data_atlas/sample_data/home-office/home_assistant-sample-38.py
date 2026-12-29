import json
from os import environ as env
from paho.mqtt import subscribe
from power_store import save

while True:
    message = subscribe.simple(
        env["MQTT_TOPIC"], hostname=env["MQTT_HOST"],
        port=int(env.get("MQTT_PORT", "8883")),
        auth={"username": env["MQTT_USER"],
              "password": env["MQTT_PASSWORD"]},
        tls={"ca_certs": env.get("MQTT_CA")}, qos=1, retained=False
    )
    try:
        row = json.loads(message.payload)
        save(message.topic, row["reading_id"], row["observed_utc"],
             row["value"], row["unit"])
    except (KeyError, TypeError, ValueError, OverflowError) as err:
        print("Skipped", message.topic, err)
        continue
    break
