import json, math
from os import environ as env
from paho.mqtt import subscribe

msg = subscribe.simple(env["Z2M_TOPIC"], hostname=env["MQTT_HOST"],
    port=8883, tls={"ca_certs": env["MQTT_CA"]},
    auth={"username": env["MQTT_USER"], "password": env["MQTT_PASSWORD"]},
    retained=False)
data = json.loads(msg.payload)
value = data.get("temperature")
if type(value) not in (float, int) or not math.isfinite(value):
    raise ValueError("Missing or invalid ambient temperature")
print(value, "°C")
