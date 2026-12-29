import math
from os import environ as env
from paho.mqtt import subscribe

msg = subscribe.simple(env["MQTT_TOPIC"], hostname=env["MQTT_HOST"],
    port=8883, tls={"ca_certs": env["MQTT_CA"]},
    auth={"username": env["MQTT_USER"], "password": env["MQTT_PASSWORD"]},
    retained=False)
value = float(msg.payload.decode().strip())
if not math.isfinite(value):
    raise ValueError("Invalid temperature")
print(value, "°C")
